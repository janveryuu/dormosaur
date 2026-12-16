"use no memo"
// Deep imports: the package index also loads the native module, which crashes Expo Go on Android.
import { FlexWidget } from 'react-native-android-widget/src/widgets/FlexWidget'
import { OverlapWidget } from 'react-native-android-widget/src/widgets/OverlapWidget'
import { SvgWidget } from 'react-native-android-widget/src/widgets/SvgWidget'
import { TextWidget } from 'react-native-android-widget/src/widgets/TextWidget'
import type { ColorProp } from 'react-native-android-widget/src/widgets/utils/style.props'
import { minutesOf } from '@/lib/time'
import { clock, deriveDay, dueLabel, meridiem, type WidgetSnapshot } from './data'
import { dotSvg, glassSvg, palette, ringSvg, timelineSvg } from './glass'

export type WidgetName = 'NextClass' | 'DayCount' | 'Timeline' | 'Countdown' | 'Planner'
type Props = { s: WidgetSnapshot; w: number; h: number; now?: Date }

const BARS: Record<number, string> = { 1: '#8FB2EA', 2: '#8DC4A5', 3: '#E8A6B8', 4: '#EDBB91', 5: '#B6A7E6' }
const SHADOW = { textShadowColor: 'rgba(0, 0, 0, 0.35)' as ColorProp, textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } }
const OPEN = (path: string) => ({ clickAction: 'OPEN_URI', clickActionData: { uri: `dormosaur://${path}` } })

function Txt({ text, size, color, weight = '600', shadow, spacing, max = 1, upper }: { text: string; size: number; color: string; weight?: '500' | '600' | '700' | '800'; shadow?: boolean; spacing?: number; max?: number; upper?: boolean }) {
  return (
    <TextWidget
      text={upper ? text.toUpperCase() : text}
      maxLines={max}
      truncate="END"
      style={{ fontSize: size, color: color as ColorProp, fontWeight: weight, letterSpacing: spacing, ...(shadow ? SHADOW : {}) }}
    />
  )
}

/** Glass card: the SVG glass behind, content on top. */
function Glass({ s, w, h, radius = 26, pad = 14, path = 'today', children }: { s: WidgetSnapshot; w: number; h: number; radius?: number; pad?: number; path?: string; children: React.ReactNode }) {
  return (
    <OverlapWidget style={{ width: w, height: h }} {...OPEN(path)}>
      <SvgWidget svg={glassSvg(s.style, s.aura, w, h, radius)} style={{ width: w, height: h }} />
      <FlexWidget style={{ width: w, height: h, padding: pad, flexDirection: 'column' }}>{children}</FlexWidget>
    </OverlapWidget>
  )
}

function Empty({ s, w, h, title, body }: Props & { title: string; body: string }) {
  const p = palette(s.style, s.aura)
  return (
    <Glass s={s} w={w} h={h}>
      <FlexWidget style={{ flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
        <Txt text={title} size={Math.min(20, w / 8)} color={p.ink} weight="800" shadow={p.shadow} max={2} />
        <Txt text={body} size={12} color={p.soft} shadow={p.shadow} max={2} />
      </FlexWidget>
    </Glass>
  )
}

const dateLine = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })

