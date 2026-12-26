import { LinearGradient } from 'expo-linear-gradient'
import type { StyleProp, ViewStyle } from 'react-native'
import { radius } from '@/design/theme'
import { T } from '@/ui'
import { CrownIcon } from './icons/dormo-icons'

/** Pro's own colours: deep emerald and gold, the same in light, dark and the event. */
export const PRO = { deep: ['#12613F', '#06291B'] as const, edge: 'rgba(255,226,150,0.45)', gold: ['#FFE9A6', '#EDB740'] as const, text: '#FFEDB8', soft: '#CDE3D7', onGold: '#33230A' }

/** The crown in gold, wherever Pro is meant. */
export const GoldCrown = ({ size }: { size: number }) => <CrownIcon size={size} color="#EDB740" quiet="#FFE3A0" />

/** The Pro mark: a gold crown on emerald. `small` sits beside a row title. */
export function ProBadge({ small, style }: { small?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={PRO.deep} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} accessible accessibilityLabel="Pro"
      style={[{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: small ? 3 : 5, height: small ? 22 : 28, paddingLeft: small ? 7 : 9, paddingRight: small ? 8 : 11, borderRadius: radius.pill, borderWidth: 1, borderColor: PRO.edge }, style]}>
      <GoldCrown size={small ? 12 : 15} />
      <T color={PRO.text} maxFontSizeMultiplier={1.1} style={{ fontSize: small ? 11.5 : 13.5, lineHeight: small ? 15 : 18, fontWeight: '800', letterSpacing: 0.1 }}>Pro</T>
    </LinearGradient>
  )
}
