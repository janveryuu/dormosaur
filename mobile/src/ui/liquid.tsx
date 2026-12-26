import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { Platform, View } from 'react-native'
import { elevation, useTheme, type Palette } from '@/design/theme'

const JADE = ['#27A269', '#12804A', '#0D6A3E'] as const
// A bright top edge, light pooling at the bottom, and a hairline rim: how light sits in green glass.
const SHINE = 'inset 0px 1.5px 1px rgba(255,255,255,0.55), inset 0px 12px 14px -8px rgba(255,255,255,0.28), inset 0px -12px 18px -8px rgba(118,255,188,0.55), inset 0px 0px 0px 1px rgba(170,255,214,0.16)'
const SHINE_SMALL = 'inset 0px 1px 1px rgba(255,255,255,0.5), inset 0px -6px 9px -5px rgba(118,255,188,0.55), inset 0px 0px 0px 1px rgba(170,255,214,0.14)'
const SHINE_CLEAR = 'inset 0px 1.5px 1px rgba(255,255,255,0.85), inset 0px 10px 12px -8px rgba(255,255,255,0.55), inset 0px -8px 14px -6px rgba(160,255,210,0.6), inset 0px 0px 0px 1px rgba(255,255,255,0.35)'

/** Liquid glass green. Put it first inside a pressable whose background is `c.jewel`. The event keeps its flat gold. */
export function Liquid({ round = 999, small }: { round?: number; small?: boolean }) {
  const { doom } = useTheme()
  if (doom) return null
  return (
    <>
      <LinearGradient colors={JADE} locations={[0, 0.5, 1]} pointerEvents="none" style={{ position: 'absolute', inset: 0, borderRadius: round }} />
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, borderRadius: round, boxShadow: small ? SHINE_SMALL : SHINE }} />
    </>
  )
}

/** See-through green glass for a button that floats over the page. Phones without a live blur get a little more colour. */
export function ClearLiquid({ round = 999 }: { round?: number }) {
  const { dark } = useTheme()
  const fill = { position: 'absolute', inset: 0, borderRadius: round } as const
  const k = Platform.OS === 'android' ? 0.12 : 0
  return (
    <>
      {Platform.OS !== 'android' && <BlurView intensity={28} tint={dark ? 'dark' : 'light'} style={[fill, { overflow: 'hidden' }]} />}
      <LinearGradient colors={[`rgba(60,201,135,${0.34 + k})`, `rgba(24,150,92,${0.42 + k})`, `rgba(16,128,76,${0.5 + k})`]} pointerEvents="none" style={fill} />
      <View pointerEvents="none" style={[fill, { boxShadow: SHINE_CLEAR }]} />
    </>
  )
}

/** The soft green light a large glass button throws on the page. */
export const glow = (c: Palette) => c.jewel === c.green ? elevation(c, 2) : { boxShadow: '0px 10px 22px -8px rgba(15,122,72,0.5)' }
