// After `expo export --platform web`: writes the offline file list and a build version
// into dist/sw.js, so the installed web app opens with no connection, and each deploy
// replaces the previous deploy's caches.
//
// Precached: every JS bundle and font, plus app images up to MAX_IMAGE_BYTES.
// Recipe photos (200 of them) and larger images are cached the first time they are viewed.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const dist = process.argv[2] ?? 'dist'
const MAX_IMAGE_BYTES = 150 * 1024
const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i
const ON_VIEW_ONLY = /^\/assets\/assets\/kitchen\//

function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

const files = walk(dist)
  .map(path => ({ path, url: '/' + relative(dist, path).split(sep).join('/'), size: statSync(path).size }))
  .filter(f => f.url.startsWith('/_expo/') || f.url.startsWith('/assets/'))
  .filter(f => !ON_VIEW_ONLY.test(f.url))
  .filter(f => !IMAGE.test(f.url) || f.size <= MAX_IMAGE_BYTES)
  .sort((a, b) => a.url.localeCompare(b.url))

const hash = createHash('sha256')
for (const f of files) hash.update(f.url).update(readFileSync(f.path))
hash.update(readFileSync(join(dist, 'index.html')))
const version = hash.digest('hex').slice(0, 12)

const swPath = join(dist, 'sw.js')
const sw = readFileSync(swPath, 'utf8')
if (!sw.includes("const VERSION = 'dev'") || !sw.includes('const PRECACHE = []')) {
  throw new Error('sw.js placeholders not found: expected "const VERSION = \'dev\'" and "const PRECACHE = []"')
}
writeFileSync(swPath, sw
  .replace("const VERSION = 'dev'", `const VERSION = '${version}'`)
  .replace('const PRECACHE = []', `const PRECACHE = ${JSON.stringify(files.map(f => f.url))}`))

const mb = (files.reduce((n, f) => n + f.size, 0) / 1024 / 1024).toFixed(1)
console.log(`sw.js: version ${version}, ${files.length} files precached (${mb} MB)`)
