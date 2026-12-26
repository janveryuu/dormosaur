import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native'
import { elevation, useTheme, type Palette } from '@/design/theme'

const JADE = ['#27A269', '#12804A', '#0D6A3E'] as const
// A bright top edge, light pooling at the bottom, and a hairline rim: how light sits in green glass.
const SHINE = 'inset 0px 1.5px 1px rgba(255,255,255,0.55), inset 0px 12px 14px -8px rgba(255,255,255,0.28), inset 0px -12px 18px -8px rgba(118,255,188,0.55), inset 0px 0px 0px 1px rgba(170,255,214,0.16)'
const SHINE_SMALL = 'inset 0px 1px 1px rgba(255,255,255,0.5), inset 0px -6px 9px -5px rgba(118,255,188,0.55), inset 0px 0px 0px 1px rgba(170,255,214,0.14)'
const RIM = 'inset 0px 1.5px 1px rgba(255,255,255,0.95), inset 0px 14px 16px -12px rgba(255,255,255,0.8), inset 0px -10px 14px -10px rgba(255,255,255,0.9), inset 0px 0px 0px 0.75px rgba(255,255,255,0.7)'
const RIM_DARK = 'inset 0px 1px 1px rgba(255,255,255,0.32), inset 0px -8px 12px -9px rgba(255,255,255,0.22), inset 0px 0px 0px 0.75px rgba(255,255,255,0.12)'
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

/**
 * Live blur is off on Android: expo-blur turned the whole window black on Android 16 (emulator).
 * Glass there is a little fuller instead, so it reads over anything.
 */
const CAN_BLUR = Platform.OS !== 'android'

const Frost = ({ intensity, style }: { intensity: number; style: StyleProp<ViewStyle> }) => {
  const { dark } = useTheme()
  if (!CAN_BLUR) return null
  return <BlurView intensity={intensity} tint={dark ? 'dark' : 'light'} style={[style, { overflow: 'hidden' }]} />
}

/** See-through green glass for a button that floats over the page. */
export function ClearLiquid({ round = 999 }: { round?: number }) {
  const fill = { position: 'absolute', inset: 0, borderRadius: round } as const
  const k = CAN_BLUR ? 0 : 0.14
  return (
    <>
      <Frost intensity={28} style={fill} />
      <LinearGradient colors={[`rgba(60,201,135,${0.34 + k})`, `rgba(24,150,92,${0.42 + k})`, `rgba(16,128,76,${0.5 + k})`]} pointerEvents="none" style={fill} />
      <View pointerEvents="none" style={[fill, { boxShadow: SHINE_CLEAR }]} />
    </>
  )
}

/** Clear glass for a bar that floats over the page: a light film, a bright rim and light pooling along the bottom. */
export function ClearGlass({ round }: { round: number }) {
  const { dark } = useTheme()
  const fill = { position: 'absolute', inset: 0, borderRadius: round } as const
  const film = dark
    ? CAN_BLUR ? ['rgba(255,255,255,0.13)', 'rgba(20,24,22,0.36)', 'rgba(20,24,22,0.44)'] as const : ['rgba(44,49,46,0.82)', 'rgba(24,27,25,0.8)', 'rgba(24,27,25,0.84)'] as const
    : CAN_BLUR ? ['rgba(255,255,255,0.62)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0.46)'] as const : ['rgba(255,255,255,0.86)', 'rgba(250,252,251,0.76)', 'rgba(255,255,255,0.82)'] as const
  return (
    <>
      <Frost intensity={34} style={fill} />
      <LinearGradient colors={film} pointerEvents="none" style={fill} />
      <View pointerEvents="none" style={[fill, { boxShadow: dark ? RIM_DARK : RIM }]} />
    </>
  )
}

/** The drop of glass that sits under the chosen tab. */
export const lens = (dark: boolean): ViewStyle => dark
  ? { backgroundColor: 'rgba(255,255,255,0.14)', boxShadow: 'inset 0px 1px 1px rgba(255,255,255,0.35), inset 0px -6px 10px -6px rgba(255,255,255,0.2), 0px 3px 10px -3px rgba(0,0,0,0.5)' }
  : { backgroundColor: 'rgba(255,255,255,0.62)', boxShadow: 'inset 0px 1.5px 1px #FFFFFF, inset 0px -7px 10px -6px rgba(20,40,30,0.1), inset 0px 0px 0px 0.5px rgba(255,255,255,0.9), 0px 4px 12px -4px rgba(15,40,28,0.28)' }

/** The soft green light a large glass button throws on the page. */
export const glow = (c: Palette) => c.jewel === c.green ? elevation(c, 2) : { boxShadow: '0px 10px 22px -8px rgba(15,122,72,0.5)' }