export function NextClassWidget({ s, w, h, now = new Date() }: Props) {
  const p = palette(s.style, s.aura)
  if (!s.classes.length) return <Empty s={s} w={w} h={h} title="Add your schedule" body="Open Dormosaur to scan it" />
  const d = deriveDay(s, now)
  if (!d.next) return <Empty s={s} w={w} h={h} title="No classes" body="Nothing this week" />
  const e = d.next.entry
  const ring = Math.round(Math.min(w, h) * 0.34)
  const sameDay = d.next.startsAt.toDateString() === now.toDateString()
  const label = d.next.live ? 'Now' : sameDay ? 'Up next' : d.next.startsAt.toLocaleDateString('en-US', { weekday: 'short' })
  return (
    <Glass s={s} w={w} h={h}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt text={label} size={10} color={p.accent} weight="800" spacing={0.08} upper shadow={p.shadow} />
        <SvgWidget svg={ringSvg(ring, d.today.length ? d.done / d.today.length : 0, p.accent, d.today.length ? `${d.done}/${d.today.length}` : '–', p.ink)} style={{ width: ring, height: ring }} />
      </FlexWidget>
      <FlexWidget style={{ flex: 1, flexDirection: 'column', justifyContent: 'flex-end' }}>
        <Txt text={e.code || e.subject} size={Math.min(24, w / 6.2)} color={p.ink} weight="800" shadow={p.shadow} />
        <Txt text={d.next.live ? `until ${clock(e.end)} ${meridiem(e.end)}` : `${clock(e.start)} ${meridiem(e.start)}`} size={12} color={p.soft} shadow={p.shadow} />
        {e.room ? <Txt text={e.room} size={12} color={p.soft} weight="500" shadow={p.shadow} /> : null}
      </FlexWidget>
    </Glass>
  )
}

export function DayCountWidget({ s, w, h, now = new Date() }: Props) {
  const p = palette(s.style, s.aura)
  if (!s.classes.length) return <Empty s={s} w={w} h={h} title="Add your schedule" body="Open Dormosaur to scan it" />
  const d = deriveDay(s, now)
  const day = now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
  return (
    <Glass s={s} w={w} h={h}>
      <Txt text={day} size={10} color={p.accent} weight="800" spacing={0.08} upper shadow={p.shadow} />
      <FlexWidget style={{ flex: 1, flexDirection: 'column', justifyContent: 'flex-end' }}>
        <Txt text={String(d.left.length)} size={Math.min(44, w / 3.6)} color={p.ink} weight="800" shadow={p.shadow} />
        <Txt text={!d.today.length ? 'no classes today' : d.left.length === 1 ? 'class left' : 'classes left'} size={12} color={p.ink} weight="600" shadow={p.shadow} />
        <Txt text={!d.today.length ? 'Enjoy the day' : d.left.length ? `free after ${clock(d.lastEnd)} ${meridiem(d.lastEnd)}` : 'All done for today'} size={11} color={p.soft} weight="500" shadow={p.shadow} />
      </FlexWidget>
    </Glass>
  )
}

function Rows({ s, list, max, nowMin, w }: { s: WidgetSnapshot; list: ReturnType<typeof deriveDay>['today']; max: number; nowMin: number; w: number }) {
  const p = palette(s.style, s.aura)
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', flexGap: 6 }}>
      {list.slice(0, max).map((e) => {
        const live = minutesOf(e.start) <= nowMin && minutesOf(e.end) > nowMin
        return (
          <FlexWidget key={e.id} style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: 8 }}>
            <SvgWidget svg={dotSvg(10, live ? p.accent : BARS[e.color] ?? '#8FB2EA')} style={{ width: 10, height: 10 }} />
            <FlexWidget style={{ width: 46 }}>
              <Txt text={clock(e.start)} size={12} color={p.ink} weight="700" shadow={p.shadow} />
            </FlexWidget>
            <FlexWidget style={{ flex: 1 }}>
              <Txt text={e.subject} size={13} color={p.ink} weight="700" shadow={p.shadow} />
            </FlexWidget>
            <FlexWidget style={{ width: Math.round(w * 0.24), alignItems: 'flex-end' }}>
              <Txt text={live ? 'Now' : e.room || ''} size={11} color={live ? p.accent : p.soft} weight={live ? '800' : '500'} shadow={p.shadow} />
            </FlexWidget>
          </FlexWidget>
        )
      })}
    </FlexWidget>
  )
}

