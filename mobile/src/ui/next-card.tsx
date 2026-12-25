import { router } from 'expo-router'
import { View } from 'react-native'
import { elevation, radius, useTheme } from '@/design/theme'
import { Plate } from '@/event/pieces'
import type { NextClass } from '@/lib/time'
import { formatRange, formatTime, splitDuration } from '@/lib/time'
import { BookGlyph, CalendarTab, ClockGlyph } from './icons/dormo-icons'
import { Press, T } from './index'

/** "PALMA, MARK JUSTINE E." → "Palma, Mark Justine E." (leaves mixed-case input alone). */
export function displayName(s: string) {
  if (!s || s !== s.toUpperCase()) return s
  return s.toLowerCase().replace(/(^|[\s,.(-])(\p{L})/gu, (_, p: string, ch: string) => p + ch.toUpperCase())
}

function countdown(ms: number) {
  const { days, hours, minutes } = splitDuration(ms)
  if (days) return `${days}d ${hours}h`
  if (hours) return minutes ? `${hours}h ${minutes}m` : `${hours}h`
  return `${Math.max(1, minutes)} min`
}

/** The next class, or the one happening now: one clean card, with the subject's own colour as the accent. */
export function NextCard({ next, now }: { next: NextClass; now: Date }) {
  const { c, subject, doom } = useTheme()
  const tone = subject(next.entry.color)
  // On event days the next class is the one bright steel plate on the screen.
  const p = doom
    ? { ink: '#0E1C15', ink2: '#35463D', line: 'rgba(14,28,21,0.16)', bar: '#2B7449', soft: 'rgba(43,116,73,0.2)', onSoft: '#0E1C15' }
    : { ink: c.ink, ink2: c.ink2, line: c.line, bar: tone.bar, soft: tone.bg, onSoft: tone.ink }
  const e = next.entry
  const startDay = new Date(next.startsAt); startDay.setHours(0, 0, 0, 0)
  const today = new Date(now); today.setHours(0, 0, 0, 0)
  const dayGap = Math.round((startDay.getTime() - today.getTime()) / 86400000)

  const status = next.live ? (doom ? 'Under siege now' : 'Happening now') : dayGap === 0 ? (doom ? 'Next to fall' : 'Up next') : dayGap === 1 ? 'Tomorrow' : next.startsAt.toLocaleDateString(undefined, { weekday: 'long' })
  const trailing = next.live
    ? `${countdown(next.endsAt.getTime() - now.getTime())} left`
    : dayGap === 0 ? `in ${countdown(next.startsAt.getTime() - now.getTime())}` : ''
  const Glyph = next.live ? BookGlyph : dayGap === 0 ? ClockGlyph : CalendarTab
  const progress = next.live ? Math.min(1, Math.max(0, (now.getTime() - next.startsAt.getTime()) / (next.endsAt.getTime() - next.startsAt.getTime()))) : 0
  const facts = [e.room && { label: 'Room', text: e.room }, e.instructor && { label: 'Teacher', text: displayName(e.instructor) }].filter(x => !!x)

  const card = (
    <Press onPress={() => router.push({ pathname: '/class', params: { id: e.id } })} scale={0.98}
      accessibilityLabel={[`${status}: ${e.code || e.subject}`, trailing, `${formatTime(e.start)} to ${formatTime(e.end)}`, e.room, e.instructor && displayName(e.instructor)].filter(Boolean).join(', ')}
      style={[{ borderRadius: radius.xl, padding: 20, gap: 16 }, !doom && [{ backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 3)]]}>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 26 }}>
          <Glyph size={21} color={p.onSoft} />
          <T v="subhead" color={p.ink2} style={{ fontWeight: '600', flex: 1 }}>{status}</T>
          {!!trailing && (
            <View style={{ paddingHorizontal: 11, minHeight: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: p.soft }}>
              <T v="footnote" color={p.onSoft} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{trailing}</T>
            </View>
          )}
        </View>
        <T v="title1" color={p.ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ marginTop: 6 }}>{e.code || e.subject}</T>
        {e.code ? <T v="callout" color={p.ink2} numberOfLines={1}>{e.subject}</T> : null}
      </View>

      {next.live ? (
        <View style={{ gap: 7 }}>
          <View accessible accessibilityRole="progressbar" accessibilityLabel="Class progress" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            style={{ height: 6, borderRadius: 3, backgroundColor: p.soft, overflow: 'hidden' }}>
            <View style={{ width: `${progress * 100}%`, height: 6, borderRadius: 3, backgroundColor: p.bar }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T v="footnote" color={p.ink2} style={{ fontVariant: ['tabular-nums'] }}>{formatTime(e.start)}</T>
            <T v="footnote" color={p.ink2} style={{ fontVariant: ['tabular-nums'] }}>{formatTime(e.end)}</T>
          </View>
        </View>
      ) : (
        <T v="headline" color={p.ink} style={{ fontVariant: ['tabular-nums'] }}>{formatRange(e.start, e.end)}</T>
      )}

      {!!facts.length && (
        <View style={{ flexDirection: 'row', gap: 16, paddingTop: 14, borderTopWidth: 1, borderColor: p.line }}>
          {facts.map(f => (
            <View key={f.label} style={{ flex: 1, gap: 1 }}>
              <T v="caption" color={p.ink2}>{f.label}</T>
              <T v="subhead" color={p.ink} numberOfLines={1} style={{ fontWeight: '600' }}>{f.text}</T>
            </View>
          ))}
        </View>
      )}
    </Press>
  )
  return doom ? <Plate metal="steel">{card}</Plate> : card
}
