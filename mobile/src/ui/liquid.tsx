import { LinearGradient } from 'expo-linear-gradient'
import { View } from 'react-native'
import { elevation, useTheme, type Palette } from '@/design/theme'

const JADE = ['#27A269', '#12804A', '#0D6A3E'] as const
// A bright top edge, light pooling at the bottom, and a hairline rim: how light sits in green glass.
const SHINE = 'inset 0px 1.5px 1px rgba(255,255,255,0.55), inset 0px 12px 14px -8px rgba(255,255,255,0.28), inset 0px -12px 18px -8px rgba(118,255,188,0.55), inset 0px 0px 0px 1px rgba(170,255,214,0.16)'
const SHINE_SMALL = 'inset 0px 1px 1px rgba(255,255,255,0.5), inset 0px -6px 9px -5px rgba(118,255,188,0.55), inset 0px 0px 0px 1px rgba(170,255,214,0.14)'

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

/** The soft green light a large glass button throws on the page. */
export const glow = (c: Palette) => c.jewel === c.green ? elevation(c, 2) : { boxShadow: '0px 10px 22px -8px rgba(15,122,72,0.5)' }
