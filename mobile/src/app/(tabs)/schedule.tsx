import { router } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { Platform, RefreshControl, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native'
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { elevation, radius, type, useTheme } from '@/design/theme'
import { changeKind, dateKey, resolveDay, type Change } from '@/lib/live'
import { DAYS, type ClassEntry } from '@/lib/repo'
import { classesOn, dayOf, formatRange, formatTime, minutesOf, splitDuration } from '@/lib/time'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'
import { Button, Empty, Press, Segmented, T, haptic } from '@/ui'
import { useNow } from '@/ui/blocks'
import { CampusStatusBar, useColumnWidth } from '@/ui/campus'
import { Check, ChevronRight, ScanLine, X } from '@/ui/icons'
import { ChangesGlyph, PinGlyph, SearchGlyph, TeacherGlyph, type TabIcon } from '@/ui/icons/dormo-icons'
import { displayName } from '@/ui/next-card'
import { DAY_NAMES, DayStrip, RoundButton, SHUT, ScheduleHeader, useSheet, weekDates } from '@/ui/schedule-header'
import { TAB_CLEARANCE } from '@/ui/tab-bar'

const HOUR = 66
const GUTTER = 40
/** Day view: the width of the times, and where the cards beside them begin. */
const TIMES = 74
const CARD_X = TIMES + 12
const EDGE = 8

const span = (mins: number) => {
  const { hours, minutes } = splitDuration(mins * 60000)
  return hours ? (minutes ? `${hours}h ${minutes}m` : `${hours}h`) : `${minutes} min`
}
const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export default function Schedule() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const width = useColumnWidth()
  const sheet = useSheet()
  const { classes: regular, refresh } = useApp()
  const { life } = useLife()
  const now = useNow(30000)
  const today = dayOf(now)
  const [view, setView] = useState<'week' | 'day'>('week')
  const [day, setDay] = useState<string>(today)
  const [q, setQ] = useState<string | null>(null)
  const [pulling, setPulling] = useState(false)
  const [headerH, setHeaderH] = useState(insets.top + SHUT + 150)
  const scroll = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(e => { scroll.set(e.contentOffset.y) })
  const page = useRef<Animated.ScrollView>(null)
  const nowMin = now.getHours() * 60 + now.getMinutes()

  const monday = dateKey(weekDates(now)[0].date)
  const week = useMemo(() => weekDates(new Date(`${monday}T12:00:00`)), [monday])
  // This week as it really happens: moved classes on their new day, cancelled ones gone.
  const classes = useMemo(() => week.flatMap(({ day, date }) => resolveDay(regular, day, dateKey(date), life.changes).map(e => ({ ...e, days: [day] }))), [regular, life.changes, week])
  const changes = life.changes.filter(x => x.date >= dateKey(now)).length
  const left = classesOn(classes, today).filter(e => minutesOf(e.end) > nowMin).length
  const line = !regular.length ? 'No classes yet' : !classesOn(classes, today).length ? 'No classes today' : left ? `${left} ${left === 1 ? 'class' : 'classes'} left today` : 'Done for today'

  const strip = week.map(d => ({ ...d, colors: classesOn(classes, d.day).map(e => e.color as number) }))
  const shown = strip.filter((d, i) => i < 5 || d.colors.length || (i === 5 && strip[6].colors.length))
  const column = view === 'week' ? (width - GUTTER - EDGE) / shown.length : (width - 2 * EDGE) / 7
  const searching = q !== null

  async function reload() {
    setPulling(true)
    await Promise.allSettled([refresh(), new Promise(r => setTimeout(r, 700))])
    setPulling(false)
  }
  function show(next: 'week' | 'day', d?: string) {
    if (d) setDay(d)
    setView(next)
    // Keep the banner where it is, but start the new view from its top.
    if (scroll.get() > SHUT) page.current?.scrollTo({ y: SHUT, animated: false })
  }
  function find() {
    setQ('')
    page.current?.scrollTo({ y: SHUT, animated: true })
  }

  return (
    <View style={{ flex: 1, backgroundColor: sheet }}>
      <Animated.ScrollView ref={page} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
        refreshControl={Platform.OS !== 'web' ? <RefreshControl refreshing={pulling} onRefresh={reload} tintColor={c.green} colors={[c.green]} progressBackgroundColor={c.card} progressViewOffset={headerH} /> : undefined}
        contentContainerStyle={{ paddingTop: headerH, paddingBottom: TAB_CLEARANCE + insets.bottom, minHeight: regular.length ? height + insets.top + insets.bottom + SHUT : undefined }}>
        {!regular.length ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 20 }}>
            <View style={{ gap: 6 }}>
              <T v="title2">Add your classes</T>
              <T v="callout" color={c.ink2}>Take a photo of your class schedule and your whole week appears here.</T>
            </View>
            <View style={{ gap: 10 }}>
              <Button title="Scan my schedule" icon={ScanLine} onPress={() => router.push('/scan')} />
              <Button title="Add a class by hand" kind="secondary" onPress={() => router.push('/class')} />
            </View>
          </View>
        ) : searching ? (
          <Results classes={regular} q={q} />
        ) : view === 'week' ? (
          <Animated.View key="week" entering={fade(0, 220)}>
            <WeekGrid classes={classes} days={shown.map(d => d.day)} column={column} today={today} nowMin={nowMin} changed={(id, d) => !!changeOn(life.changes, id, dateKey(week[DAYS.indexOf(d as never)].date))} />
            <ChangesEntry count={changes} />
          </Animated.View>
        ) : (
          <Animated.View key={day} entering={fade(0, 220)}>
            <DayView day={day} date={week[DAYS.indexOf(day as never)].date} classes={classesOn(classes, day)} regular={regular} changes={life.changes} isToday={day === today} nowMin={nowMin} onToday={() => { haptic.select(); show('day', today) }} />
            <ChangesEntry count={changes} />
          </Animated.View>
        )}
      </Animated.ScrollView>

      <ScheduleHeader now={now} week={`${shortDate(week[0].date)} – ${shortDate(week[6].date)}`} line={line} scroll={scroll} hiding={pulling} onHeight={setHeaderH}>
        {regular.length > 0 && (
          <>
            <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 }}>
              {searching ? (
                <SearchField q={q} onChange={setQ} onClose={() => setQ(null)} />
              ) : (
                <>
                  <View style={{ flex: 1 }}><Segmented tall value={view} onChange={v => show(v)} options={[{ value: 'week', label: 'Week' }, { value: 'day', label: 'Day' }]} /></View>
                  <RoundButton icon={SearchGlyph} label="Find a class" onPress={find} />
                  <RoundButton icon={ChangesGlyph} label={changes ? `Class changes, ${changes} coming up` : 'Mark a class change'} count={changes} onPress={() => router.push('/changes')} />
                </>
              )}
            </View>
            {searching ? <View style={{ height: 12 }} />
              : view === 'week' ? <DayStrip days={shown} today={today} gutter={GUTTER} column={column} onPick={d => show('day', d)} />
                : <DayStrip days={strip} today={today} selected={day} gutter={EDGE} column={column} onPick={d => show('day', d)} />}
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />
          </>
        )}
      </ScheduleHeader>
      <CampusStatusBar scroll={scroll} now={now} edge={SHUT} color={sheet} />
    </View>
  )
}

