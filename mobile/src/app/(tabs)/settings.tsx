import { LinearGradient } from 'expo-linear-gradient'
import * as Linking from 'expo-linking'
import { router } from 'expo-router'
import { Children, isValidElement, useState, type ReactNode } from 'react'
import { Alert, Platform, Switch, View } from 'react-native'
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { useSeason } from '@/event/season'
import { proApi } from '@/lib/api'
import { installedVersionName } from '@/lib/app-update'
import { daysLeft, pro } from '@/lib/pro'
import { useApp } from '@/state/app'
import { LargeTitle, Press, T, webThumb } from '@/ui'
import { Avatar } from '@/ui/avatar'
import { useColumnWidth } from '@/ui/campus'
import { ChevronRight } from '@/ui/icons'
import {
  AlarmIcon, CopilotIcon, CrownIcon, FeedbackIcon, HelpIcon, PrivacyIcon, ScanIcon, TasksIcon, WallpaperIcon, WidgetsIcon,
} from '@/ui/icons/dormo-icons'
import { AppearancePicker, ThemePicker } from '@/ui/look-picker'
import { PRO, ProBadge } from '@/ui/pro-badge'
import { useMyPro } from '@/ui/pro-gate'
import { TAB_CLEARANCE } from '@/ui/tab-bar'

const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@dormosaur.app'
const SITE = (process.env.EXPO_PUBLIC_API_URL || 'https://dormosaur.xyz').replace(/\/$/, '')
const PAD = 16

