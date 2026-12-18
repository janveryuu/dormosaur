#!/usr/bin/env node
// Builds, checks and records the Android APK published on dormosaur.xyz. See mobile/RELEASING.md.
//
//   node scripts/release-android.mjs              build, verify, write lib/android-release.json
//   node scripts/release-android.mjs --skip-build verify and record the APK already built
//   node scripts/release-android.mjs --publish    also create the GitHub Release with the APK
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MOBILE = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ROOT = resolve(MOBILE, '..')
const ANDROID = join(MOBILE, 'android')
const REPO = 'janveryuu/dormosaur'
const args = new Set(process.argv.slice(2))
const win = process.platform === 'win32'

const fail = message => { console.error(`\n✖ ${message}`); process.exit(1) }
const step = message => console.log(`\n▸ ${message}`)

// 1. Version comes from app.json.
const { expo } = JSON.parse(readFileSync(join(MOBILE, 'app.json'), 'utf8'))
const versionName = expo.version
const versionCode = expo.android?.versionCode
if (!versionName || !Number.isInteger(versionCode)) fail('Set expo.version and expo.android.versionCode in app.json.')
const recordPath = join(ROOT, 'lib', 'android-release.json')
const record = JSON.parse(readFileSync(recordPath, 'utf8'))
if (versionCode < record.versionCode)
  console.warn(`! app.json versionCode ${versionCode} is not above the published ${record.versionCode}. Installed apps will not offer this build as an update.`)

// 2. Signing must come from the release key, never the debug key.
function gradleProps() {
  const file = join(process.env.GRADLE_USER_HOME || join(homedir(), '.gradle'), 'gradle.properties')
  if (!existsSync(file)) return {}
  return Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^\s*[\w.-]+\s*=/.test(l)).map(l => {
    const i = l.indexOf('=')
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
  }))
}
const props = gradleProps()
for (const key of ['DORMOSAUR_RELEASE_STORE_FILE', 'DORMOSAUR_RELEASE_KEY_ALIAS', 'DORMOSAUR_RELEASE_STORE_PASSWORD', 'DORMOSAUR_RELEASE_KEY_PASSWORD'])
  if (!props[key] && !process.env[`ORG_GRADLE_PROJECT_${key}`]) fail(`${key} is missing from ~/.gradle/gradle.properties. See mobile/RELEASING.md.`)
if (props.DORMOSAUR_RELEASE_STORE_FILE && !existsSync(props.DORMOSAUR_RELEASE_STORE_FILE)) fail(`Keystore not found at ${props.DORMOSAUR_RELEASE_STORE_FILE}. Restore it from your backup.`)

// 3. Android SDK tools.
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || (win ? join(homedir(), 'AppData', 'Local', 'Android', 'Sdk') : '')
if (!sdk || !existsSync(sdk)) fail('Android SDK not found. Set ANDROID_HOME.')
const versionSort = (a, b) => a.localeCompare(b, undefined, { numeric: true })
const buildTools = join(sdk, 'build-tools', readdirSync(join(sdk, 'build-tools')).sort(versionSort).at(-1))
const tool = name => join(buildTools, win ? `${name}${name === 'apksigner' ? '.bat' : '.exe'}` : name)

if (!args.has('--skip-build')) {
  if (!existsSync(ANDROID)) {
    step('Generating android/ with expo prebuild')
    const r = spawnSync('npx', ['expo', 'prebuild', '-p', 'android', '--no-install'], { cwd: MOBILE, stdio: 'inherit', shell: win })
    if (r.status !== 0) fail('expo prebuild failed.')
  }

  // 4. Windows: react-native-worklets' object paths pass 260 characters. Ninja 1.12+ (CMake 3.31+) handles long paths.
  const local = join(ANDROID, 'local.properties')
  const lines = existsSync(local) ? readFileSync(local, 'utf8').split(/\r?\n/).filter(l => l && !/^(sdk|cmake)\.dir=/.test(l)) : []
  const esc = p => p.replace(/\\/g, '\\\\').replace(/:/g, '\\:')
  lines.push(`sdk.dir=${esc(sdk)}`)
  if (win) {
    const cmakes = existsSync(join(sdk, 'cmake')) ? readdirSync(join(sdk, 'cmake')).sort(versionSort) : []
    const modern = cmakes.filter(v => versionSort(v, '3.31') >= 0).at(-1)
    if (!modern) fail('Install CMake 3.31 or newer from Android Studio ▸ SDK Manager ▸ SDK Tools. Older CMake cannot build this project under a long Windows path.')
    lines.push(`cmake.dir=${esc(join(sdk, 'cmake', modern))}`)
  }
  writeFileSync(local, lines.join('\n') + '\n')

  step(`Building release APK ${versionName} (${versionCode})`)
  const r = spawnSync(join(ANDROID, win ? 'gradlew.bat' : 'gradlew'), ['assembleRelease', '--console=plain'], { cwd: ANDROID, stdio: 'inherit', shell: win })
  if (r.status !== 0) fail('Gradle build failed. Scroll up for the first error.')
}

