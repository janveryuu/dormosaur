import { LinearGradient } from 'expo-linear-gradient'
import { router, useIsFocused, useLocalSearchParams } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState, type ReactNode } from 'react'
import { Alert, Platform, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { proApi, type PaidPlan } from '@/lib/api'
import { COMPARE, PLANS, REASONS, WALLETS, daysLeft, pro } from '@/lib/pro'
import { Button, Panel, Press, T, haptic } from '@/ui'
import { Check, X } from '@/ui/icons'
import { AlarmIcon, AlertGlyph, BasketIcon, CopilotIcon, CrownIcon, FileIcon, ReceiptIcon, ScanIcon, SparkleGlyph, WallpaperIcon, WidgetsIcon } from '@/ui/icons/dormo-icons'
import { PRO } from '@/ui/pro-badge'
import { useMyPro } from '@/ui/pro-gate'

const PLAN_NAME: Record<string, string> = { trial: 'Free trial', monthly: 'Monthly', semester: 'Semester', lifetime: 'Lifetime' }
const ICON: Record<(typeof COMPARE)[number]['id'], (p: { size?: number }) => ReactNode> = {
  scan: ScanIcon, syllabus: FileIcon, copilot: CopilotIcon, meals: BasketIcon, alarms: AlarmIcon, widgets: WidgetsIcon, wallpaper: WallpaperIcon,
}
const STARS = [['13%', 78, 17], ['80%', 62, 22], ['25%', 128, 11], ['71%', 134, 13], ['89%', 112, 10]] as const

/** Dormosaur Pro: 7-day trial, plan picker, and the student's payment status. */
export default function Pro() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { reason } = useLocalSearchParams<{ reason?: string }>()
  const { status, isPro, userId, demo } = useMyPro()
  const focused = useIsFocused()
  const [plan, setPlan] = useState<PaidPlan>('semester')
  const [busy, setBusy] = useState(false)
  const chosen = PLANS.find(p => p.id === plan)!
  const pending = status?.pendingPayment
  const trial = !isPro && !pending && status?.trialAvailable !== false
  const left = daysLeft(status?.endsAt ?? null)
  const pitch = isPro
    ? { title: 'You’re Pro', body: status?.lifetime ? 'Yours forever. Thank you!' : `${PLAN_NAME[status?.plan ?? ''] ?? 'Active'}, ${left} ${left === 1 ? 'day' : 'days'} left` }
    : pending ? { title: 'Almost Pro', body: 'We have your receipt.' }
    : (reason && REASONS[reason]) || { title: 'Do more with Pro', body: 'Everything Dormosaur can do.' }

  const startTrial = async () => {
    if (busy || !userId) return
    setBusy(true)
    try {
      if (demo) throw new Error('Sign in to start your free trial.')
      pro.apply(userId, await proApi.startTrial())
      haptic.success()
      Alert.alert('Pro is on', `Everything is unlocked for ${status?.trialDays ?? 7} days.`, [{ text: 'Let’s go', onPress: () => router.back() }])
    } catch (e) {
      Alert.alert('Trial not started', e instanceof Error ? e.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      {focused && <StatusBar style="light" />}
      <ScrollView contentContainerStyle={{ paddingBottom: 28 + (pending || status?.lifetime ? insets.bottom : 0) }} bounces={false} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={PRO.deep} style={{ paddingTop: (Platform.OS === 'ios' ? 0 : insets.top) + 26, paddingBottom: 54, paddingHorizontal: 28, alignItems: 'center', gap: 14 }}>
          {STARS.map(([x, y, size]) => <View key={x} pointerEvents="none" style={{ position: 'absolute', left: x, top: y + (Platform.OS === 'ios' ? 0 : insets.top) }}><SparkleGlyph size={size} color="rgba(255,226,150,0.75)" /></View>)}
          <Animated.View entering={rise(0)}><Emblem /></Animated.View>
          <Animated.View entering={rise(1)} style={{ alignItems: 'center', gap: 6 }}>
            <T v="title1" color="#FFFFFF" center accessibilityRole="header">{pitch.title}</T>
            <T v="callout" color={PRO.soft} center style={{ maxWidth: 320 }}>{pitch.body}</T>
          </Animated.View>
        </LinearGradient>

        <View style={{ marginTop: -28, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, backgroundColor: c.grouped, paddingHorizontal: 20, paddingTop: 22, gap: 24 }}>
          {pending && (
            <Notice icon={<ReceiptIcon size={40} />} title="We’re checking your payment"
              body={`₱${pending.amount} with ${WALLETS.find(w => w.id === pending.wallet)?.name}. It usually takes less than 24 hours, and we’ll notify you.`} />
          )}
          {!pending && status?.lastRejection && (
            <Notice danger icon={<AlertGlyph size={36} color={c.danger} />} title="Last payment wasn’t approved" body={status.lastRejection.reason} />
          )}

          {!pending && !status?.lifetime && (
            <Animated.View entering={rise(2)} accessibilityRole="radiogroup" style={{ gap: 10 }}>
              {isPro && <T v="subhead" color={c.ink2} style={{ paddingHorizontal: 4 }}>Add more time. It starts after this plan ends.</T>}
              {PLANS.map(p => <PlanRow key={p.id} plan={p} on={p.id === plan} onPress={() => setPlan(p.id)} />)}
            </Animated.View>
          )}

          <Animated.View entering={rise(3)} style={{ gap: 12 }}>
            <T v="title3" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>What you get</T>
            <Panel>
              {COMPARE.map((f, i) => {
                const Icon = ICON[f.id]
                return (
                  <View key={f.id} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 18 }}>
                    <Icon size={34} />
                    <View style={{ flex: 1, minHeight: 68, justifyContent: 'center', gap: 1, paddingVertical: 11, paddingRight: 16, borderBottomWidth: i === COMPARE.length - 1 ? 0 : 1, borderColor: c.line }}>
                      <T v="headline">{f.pro}</T>
                      <T v="subhead" color={c.ink2}>Free has {f.free}</T>
                    </View>
                  </View>
                )
              })}
            </Panel>
          </Animated.View>
        </View>
      </ScrollView>

      <Press onPress={() => router.back()} hitSlop={8} accessibilityLabel="Close"
        style={{ position: 'absolute', left: 16, top: (Platform.OS === 'ios' ? 0 : insets.top) + 14, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <X size={20} color="#FFFFFF" strokeWidth={2.8} />
      </Press>

      {!pending && !status?.lifetime && (
        <View style={[{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: Math.max(insets.bottom, 10) + 6, gap: 8, backgroundColor: c.scheme === 'dark' ? c.elevated : c.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }, elevation(c, 3)]}>
          {trial ? (
            <>
              <Button title={`Try free for ${status?.trialDays ?? 7} days`} onPress={startTrial} loading={busy} />
              <Button title={`Pay ₱${chosen.amount} now`} kind="ghost" size="md" disabled={busy} onPress={() => router.push({ pathname: '/pay', params: { plan } })} />
              <T v="footnote" color={c.ink2} center>No payment needed. No auto-renewal.</T>
            </>
          ) : (
            <>
              <Button title={isPro ? `Add ${chosen.name}, ₱${chosen.amount}` : `Get ${chosen.name}, ₱${chosen.amount}`} onPress={() => router.push({ pathname: '/pay', params: { plan } })} />
              <T v="footnote" color={c.ink2} center>GCash, Maya, MariBank or GoTyme. No auto-renewal.</T>
            </>
          )}
        </View>
      )}
    </View>
  )
}

function PlanRow({ plan: p, on, onPress }: { plan: (typeof PLANS)[number]; on: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={() => { haptic.select(); onPress() }} haptics={false} scale={0.98} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${p.name}, ₱${p.amount}. ${p.note}${p.tag ? `. ${p.tag}` : ''}`}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 2, borderColor: on ? c.green : c.scheme === 'dark' ? c.line : 'transparent', backgroundColor: on ? c.greenSoft : c.card }, !on && elevation(c, 1)]}>
      <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.green : 'transparent', borderWidth: on ? 0 : 2, borderColor: c.fillStrong }}>
        {on && <Check size={15} color={c.onGreen} strokeWidth={3.5} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 }}>
          <T v="headline">{p.name}</T>
          {p.tag && (
            <LinearGradient colors={PRO.gold} style={{ paddingHorizontal: 9, paddingVertical: 2, borderRadius: radius.pill }}>
              <T v="caption" color={PRO.onGold} maxFontSizeMultiplier={1.15} style={{ fontWeight: '700' }}>{p.tag}</T>
            </LinearGradient>
          )}
        </View>
        <T v="footnote" color={c.ink2}>{p.note}</T>
      </View>
      <T v="title2" maxFontSizeMultiplier={1.15} style={{ fontVariant: ['tabular-nums'] }}>₱{p.amount}</T>
    </Press>
  )
}

function Notice({ icon, title, body, danger }: { icon: ReactNode; title: string; body: string; danger?: boolean }) {
  const { c } = useTheme()
  return (
    <Panel style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }, danger && { backgroundColor: c.dangerSoft, borderWidth: 0 }]}>
      {icon}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="headline">{title}</T>
        <T v="subhead" color={c.ink2}>{body}</T>
      </View>
    </Panel>
  )
}

/** The gold crown in a soft ring of its own light. */
function Emblem() {
  return (
    <View style={{ width: 116, height: 116, borderRadius: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,226,150,0.08)' }}>
      <View style={{ width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,226,150,0.12)', borderWidth: 1, borderColor: PRO.edge }}>
        <CrownIcon size={56} />
      </View>
    </View>
  )
}