const openSite = (path: string) => Linking.openURL(SITE + path).catch(() => Alert.alert('Could not open the page', 'Check your connection and try again.'))
const write = (subject: string) => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`)
  .catch(() => Alert.alert('No email app found', `Write to us at ${SUPPORT_EMAIL}.`))

/** Profile, Pro, tools, the app's look, help and account. */
export default function Settings() {
  const { c, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const room = useColumnWidth() - 40 - PAD * 2
  const { profile, session, signOut, demo, deadlines, alarms } = useApp()
  const { isPro } = useMyPro()
  const { phase, saved, update, takeover } = useSeason()
  const [restoring, setRestoring] = useState(false)
  const scroll = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(e => { scroll.set(e.contentOffset.y) })
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [28, 52], [0, 1], 'clamp') }))

  const name = profile?.name || 'Student'
  const details = [profile?.year, profile?.school].filter(Boolean).join(' · ')
  const due = deadlines.filter(d => !d.completed).length
  const ringing = alarms.filter(a => a.enabled).length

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
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: TAB_CLEARANCE + insets.bottom }}>
        <LargeTitle title="Settings" />
        <View style={{ paddingHorizontal: 20, gap: 30 }}>
          <Animated.View entering={rise(0)} style={{ gap: 12 }}>
            <Press onPress={() => router.push('/profile')} scale={0.98} accessibilityLabel={`${name}. Edit profile`}
              style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: PAD, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
              <Avatar size={64} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <T v="title3" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T>
                  {isPro && <ProBadge small />}
                </View>
                {!!details && <T v="subhead" color={c.ink2} numberOfLines={2}>{details}</T>}
                <T v="footnote" color={c.ink2} numberOfLines={1}>{demo ? 'Preview mode' : session?.user.email}</T>
              </View>
              <ChevronRight size={20} color={c.ink3} strokeWidth={2.6} />
            </Press>
            <ProCard />
          </Animated.View>

          <Animated.View entering={rise(1)}>
            <Group title="Tools">
              <Item icon={TasksIcon} title="Tasks" value={due ? `${due} to do` : 'All done'} onPress={() => router.push('/tasks')} />
              <Item icon={AlarmIcon} title="Class alarms" value={ringing ? `${ringing} on` : 'Off'} onPress={() => router.push('/alarms')} />
              <Item icon={ScanIcon} title="Scan a schedule" onPress={() => router.push('/scan')} />
              <Item icon={CopilotIcon} title="Copilot" onPress={() => router.push('/copilot')} />
              {Platform.OS !== 'web' && <Item icon={WidgetsIcon} title="Widgets" onPress={() => router.push('/widgets')} />}
              {Platform.OS !== 'web' && <Item icon={WallpaperIcon} title="Schedule wallpaper" onPress={() => router.push('/wallpaper')} />}
            </Group>
          </Animated.View>

          {phase === 'live' && (
            <Animated.View entering={rise(2)}>
              <Group title="Theme" note={takeover ? 'Doomosaur rules your app until Jan 10. Light and dark come back with Original.' : 'Your normal look. The event stays hidden until you switch.'}>
                <Pad><ThemePicker width={room} event={takeover} onChange={theme => update({ met: true, theme })} /></Pad>
                {takeover && <Toggle title="Event sounds" on={saved.sound} onChange={sound => update({ sound })} />}
              </Group>
            </Animated.View>
          )}

          {!doom && (
            <Animated.View entering={rise(3)}>
              <Group title="Appearance" note="Auto follows your phone.">
                <Pad><AppearancePicker width={room} /></Pad>
                {phase !== 'live' && saved.farewell && <Toggle title="Dormo wears the costume" on={saved.costume} onChange={costume => update({ costume })} />}
              </Group>
            </Animated.View>
          )}

          <Animated.View entering={rise(4)}>
            <Group title="Help">
              <Item icon={HelpIcon} title="Help and FAQ" onPress={() => openSite('/docs/faq')} />
              <Item icon={FeedbackIcon} title="Send feedback" onPress={() => write('Dormosaur feedback')} />
              {!isPro && <Item icon={CrownIcon} title="Restore Pro" value={restoring ? 'Checking…' : undefined} onPress={restorePro} />}
              <Item icon={PrivacyIcon} title="Privacy" onPress={() => openSite('/privacy')} />
            </Group>
          </Animated.View>

          {!demo && (
            <Group title="Account">
              <Item title="Sign out" onPress={askSignOut} />
              <Item title="Delete account" danger onPress={askDelete} />
            </Group>
          )}

          {!!installedVersionName && <T v="footnote" center color={c.ink2}>Dormosaur {installedVersionName}</T>}
        </View>
      </Animated.ScrollView>

      {/* The title shrinks into a bar once the big one has scrolled away. */}
      <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 46, paddingTop: insets.top, alignItems: 'center', justifyContent: 'center', backgroundColor: c.grouped, borderBottomWidth: 0.5, borderColor: c.line }, bar]}>
        <T v="headline" maxFontSizeMultiplier={1.2}>Settings</T>
      </Animated.View>
    </View>
  )
}

function ProCard() {
  const { status, isPro } = useMyPro()
  const left = daysLeft(status?.endsAt ?? null)
  const plan = status?.plan === 'trial' ? 'Free trial' : status?.plan ? status.plan[0].toUpperCase() + status.plan.slice(1) : 'Pro'
  const trial = status?.trialAvailable !== false
  const line = isPro ? (status?.lifetime ? `${plan}, yours forever` : `${plan}, ${left} ${left === 1 ? 'day' : 'days'} left`)
    : status?.pendingPayment ? `₱${status.pendingPayment.amount} payment under review`
    : trial ? `${status?.trialDays ?? 7} days free, then from\u00A0₱29` : 'From ₱29, no auto-renewal'
  const action = isPro ? 'Manage' : status?.pendingPayment ? 'View' : trial ? 'Try free' : 'Get Pro'
  return (
    <Press onPress={() => router.push('/pro')} scale={0.98} accessibilityLabel={`Dormosaur Pro. ${line}. ${action}`}
      style={{ borderRadius: radius.xl, shadowColor: '#06291B', shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 5 }}>
      <LinearGradient colors={PRO.deep} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: PAD, borderRadius: radius.xl, borderWidth: 1, borderColor: PRO.edge }}>
        <CrownIcon size={34} />
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" color="#FFFFFF" style={{ fontWeight: '700' }}>Dormosaur Pro</T>
          <T v="footnote" color={PRO.soft}>{line}</T>
        </View>
        <LinearGradient colors={PRO.gold} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ height: 38, paddingHorizontal: 16, borderRadius: radius.pill, justifyContent: 'center' }}>
          <T v="subhead" color={PRO.onGold} maxFontSizeMultiplier={1.15} style={{ fontWeight: '700' }}>{action}</T>
        </LinearGradient>
      </LinearGradient>
    </Press>
  )
}

/** One card of rows, with a hairline between each. */
function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const { c } = useTheme()
  const rows = Children.toArray(children).filter(isValidElement)
  return (
    <View style={{ gap: 10 }}>
      <T v="headline" accessibilityRole="header" style={{ marginLeft: 4, fontWeight: '700' }}>{title}</T>
      <View style={{ backgroundColor: c.card, borderRadius: radius.xl, overflow: 'hidden', borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }}>
        {rows.map((row, i) => (
          <View key={row.key}>
            {i > 0 && <View style={{ position: 'absolute', zIndex: 1, top: 0, left: PAD, right: PAD, height: 0.5, backgroundColor: c.line }} />}
            {row}
          </View>
        ))}
      </View>
      {note && <T v="footnote" color={c.ink2} style={{ marginHorizontal: 4 }}>{note}</T>}
    </View>
  )
}

const Pad = ({ children }: { children: ReactNode }) => <View style={{ padding: PAD }}>{children}</View>

function Toggle({ title, on, onChange }: { title: string; on: boolean; onChange: (on: boolean) => void }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: PAD }}>
      <T v="body" style={{ flex: 1, fontWeight: '500' }}>{title}</T>
      <Switch {...webThumb} value={on} onValueChange={onChange} accessibilityLabel={title} trackColor={{ true: c.green, false: c.fillStrong }} thumbColor="#fff" />
    </View>
  )
}

function Item({ icon: Icon, title, value, onPress, danger }: { icon?: (p: { size?: number }) => ReactNode; title: string; value?: string; onPress: () => void; danger?: boolean }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} scale={0.985} accessibilityLabel={value ? `${title}, ${value}` : title}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingHorizontal: PAD, paddingVertical: 8 }}>
      {Icon && <Icon size={32} />}
      <T v="body" color={danger ? c.danger : c.ink} style={{ flex: 1, fontWeight: '500' }}>{title}</T>
      {value && <T v="subhead" color={c.ink2} style={{ fontVariant: ['tabular-nums'] }}>{value}</T>}
      {Icon && <ChevronRight size={18} color={c.ink3} strokeWidth={2.6} />}
    </Press>
  )
}
