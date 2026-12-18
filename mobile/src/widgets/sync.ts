import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { Platform } from 'react-native'
import type { Change } from '@/lib/live'
import type { ClassEntry, Deadline } from '@/lib/repo'
import { WALLPAPER_THEMES } from '@/lib/wallpapers'
import { DEFAULT_AURA, saveSnapshot, toTasks, type Aura, type GlassStyle, type WidgetSnapshot } from './data'

/** Real home-screen widgets exist only in an Android build, never in Expo Go. */
export const canHostWidgets = Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient

/** `chosen`: a Free student has already picked their one style (switching needs Pro). */
export type WidgetPrefs = { style: GlassStyle; auraId: string; chosen?: boolean }
const PREFS_KEY = 'widget-prefs-v1'
export const DEFAULT_PREFS: WidgetPrefs = { style: 'midnight', auraId: 'pink-tide' }

export async function loadPrefs(): Promise<WidgetPrefs> {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY)
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS
  } catch {
    return DEFAULT_PREFS
  }
}

export const savePrefs = (p: WidgetPrefs) => AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p))

export function auraOf(id: string): Aura {
  const t = WALLPAPER_THEMES.find((x) => x.id === id && x.image)
  return t ? { from: t.accent, to: t.bg, accent: t.accent } : DEFAULT_AURA
}

export function buildSnapshot(prefs: WidgetPrefs, classes: ClassEntry[], changes: Change[], deadlines: Deadline[], signedIn: boolean): WidgetSnapshot {
  return { v: 1, style: prefs.style, aura: auraOf(prefs.auraId), classes, changes, tasks: toTasks(deadlines), signedIn }
}

/** Saves what widgets need and redraws any widget on the home screen. */
export async function syncWidgets(snapshot: WidgetSnapshot) {
  await saveSnapshot(snapshot)
  if (!canHostWidgets) return
  // Loaded only here: the package's native module doesn't exist in Expo Go.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { requestWidgetUpdate } = require('react-native-android-widget') as typeof import('react-native-android-widget')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { renderWidget, WIDGET_NAMES } = require('./views') as typeof import('./views')
  await Promise.all(
    WIDGET_NAMES.map((name) =>
      requestWidgetUpdate({ widgetName: name, renderWidget: (info) => renderWidget(name, snapshot, info.width, info.height) }).catch(() => {}),
    ),
  )
}

/** Asks the launcher to place a widget (Android 8+). Returns false where unsupported. */
export async function pinWidget(name: string) {
  if (!canHostWidgets) return false
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { requestPinWidget } = require('react-native-android-widget') as typeof import('react-native-android-widget')
  return requestPinWidget({ widgetName: name }).catch(() => false)
}
