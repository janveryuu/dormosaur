import type { ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { DAYS } from '@/lib/repo'
import { CELL_FAR, CampusScene, PeekingDormo, useSkyInk } from './campus'
import type { TabIcon } from './icons/dormo-icons'
import { LargeTitle, Press, T, haptic } from './index'

/** How much of the banner scrolls away before the sheet stops under the status bar. */
export const SHUT = 128
const CORNER = 28
/** The official art is 128 pixels square; he shows from his cap down to his badge. */
const DORMO = 128 * CELL_FAR
const DORMO_SHOWS = 118

export const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }

type Props = { now: Date; week: string; line: string; scroll: SharedValue<number>; hiding: boolean; onHeight: (h: number) => void; children: ReactNode }

/** The campus slides away as the timetable scrolls; the controls and the days stay in reach. */
export function ScheduleHeader({ now, week, line, scroll, hiding, onHeight, children }: Props) {
  const { doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { ink, soft } = useSkyInk(now)
  const sheet = useSheet()
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.min(SHUT, scroll.get()) }] }))
  // Once it is docked under the clock, the sheet's round corners square off so no sky shows through them.
  const docked = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [SHUT - 20, SHUT], [0, 1], 'clamp') }))
  return (
    <Animated.View pointerEvents="box-none" onLayout={e => onHeight(e.nativeEvent.layout.height)} style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, slide]}>
      {doom ? (
        <View pointerEvents="none" style={{ height: insets.top + SHUT, justifyContent: 'flex-end', paddingBottom: 6, backgroundColor: sheet }}>
          <LargeTitle title="Schedule" eyebrow={week} />
        </View>
      ) : (
        <View pointerEvents="box-none" style={{ height: insets.top + SHUT + CORNER }}>
          <CampusScene now={now} scroll={scroll} far />
          <View pointerEvents="none" style={{ paddingTop: insets.top + 14, paddingLeft: 20, paddingRight: DORMO }}>
            <T v="subhead" color={soft} numberOfLines={1} style={{ fontWeight: '600' }}>{week}</T>
            <T v="largeTitle" color={ink} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.1} style={{ marginTop: 1 }}>Schedule</T>
            <T v="subhead" color={soft} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginTop: 3, fontWeight: '600' }}>{line}</T>
          </View>
          <View pointerEvents="box-none" style={{ position: 'absolute', right: 14, bottom: CORNER - 4, width: DORMO, height: insets.top + SHUT + 4, overflow: 'hidden' }}>
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, bottom: DORMO_SHOWS + 4 - DORMO }}>
              <PeekingDormo hiding={hiding} width={DORMO} height={DORMO} art={require('@/assets/images/student-dormosaur.webp')} label="Dormo, holding up your class calendar. Tap to make him duck." />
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

/** The surface the timetable is printed on. */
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

export type StripDay = { day: string; date: Date; colors: number[] }

/** The week along the top. It lines up with the grid's columns in Week, and picks the day in Day. */
export function DayStrip({ days, today, selected, gutter = 0, column, onPick }: { days: StripDay[]; today: string; selected?: string; gutter?: number; column: number; onPick: (d: string) => void }) {
  const { c, subject } = useTheme()
  return (
    <View pointerEvents="box-none" style={{ flexDirection: 'row', paddingLeft: gutter, paddingTop: 12, paddingBottom: 10 }}>
      {days.map(({ day, date, colors }) => {
        const now = day === today
        const on = selected === day
        const n = colors.length
        return (
          <Press key={day} onPress={() => { haptic.select(); onPick(day) }} scale={0.9} haptics={false} accessibilityState={{ selected: on }}
            accessibilityLabel={`${DAY_NAMES[day]} ${date.getDate()}${now ? ', today' : ''}, ${n ? `${n} ${n === 1 ? 'class' : 'classes'}` : 'no classes'}`}
            style={{ width: column, minHeight: 58, alignItems: 'center', gap: 4 }}>
            <T v="caption" color={now ? c.green : c.ink2} maxFontSizeMultiplier={1.15} style={{ fontWeight: '600' }}>{day}</T>
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on || (now && !selected) ? c.green : now ? c.greenSoft : 'transparent' }}>
              <T v="headline" color={on || (now && !selected) ? c.onGreen : now ? c.green : c.ink} maxFontSizeMultiplier={1.15} style={{ fontVariant: ['tabular-nums'] }}>{date.getDate()}</T>
            </View>
            {selected !== undefined && (
              <View style={{ flexDirection: 'row', gap: 2, height: 4 }}>
                {colors.slice(0, 4).map((color, i) => <View key={i} style={{ width: 8, height: 4, borderRadius: 2, backgroundColor: subject(color).bar }} />)}
              </View>
            )}
          </Press>
        )
      })}
    </View>
  )
}

/** Monday to Sunday of the week `now` is in. */
export function weekDates(now: Date) {
  return DAYS.map((day, i) => {
    const date = new Date(now)
    date.setDate(now.getDate() - ((now.getDay() + 6) % 7) + i)
    return { day, date }
  })
}
