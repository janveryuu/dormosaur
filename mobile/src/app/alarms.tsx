import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, ScrollView, Switch, View } from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { nextRing, ringMinutes, type NextRing } from '@/lib/alarms'
import { syncAlarmNotifications } from '@/lib/notifications'
import { openPaywall } from '@/lib/pro'
import { DAYS, type Alarm, type ClassEntry } from '@/lib/repo'
import { formatTime, minutesOf, splitDuration } from '@/lib/time'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'
import { Empty, NavHeader, Press, T, haptic, webThumb } from '@/ui'
import { AlarmNotice } from '@/ui/alarm-notice'
import { useNow } from '@/ui/blocks'
import { CampusScene, useSkyInk } from '@/ui/campus'
import { ChevronDown } from '@/ui/icons'
import { CrownIcon } from '@/ui/icons/dormo-icons'
import { useMyPro } from '@/ui/pro-gate'
import { DAY_NAMES } from '@/ui/schedule-header'

const LEADS: Alarm['lead'][] = [15, 30, 60]
const clock = (minutes: number) => formatTime(`${Math.floor(minutes / 60)}:${minutes % 60}`)

export default function Alarms() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const now = useNow()
  const { alarms, classes, saveAlarms } = useApp()
  const { life } = useLife()
  const on = alarms.filter(a => a.enabled).length
  const rows = alarms
    .map(alarm => { const entry = classes.find(x => x.id === alarm.classId); const start = entry?.start || alarm.time; return { alarm, entry, start, at: ringMinutes(start, alarm.lead) } })
    // By class time, so a row stays put while its lead is being changed.
    .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Class alarms" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 26, paddingBottom: insets.bottom + 32 }}>
        {alarms.length ? (
          <>
            <View style={{ gap: 12 }}>
              <Animated.View entering={rise(0)}><NextUp next={nextRing(alarms, classes, life.changes, now)} now={now} /></Animated.View>
              {on > 0 && <AlarmNotice onAllowed={() => { void syncAlarmNotifications(alarms, classes, life.changes).catch(() => Alert.alert('Check reminders', 'Some class alerts could not be scheduled. Reopen the app to retry.')) }} />}
            </View>

            <Animated.View entering={rise(1)} style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 4, paddingRight: 16 }}>
                <View style={{ flex: 1 }}>
                  <T v="title3" accessibilityRole="header">Every class</T>
                  <T v="footnote" color={c.ink2}>{on === alarms.length ? 'All on' : on ? `${on} of ${alarms.length} on` : 'All off'}</T>
                </View>
                <Switch {...webThumb} value={on > 0} onValueChange={v => { haptic.select(); void saveAlarms(alarms.map(a => ({ ...a, enabled: v }))) }}
                  trackColor={{ true: c.green, false: c.fillStrong }} thumbColor="#fff" accessibilityLabel="All alarms" />
              </View>
              <View style={[{ backgroundColor: c.card, borderRadius: radius.xl, overflow: 'hidden', borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
                {rows.map((r, i) => <AlarmRow key={r.alarm.id} alarm={r.alarm} entry={r.entry} at={r.at} last={i === rows.length - 1} />)}
              </View>
            </Animated.View>
          </>
        ) : (
          <Empty image={require('@/assets/images/sleeping-dino.webp')} title="No alarms yet" body="Add your classes and each one gets an alarm." action="Scan my schedule" onAction={() => router.replace('/scan')} />
        )}
      </ScrollView>
    </View>
  )
}

/** When the phone rings next, under the sky of that hour. Dormo sleeps until then. */
function NextUp({ next, now }: { next: NextRing<Alarm> | null; now: Date }) {
  const { c, doom } = useTheme()
  const still = useSharedValue(0)
  const sky = next?.at ?? new Date(2026, 0, 1, 23)
  const scene = useSkyInk(sky)
  const { ink, soft } = doom ? { ink: c.ink, soft: c.ink2 } : scene

  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const gap = next ? Math.round((midnight(next.at) - midnight(now)) / 86400000) : 0
  const { hours, minutes } = splitDuration(next ? next.at.getTime() - now.getTime() : 0)
  const when = gap === 0 ? (hours ? `in ${hours}h ${minutes}m` : `in ${Math.max(1, minutes)} min`) : gap === 1 ? 'Tomorrow' : next?.at.toLocaleDateString(undefined, { weekday: 'long' })
  const [time, half] = next ? clock(next.at.getHours() * 60 + next.at.getMinutes()).split(' ') : []
  const name = next ? next.alarm.code || next.alarm.subject : ''

  return (
    <View accessible accessibilityLabel={next ? `Next alarm ${time} ${half}, ${when}, for ${name}` : 'No alarms are on'}
      style={[{ minHeight: 176, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: c.card, justifyContent: 'center' }, elevation(c, 2)]}>
      {!doom && <CampusScene now={sky} scroll={still} far card />}
      {!doom && <Image source={require('@/assets/images/sleeping-dino.webp')} style={{ position: 'absolute', right: 6, bottom: -4, width: 146, height: 146 }} contentFit="contain" accessible={false} />}
      <View style={{ padding: 20, paddingRight: doom ? 20 : 142 }}>
        <T v="subhead" color={soft} style={{ fontWeight: '600' }}>{next ? 'Rings next' : 'Quiet for now'}</T>
        {next ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
            <T color={ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.1} style={{ fontSize: 46, lineHeight: 56, fontWeight: '800', letterSpacing: -1.6, fontVariant: ['tabular-nums'], flexShrink: 1 }}>{time}</T>
            <T v="headline" color={ink} maxFontSizeMultiplier={1.1} style={{ fontWeight: '700' }}>{half}</T>
          </View>
        ) : <T v="title1" color={ink} maxFontSizeMultiplier={1.15} style={{ marginVertical: 4 }}>No alarms</T>}
        <T v="subhead" color={ink} numberOfLines={1} style={{ fontWeight: '700' }}>{next ? when : 'Dormo sleeps in.'}</T>
        {next && <T v="subhead" color={soft} numberOfLines={1} style={{ fontWeight: '600' }}>{name}</T>}
      </View>
    </View>
  )
}