function Bar({ s, d, w, h }: { s: WidgetSnapshot; d: ReturnType<typeof deriveDay>; w: number; h: number }) {
  const p = palette(s.style, s.aura)
  const blocks = d.today.map((e) => ({ start: minutesOf(e.start), end: minutesOf(e.end), color: BARS[e.color] ?? '#8FB2EA', past: minutesOf(e.end) <= d.nowMin, live: minutesOf(e.start) <= d.nowMin && minutesOf(e.end) > d.nowMin }))
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', flexGap: 3 }}>
      <SvgWidget svg={timelineSvg(w, h, blocks, d.nowMin, p.accent)} style={{ width: w, height: h }} />
      <FlexWidget style={{ width: w, flexDirection: 'row', justifyContent: 'space-between' }}>
        {['7a', '10a', '1p', '4p', '8p'].map((t) => <Txt key={t} text={t} size={9} color={p.soft} weight="600" shadow={p.shadow} />)}
      </FlexWidget>
    </FlexWidget>
  )
}

export function TimelineWidget({ s, w, h, now = new Date() }: Props) {
  const p = palette(s.style, s.aura)
  if (!s.classes.length) return <Empty s={s} w={w} h={h} title="Add your schedule" body="Open Dormosaur to scan it" />
  const d = deriveDay(s, now)
  const inner = w - 28
  const upcoming = d.today.filter((e) => minutesOf(e.end) > d.nowMin)
  return (
    <Glass s={s} w={w} h={h} path="schedule">
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt text={'Today · ' + now.toLocaleDateString('en-US', { weekday: 'long' })} size={10} color={p.accent} weight="800" spacing={0.08} upper shadow={p.shadow} />
        <Txt text={d.today.length ? `${d.left.length} left` : 'Free day'} size={10} color={p.soft} weight="800" spacing={0.08} upper shadow={p.shadow} />
      </FlexWidget>
      <FlexWidget style={{ height: 8 }} />
      <Bar s={s} d={d} w={inner} h={Math.max(18, Math.round(h * 0.15))} />
      <FlexWidget style={{ height: 8 }} />
      {upcoming.length ? (
        <Rows s={s} list={upcoming} max={h > 170 ? 3 : 2} nowMin={d.nowMin} w={inner} />
      ) : (
        <Txt text={d.today.length ? 'Classes done for today 🎉' : 'No classes today. Rest, cook or get ahead.'} size={13} color={p.ink} weight="600" shadow={p.shadow} max={2} />
      )}
    </Glass>
  )
}

export function CountdownWidget({ s, w, h, now = new Date() }: Props) {
  const p = palette(s.style, s.aura)
  const d = deriveDay(s, now)
  const e = d.next?.entry
  const sameDay = d.next && d.next.startsAt.toDateString() === now.toDateString()
  const text = !s.classes.length
    ? 'Add your schedule in Dormosaur'
    : !e
      ? 'No classes this week'
      : d.next!.live
        ? `Now · ${e.code || e.subject} until ${clock(e.end)}`
        : `${sameDay ? 'Next' : d.next!.startsAt.toLocaleDateString('en-US', { weekday: 'short' })} · ${e.code || e.subject} at ${clock(e.start)} ${meridiem(e.start)}`
  const dot = Math.round(Math.min(16, h * 0.3))
  return (
    <OverlapWidget style={{ width: w, height: h }} {...OPEN('today')}>
      <SvgWidget svg={glassSvg(s.style, s.aura, w, h, h / 2)} style={{ width: w, height: h }} />
      <FlexWidget style={{ width: w, height: h, paddingHorizontal: Math.round(h * 0.38), flexDirection: 'row', alignItems: 'center', flexGap: 10 }}>
        <SvgWidget svg={dotSvg(dot, d.next?.live ? p.accent : p.ink)} style={{ width: dot, height: dot }} />
        <FlexWidget style={{ flex: 1 }}>
          <Txt text={text} size={13} color={p.ink} weight="700" shadow={p.shadow} />
        </FlexWidget>
        {e?.room ? <Txt text={e.room} size={11} color={p.soft} weight="600" shadow={p.shadow} /> : null}
      </FlexWidget>
    </OverlapWidget>
  )
}

