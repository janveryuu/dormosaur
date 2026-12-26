import type { ReactNode } from 'react'
import { View } from 'react-native'
import { elevation, radius, useTheme } from '@/design/theme'
import { YEARS } from '@/lib/schools'
import { Check, ChevronRight } from './icons'
import { CommuteIcon, DormIcon, SchoolIcon } from './icons/dormo-icons'
import { Chip, Press, T, haptic } from './index'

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
        {on && <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}><Check size={14} color={c.onGreen} strokeWidth={3.5} /></View>}
      </View>
      <View style={{ gap: 1 }}>
        <T v="headline">{title}</T>
        {sub ? <T v="footnote" color={c.ink2}>{sub}</T> : null}
      </View>
    </Press>
  )
}

export function SchoolField({ school, onPress }: { school: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <View style={{ gap: 6 }}>
      <Label>School</Label>
      <Press onPress={onPress} scale={0.98} accessibilityLabel={school ? `School: ${school}. Tap to change` : 'Choose your school'}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: c.fill }}>
        <SchoolIcon size={36} />
        <T v="body" color={school ? c.ink : c.ink2} numberOfLines={2} style={{ flex: 1, fontWeight: school ? '600' : '400' }}>{school || 'Choose your school'}</T>
        <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />
      </Press>
    </View>
  )
}

export function YearField({ year, onChange }: { year: string; onChange: (y: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>Year level</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {YEARS.map(y => <Chip key={y} label={y} on={year === y} onPress={() => onChange(year === y ? '' : y)} />)}
      </View>
    </View>
  )
}

export function StayField({ dorm, onChange }: { dorm: boolean; onChange: (dorm: boolean) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>Where do you stay?</Label>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 12 }}>
        <Choice icon={<DormIcon size={42} />} title="Dorm life" sub="I live in a dorm" on={dorm} onPress={() => onChange(true)} />
        <Choice icon={<CommuteIcon size={42} />} title="Commuter" sub="I travel to school" on={!dorm} onPress={() => onChange(false)} />
      </View>
    </View>
  )
}
