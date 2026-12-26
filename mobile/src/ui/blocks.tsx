import { router } from 'expo-router'
import { Check } from '@/ui/icons'
import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated'
import { layout, springSnappy } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { DAYS, type ClassEntry, type Deadline, type DeadlineType } from '@/lib/repo'
import { clockOf, formatRange, relativeDue } from '@/lib/time'
import { ExamGlyph, FlagGlyph, HomeworkGlyph, PinGlyph, ProjectGlyph, QuizGlyph, type DuoIcon } from './icons/dormo-icons'
import { Press, T, haptic } from './index'
import { DAY_NAMES } from './schedule-header'

/** Re-renders every `ms` so countdowns stay live. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), ms); return () => clearInterval(id) }, [ms])
  return now
}

export function ClassRow({ entry, live, past }: { entry: ClassEntry; live?: boolean; past?: boolean }) {
  const { subject } = useTheme()
  const tone = subject(entry.color)
  return (
    <Press onPress={() => router.push({ pathname: '/class', params: { id: entry.id } })} scale={0.98} accessibilityLabel={entry.subject}
      style={{ flexDirection: 'row', gap: 12, padding: 14, paddingLeft: 16, borderRadius: radius.md, backgroundColor: tone.bg, opacity: past ? 0.5 : 1 }}>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="headline" color={tone.ink} numberOfLines={1} style={{ flex: 1 }}>{entry.code || entry.subject}</T>
          {live && <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: tone.ink }}><T v="caption" color={tone.bg} style={{ fontWeight: '700' }}>Now</T></View>}
        </View>
        {entry.code ? <T v="footnote" color={tone.ink} numberOfLines={1} style={{ opacity: 0.85 }}>{entry.subject}</T> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>
          <T v="footnote" color={tone.ink} style={{ fontWeight: '600' }}>{formatRange(entry.start, entry.end)}</T>
          {entry.room ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><PinGlyph size={14} color={tone.ink} /><T v="footnote" color={tone.ink} numberOfLines={1}>{entry.room}</T></View> : null}
        </View>
      </View>
    </Press>
  )
}

export const TASK_TYPES: Record<DeadlineType, { label: string; Icon: DuoIcon }> = {
  assignment: { label: 'Assignment', Icon: HomeworkGlyph },
  exam: { label: 'Exam', Icon: ExamGlyph },
  quiz: { label: 'Quiz', Icon: QuizGlyph },
  project: { label: 'Project', Icon: ProjectGlyph },
  other: { label: 'Other', Icon: FlagGlyph },
}

/** One task in a list card. A tick shows for a moment before the row leaves, and tapping it again in that moment takes it back. */
export function TaskRow({ task, now, dated, last, onToggle }: { task: Deadline; now: Date; dated?: boolean; last?: boolean; onToggle: () => void | Promise<unknown> }) {
  const { c, subject } = useTheme()
  const tone = subject(task.color)
  const pop = useSharedValue(1)
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }))
  const [ticked, setTicked] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const checked = task.completed || ticked
  const due = new Date(task.due)
  const late = !task.completed && due < now
  const soon = (due.getTime() - now.getTime()) / 86400000 < 6
  const day = !late && !task.completed && soon ? due.toLocaleDateString(undefined, { weekday: 'short' }) : due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const kind = (TASK_TYPES[task.type] ?? TASK_TYPES.other).label
  const meta = [task.code, task.type === 'other' ? '' : kind].filter(Boolean).join(' · ')

  function tick() {
    if (task.completed) { onToggle(); return }
    if (timer.current) { clearTimeout(timer.current); timer.current = null; setTicked(false); return }
    pop.set(withSequence(withSpring(1.25, springSnappy), withSpring(1, springSnappy)))
    haptic.success()
    setTicked(true)
    timer.current = setTimeout(async () => { timer.current = null; await onToggle(); setTicked(false) }, 600)
  }

  return (
    <Animated.View layout={layout} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8 }}>
      <Press onPress={tick} haptics={false} scale={0.85} accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={`${checked ? 'Undo' : 'Finish'} ${task.title}`}
        style={{ width: 48, height: 56, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ width: 26, height: 26, borderRadius: 13, borderWidth: 2.5, borderColor: checked ? c.green : tone.bar, backgroundColor: checked ? c.jewel : 'transparent', alignItems: 'center', justifyContent: 'center' }, popStyle]}>
          {checked && <Check size={15} color={c.onGreen} strokeWidth={3.6} />}
        </Animated.View>
      </Press>
      <Press onPress={() => router.push({ pathname: '/task', params: { id: task.id } })} scale={0.98} accessibilityLabel={`${task.title}, ${meta ? `${meta}, ` : ''}${late ? 'was due' : 'due'} ${relativeDue(task.due, now) === 'Overdue' ? day : relativeDue(task.due, now)}, ${clockOf(task.due)}. Edit`}
        style={{ flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, marginLeft: 6, paddingVertical: 13, paddingRight: 18, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="headline" numberOfLines={2} color={checked ? c.ink2 : c.ink} style={checked && { textDecorationLine: 'line-through' }}>{task.title}</T>
          {meta ? <T v="subhead" color={c.ink2} numberOfLines={1}>{meta}</T> : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          {dated && <T v="subhead" color={late ? c.danger : c.ink} style={{ fontWeight: '600' }}>{day}</T>}
          <T v="subhead" color={dated ? c.ink2 : c.ink} style={{ fontVariant: ['tabular-nums'], fontWeight: dated ? '400' : '600' }}>{clockOf(task.due)}</T>
        </View>
      </Press>
    </Animated.View>
  )
}

/** Monday to Sunday as seven letters, lit on the days a class meets. */
export function DayDots({ days, tone }: { days: string[]; tone: { bg: string; ink: string } }) {
  const { c, doom } = useTheme()
  return (
    <View accessible accessibilityLabel={days.map(d => DAY_NAMES[d]).join(', ')} style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
      {DAYS.map(d => {
        const has = days.includes(d)
        return (
          <View key={d} style={{ width: 23, height: 23, borderRadius: doom ? 4 : 12, alignItems: 'center', justifyContent: 'center', backgroundColor: has ? tone.bg : 'transparent' }}>
            <T color={has ? tone.ink : c.ink3} maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 16, fontWeight: has ? '800' : '500' }}>{d[0]}</T>
          </View>
        )
      })}
    </View>
  )
}
