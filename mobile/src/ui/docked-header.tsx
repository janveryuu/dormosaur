import type { ReactNode } from 'react'
import { Platform, TextInput, View } from 'react-native'
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, type, useTheme } from '@/design/theme'
import { CELL_FAR, PeekingDormo } from './campus'
import { X } from './icons'
import { SearchGlyph, type TabIcon } from './icons/dormo-icons'
import { LargeTitle, Press, T } from './index'

/** How much of the banner scrolls away before the sheet stops under the status bar. */
export const SHUT = 128
const CORNER = 28
/** The official art is 128 pixels square; he shows from his cap down to his badge. */
const DORMO = 128 * CELL_FAR
const DORMO_SHOWS = 118

type Props = {
  title: string
  eyebrow: string
  line: string
  /** Fills the banner behind the title. */
  scene: ReactNode
  ink: string
  soft: string
  art: number
  artLabel: string
  scroll: SharedValue<number>
  hiding?: boolean
  onHeight: (h: number) => void
  children?: ReactNode
}

/** A short banner that slides away as the page scrolls, on top of a sheet whose controls dock under the clock. */
export function DockedHeader({ title, eyebrow, line, scene, ink, soft, art, artLabel, scroll, hiding = false, onHeight, children }: Props) {
  const { doom } = useTheme()
  const insets = useSafeAreaInsets()
  const sheet = useSheet()
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.min(SHUT, scroll.get()) }] }))
  // Once it is docked under the clock, the sheet's round corners square off so no sky shows through them.
  const docked = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [SHUT - 20, SHUT], [0, 1], 'clamp') }))
  return (
    <Animated.View pointerEvents="box-none" onLayout={e => onHeight(e.nativeEvent.layout.height)} style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, slide]}>
      {doom ? (
        <View pointerEvents="none" style={{ height: insets.top + SHUT, justifyContent: 'flex-end', paddingBottom: 6, backgroundColor: sheet }}>
          <LargeTitle title={title} eyebrow={eyebrow} />
        </View>
      ) : (
        <View pointerEvents="box-none" style={{ height: insets.top + SHUT + CORNER }}>
          {scene}
          <View pointerEvents="none" style={{ paddingTop: insets.top + 14, paddingLeft: 20, paddingRight: DORMO }}>
            <T v="subhead" color={soft} numberOfLines={1} style={{ fontWeight: '600' }}>{eyebrow}</T>
            <T v="largeTitle" color={ink} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.1} style={{ marginTop: 1 }}>{title}</T>
            <T v="subhead" color={soft} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginTop: 3, fontWeight: '600' }}>{line}</T>
          </View>
          <View pointerEvents="box-none" style={{ position: 'absolute', right: 14, bottom: CORNER - 4, width: DORMO, height: insets.top + SHUT + 4, overflow: 'hidden' }}>
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, bottom: DORMO_SHOWS + 4 - DORMO }}>
              <PeekingDormo hiding={hiding} width={DORMO} height={DORMO} art={art} label={artLabel} />
            </View>
          </View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: CORNER, backgroundColor: sheet }, docked]} />
        </View>
      )}
      <View pointerEvents="box-none" style={{ backgroundColor: sheet, marginTop: doom ? 0 : -CORNER, borderTopLeftRadius: doom ? 0 : CORNER, borderTopRightRadius: doom ? 0 : CORNER, paddingTop: doom ? 6 : 16, minHeight: CORNER }}>
        {children}
      </View>
    </Animated.View>
  )
}

/** The surface the page is printed on. */
export function useSheet() {
  const { c, dark } = useTheme()
  return dark ? c.grouped : c.card
}

export function RoundButton({ icon: Icon, label, count, onPress }: { icon: TabIcon; label: string; count?: number; onPress: () => void }) {
  const { c, doom } = useTheme()
  const sheet = useSheet()
  return (
    <Press onPress={onPress} accessibilityLabel={label} scale={0.9} style={{ width: 44, height: 44, borderRadius: doom ? 4 : 22, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={23} color={c.ink2} />
      {!!count && (
        <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: c.green, borderWidth: 2, borderColor: sheet, alignItems: 'center', justifyContent: 'center' }}>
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
        <SearchGlyph size={20} color={c.ink2} />
        <TextInput autoFocus value={q} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={label} placeholderTextColor={c.ink2} selectionColor={c.green} returnKeyType="search" autoCorrect={false}
          style={[type.callout, { flex: 1, color: c.ink, height: '100%', paddingVertical: 0 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
        {!!q && <Press onPress={() => onChange('')} hitSlop={10} accessibilityLabel="Clear search" style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={c.ink2} strokeWidth={2.6} /></Press>}
      </View>
      <Press onPress={onClose} hitSlop={8} accessibilityLabel="Close search" style={{ height: 44, justifyContent: 'center' }}><T v="callout" color={c.green} style={{ fontWeight: '600' }}>Cancel</T></Press>
    </>
  )
}
