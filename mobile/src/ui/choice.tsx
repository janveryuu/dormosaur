import type { ReactNode } from 'react'
import { View } from 'react-native'
import { elevation, radius, useTheme } from '@/design/theme'
import { Check } from './icons'
import { Press, T, haptic } from './index'

/** The small heading over a control, matching the one on a text field. */
export function Label({ children }: { children: string }) {
  const { c } = useTheme()
  return <T v="footnote" color={c.ink2} style={{ fontWeight: '600', marginLeft: 4 }}>{children}</T>
}

/** One of a few picture choices, side by side. */
export function Choice({ icon, title, sub, on, onPress }: { icon: ReactNode; title: string; sub?: string; on: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={() => { haptic.select(); onPress() }} haptics={false} scale={0.96} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={sub ? `${title}. ${sub}` : title}
      style={[{ flex: 1, padding: 16, gap: 12, borderRadius: radius.lg, backgroundColor: on ? c.greenSoft : c.card, borderWidth: 2, borderColor: on ? c.green : c.scheme === 'dark' ? c.line : 'transparent' }, !on && elevation(c, 1)]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {icon}
        {on && <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.jewel, alignItems: 'center', justifyContent: 'center' }}><Check size={14} color={c.onGreen} strokeWidth={3.5} /></View>}
      </View>
      <View style={{ gap: 1 }}>
        <T v="headline">{title}</T>
        {sub ? <T v="footnote" color={c.ink2}>{sub}</T> : null}
      </View>
    </Press>
  )
}
