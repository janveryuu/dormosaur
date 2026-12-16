import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { dateKey, freeSlots, resolveDay } from '@/lib/live'
import { dayOf, minutesOf } from '@/lib/time'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'

export type Friend = { id: string; name: string; slots: number[] | null }
export type Activity = 'Lunch' | 'Study' | 'Hang out'
export type Plan = { slot: number; sender: string; recipient: string; activity: Activity; accepted: boolean | null }
export type Snapshot = { shared: boolean; friends: Friend[]; plans: Plan[] }
export type CircleStatus = 'loading' | 'ready' | 'offline' | 'signed-out'

export const HALF_HOUR = 1800000
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

// One snapshot shared by the Circles tab and the Today strip, so both paint instantly.
let cache: Snapshot | null = null
const listeners = new Set<(s: Snapshot) => void>()
const emit = (s: Snapshot) => {
  cache = s
  listeners.forEach((l) => l(s))
}

const clean = (raw: unknown): Snapshot => {
  const r = (raw ?? {}) as Partial<Snapshot>
  return { shared: !!r.shared, friends: r.friends ?? [], plans: r.plans ?? [] }
}

/** Half-hours from now to +24 h, 8 AM–8 PM, that are free of classes and accepted plans. */
function openSlots(
  classes: ReturnType<typeof useApp>['classes'],
  changes: ReturnType<typeof useLife>['life']['changes'],
  plans: Plan[],
  now: number,
) {
  const busy: [number, number][] = []
  for (let i = 0; i < 2; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + i)
    d.setHours(0, 0, 0, 0)
    const base = d.getTime()
    busy.push([base, base + 8 * 3600000], [base + 20 * 3600000, base + 86400000])
    for (const e of resolveDay(classes, dayOf(d), dateKey(d), changes))
      busy.push([base + minutesOf(e.start) * 60000, base + minutesOf(e.end) * 60000])
  }
  for (const p of plans) if (p.accepted) busy.push([p.slot, p.slot + HALF_HOUR])
  return freeSlots(busy, now, now + 86400000)
}

export function useCircle() {
  const { session, classes, loadFailed, profile } = useApp()
  const { life } = useLife()
  const me = session?.user.id
  const [snap, setSnap] = useState<Snapshot | null>(cache)
  const [status, setStatus] = useState<CircleStatus>(me ? (cache ? 'ready' : 'loading') : 'signed-out')
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    listeners.add(setSnap)
    return () => {
      listeners.delete(setSnap)
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!me) return
    const { data, error } = await supabase.rpc('campus', { op: 'list', args: {} })
    setNow(Date.now())
    if (error) {
      setStatus('offline')
      return
    }
    emit(clean(data))
    setStatus('ready')
  }, [me])

  useEffect(() => {
    if (!me) return
    let active = true
    const tick = () => {
      if (active) refresh()
    }
    tick()
    const timer = setInterval(tick, 30000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [me, refresh])

  const plans = snap?.plans ?? []
  const mine = loadFailed ? [] : openSlots(classes, life.changes, plans, now)
  const firstName = profile?.name?.trim().split(' ')[0] || 'Student'

  /** Runs one server action. Returns an error sentence, or null when it worked. */
  const run = useCallback(
    async (op: string, args: Record<string, unknown> = {}): Promise<{ error: string | null; value?: unknown }> => {
      if (!me) return { error: 'Sign in to use Circles.' }
      const { data, error } = await supabase.rpc('campus', { op, args })
      if (error)
        return {
          error: error.message?.includes('Slot unavailable')
            ? 'That time was just taken. Pick another break.'
            : "Couldn't reach Circles. Check your connection and try again.",
        }
      const result = data as { error?: string } | null
      if (result && typeof result === 'object' && 'error' in result && result.error) return { error: result.error }
      if (op !== 'code' && data && typeof data === 'object') emit(clean(data))
      return { error: null, value: data }
    },
    [me],
  )

  return { me, snap, status, refresh, run, mine, firstName, now }
}

export const slotLabel = (slot: number) =>
  new Date(slot).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

export const dayLabel = (slot: number) => {
  const d = new Date(slot)
  const today = new Date()
  if (dateKey(d) === dateKey(today)) return 'Today'
  today.setDate(today.getDate() + 1)
  return dateKey(d) === dateKey(today) ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' })
}

/** Where a friend is right now, in plain words. */
export function friendStatus(f: Friend, now: number): { free: boolean; text: string } {
  if (!f.slots) return { free: false, text: 'Not sharing right now' }
  const slots = [...f.slots].sort((a, b) => a - b)
  const current = Math.floor(now / HALF_HOUR) * HALF_HOUR
  if (slots.includes(current)) {
    let end = current + HALF_HOUR
    while (slots.includes(end)) end += HALF_HOUR
    return { free: true, text: 'Free until ' + slotLabel(end) }
  }
  const next = slots.find((s) => s > now)
  return next
    ? { free: false, text: 'Free ' + (dayLabel(next) === 'Today' ? 'at ' : dayLabel(next).toLowerCase() + ' at ') + slotLabel(next) }
    : { free: false, text: 'No free time shared' }
}