// 5. Verify what was built.
const apk = join(ANDROID, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
if (!existsSync(apk)) fail(`No APK at ${apk}.`)
step('Verifying signature and version')
const certs = execFileSync(tool('apksigner'), ['verify', '--verbose', '--print-certs', apk], { encoding: 'utf8', shell: win })
if (!/Verified using v2 scheme \(APK Signature Scheme v2\): true/.test(certs)) fail('APK is not signed with APK Signature Scheme v2.')
if (/CN=Android Debug/.test(certs)) fail('APK is signed with the public debug key. Check the release signing setup.')
const certSha = certs.match(/certificate SHA-256 digest: ([0-9a-f]+)/)?.[1]
const badging = execFileSync(tool('aapt2'), ['dump', 'badging', apk], { encoding: 'utf8', maxBuffer: 64 << 20 })
const builtCode = Number(badging.match(/versionCode='(\d+)'/)?.[1])
const builtName = badging.match(/versionName='([^']+)'/)?.[1]
const minSdk = Number(badging.match(/minSdkVersion:'(\d+)'/)?.[1])
const abis = badging.match(/native-code: (.*)/)?.[1] ?? ''
if (builtCode !== versionCode || builtName !== versionName) fail(`APK is ${builtName} (${builtCode}) but app.json says ${versionName} (${versionCode}). Run expo prebuild, then build again.`)
// Phones need ARM code. An emulator-only build (x86) must never be recorded or published.
if (/x86/.test(abis) || !/arm64-v8a/.test(abis) || !/armeabi-v7a/.test(abis)) fail(`APK has CPU types ${abis || 'none'}; a release needs exactly arm64-v8a and armeabi-v7a. Rebuild without -PreactNativeArchitectures.`)
const ANDROID_VERSION = { 21: '5', 23: '6', 24: '7', 26: '8', 28: '9', 29: '10', 30: '11', 31: '12', 33: '13', 34: '14', 35: '15' }

// 6. Copy, checksum and record.
const fileName = `dormosaur-v${versionName}.apk`
const outDir = join(MOBILE, 'release')
mkdirSync(outDir, { recursive: true })
const out = join(outDir, fileName)
copyFileSync(apk, out)
const sha256 = createHash('sha256').update(readFileSync(out)).digest('hex')
writeFileSync(`${out}.sha256`, `${sha256}  ${fileName}\n`)
const sizeBytes = statSync(out).size
const url = `https://github.com/${REPO}/releases/download/v${versionName}/${fileName}`
const next = {
  ...record,
  versionName,
  versionCode,
  fileName,
  url,
  sha256,
  sizeBytes,
  // The site states a supported floor; keep it unless the build can no longer run there.
  minAndroid: Number(record.minAndroid) >= Number(ANDROID_VERSION[minSdk] ?? 0) ? record.minAndroid : ANDROID_VERSION[minSdk],
  releasedAt: new Date().toISOString(),
}
writeFileSync(recordPath, JSON.stringify(next, null, 2) + '\n')

console.log(`
✔ ${fileName}
  ${out}
  ${(sizeBytes / 1024 / 1024).toFixed(1)} MB · minSdk ${minSdk} (Android ${next.minAndroid}+) · ${abis}
  SHA-256 ${sha256}
  Signing certificate SHA-256 ${certSha}
  Updated lib/android-release.json`)

// 7. Optional: publish the GitHub Release the site redirects to.
if (args.has('--publish')) {
  step(`Publishing GitHub Release v${versionName}`)
  if (spawnSync('gh', ['release', 'view', `v${versionName}`, '--repo', REPO], { stdio: 'ignore' }).status === 0)
    fail(`GitHub Release v${versionName} already exists. Raise expo.version and expo.android.versionCode in app.json for a new release.`)
  const notes = next.notes.map(n => `- ${n}`).join('\n') + `\n\nSHA-256: \`${sha256}\``
  const r = spawnSync('gh', ['release', 'create', `v${versionName}`, out, `${out}.sha256`, '--repo', REPO, '--title', `Dormosaur ${versionName}`, '--notes', notes], { stdio: 'inherit' })
  if (r.status !== 0) fail('gh release create failed. The APK and lib/android-release.json are ready; publish manually.')
} else {
  console.log(`\nNext: commit lib/android-release.json, publish with --publish (or gh release create v${versionName}), then deploy the site.`)
}
