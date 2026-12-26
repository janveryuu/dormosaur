import { View } from 'react-native'
import { formatTime, splitDuration } from '@/lib/time'
import type { NextRing } from '@/lib/alarms'
import type { Alarm } from '@/lib/repo'
import { useTheme } from '@/design/theme'
import { AlarmIcon } from './icons/dormo-icons'
import { Panel, T } from './index'

export const clock = (minutes: number) => formatTime(`${Math.floor(minutes / 60)}:${minutes % 60}`)

/** When the phone rings next, large enough to read from across the bed. */
export function NextRingCard({ next, now, title = 'Rings next' }: { next: NextRing<Alarm> | null; now: Date; title?: string }) {
  const { c } = useTheme()
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const gap = next ? Math.round((midnight(next.at) - midnight(now)) / 86400000) : 0
  const { hours, minutes } = splitDuration(next ? next.at.getTime() - now.getTime() : 0)
  const when = gap === 0 ? (hours ? `in ${hours}h ${minutes}m` : `in ${Math.max(1, minutes)} min`) : gap === 1 ? 'Tomorrow' : next?.at.toLocaleDateString(undefined, { weekday: 'long' })
  const [time, half] = next ? clock(next.at.getHours() * 60 + next.at.getMinutes()).split(' ') : []
  const name = next ? next.alarm.code || next.alarm.subject : ''

  return (
    <Panel level={2} style={{ padding: 22, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View accessible accessibilityLabel={next ? `${title} ${time} ${half}, ${when}, for ${name}` : 'No alarms are on'} style={{ flex: 1, gap: 2 }}>
        <T v="subhead" color={c.ink2} style={{ fontWeight: '600' }}>{next ? title : 'Quiet for now'}</T>
        {next ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.1} style={{ fontSize: 52, lineHeight: 62, fontWeight: '800', letterSpacing: -1.4, fontVariant: ['tabular-nums'], flexShrink: 1 }}>{time}</T>
            <T v="title3" color={c.ink2} maxFontSizeMultiplier={1.1}>{half}</T>
          </View>
        ) : <T v="title1" maxFontSizeMultiplier={1.15} style={{ marginVertical: 4 }}>No alarms</T>}
        <T v="subhead" color={c.ink2} numberOfLines={1}>{next ? <><T v="subhead" style={{ fontWeight: '600' }}>{when}</T>{name ? `  ${name}` : ''}</> : 'Turn one on below.'}</T>
      </View>
      <AlarmIcon size={48} color={next ? undefined : c.ink3} />
    </Panel>
  )
}
