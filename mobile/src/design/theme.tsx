import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Platform, useColorScheme } from 'react-native'

/**
 * Dormosaur design tokens.
 * Light = premium white + emerald. Dark = true black + luminous green.
 */
const light = {
  scheme: 'light' as 'light' | 'dark',
  bg: '#FFFFFF',
  grouped: '#F3FAF5',
  card: '#FFFFFF',
  elevated: '#FFFFFF',
  fill: '#EAF4EE',
  fillStrong: '#DCEBE2',
  line: 'rgba(15,61,42,0.08)',
  ink: '#0F2A1C',
  ink2: '#4A5F53',
  ink3: '#86998D',
  /** Icons are graphite, never green. Green is for things you press. */
  icon: '#1C2320',
  icon2: '#6D7370',
  green: '#1F8F57',
  /** Anything green you can press. Drawn as liquid glass, see ui/liquid. */
  jewel: '#16824D',
  greenBright: '#2FAE6B',
  mint: '#A9E4C0',
  greenSoft: '#E4F6EB',
  greenInk: '#0F3D2A',
  onGreen: '#FFFFFF',
  danger: '#E5484D',
  dangerSoft: '#FDECEC',
  warn: '#E8A317',
  warnSoft: '#FDF4E1',
  glass: 'rgba(255,255,255,0.72)',
  glassBorder: 'rgba(255,255,255,0.9)',
  shadow: '#0F3D2A',
}

const dark: typeof light = {
  scheme: 'dark',
  bg: '#000000',
  grouped: '#000000',
  card: '#111312',
  elevated: '#1A1D1B',
  fill: '#1C201E',
  fillStrong: '#272C29',
  line: 'rgba(255,255,255,0.08)',
  ink: '#F4F7F5',
  ink2: '#A6B1AA',
  ink3: '#6A746E',
  icon: '#F1F4F2',
  icon2: '#9DA3A0',
  green: '#3DD68C',
  jewel: '#12804B',
  greenBright: '#5BE3A1',
  mint: '#7DF0B5',
  greenSoft: 'rgba(61,214,140,0.14)',
  greenInk: '#7DF0B5',
  onGreen: '#FFFFFF',
  danger: '#FF6369',
  dangerSoft: 'rgba(255,99,105,0.14)',
  warn: '#FFC53D',
  warnSoft: 'rgba(255,197,61,0.14)',
  glass: 'rgba(22,24,23,0.72)',
  glassBorder: 'rgba(255,255,255,0.08)',
  shadow: '#000000',
}

/** DOOMOSAUR event skin: worn steel on castle stone, old gold for anything you can press. */
const doom: typeof light = {
  scheme: 'dark',
  bg: '#151C19',
  grouped: '#151C19',
  card: '#2B3632',
  elevated: '#34413C',
  fill: '#222C28',
  fillStrong: '#3A4742',
  line: 'rgba(243,239,223,0.12)',
  ink: '#F3EFDF',
  ink2: '#C3CEC7',
  ink3: '#9DABA3',
  icon: '#DDAF45',
  icon2: '#C3CEC7',
  green: '#DDAF45',
  jewel: '#DDAF45',
  greenBright: '#FBE08A',
  mint: '#FBE08A',
  greenSoft: 'rgba(221,175,69,0.16)',
  greenInk: '#FBE08A',
  onGreen: '#1E1503',
  danger: '#FF8279',
  dangerSoft: 'rgba(255,130,121,0.16)',
  warn: '#FFC53D',
  warnSoft: 'rgba(255,197,61,0.14)',
  glass: '#434F4C',
  glassBorder: '#050C09',
  shadow: '#000000',
}

export type Palette = typeof light

/** Subject tones (1–5): soft fill, accent bar, readable ink. */
// Soft, low-chroma pastels: bg = card wash, bar = accent/border, ink = text on bg (AA on bg).
const subjectsLight = {
  1: { name: 'Sky', bg: '#E9F0FB', bar: '#7FA4E0', ink: '#1E3A66' },
  2: { name: 'Sage', bg: '#E6F1EA', bar: '#7DB496', ink: '#1C4A33' },
  3: { name: 'Rose', bg: '#FAEBEF', bar: '#DE97AB', ink: '#702A40' },
  4: { name: 'Apricot', bg: '#FBEFE4', bar: '#E5AE80', ink: '#6B3D12' },
  5: { name: 'Lavender', bg: '#EFECFA', bar: '#A897DE', ink: '#3F2F78' },
}
const subjectsDark: typeof subjectsLight = {
  1: { name: 'Sky', bg: 'rgba(127,164,224,0.16)', bar: '#8FB2EA', ink: '#D3E1F7' },
  2: { name: 'Sage', bg: 'rgba(125,180,150,0.16)', bar: '#8DC4A5', ink: '#D2EBDD' },
  3: { name: 'Rose', bg: 'rgba(222,151,171,0.16)', bar: '#E8A6B8', ink: '#F5D8E0' },
  4: { name: 'Apricot', bg: 'rgba(229,174,128,0.16)', bar: '#EDBB91', ink: '#F6E0CC' },
  5: { name: 'Lavender', bg: 'rgba(168,151,222,0.18)', bar: '#B6A7E6', ink: '#E2DBF7' },
}
const subjectsDoom: typeof subjectsLight = {
  1: { name: 'Sky', bg: '#2A3A4A', bar: '#8FB2EA', ink: '#E3ECF8' },
  2: { name: 'Sage', bg: '#2B4036', bar: '#8DC4A5', ink: '#E0F0E6' },
  3: { name: 'Rose', bg: '#432F36', bar: '#E8A6B8', ink: '#F9E6EB' },
  4: { name: 'Apricot', bg: '#443628', bar: '#EDBB91', ink: '#F9EBDD' },
  5: { name: 'Lavender', bg: '#37334A', bar: '#B6A7E6', ink: '#EBE6FA' },
}
export type SubjectTone = (typeof subjectsLight)[1]

