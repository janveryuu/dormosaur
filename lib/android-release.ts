import release from './android-release.json'

/**
 * The Android build offered on dormosaur.xyz. Written by `mobile/scripts/release-android.mjs`;
 * the site, the /dormosaur.apk redirect and the app's update check all read it.
 */
export type AndroidRelease = {
  versionName: string
  versionCode: number
  /** Builds below this must update before they keep working. */
  minVersionCode: number
  fileName: string
  url: string
  sha256: string
  sizeBytes: number
  minAndroid: string
  releasedAt: string
  notes: string[]
}

export const androidRelease: AndroidRelease = release

/** Stable link used across the site; redirects to the current release asset. */
export const APK_PATH = '/dormosaur.apk'

export function formatSize(bytes: number) {
  return bytes > 0 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : ''
}