const changeOn = (changes: Change[], id: string, key: string) => changes.find(x => x.id === id && (x.date === key || x.movedTo === key))

// ─── Week ────────────────────────────────────────────────────────────────────

/** Biggest size at which the longest word still fits the column, so nothing is cut to "MAT…". */
const fitWord = (text: string, room: number, max: number, min: number, em: number) => Math.max(min, Math.min(max, room / (Math.max(...text.split(/\s+/).map(w => w.length)) * em)))

function layoutDayColumns(entries: ClassEntry[]) {
  const sorted = [...entries].sort((a, b) => minutesOf(a.start) - minutesOf(b.start) || minutesOf(a.end) - minutesOf(b.end))
  const out: { entry: ClassEntry; lane: number; lanes: number }[] = []
  let i = 0
  while (i < sorted.length) {
    const cluster: { entry: ClassEntry; lane: number }[] = []
    const laneEnds: number[] = []
    let clusterEnd = -1
    while (i < sorted.length) {
      const e = sorted[i]
      const start = minutesOf(e.start)
      const end = Math.max(start + 15, minutesOf(e.end))
      if (cluster.length > 0 && start >= clusterEnd) break
      let lane = laneEnds.findIndex(le => le <= start)
      if (lane === -1) { lane = laneEnds.length; laneEnds.push(end) } else laneEnds[lane] = end
      cluster.push({ entry: e, lane })
      clusterEnd = Math.max(clusterEnd, end)
      i++
    }
    const lanes = Math.max(1, laneEnds.length)
    for (const item of cluster) out.push({ ...item, lanes })
  }
  return out
}


