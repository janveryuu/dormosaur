import { router } from 'expo-router'
import * as Linking from 'expo-linking'
import { useState } from 'react'
import { Alert, Platform, ScrollView, Switch, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise } from '@/design/motion'
import { elevation, radius, useTheme, type ThemePref } from '@/design/theme'
import { useSeason } from '@/event/season'
import { changeTheme } from '@/event/theme-change'
import { useApp } from '@/state/app'
import { proApi } from '@/lib/api'
import { installedVersionName } from '@/lib/app-update'
import { LargeTitle, Press, Segmented, T, webThumb } from '@/ui'
import { Avatar } from '@/ui/avatar'
import { ChevronRight } from '@/ui/icons'
import {
  AlarmIcon, CalendarTab, CopilotIcon, FeedbackIcon, HeartIcon, HelpIcon, LogoutIcon, PrivacyIcon, ResetGlyph, ScanIcon, TasksIcon, TrashGlyph, WallpaperIcon, WidgetsIcon, type DuoIcon,
} from '@/ui/icons/dormo-icons'
import { Liquid, glow } from '@/ui/liquid'
import { ProBadge } from '@/ui/pro-badge'
import { TAB_CLEARANCE } from '@/ui/tab-bar'
import { useMyPro } from '@/ui/pro-gate'
import { daysLeft, pro } from '@/lib/pro'

const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@dormosaur.app'
const SITE = (process.env.EXPO_PUBLIC_API_URL || 'https://dormosaur.xyz').replace(/\/$/, '')
const write = (subject: string) => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`)
  .catch(() => Alert.alert('No email app found', `Write to us at ${SUPPORT_EMAIL}.`))

/** The Settings tab: profile, Pro, schedule tools, appearance and account. */
export default function Settings() {
  const { c, pref, setPref, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { profile, session, signOut, demo } = useApp()
  const name = profile?.name || 'Student'
  const details = [profile?.year, profile?.school].filter(Boolean).join(' · ')
  const { isPro } = useMyPro()
  const { phase, saved, update, takeover } = useSeason()
  const [restoring, setRestoring] = useState(false)

  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert('Could not open the page', 'Check your connection and try again.'))

  const restorePro = async () => {
    if (restoring) return
    if (demo || !session?.user.id) {
      Alert.alert('Sign in needed', 'Sign in to check your Pro plan.')
      return
    }
    setRestoring(true)
    try {
      const latest = await proApi.status()
      pro.apply(session.user.id, latest)
      if (latest.isPro) {
        Alert.alert('Pro restored', latest.lifetime ? 'Your Lifetime Pro plan is active.' : 'Your Dormosaur Pro plan is active.')
      } else if (latest.pendingPayment) {
        Alert.alert('Payment under review', `Your ₱${latest.pendingPayment.amount} payment is still being checked.`)
      } else {
        Alert.alert('No Pro plan found', 'This account is on the Free plan.')
      }
    } catch {
      Alert.alert('Could not check your plan', 'Check your connection and try again.')
    } finally {
      setRestoring(false)
    }
  }

  const askSignOut = () => Alert.alert('Sign out?', 'Your classes and tasks stay saved to your account.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: () => { void signOut() } },
  ])
  const askDelete = () => Alert.alert('Delete your account?', `This removes your account and everything in it. Send the request from ${session?.user.email ?? 'your account email'} and we will take care of it.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Write the email', style: 'destructive', onPress: () => { void write('Delete my Dormosaur account') } },
  ])

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped, paddingTop: insets.top }}>
      <LargeTitle title="Settings" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, gap: 28, paddingBottom: TAB_CLEARANCE + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)}>
          <Press onPress={() => router.push('/profile')} scale={0.98} accessibilityLabel="Edit profile"
            style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: c.card }, elevation(c, 1)]}>
            <Avatar size={60} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T v="headline" numberOfLines={1} style={{ fontSize: 19, fontWeight: '700', flexShrink: 1 }}>{name}</T>
                {isPro && <ProBadge />}
              </View>
              <T v="subhead" color={c.ink2} numberOfLines={1}>{demo ? 'Preview mode' : session?.user.email}</T>
              {!!details && <T v="footnote" color={c.ink3} numberOfLines={1}>{details}</T>}
            </View>
            <ChevronRight size={20} color={c.ink3} />
          </Press>
        </Animated.View>

        <Animated.View entering={rise(1)}>
          <ProCard onPress={() => router.push('/pro')} />
        </Animated.View>

        <Animated.View entering={rise(2)}>
          <Section title="My schedule">
            <Item icon={CalendarTab} title="Manage classes" onPress={() => router.navigate('/schedule')} />
            <Item icon={TasksIcon} title="Tasks and deadlines" onPress={() => router.push('/tasks')} />
            <Item icon={ScanIcon} title="Scan a schedule" onPress={() => router.push('/scan')} />
            <Item icon={AlarmIcon} title="Class alarms" onPress={() => router.push('/alarms')} last />
          </Section>
        </Animated.View>

        {Platform.OS !== 'web' && <Animated.View entering={rise(3)}>
          <Section title="Home and lock screen">
            <Item icon={WidgetsIcon} title="Widgets" onPress={() => router.push('/widgets')} />
            <Item icon={WallpaperIcon} title="Schedule wallpaper" onPress={() => router.push('/wallpaper')} last />
          </Section>
        </Animated.View>}

        <Animated.View entering={rise(4)}>
          <Section title="Student">
            <Item icon={CopilotIcon} title="Copilot" onPress={() => router.push('/copilot')} last />
          </Section>
        </Animated.View>

        {phase === 'live' && (
          <Animated.View entering={rise(5)} style={{ gap: 10 }}>
            <Label>Theme</Label>
            <Segmented<'original' | 'event'> value={takeover ? 'event' : 'original'}
              onChange={changeTheme}
              options={[{ value: 'original', label: 'Original' }, { value: 'event', label: 'Doomosaur event' }]} />
            <T v="footnote" color={c.ink3} style={{ marginLeft: 4 }}>
              {takeover ? 'Doomosaur rules your app until Jan 10. Switch back any time.' : 'Your normal Dormosaur look. The event stays hidden until you switch.'}
            </T>
            {takeover && <Section><Toggle title="Event sounds" on={saved.sound} onChange={sound => update({ sound })} last /></Section>}
          </Animated.View>
        )}

        {phase !== 'live' && saved.farewell && (
          <Animated.View entering={rise(5)}>
            <Section title="Doomosaur">
              <Toggle title="Dormo wears the costume" on={saved.costume} onChange={costume => update({ costume })} last />
            </Section>
          </Animated.View>
        )}

        <Animated.View entering={rise(5)} style={{ gap: 10, opacity: doom ? 0.5 : 1 }} pointerEvents={doom ? 'none' : 'auto'}>
          <Label>{doom ? 'Appearance (switch to Original to change)' : 'Appearance'}</Label>
          <Segmented<ThemePref> value={pref} onChange={setPref} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </Animated.View>

        <Animated.View entering={rise(6)}>
          <Section title="App">
            <Item icon={HelpIcon} title="Help and FAQ" onPress={() => open(`${SITE}/docs/faq`)} />
            <Item icon={HeartIcon} title="Rate Dormosaur" onPress={() => open(SITE)} />
            <Item icon={FeedbackIcon} title="Send feedback" onPress={() => { void write('Dormosaur feedback') }} />
            <Item icon={PrivacyIcon} title="Privacy" onPress={() => open(`${SITE}/privacy`)} />
            <Item icon={ResetGlyph} title={restoring ? 'Checking your plan' : 'Restore Pro'} onPress={restorePro} last />
          </Section>
        </Animated.View>

        {!demo && (
          <Section>
            <Item icon={LogoutIcon} title="Sign out" destructive onPress={askSignOut} />
            <Item icon={TrashGlyph} title="Delete account" destructive last onPress={askDelete} />
          </Section>
        )}
        {!!installedVersionName && <T v="footnote" center color={c.ink2}>Dormosaur {installedVersionName}</T>}
      </ScrollView>
    </View>
  )
}

