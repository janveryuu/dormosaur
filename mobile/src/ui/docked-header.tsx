import type { ReactNode } from 'react'
import { Platform, TextInput, View } from 'react-native'
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { inAllo } from '@/design/font'
import { radius, type, useTheme } from '@/design/theme'
import { X } from './icons'
import { SearchGlyph, type DuoIcon } from './icons/dormo-icons'
import { Press, T } from './index'

/** How much of the title scrolls away before the controls stop under the status bar. */
export const SHUT = 106

type Props = {
  title: string
  eyebrow: string
  line: string
  scroll: SharedValue<number>
  onHeight: (h: number) => void
  children?: ReactNode
}

/** A large title that slides away as the page scrolls, leaving its controls docked under the clock. */
export function DockedHeader({ title, eyebrow, line, scroll, onHeight, children }: Props) {
  const { c, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const sheet = useSheet()
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.min(SHUT, scroll.get()) }] }))
  const words = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [SHUT * 0.35, SHUT * 0.85], [1, 0], 'clamp') }))
  return (
    <>
      <Animated.View pointerEvents="box-none" onLayout={e => onHeight(e.nativeEvent.layout.height)} style={[{ position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: sheet }, slide]}>
        <Animated.View pointerEvents="none" style={[{ height: insets.top + SHUT, justifyContent: 'flex-end', paddingHorizontal: 20, paddingBottom: 14 }, words]}>
          <T v="subhead" color={doom ? c.green : c.ink2} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontWeight: '600' }}>{eyebrow}</T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
            <T v="largeTitle" accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ flex: 1 }}>{title}</T>
            <T v="subhead" color={c.ink2} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontWeight: '500', flexShrink: 1 }}>{line}</T>
          </View>
        </Animated.View>
        <View pointerEvents="box-none">{children}</View>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top, backgroundColor: sheet }} />
    </>
  )
}

/** The surface the page is printed on. */
export function useSheet() {
  const { c, dark } = useTheme()
  return dark ? c.grouped : c.card
}

export function RoundButton({ icon: Icon, label, count, onPress }: { icon: DuoIcon; label: string; count?: number; onPress: () => void }) {
  const { c, doom } = useTheme()
  const sheet = useSheet()
  return (
    <Press onPress={onPress} accessibilityLabel={label} scale={0.9} style={{ width: 44, height: 44, borderRadius: doom ? 4 : 22, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={23} color={c.icon2} />
      {!!count && (
        <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: c.jewel, borderWidth: 2, borderColor: sheet, alignItems: 'center', justifyContent: 'center' }}>
          <T color={c.onGreen} maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 14, fontWeight: '800' }}>{count}</T>
        </View>
      )}
    </Press>
  )
}

/** Takes over the control row while searching. */
export function DockSearch({ q, onChange, onClose, placeholder, label }: { q: string; onChange: (s: string) => void; onClose: () => void; placeholder: string; label: string }) {
  const { c } = useTheme()
  return (
    <>
      <View style={{ flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.pill, backgroundColor: c.fill, paddingLeft: 14, paddingRight: 8 }}>
        <SearchGlyph size={20} color={c.icon2} />
        <TextInput autoFocus value={q} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={label} placeholderTextColor={c.ink2} selectionColor={c.green} returnKeyType="search" autoCorrect={false}
          style={inAllo([type.callout, { flex: 1, color: c.ink, height: '100%', paddingVertical: 0 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)])} />
        {!!q && <Press onPress={() => onChange('')} hitSlop={10} accessibilityLabel="Clear search" style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={c.ink2} strokeWidth={2.6} /></Press>}
      </View>
      <Press onPress={onClose} hitSlop={8} accessibilityLabel="Close search" style={{ height: 44, justifyContent: 'center' }}><T v="callout" color={c.green} style={{ fontWeight: '600' }}>Cancel</T></Press>
    </>
  )
}