function AlarmRow({ alarm, entry, at, last }: { alarm: Alarm; entry?: ClassEntry; at: number; last: boolean }) {
  const { c, subject, doom } = useTheme()
  const { saveAlarm } = useApp()
  const { isPro } = useMyPro()
  const [open, setOpen] = useState(false)
  const tone = subject(alarm.color)
  const days = entry?.days ?? [alarm.day]
  const [time, half] = clock(at).split(' ')
  const name = alarm.code || alarm.subject
  const dim = alarm.enabled ? 1 : 0.5

  return (
    <Animated.View layout={layout} style={{ paddingLeft: 20, paddingRight: 16 }}>
      <View style={{ paddingVertical: 16, gap: 12, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 4, alignSelf: 'stretch', marginVertical: 3, borderRadius: 2, backgroundColor: tone.bar, opacity: dim }} />
          <View style={{ flex: 1, opacity: dim }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <T maxFontSizeMultiplier={1.2} style={{ fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.9, fontVariant: ['tabular-nums'] }}>{time}</T>
              <T v="subhead" color={c.ink2} style={{ fontWeight: '600' }}>{half}</T>
            </View>
            <T v="subhead" color={c.ink2} numberOfLines={1} style={{ fontWeight: '600' }}>{name}</T>
          </View>
          <Switch {...webThumb} value={alarm.enabled} onValueChange={v => { haptic.select(); void saveAlarm({ ...alarm, enabled: v }) }}
            trackColor={{ true: c.green, false: c.fillStrong }} thumbColor="#fff" accessibilityLabel={`Alarm for ${name}, ${time} ${half}`} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: dim }}>
          <View accessible accessibilityLabel={days.map(d => DAY_NAMES[d as keyof typeof DAY_NAMES]).join(', ')} style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
            {DAYS.map(d => {
              const has = days.includes(d)
              return (
                <View key={d} style={{ width: 23, height: 23, borderRadius: doom ? 4 : 12, alignItems: 'center', justifyContent: 'center', backgroundColor: has ? tone.bg : 'transparent' }}>
                  <T color={has ? tone.ink : c.ink3} maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 16, fontWeight: has ? '800' : '500' }}>{d[0]}</T>
                </View>
              )
            })}
          </View>
          <Press onPress={() => setOpen(!open)} hitSlop={{ top: 6, bottom: 6 }} scale={0.95} accessibilityState={{ expanded: open }} accessibilityLabel={`Rings ${alarm.lead} minutes before class. Change`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingLeft: 13, paddingRight: 9, borderRadius: radius.pill, backgroundColor: c.fill }}>
            <T v="footnote" maxFontSizeMultiplier={1.15} style={{ fontWeight: '600' }}>{alarm.lead} min before</T>
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronDown size={15} color={c.ink2} strokeWidth={2.8} /></View>
          </Press>
        </View>

        {open && (
          <Animated.View entering={fade(0, 200)} accessibilityRole="radiogroup" accessibilityLabel="How early it rings" style={{ flexDirection: 'row', gap: 8 }}>
            {LEADS.map(lead => {
              // Free: 15 min before every class. Pro: choose per class.
              const locked = !isPro && lead !== 15
              const picked = alarm.lead === lead
              return (
                <Press key={lead} haptics={false} scale={0.94} accessibilityRole="radio" accessibilityState={{ checked: picked }} accessibilityLabel={`${lead} minutes before${locked ? ', Pro' : ''}`}
                  onPress={() => { if (picked) return; if (locked) { openPaywall('alarms'); return } haptic.select(); void saveAlarm({ ...alarm, lead }) }}
                  style={{ flex: 1, height: 44, borderRadius: radius.md, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: picked ? c.green : c.fill }}>
                  <T v="subhead" color={picked ? c.onGreen : c.ink} maxFontSizeMultiplier={1.15} style={{ fontWeight: '700' }}>{lead} min</T>
                  {locked && <CrownIcon size={15} />}
                </Press>
              )
            })}
          </Animated.View>
        )}
      </View>
    </Animated.View>
  )
}
