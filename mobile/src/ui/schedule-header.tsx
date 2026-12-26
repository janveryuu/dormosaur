import { View } from 'react-native'
import { useTheme } from '@/design/theme'
import { DAYS } from '@/lib/repo'
import { Press, T, haptic } from './index'
import { Liquid } from '@/ui/liquid'

export const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }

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
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on || (now && !selected) ? c.jewel : now ? c.greenSoft : 'transparent' }}>
              {(on || (now && !selected)) && <Liquid small />}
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
