// Pure update rules, kept free of React Native imports so scripts/app-update.test.mjs can run them in Node.

export type LatestRelease = {
  versionName: string
  versionCode: number
  minVersionCode: number
  downloadUrl: string
  notes: string[]
}

export type UpdateState = { latest: LatestRelease; required: boolean }

export function parseRelease(value: unknown): LatestRelease | null {
  const a = (value as { android?: Record<string, unknown> } | null)?.android
  if (!a || typeof a !== 'object') return null
  const { versionName, versionCode, minVersionCode, downloadUrl, notes } = a
  if (typeof versionName !== 'string' || !Number.isInteger(versionCode) || !Number.isInteger(minVersionCode)) return null
  // Only ever send students to our own site.
  if (typeof downloadUrl !== 'string' || !/^https:\/\/dormosaur\.xyz\//.test(downloadUrl)) return null
  return {
    versionName,
    versionCode: versionCode as number,
    minVersionCode: minVersionCode as number,
    downloadUrl,
    notes: Array.isArray(notes) ? notes.filter((n): n is string => typeof n === 'string').slice(0, 4) : [],
  }
}

/** What to show for this install, or null when it is current or the student put this version off. */
export function decideUpdate(installed: number, latest: LatestRelease | null, dismissed: number): UpdateState | null {
  if (!installed || !latest || latest.versionCode <= installed) return null
  const required = installed < latest.minVersionCode
  if (!required && dismissed >= latest.versionCode) return null
  return { latest, required }
}