export function PlannerWidget({ s, w, h, now = new Date() }: Props) {
  const p = palette(s.style, s.aura)
  if (!s.classes.length) return <Empty s={s} w={w} h={h} title="Add your schedule" body="Open Dormosaur to scan your class schedule" />
  const d = deriveDay(s, now)
  const inner = w - 32
  const e = d.next?.entry
  const sameDay = d.next && d.next.startsAt.toDateString() === now.toDateString()
  const upcoming = d.today.filter((x) => minutesOf(x.end) > d.nowMin && x.id !== e?.id)
  return (
    <Glass s={s} w={w} h={h} pad={16} radius={28}>
      <Txt text={dateLine(now)} size={10} color={p.accent} weight="800" spacing={0.08} upper shadow={p.shadow} />
      <FlexWidget style={{ height: 6 }} />
      {e ? (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
          <Txt text={d.next!.live ? 'In class until' : sameDay ? 'Up next' : 'Next class · ' + d.next!.startsAt.toLocaleDateString('en-US', { weekday: 'long' })} size={12} color={p.soft} weight="600" shadow={p.shadow} />
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'flex-end', flexGap: 4 }}>
            <Txt text={clock(d.next!.live ? e.end : e.start)} size={38} color={p.ink} weight="800" shadow={p.shadow} />
            <FlexWidget style={{ paddingBottom: 6 }}>
              <Txt text={meridiem(d.next!.live ? e.end : e.start)} size={14} color={p.ink} weight="700" shadow={p.shadow} />
            </FlexWidget>
          </FlexWidget>
          <Txt text={[e.code || e.subject, e.room].filter(Boolean).join(' · ')} size={13} color={p.ink} weight="700" shadow={p.shadow} />
        </FlexWidget>
      ) : (
        <Txt text="No classes this week" size={20} color={p.ink} weight="800" shadow={p.shadow} />
      )}
      <FlexWidget style={{ height: 10 }} />
      <Bar s={s} d={d} w={inner} h={20} />
      <FlexWidget style={{ height: 8 }} />
      {upcoming.length ? <Rows s={s} list={upcoming} max={2} nowMin={d.nowMin} w={inner} /> : null}
      <FlexWidget style={{ flex: 1 }} />
      <FlexWidget style={{ width: 'match_parent', height: 1, backgroundColor: 'rgba(255, 255, 255, 0.14)' }} />
      <FlexWidget style={{ height: 8 }} />
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', flexGap: 5 }} {...OPEN('tasks')}>
        <Txt text="Due soon" size={10} color={p.accent} weight="800" spacing={0.08} upper shadow={p.shadow} />
        {d.tasks.length ? (
          d.tasks.slice(0, 2).map((t) => {
            const when = dueLabel(t.due, now)
            const urgent = when === 'Today' || when === 'Tomorrow' || when === 'Overdue'
            return (
              <FlexWidget key={t.id} style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: 8 }}>
                <FlexWidget style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.7)' }} />
                <FlexWidget style={{ flex: 1 }}>
                  <Txt text={t.title} size={12} color={p.ink} weight="600" shadow={p.shadow} />
                </FlexWidget>
                <Txt text={when} size={11} color={urgent ? p.warn : p.soft} weight="700" shadow={p.shadow} />
              </FlexWidget>
            )
          })
        ) : (
          <Txt text="Nothing due. Nice." size={12} color={p.soft} weight="600" shadow={p.shadow} />
        )}
      </FlexWidget>
    </Glass>
  )
}

export function renderWidget(name: string, s: WidgetSnapshot, w: number, h: number, now = new Date()) {
  const props = { s, w, h, now }
  switch (name as WidgetName) {
    case 'NextClass':
      return <NextClassWidget {...props} />
    case 'DayCount':
      return <DayCountWidget {...props} />
    case 'Timeline':
      return <TimelineWidget {...props} />
    case 'Countdown':
      return <CountdownWidget {...props} />
    default:
      return <PlannerWidget {...props} />
  }
}

export const WIDGET_NAMES: WidgetName[] = ['NextClass', 'DayCount', 'Timeline', 'Countdown', 'Planner']