function WeekGrid({ classes, days, column, today, nowMin, changed }: { classes: ClassEntry[]; days: string[]; column: number; today: string; nowMin: number; changed: (id: string, day: string) => boolean }) {
  const { c, subject, dark, doom } = useTheme()
  const starts = classes.map(e => minutesOf(e.start)), ends = classes.map(e => minutesOf(e.end))
  // The day opens with the first class, not with an empty morning.
  const first = Math.floor((starts.length ? Math.min(...starts) : 480) / 60)
  const last = Math.min(24, Math.max(first + 8, Math.ceil((ends.length ? Math.max(...ends) : 960) / 60)))
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const top = (m: number) => 12 + ((m - first * 60) / 60) * HOUR
  const todayAt = days.indexOf(today)
  const inClass = classesOn(classes, today).some(e => minutesOf(e.start) <= nowMin && nowMin < minutesOf(e.end))
  const clock = todayAt >= 0 && nowMin >= first * 60 && nowMin <= last * 60

  return (
    <View style={{ height: top(last * 60) + 20 }}>
      {hours.map(h => (
        <View key={h} pointerEvents="none" style={{ position: 'absolute', left: 0, right: EDGE, top: top(h * 60) }}>
          <View style={{ position: 'absolute', left: GUTTER, right: 0, top: 0, height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />
          {!(clock && Math.abs(nowMin - h * 60) < 14) && (
            <T maxFontSizeMultiplier={1.1} color={c.ink2} style={{ position: 'absolute', top: -7, left: 0, width: GUTTER - 6, textAlign: 'right', fontSize: 10.5, lineHeight: 14, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{h % 12 || 12} {h % 24 < 12 ? 'AM' : 'PM'}</T>
          )}
        </View>
      ))}
      {todayAt >= 0 && <View pointerEvents="none" style={{ position: 'absolute', left: GUTTER + column * todayAt, width: column, top: 0, bottom: 8, borderRadius: radius.sm, backgroundColor: doom ? 'rgba(221,175,69,0.08)' : dark ? 'rgba(61,214,140,0.07)' : 'rgba(31,143,87,0.055)' }} />}
      {clock && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: top(nowMin) }}>
          <View style={{ position: 'absolute', left: GUTTER, width: column * todayAt, top: -0.5, height: 1, backgroundColor: c.danger, opacity: 0.3 }} />
          {!inClass && <View style={{ position: 'absolute', left: GUTTER + column * todayAt, width: column, top: -1, height: 2, borderRadius: 1, backgroundColor: c.danger }} />}
          <View style={{ position: 'absolute', left: 4, width: GUTTER - 6, top: -9, height: 18, borderRadius: 9, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center' }}>
            <T maxFontSizeMultiplier={1} color={dark ? '#1B0506' : '#FFFFFF'} style={{ fontSize: 10.5, lineHeight: 14, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{formatTime(`${Math.floor(nowMin / 60)}:${nowMin % 60}`).split(' ')[0]}</T>
          </View>
        </View>
      )}
      {days.map((d, col) => layoutDayColumns(classesOn(classes, d)).map(({ entry: e, lane, lanes }) => {
        const tone = subject(e.color)
        const y = top(minutesOf(e.start)), h = Math.max(32, top(minutesOf(e.end)) - y - 2)
        const w = column / lanes - 2.5, room = w - 8
        const live = d === today && minutesOf(e.start) <= nowMin && nowMin < minutesOf(e.end)
        const ink = live ? (dark ? '#10150F' : '#FFFFFF') : tone.ink
        const name = e.code || e.subject
        const size = e.code ? fitWord(name, room, 13, 8.5, 0.68) : fitWord(name, room, 11.5, 7, 0.65)
        const lines = Math.max(1, Math.min(e.code ? 2 : 4, Math.floor((h - 10) / (size * 1.2))))
        const after = h - 12 - Math.min(lines, name.split(/\s+/).length) * size * 1.2
        const moved = changed(e.id, d)
        return (
          <Press key={d + e.id} onPress={() => router.push({ pathname: '/class', params: { id: e.id } })} scale={0.95}
            accessibilityLabel={`${name}, ${DAY_NAMES[d]}, ${formatRange(e.start, e.end)}${e.room ? `, ${e.room}` : ''}${live ? ', happening now' : ''}${moved ? ', changed this week' : ''}`}
            style={{ position: 'absolute', top: y + 1, left: GUTTER + column * col + (column / lanes) * lane + 1.25, width: w, height: h, borderRadius: radius.xs + 1, overflow: 'hidden', backgroundColor: live ? tone.ink : sheetTone(tone.bg, dark, doom), flexDirection: 'row' }}>
            <View style={{ position: 'absolute', inset: 0, backgroundColor: live ? 'transparent' : tone.bg }} />
            <View style={{ width: 3, backgroundColor: tone.bar }} />
            {w < 34 ? (
              // Two classes at once leave no room across, so the name runs up the side.
              <View style={{ flex: 1 }}>
                <View style={{ position: 'absolute', width: h - 8, height: 16, left: (w - 3 - (h - 8)) / 2, top: h / 2 - 8, transform: [{ rotate: '-90deg' }] }}>
                  <T color={ink} center numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontSize: Math.min(12, w * 0.55), lineHeight: 16, fontWeight: '800' }}>{name}</T>
                </View>
              </View>
            ) : <View style={{ flex: 1, paddingLeft: 4, paddingRight: 2, paddingTop: 5, paddingBottom: 5 }}>
              <T color={ink} numberOfLines={lines} ellipsizeMode="clip" maxFontSizeMultiplier={1} style={{ fontSize: size, lineHeight: size * 1.2, fontWeight: '800', letterSpacing: -0.2 }}>{name}</T>
              {e.room && after > 14 ? <T color={ink} numberOfLines={Math.min(3, Math.floor(after / 12))} ellipsizeMode="clip" maxFontSizeMultiplier={1} style={{ marginTop: 2, fontSize: fitWord(e.room, room, 10, 8, 0.52), lineHeight: 12, fontWeight: '500' }}>{e.room}</T> : null}
              {moved && h > 60 ? <View style={{ marginTop: 'auto' }}><ChangesGlyph size={14} color={ink} /></View> : null}
            </View>}
          </Press>
        )
      }))}
    </View>
  )
}
/** Dark tints are see-through; an opaque base keeps the hour lines and the time line behind the class. */
const sheetTone = (bg: string, dark: boolean, doom: boolean) => (doom ? bg : dark ? '#0B0D0C' : bg)

// ─── Day ─────────────────────────────────────────────────────────────────────

/** What changed, in words. Online needs none: the room already says it. */
function changeTag(x: Change, key: string, original?: ClassEntry) {
  if (x.movedTo === key && x.date !== key) return `Moved from ${new Date(`${x.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })}`
  const kind = changeKind(x, original)
  return kind === 'move' ? 'New time' : kind === 'room' ? 'New room' : undefined
}

function DayView({ day, date, classes, regular, changes, isToday, nowMin, onToday }: { day: string; date: Date; classes: ClassEntry[]; regular: ClassEntry[]; changes: Change[]; isToday: boolean; nowMin: number; onToday: () => void }) {
  const { c, dark } = useTheme()
  const key = dateKey(date)
  const next = isToday ? classes.find(e => minutesOf(e.start) > nowMin) : undefined
  // Classes that should be here but are not this week, so nobody wonders where they went.
  const off = regular.filter(e => e.days.includes(day) && !classes.some(x => x.id === e.id)).flatMap(e => { const x = changeOn(changes, e.id, key); return x ? [{ e, x }] : [] })
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="title2" accessibilityRole="header">{isToday ? 'Today' : DAY_NAMES[day]}</T>
          <T v="subhead" color={c.ink2}>{classes.length ? `${classes.length} ${classes.length === 1 ? 'class' : 'classes'}, ${formatRange(classes[0].start, classes.reduce((a, e) => (e.end > a ? e.end : a), ''))}` : 'No classes'}</T>
        </View>
        {!isToday && <Press onPress={onToday} haptics={false} hitSlop={6} accessibilityLabel="Go to today" style={{ height: 36, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: c.greenSoft, justifyContent: 'center' }}><T v="subhead" color={c.green} style={{ fontWeight: '700' }}>Today</T></Press>}
      </View>

      {!classes.length && !off.length && (
        <Empty image={require('@/assets/images/sleeping-dino.webp')} title={isToday ? 'Free day' : `${DAY_NAMES[day]} is free`} body="No classes. Rest, cook, or get ahead." />
      )}

      <View>
        {classes.map((e, i) => {
          const gap = i ? minutesOf(e.start) - Math.max(...classes.slice(0, i).map(x => minutesOf(x.end))) : 0
          const x = changeOn(changes, e.id, key)
          return (
            <Animated.View key={e.id} entering={rise(i)}>
              {i > 0 && (gap >= 20
                ? <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: CARD_X }}><T v="footnote" color={c.ink2} style={{ fontWeight: '600' }}>{span(gap)} free</T></View>
                : <View style={{ height: 10 }} />)}
              <ClassCard entry={e} nowMin={isToday ? nowMin : null} next={e === next} tag={x && changeTag(x, key, regular.find(r => r.id === e.id))} />
            </Animated.View>
          )
        })}
      </View>

      {off.map(({ e, x }) => (
        <Press key={e.id} onPress={() => router.push({ pathname: '/changes', params: { id: e.id, date: x.date } })} scale={0.985} accessibilityLabel={`${e.code || e.subject}, ${offLabel(x)}. Review`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: dark ? c.card : c.fill }}>
          <ChangesGlyph size={22} color={c.ink2} />
          <T v="headline" color={c.ink2} numberOfLines={1} style={{ flex: 1, textDecorationLine: x.cancel ? 'line-through' : 'none' }}>{e.code || e.subject}</T>
          <T v="footnote" color={x.cancel ? c.danger : c.ink2} style={{ fontWeight: '700' }}>{offLabel(x)}</T>
        </Press>
      ))}
    </View>
  )
}
const offLabel = (x: Change) => (x.cancel || !x.movedTo ? 'Cancelled' : `Moved to ${new Date(`${x.movedTo}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`)

/** One class: when on the left, what and where on its own colour. `nowMin` is null on any day but today. */
function ClassCard({ entry: e, nowMin, next, tag }: { entry: ClassEntry; nowMin: number | null; next: boolean; tag?: string }) {
  const { c, subject, dark, doom } = useTheme()
  const tone = subject(e.color)
  const start = minutesOf(e.start), end = minutesOf(e.end)
  const past = nowMin !== null && end <= nowMin
  const live = nowMin !== null && start <= nowMin && !past
  const label = live ? `${span(end - nowMin)} left` : next && nowMin !== null ? `in ${span(start - nowMin)}` : ''
  return (
    <Press onPress={() => router.push({ pathname: '/class', params: { id: e.id } })} scale={0.985} style={{ flexDirection: 'row', gap: CARD_X - TIMES }}
      accessibilityLabel={[e.code, e.subject, formatRange(e.start, e.end), e.room, e.instructor && displayName(e.instructor), tag, live ? `happening now, ${label}` : past ? 'finished' : label].filter(Boolean).join(', ')}>
      <View style={{ width: TIMES, paddingTop: 14 }}>
        <T v="subhead" color={past ? c.ink2 : c.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{formatTime(e.start)}</T>
        <T v="footnote" color={c.ink2} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontVariant: ['tabular-nums'] }}>{formatTime(e.end)}</T>
      </View>
      <View style={{ flex: 1, flexDirection: 'row', borderRadius: radius.md, overflow: 'hidden', backgroundColor: past && !doom ? (dark ? c.card : c.grouped) : tone.bg }}>
        <View style={{ width: 4, backgroundColor: tone.bar, opacity: past ? 0.5 : 1 }} />
        <View style={{ flex: 1, padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1, gap: 1 }}>
              <T v="title3" color={past ? c.ink2 : tone.ink} numberOfLines={e.code ? 1 : 2}>{e.code || e.subject}</T>
              {e.code ? <T v="subhead" color={past ? c.ink2 : tone.ink} numberOfLines={2}>{e.subject}</T> : null}
            </View>
            {label ? (
              <View style={{ paddingHorizontal: 10, minHeight: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: live ? tone.ink : dark ? c.fillStrong : c.card }}>
                <T v="caption" color={live ? (dark ? '#10150F' : '#FFFFFF') : dark ? c.ink : tone.ink} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{label}</T>
              </View>
            ) : past ? <Check size={18} color={c.ink2} strokeWidth={2.6} /> : null}
          </View>
          {live && (
            <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: dark ? c.fillStrong : c.card }}>
              <View style={{ width: `${((nowMin - start) / (end - start)) * 100}%`, height: 6, borderRadius: 3, backgroundColor: dark ? tone.bar : tone.ink }} />
            </View>
          )}
          {!past && (e.room || e.instructor || tag) ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }}>
              {e.room ? <Fact icon={PinGlyph} text={e.room} color={tone.ink} /> : null}
              {e.instructor ? <Fact icon={TeacherGlyph} text={displayName(e.instructor)} color={tone.ink} /> : null}
              {tag ? <Fact icon={ChangesGlyph} text={tag} color={tone.ink} bold /> : null}
            </View>
          ) : null}
        </View>
      </View>
    </Press>
  )
}

