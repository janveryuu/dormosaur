import { View } from 'react-native'
import { formatTime, splitDuration } from '@/lib/time'
import type { NextRing } from '@/lib/alarms'
import type { Alarm } from '@/lib/repo'
import { T } from './index'
import { PlaceCard } from './place'

export const clock = (minutes: number) => formatTime(`${Math.floor(minutes / 60)}:${minutes % 60}`)

/** When the phone rings next, with Dormo asleep in his room until then. */
export function NextRingCard({ next, now, title = 'Rings next' }: { next: NextRing<Alarm> | null; now: Date; title?: string }) {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const gap = next ? Math.round((midnight(next.at) - midnight(now)) / 86400000) : 0
  const { hours, minutes } = splitDuration(next ? next.at.getTime() - now.getTime() : 0)
  const when = gap === 0 ? (hours ? `in ${hours}h ${minutes}m` : `in ${Math.max(1, minutes)} min`) : gap === 1 ? 'Tomorrow' : next?.at.toLocaleDateString(undefined, { weekday: 'long' })
  const [time, half] = next ? clock(next.at.getHours() * 60 + next.at.getMinutes()).split(' ') : []
  const name = next ? next.alarm.code || next.alarm.subject : ''

  return (
    <PlaceCard place="bedroom" art={require('@/assets/images/sleeping-dino.webp')} label={next ? `${title} ${time} ${half}, ${when}, for ${name}` : 'No alarms are on'}>
      {({ ink, soft }) => (
        <>
          <T v="subhead" color={soft} style={{ fontWeight: '600' }}>{next ? title : 'Quiet for now'}</T>
          {next ? (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
              <T color={ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.1} style={{ fontSize: 46, lineHeight: 56, fontWeight: '800', letterSpacing: -1.6, fontVariant: ['tabular-nums'], flexShrink: 1 }}>{time}</T>
              <T v="headline" color={ink} maxFontSizeMultiplier={1.1} style={{ fontWeight: '700' }}>{half}</T>
            </View>
          ) : <T v="title1" color={ink} maxFontSizeMultiplier={1.15} style={{ marginVertical: 4 }}>No alarms</T>}
          <T v="subhead" color={ink} numberOfLines={1} style={{ fontWeight: '700' }}>{next ? when : 'Dormo sleeps in.'}</T>
          {next && <T v="subhead" color={soft} numberOfLines={1} style={{ fontWeight: '600' }}>{name}</T>}
        </>
      )}
    </PlaceCard>
  )
}
