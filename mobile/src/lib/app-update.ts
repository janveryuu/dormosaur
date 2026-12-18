import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { decideUpdate, parseRelease, type LatestRelease, type UpdateState } from './app-update-core'

// The APK is installed from dormosaur.xyz, so no store tells students about new builds.
// The site publishes the current release at /api/app-version; this compares it with the installed build.

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://dormosaur.xyz').replace(/\/$/, '')
const CACHE = 'dormosaur.update.latest.v1'
const DISMISSED = 'dormosaur.update.dismissed.v1'
const RECHECK_MS = 6 * 60 * 60 * 1000

export type { LatestRelease, UpdateState } from './app-update-core'

/** Build number baked into this APK by app.json (android.versionCode). */
export const installedVersionCode = Constants.expoConfig?.android?.versionCode ?? 0
export const installedVersionName = Constants.expoConfig?.version ?? ''

async function latestRelease(): Promise<LatestRelease | null> {
  const cached = await AsyncStorage.getItem(CACHE).catch(() => null)
  if (cached) {
    try {
      const { at, release } = JSON.parse(cached) as { at: number; release: unknown }
      const parsed = parseRelease({ android: release })
      if (parsed && Date.now() - at < RECHECK_MS) return parsed
    } catch {}
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(`${API_URL}/api/app-version`, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!res.ok) return null
    const release = parseRelease(await res.json())
    if (release) await AsyncStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), release })).catch(() => {})
    return release
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

/** Resolves to what to show, or null when this build is current, the check failed, or the student said "Later". */
export async function checkForUpdate(): Promise<UpdateState | null> {
  if (Platform.OS !== 'android' || !installedVersionCode) return null
  const latest = await latestRelease()
  const dismissed = Number(await AsyncStorage.getItem(DISMISSED).catch(() => null)) || 0
  return decideUpdate(installedVersionCode, latest, dismissed)
}

export function dismissUpdate(versionCode: number) {
  return AsyncStorage.setItem(DISMISSED, String(versionCode)).catch(() => {})
}