const Fact = ({ icon: Icon, text, color, bold }: { icon: TabIcon; text: string; color: string; bold?: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}><Icon size={16} color={color} /><T v="footnote" color={color} numberOfLines={1} style={{ flexShrink: 1, fontWeight: bold ? '700' : '500' }}>{text}</T></View>
)

// ─── Search and changes ──────────────────────────────────────────────────────

function SearchField({ q, onChange, onClose }: { q: string; onChange: (s: string) => void; onClose: () => void }) {
  const { c } = useTheme()
  return (
    <>
      <View style={{ flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.pill, backgroundColor: c.fill, paddingLeft: 14, paddingRight: 8 }}>
        <SearchGlyph size={20} color={c.ink2} />
        <TextInput autoFocus value={q} onChangeText={onChange} placeholder="Class, room or teacher" accessibilityLabel="Find a class" placeholderTextColor={c.ink2} selectionColor={c.green} returnKeyType="search" autoCorrect={false}
          style={[type.callout, { flex: 1, color: c.ink, height: '100%', paddingVertical: 0 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
        {!!q && <Press onPress={() => onChange('')} hitSlop={10} accessibilityLabel="Clear search" style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={c.ink2} strokeWidth={2.6} /></Press>}
      </View>
      <Press onPress={onClose} hitSlop={8} accessibilityLabel="Close search" style={{ height: 44, justifyContent: 'center' }}><T v="callout" color={c.green} style={{ fontWeight: '600' }}>Cancel</T></Press>
    </>
  )
}

/** Every course once, with all its days, narrowed as you type. */
function Results({ classes, q }: { classes: ClassEntry[]; q: string }) {
  const { c, subject } = useTheme()
  const s = q.trim().toLowerCase()
  const found = classes.filter(e => !s || [e.subject, e.code, e.room, e.instructor].some(v => v?.toLowerCase().includes(s)))
  if (!found.length) return <Empty title="No match" body={`Nothing in your schedule matches “${q.trim()}”.`} />
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
      {found.map((e, i) => (
        <Press key={e.id} onPress={() => router.push({ pathname: '/class', params: { id: e.id } })} scale={0.985} accessibilityLabel={[e.code, e.subject, e.days.map(d => DAY_NAMES[d]).join(', '), formatRange(e.start, e.end), e.room].filter(Boolean).join(', ')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 4, alignSelf: 'stretch', marginVertical: 14, borderRadius: 2, backgroundColor: subject(e.color).bar }} />
          <View style={{ flex: 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: i === found.length - 1 ? 0 : 1, borderColor: c.line }}>
            <View style={{ flex: 1, gap: 1 }}>
              <T v="headline" numberOfLines={1}>{e.code ? `${e.code}, ${e.subject}` : e.subject}</T>
              <T v="footnote" color={c.ink2} numberOfLines={1}>{e.days.join(', ')}, {formatRange(e.start, e.end)}</T>
              {e.room || e.instructor ? <T v="footnote" color={c.ink2} numberOfLines={1}>{[e.room, e.instructor && displayName(e.instructor)].filter(Boolean).join(' · ')}</T> : null}
            </View>
            <ChevronRight size={18} color={c.ink3} />
          </View>
        </Press>
      ))}
    </View>
  )
}

/** One-off class changes: moved, cancelled, new room or online. */
function ChangesEntry({ count }: { count: number }) {
  const { c, dark } = useTheme()
  return (
    <Press onPress={() => router.push('/changes')} scale={0.98} accessibilityLabel={count ? `${count} upcoming class changes. Review` : 'Class moved or cancelled? Mark it for one day.'}
      style={[{ marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }, elevation(c, 2)]}>
      <ChangesGlyph size={30} color={c.green} />
      <View style={{ flex: 1, gap: 1 }}>
        <T v="headline">{count ? `${count} upcoming ${count === 1 ? 'change' : 'changes'}` : 'Class moved or cancelled?'}</T>
        <T v="footnote" color={c.ink2}>{count ? 'Review or undo' : 'Mark it for one day only'}</T>
      </View>
      <ChevronRight size={20} color={c.ink3} />
    </Press>
  )
}
