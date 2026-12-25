import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { dateKey } from '@/lib/live'
import type { Deadline } from '@/lib/repo'
import { clockOf, relativeDue, splitDuration } from '@/lib/time'
import { useApp } from '@/state/app'
import { Button, Empty, NavHeader, Press, T, haptic } from '@/ui'
import { TASK_TYPES, TaskRow, useNow } from '@/ui/blocks'
import { ChevronDown, ChevronRight } from '@/ui/icons'
import { PlusIcon, ScanIcon } from '@/ui/icons/dormo-icons'

const GROUPS = ['Overdue', 'Today', 'Tomorrow', 'Next 7 days', 'Later'] as const

function groupOf(d: Deadline, now: Date): (typeof GROUPS)[number] {
  const due = new Date(d.due)
  if (due < now) return 'Overdue'
  const days = Math.round((new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000)
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days < 7 ? 'Next 7 days' : 'Later'
}

export default function Tasks() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const now = useNow()
  const { deadlines, saveDeadline } = useApp()
  const [picked, setPicked] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)

  const byDue = (a: Deadline, b: Deadline) => Date.parse(a.due) - Date.parse(b.due)
  const open = deadlines.filter(d => !d.completed).sort(byDue)
  const done = deadlines.filter(d => d.completed).sort((a, b) => byDue(b, a))
  const next = open.find(d => new Date(d.due) >= now) ?? open[open.length - 1]
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const key = dateKey(date)
    return { key, date, tasks: open.filter(d => dateKey(new Date(d.due)) === key) }
  })
  const day = week.find(d => d.key === picked)
  const groups = day
    ? [{ name: day.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }), items: day.tasks, dated: false }]
    : GROUPS.map(name => ({ name: name as string, items: open.filter(d => groupOf(d, now) === name), dated: name !== 'Today' && name !== 'Tomorrow' })).filter(g => g.items.length)
  const toggle = (d: Deadline) => saveDeadline({ ...d, completed: !d.completed })

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Tasks" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 28, paddingBottom: insets.bottom + 124 }}>
        {next ? (
          <Animated.View entering={rise(0)} style={[{ borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 2)]}>
            <DueNext task={next} now={now} />
            <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 12 }}>
              {week.map((d, i) => <DayCell key={d.key} date={d.date} tasks={d.tasks} today={i === 0} on={picked === d.key} onPress={() => { haptic.select(); setPicked(picked === d.key ? null : d.key) }} />)}
            </View>
          </Animated.View>
        ) : (
          <Empty image={require('@/assets/mascots/dormosaur-you-got-this.webp')} title="All clear" body={done.length ? 'Nothing left to do. Enjoy the free time.' : 'Add your first task, or let Dormo find them in a syllabus.'} />
        )}

        {groups.map((g, i) => (
          <Animated.View key={g.name} entering={rise(i + 1)} layout={layout} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 4 }}>
              <T v="title3" accessibilityRole="header" color={g.name === 'Overdue' ? c.danger : c.ink} style={{ flex: 1 }}>{g.name}</T>
              {day && <Press onPress={() => setPicked(null)} hitSlop={12} accessibilityLabel="Show all tasks"><T v="subhead" color={c.green} style={{ fontWeight: '600' }}>Show all</T></Press>}
            </View>
            <Panel>
              {g.items.length
                ? g.items.map((d, n) => <TaskRow key={d.id} task={d} now={now} dated={g.dated} last={n === g.items.length - 1} onToggle={() => toggle(d)} />)
                : <T v="callout" color={c.ink2} style={{ padding: 20 }}>Nothing due this day.</T>}
            </Panel>
          </Animated.View>
        ))}

        {done.length > 0 && !day && (
          <Animated.View layout={layout} style={{ gap: 12 }}>
            <Press onPress={() => setShowDone(!showDone)} scale={0.98} hitSlop={8} accessibilityState={{ expanded: showDone }} accessibilityLabel={`Done, ${done.length} ${done.length === 1 ? 'task' : 'tasks'}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
              <T v="title3">Done</T>
              <T v="title3" color={c.ink2} style={{ flex: 1, fontWeight: '500' }}>{done.length}</T>
              <View style={{ transform: [{ rotate: showDone ? '180deg' : '0deg' }] }}><ChevronDown size={20} color={c.ink2} strokeWidth={2.6} /></View>
            </Press>
            {showDone && <Panel>{done.map((d, n) => <TaskRow key={d.id} task={d} now={now} dated last={n === done.length - 1} onToggle={() => toggle(d)} />)}</Panel>}
          </Animated.View>
        )}

        {!day && (
          <Animated.View entering={rise(groups.length + 1)} layout={layout}>
            <Panel>
              <Press onPress={() => router.push('/import-tasks')} scale={0.98} accessibilityLabel="Scan a syllabus. Dormo finds every due date" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
                <ScanIcon size={38} />
                <View style={{ flex: 1, gap: 1 }}>
                  <T v="headline">Scan a syllabus</T>
                  <T v="subhead" color={c.ink2}>Dormo finds every due date.</T>
                </View>
                <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />
              </Press>
            </Panel>
          </Animated.View>
        )}
      </ScrollView>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} locations={[0, 0.45]} style={{ position: 'absolute', inset: 0 }} />
        <Button title="New task" icon={PlusIcon} onPress={() => router.push('/task')} style={{ marginHorizontal: 20, marginTop: 28, marginBottom: Math.max(insets.bottom, 10) + 8 }} />
      </View>
    </View>
  )
}

function Panel({ children }: { children: ReactNode }) {
  const { c } = useTheme()
  return <View style={[{ borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>{children}</View>
}

/** The closest deadline and how long is left, washed in its class colour. */
function DueNext({ task, now }: { task: Deadline; now: Date }) {
  const { subject } = useTheme()
  const tone = subject(task.color)
  const ms = Date.parse(task.due) - now.getTime()
  const { days, hours, minutes } = splitDuration(Math.abs(ms))
  // Count dates, not full 24 hours: on Friday night, Sunday afternoon is 2 days away.
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dates = days && ms > 0 ? Math.round((midnight(new Date(task.due)) - midnight(now)) / 86400000) : days
  const [n, unit] = dates ? [dates, dates === 1 ? 'day' : 'days'] : hours ? [hours, hours === 1 ? 'hour' : 'hours'] : [Math.max(1, minutes), 'min']
  const when = ms < 0 ? new Date(task.due).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : relativeDue(task.due, now)
  const meta = [task.code, `${when}, ${clockOf(task.due)}`].filter(Boolean).join(' · ')
  const { Icon } = TASK_TYPES[task.type] ?? TASK_TYPES.other
  return (
    <Press onPress={() => router.push({ pathname: '/task', params: { id: task.id } })} scale={0.98} accessibilityLabel={`Due next: ${task.title}, ${n} ${unit} ${ms < 0 ? 'late' : 'left'}. ${meta}`}
      style={{ backgroundColor: tone.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: 20, paddingTop: 18, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -14, top: -8, opacity: 0.2 }}><Icon size={150} color={tone.bar} /></View>
      <T v="subhead" color={tone.ink} style={{ fontWeight: '600' }}>{ms < 0 ? 'Past due' : 'Due next'}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7 }}>
        <T color={tone.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: 52, lineHeight: 62, fontWeight: '800', letterSpacing: -2, fontVariant: ['tabular-nums'] }}>{n}</T>
        <T v="title3" color={tone.ink} maxFontSizeMultiplier={1.1}>{unit} {ms < 0 ? 'late' : 'left'}</T>
      </View>
      <T v="headline" color={tone.ink} numberOfLines={2} style={{ marginTop: 4, fontWeight: '700' }}>{task.title}</T>
      <T v="subhead" color={tone.ink} numberOfLines={1} style={{ opacity: 0.85 }}>{meta}</T>
    </Press>
  )
}

function DayCell({ date, tasks, today, on, onPress }: { date: Date; tasks: Deadline[]; today: boolean; on: boolean; onPress: () => void }) {
  const { c, subject, doom } = useTheme()
  const n = tasks.length
  return (
    <Press onPress={onPress} haptics={false} scale={0.9} accessibilityState={{ selected: on }}
      accessibilityLabel={`${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, ${n ? `${n} due` : 'nothing due'}`}
      style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 64 }}>
      <T v="caption" color={today ? c.green : c.ink2} maxFontSizeMultiplier={1.15} style={{ fontWeight: '600' }}>{date.toLocaleDateString(undefined, { weekday: 'short' })}</T>
      <View style={{ width: 36, height: 36, borderRadius: doom ? 4 : 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.green : today ? c.greenSoft : 'transparent' }}>
        <T v="headline" color={on ? c.onGreen : today ? c.green : n ? c.ink : c.ink2} maxFontSizeMultiplier={1.15} style={{ fontVariant: ['tabular-nums'], fontWeight: n || today ? '700' : '500' }}>{date.getDate()}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 3, height: 6 }}>
        {tasks.slice(0, 3).map(d => <View key={d.id} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: subject(d.color).bar }} />)}
      </View>
    </Press>
  )
}
