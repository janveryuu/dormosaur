import AsyncStorage from '@react-native-async-storage/async-storage'
import { dateKey, resolveDay, type Change } from '@/lib/live'
import type { ClassEntry, Deadline } from '@/lib/repo'
import { dayOf, minutesOf, nextClass } from '@/lib/time'

export type GlassStyle = 'midnight' | 'clear' | 'aura'
export type Aura = { from: string; to: string; accent: string }

/** Everything a widget needs, saved by the app so widgets work while it's closed. */
export type WidgetSnapshot = {
  v: 1
  style: GlassStyle
  aura: Aura
  classes: ClassEntry[]
  changes: Change[]
  tasks: { id: string; title: string; due: string }[]
  signedIn: boolean
}

export const SNAPSHOT_KEY = 'widget-snapshot-v1'
export const DEFAULT_AURA: Aura = { from: '#2FAE6B', to: '#0F3D2A', accent: '#A9E4C0' }

export const EMPTY_SNAPSHOT: WidgetSnapshot = { v: 1, style: 'midnight', aura: DEFAULT_AURA, classes: [], changes: [], tasks: [], signedIn: false }

export async function loadSnapshot(): Promise<WidgetSnapshot> {
  try {
    const raw = await AsyncStorage.getItem(SNAPSHOT_KEY)
    return raw ? { ...EMPTY_SNAPSHOT, ...JSON.parse(raw) } : EMPTY_SNAPSHOT
  } catch {
    return EMPTY_SNAPSHOT
  }
}

export const saveSnapshot = (s: WidgetSnapshot) => AsyncStorage.setItem(SNAPSHOT_KEY, JSON.stringify(s))

export const toTasks = (deadlines: Deadline[], now = new Date()) => {
  const horizon = now.getTime() + 14 * 86400000
  return deadlines
    .filter((d) => !d.completed && Date.parse(d.due) <= horizon && Date.parse(d.due) >= now.getTime() - 86400000)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 6)
    .map((d) => ({ id: d.id, title: d.title, due: d.due }))
}

/** What the widgets show right now, worked out from the snapshot at render time. */
export function deriveDay(s: WidgetSnapshot, now = new Date()) {
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const today = resolveDay(s.classes, dayOf(now), dateKey(now), s.changes)
  const left = today.filter((e) => minutesOf(e.end) > nowMin)
  const done = today.length - left.length
  const next = nextClass(s.classes, now, s.changes)
  const lastEnd = today.length ? today[today.length - 1].end : ''
  return { now, nowMin, today, left, done, next, lastEnd, tasks: s.tasks }
}

export type Day = ReturnType<typeof deriveDay>

export const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')}`
}
export const meridiem = (t: string) => (Number(t.split(':')[0]) >= 12 ? 'PM' : 'AM')

export function dueLabel(iso: string, now = new Date()) {
  const due = new Date(iso)
  const days = Math.round((new Date(due).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000)
  if (days < 0) return 'Overdue'
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return due.toLocaleDateString('en-US', { weekday: 'short' })
}
