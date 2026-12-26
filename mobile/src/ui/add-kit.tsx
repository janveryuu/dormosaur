import type { ReactNode } from 'react'
import { View } from 'react-native'
import { elevation, radius, useTheme } from '@/design/theme'
import { CameraIcon } from './icons/dormo-icons'
import { Press, T } from './index'

/** The quickest way in: one photo of the schedule. */
export function ScanCard({ onPress }: { onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} scale={0.97} accessibilityLabel="Scan your schedule. A photo or screenshot is enough"
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 116, paddingLeft: 20, paddingRight: 18, paddingVertical: 18, borderRadius: radius.xl, backgroundColor: c.green }, elevation(c, 2)]}>
      <View style={{ flex: 1, gap: 3 }}>
        <T v="title2" color={c.onGreen}>Scan your schedule</T>
        <T v="subhead" color={c.onGreen} style={{ fontWeight: '500' }}>A photo or screenshot is enough.</T>
      </View>
      <View style={{ width: 72, height: 72, borderRadius: radius.lg, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><CameraIcon size={48} /></View>
    </Press>
  )
}

export function Tile({ icon, title, onPress }: { icon: ReactNode; title: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} accessibilityLabel={title} scale={0.95}
      style={[{ flex: 1, minHeight: 104, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 6, paddingVertical: 14, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
      {icon}
      <T v="subhead" center maxFontSizeMultiplier={1.25} style={{ fontWeight: '600' }}>{title}</T>
    </Press>
  )
}