/** Subject tone for a surface whose lightness is fixed (e.g. a wallpaper), independent of app appearance. */
export function subjectOn(surfaceDark: boolean, n: number): SubjectTone {
  const set = surfaceDark ? subjectsDark : subjectsLight
  return set[(([1, 2, 3, 4, 5].includes(n) ? n : 1)) as 1]
}

// While the event skin is on, every rounded card in the app becomes a hammered plate. Styles read these
// during render, and switching the skin re-renders everything under ThemeProvider.
let plated = false
const soft = { xs: 8, sm: 12, md: 16, lg: 22, xl: 28, pill: 999 }
const forged: typeof soft = { xs: 2, sm: 3, md: 4, lg: 4, xl: 6, pill: 4 }
export const radius: typeof soft = Object.defineProperties({} as typeof soft, Object.fromEntries(
  (Object.keys(soft) as (keyof typeof soft)[]).map(k => [k, { enumerable: true, get: () => (plated ? forged : soft)[k] }]),
))
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, page: 20 }

/** iOS-like type scale, set in Allo. Its letters already sit close, so titles are tightened only a little. */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '800' as const, letterSpacing: -0.5 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '800' as const, letterSpacing: -0.4 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.25 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '700' as const, letterSpacing: -0.2 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.1 },
  body: { fontSize: 17, lineHeight: 23, fontWeight: '400' as const, letterSpacing: -0.05 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' as const, letterSpacing: 0 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' as const, letterSpacing: 0 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const, letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const, letterSpacing: 0 },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '700' as const, letterSpacing: 0.6 },
  numeric: { fontSize: 44, lineHeight: 48, fontWeight: '800' as const, letterSpacing: -1, fontVariant: ['tabular-nums'] as ('tabular-nums')[] },
}
export type TypeName = keyof typeof type

export type ThemePref = 'system' | 'light' | 'dark'
type ThemeCtx = { c: Palette; subject: (n: number) => SubjectTone; dark: boolean; pref: ThemePref; setPref: (p: ThemePref) => void; doom: boolean; setDoom: (on: boolean) => void }

const Ctx = createContext<ThemeCtx | null>(null)
const KEY = 'dormosaur.theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme()
  const [pref, setPrefState] = useState<ThemePref>('system')
  const [doomed, setDoomed] = useState(false)
  const setDoom = useCallback((on: boolean) => { plated = on; setDoomed(on) }, [])

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => { if (v === 'light' || v === 'dark' || v === 'system') setPrefState(v) }).catch(() => {})
  }, [])

  const isDark = doomed || (pref === 'system' ? system === 'dark' : pref === 'dark')
  useEffect(() => {
    if (Platform.OS !== 'web') return
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
    document.documentElement.style.setProperty('--ink', (doomed ? doom : isDark ? dark : light).ink)
  }, [isDark, doomed])

  const value = useMemo<ThemeCtx>(() => {
    const subjects = doomed ? subjectsDoom : isDark ? subjectsDark : subjectsLight
    return {
      c: doomed ? doom : isDark ? dark : light,
      doom: doomed,
      setDoom,
      dark: isDark,
      subject: n => subjects[(([1, 2, 3, 4, 5].includes(n) ? n : 1)) as 1],
      pref,
      setPref: p => { setPrefState(p); AsyncStorage.setItem(KEY, p).catch(() => {}) },
    }
  }, [pref, isDark, doomed, setDoom])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTheme() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useTheme must be inside ThemeProvider')
  return ctx
}

/** Soft, wide, low-opacity shadow, iOS style. */
export function elevation(c: Palette, level: 1 | 2 | 3 = 1) {
  if (c === doom) return { borderWidth: 2, borderTopColor: '#55645F', borderLeftColor: '#46544F', borderRightColor: '#1B2320', borderBottomColor: '#0B110E' }
  if (c.scheme === 'dark') return {}
  const o = [0, 0.05, 0.08, 0.12][level]
  const r = [0, 12, 20, 32][level]
  return Platform.select({
    ios: { shadowColor: c.shadow, shadowOpacity: o, shadowRadius: r, shadowOffset: { width: 0, height: level * 4 } },
    android: { elevation: level * 2, shadowColor: c.shadow },
    default: { boxShadow: `0 ${level * 4}px ${r}px rgba(11,42,26,${o})` },
  }) as object
}
