import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, ScrollView, Switch, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { nextRing, ringMinutes } from '@/lib/alarms'
import { syncAlarmNotifications } from '@/lib/notifications'
import { openPaywall } from '@/lib/pro'
import { type Alarm, type ClassEntry } from '@/lib/repo'
import { minutesOf } from '@/lib/time'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'
import { Empty, NavHeader, Press, T, haptic, webThumb } from '@/ui'
import { Liquid } from '@/ui/liquid'
import { AlarmNotice } from '@/ui/alarm-notice'
import { DayDots, useNow } from '@/ui/blocks'
import { ChevronDown } from '@/ui/icons'
import { NextRingCard, clock } from '@/ui/next-ring'
import { GoldCrown } from '@/ui/pro-badge'
import { useMyPro } from '@/ui/pro-gate'

const LEADS: Alarm['lead'][] = [15, 30, 60]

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
              <Animated.View entering={rise(0)}><NextRingCard next={nextRing(alarms, classes, life.changes, now)} now={now} /></Animated.View>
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

function AlarmRow({ alarm, entry, at, last }: { alarm: Alarm; entry?: ClassEntry; at: number; last: boolean }) {
  const { c, subject } = useTheme()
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
          <DayDots days={days} tone={tone} />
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
                  style={{ flex: 1, height: 44, borderRadius: radius.md, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: picked ? c.jewel : c.fill }}>
                  {picked && <Liquid small round={radius.md} />}
                  <T v="subhead" color={picked ? c.onGreen : c.ink} maxFontSizeMultiplier={1.15} style={{ fontWeight: '700' }}>{lead} min</T>
                  {locked && <GoldCrown size={15} />}
                </Press>
              )
            })}
          </Animated.View>
        )}
      </View>
    </Animated.View>
  )
}