function ProCard({ onPress }: { onPress: () => void }) {
  const { c, doom } = useTheme()
  const { status, isPro } = useMyPro()
  const left = daysLeft(status?.endsAt ?? null)
  const plan = status?.plan === 'trial' ? 'Free trial' : status?.plan ? status.plan[0].toUpperCase() + status.plan.slice(1) : 'Pro'
  const line = isPro
    ? (status?.lifetime ? `${plan}, yours forever` : `${plan}, ${left} ${left === 1 ? 'day' : 'days'} left`)
    : status?.pendingPayment ? `₱${status.pendingPayment.amount} payment under review`
    : status?.trialAvailable === false ? 'From ₱29. Pay with GCash, Maya and more.'
    : '7 days free, then from ₱29. No auto-renewal.'
  const cta = isPro ? 'Manage Pro' : status?.pendingPayment ? 'View status' : status?.trialAvailable === false ? 'Get Pro' : 'Try Pro free'
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={`Dormosaur Pro. ${line}. ${cta}`} style={[{ borderRadius: radius.xl, backgroundColor: doom ? '#12613F' : c.jewel, padding: 20, gap: 14 }, glow(c)]}>
      <Liquid round={radius.xl} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <T v="title3" color="#FFFFFF">Dormosaur Pro</T>
        <ProBadge />
      </View>
      <T v="callout" color="#E3F5EB" style={{ fontWeight: '500' }}>{line}</T>
      <View style={{ height: 48, borderRadius: radius.pill, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <T v="headline" color="#0B6A40" style={{ fontWeight: '700' }}>{cta}</T>
      </View>
    </Press>
  )
}

function Label({ children }: { children: string }) {
  const { c } = useTheme()
  return <T v="footnote" color={c.ink3} style={{ marginLeft: 4, fontWeight: '600' }}>{children}</T>
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  const { c } = useTheme()
  return (
    <View style={{ gap: 10 }}>
      {title && <Label>{title}</Label>}
      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, overflow: 'hidden', borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }}>{children}</View>
    </View>
  )
}

function Toggle({ title, on, onChange, last }: { title: string; on: boolean; onChange: (on: boolean) => void; last?: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginLeft: 16, paddingRight: 14, borderBottomWidth: last ? 0 : 0.5, borderColor: c.line }}>
      <T v="body" style={{ flex: 1, fontWeight: '500' }}>{title}</T>
      <Switch {...webThumb} value={on} onValueChange={onChange} accessibilityLabel={title} trackColor={{ true: c.green, false: c.fillStrong }} thumbColor="#fff" />
    </View>
  )
}

function Item({ icon: Icon, title, onPress, last, destructive }: { icon: DuoIcon; title: string; onPress: () => void; last?: boolean; destructive?: boolean }) {
  const { c } = useTheme()
  const tint = destructive ? c.danger : c.green
  return (
    <Press onPress={onPress} scale={0.985} accessibilityLabel={title}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, gap: 14 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: destructive ? c.dangerSoft : c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={21} color={tint} />
        </View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingRight: 14, borderBottomWidth: last ? 0 : 0.5, borderColor: c.line }}>
          <T v="body" color={destructive ? c.danger : c.ink} style={{ flex: 1, fontWeight: '500' }}>{title}</T>
          {!destructive && <ChevronRight size={18} color={c.ink3} />}
        </View>
      </View>
    </Press>
  )
}
