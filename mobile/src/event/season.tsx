import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { useTheme } from '@/design/theme'
import { submitSiege } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { useApp } from '@/state/app'
import { muteSounds } from './sound'
import type { Shot } from './sim'

/**
 * DOOMOSAUR, the temporary event. The server owns the switch and the clock; this phone only
 * remembers the last answer. With no answer yet, the event is off and the app is its normal self.
 */
export type Courtier = { id: string; name: string; score: number; masks: number; me: boolean }
export type SeasonView = { now: string; day: string; enabled: boolean; starts: string | null; ends: string | null; throne: Courtier[] }
export type Phase = 'off' | 'live' | 'ended'
type Best = { points: number; masks: number; percent: number }
type Saved = {
  /** Has met Doomosaur (saw the takeover). */
  met: boolean
  theme: boolean
  sound: boolean
  /** Saw the ending, so owns the costume. */
  farewell: boolean
  costume: boolean
  week: Best | null
  /** Masks won on each Conquest level so far, 0 for one that was skipped, and losses on the level being fought. */
  conquest: { masks: number[]; losses: number }
  /** A siege the server has not confirmed yet. Survives closing the app. */
  pending: { day: string; shots: Shot[]; points: number } | null
  gate: { enabled: boolean; starts: number; ends: number; skew: number } | null
}
const FRESH: Saved = { met: false, theme: false, sound: true, farewell: false, costume: false, week: null, conquest: { masks: [], losses: 0 }, pending: null, gate: null }
/** Preview mode has no server to ask, so it carries the planned last day. */
const DEMO_ENDS = Date.UTC(2027, 0, 10, 16)
const DEMO_COURT: Courtier[] = [{ id: 'b', name: 'Bea', score: 4300, masks: 3, me: false }, { id: 'k', name: 'Kiko', score: 2100, masks: 1, me: false }]

type Season = {
  phase: Phase
  ready: boolean
  saved: Saved
  /** Today's siege, by Manila date. */
  day: string
  throne: Courtier[]
  online: boolean
  /** The event is live and this student picked the Doomosaur theme. Off means the original app, untouched. */
  takeover: boolean
  update: (patch: Partial<Saved>) => void
  refresh: () => Promise<void>
  /** Sends a finished siege. Resolves to the new throne, or null if it was kept for later. */
  claim: (shots: Shot[], points: number, day: string) => Promise<{ throne: Courtier[] | null; error: string | null }>
}
const Ctx = createContext<Season | null>(null)
export function useSeason() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useSeason must be inside SeasonProvider')
  return s
}

const manilaDay = (ms: number) => new Date(ms + 8 * 3600000).toISOString().slice(0, 10)

export function SeasonProvider({ children }: { children: ReactNode }) {
  const { session, demo } = useApp()
  const owner = demo ? 'demo' : session?.user.id
  // Remount per account: nothing from one student's event leaks into another's.
  return <Store key={owner ?? 'none'} owner={owner} demo={demo} keeper={!!session?.user.user_metadata?.doomosaur}>{children}</Store>
}

function Store({ owner, demo, keeper, children }: { owner?: string; demo: boolean; keeper: boolean; children: ReactNode }) {
  const { setDoom } = useTheme()
  const key = `doomosaur.v1.${owner}`
  const [saved, setSaved] = useState<Saved>(FRESH)
  const [ready, setReady] = useState(false)
  const [online, setOnline] = useState(true)
  const [throne, setThrone] = useState<Courtier[]>(demo ? DEMO_COURT : [])
  const [clock, setClock] = useState(Date.now)
  const latest = useRef(saved)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const update = useCallback((patch: Partial<Saved>) => {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setSaved(next)
    if (owner) AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {})
  }, [key, owner])

  const accept = useCallback((v: SeasonView) => {
    if (!alive.current) return
    setThrone(v.throne ?? [])
    setOnline(true)
    setClock(Date.now())
    update({ gate: v.starts && v.ends ? { enabled: v.enabled, starts: Date.parse(v.starts), ends: Date.parse(v.ends), skew: Date.parse(v.now) - Date.now() } : null })
  }, [update])

  const claim = useCallback<Season['claim']>(async (shots, points, day) => {
    if (demo) {
      const mine = { id: 'me', name: 'You', score: points, masks: 0, me: true }
      const next = [...DEMO_COURT, mine].sort((a, b) => b.score - a.score)
      setThrone(next)
      return { throne: next, error: null }
    }
    const held = latest.current.pending
    if (!held || held.day !== day || held.points <= points) update({ pending: { day, shots, points } })
    try {
      const { view } = await submitSiege(day, shots)
      accept(view)
      update({ pending: null })
      return { throne: view.throne, error: null }
    } catch (e) {
      const status = (e as { status?: number }).status
      // A clear "no" from the server is final; anything else is worth another try later.
      if (status && status !== 429 && status < 500 && status !== 401) update({ pending: null })
      return { throne: null, error: status && status < 500 ? (e as Error).message : null }
    }
  }, [accept, demo, update])

  const refresh = useCallback(async () => {
    if (demo || !owner) return
    const { data, error } = await supabase.rpc('doomosaur')
    if (!alive.current) return
    if (error || !data) { setOnline(false); setClock(Date.now()); return }
    accept(data as SeasonView)
    const held = latest.current.pending
    if (held) {
      if (held.day === (data as SeasonView).day) await claim(held.shots, held.points, held.day)
      else update({ pending: null })
    }
  }, [accept, claim, demo, owner, update])

  useEffect(() => {
    if (!owner) return
    AsyncStorage.getItem(key).then(raw => {
      if (!alive.current) return
      if (raw) { latest.current = { ...FRESH, ...(JSON.parse(raw) as Partial<Saved>) }; setSaved(latest.current) }
    }).catch(() => {}).finally(() => { if (alive.current) { setReady(true); refresh() } })
    const sub = AppState.addEventListener('change', s => { if (s === 'active') refresh() })
    return () => sub.remove()
  }, [key, owner, refresh])

  const gate = saved.gate
  const now = clock + (gate?.skew ?? 0)
  const phase: Phase = !ready || !owner ? 'off'
    : demo && now < DEMO_ENDS ? 'live'
    : !demo && !gate?.enabled ? 'off'
    : gate && now < gate.starts ? 'off'
    : gate && now < gate.ends ? 'live'
    : saved.met && !saved.farewell ? 'ended' : 'off'

  // Wake at the next boundary, so the event begins and ends while the app is open.
  useEffect(() => {
    if (!gate?.enabled) return
    const edge = now < gate.starts ? gate.starts : now < gate.ends ? gate.ends : 0
    if (!edge) return
    const t = setTimeout(() => setClock(Date.now()), Math.min(edge - now + 500, 3600000))
    return () => clearTimeout(t)
  }, [gate, now])

  const skin = phase === 'live' && saved.met && saved.theme
  useEffect(() => { setDoom(skin); return () => setDoom(false) }, [setDoom, skin])
  useEffect(() => { muteSounds(!saved.sound) }, [saved.sound])

  const value = useMemo<Season>(() => ({
    phase, ready, throne, online, update, refresh, claim, takeover: skin,
    saved: keeper ? { ...saved, farewell: true } : saved,
    day: manilaDay(now),
  }), [phase, ready, saved, throne, online, update, refresh, claim, keeper, now, skin])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
