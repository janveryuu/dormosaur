import * as Clipboard from 'expo-clipboard'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router, useLocalSearchParams } from 'expo-router'
import {
  BookOpen,
  ChevronLeft,
  Check,
  Clock3,
  Coffee,
  Copy,
  EyeOff,
  KeyRound,
  Lock,
  MoreHorizontal,
  QrCode,
  Send,
  Sparkles,
  UserPlus,
  Utensils,
  WifiOff,
  X,
  type LucideIcon,
} from '@/ui/icons'
import { useEffect, useRef, useState } from 'react'
import { ScrollView, Share, Switch, TextInput, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle } from 'react-native-svg'
import { layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import {
  CODE_ALPHABET,
  dayLabel,
  friendStatus,
  slotLabel,
  useCircle,
  type Activity,
  type Friend,
  type Plan,
} from '@/lib/circle'
import { commonSlots } from '@/lib/live'
import { supabase } from '@/lib/supabase'
import { ThroneCard } from '@/event/pieces'
import { useSeason } from '@/event/season'
import { useLife } from '@/state/life'
import { Button, Press, T, haptic, webThumb } from '@/ui'
import { BottomSheet } from '@/ui/bottom-sheet'
import { AvatarStack, FriendAvatar } from '@/ui/friend-avatar'
import { notice } from '@/ui/notice'
import { InviteCardSheet } from '@/ui/invite-card'

const ACTIVITIES: { name: Activity; icon: LucideIcon; tint: string; ink: string; line: string }[] = [
  { name: 'Lunch', icon: Utensils, tint: '#FBEFE4', ink: '#8A4B14', line: 'Grab food together' },
  { name: 'Study', icon: BookOpen, tint: '#E9F0FB', ink: '#1E3A66', line: 'Same table, quiet focus' },
  { name: 'Hang out', icon: Coffee, tint: '#FAEBEF', ink: '#702A40', line: 'Coffee, walk, chill' },
]
const activity = (name: string) => ACTIVITIES.find((a) => a.name === name) ?? ACTIVITIES[0]

export default function Circles() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { phase } = useSeason()
  const params = useLocalSearchParams<{ code?: string; focus?: string }>()
  const { me, snap, status, refresh, run, mine, firstName, now } = useCircle()
  const [busy, setBusy] = useState('')
  const [code, setCode] = useState<{ value: string; expires: number } | null>(null)
  const [card, showCard] = useState(false)
  const [entering, setEntering] = useState(!!params.code)
  const [picked, pick] = useState<number | null>(null)

  const friends = snap?.friends ?? []
  const plans = snap?.plans ?? []
  const breaks = commonSlots([mine, ...friends.map((f) => f.slots ?? [])])
  // Any half-hour where you and at least one friend are free.
  const together = mine
    .map((slot) => ({ slot, people: friends.filter((f) => f.slots?.includes(slot)) }))
    .filter((x) => x.people.length)
    .slice(0, 8)

  async function act(key: string, op: string, args: Record<string, unknown> = {}, done?: string) {
    if (busy) return null
    setBusy(key)
    const result = await run(op, args)
    setBusy('')
    if (result.error) {
      haptic.warn()
      notice(result.error)
      return null
    }
    haptic.success()
    if (done) notice(done)
    return result
  }

  async function createCode() {
    const result = await act('code', 'code', { name: firstName })
    if (!result) return
    const value = String(result.value)
    setCode({ value, expires: Date.now() + 15 * 60000 })
    showCard(true)
  }

  const toggleShare = (on: boolean) =>
    act('share', 'publish', { slots: on ? mine : [] }, on ? undefined : 'Your free time is hidden from friends.')

  if (!me)
    return (
      <Shell top={insets.top}>
        <EmptyCard image={require('@/assets/mascots/dormosaur-greeting.webp')} title="Sign in to use Circles" body="Circles connects you with classmates to find breaks you share." />
      </Shell>
    )

  return (
    <Shell top={insets.top}>
      <Press onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} accessibilityLabel="Back" scale={0.9} hitSlop={6}
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', marginBottom: -10 }}>
        <ChevronLeft size={22} color={c.ink} />
      </Press>
      <Animated.View entering={rise(0)} style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 4 }}>
        <View style={{ flex: 1 }}>
          <T v="overline" color={c.green} style={{ textTransform: 'uppercase' }}>
            {friends.length ? `${friends.length} ${friends.length === 1 ? 'friend' : 'friends'}` : 'Friends'}
          </T>
          <T v="largeTitle" accessibilityRole="header">Circles</T>
        </View>
        <Press
          onPress={() => (code ? showCard(true) : createCode())}
          disabled={!!busy}
          accessibilityLabel="Invite a friend"
          scale={0.9}
          style={[{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center', marginBottom: 2 }, elevation(c, 2)]}
        >
          <UserPlus size={21} color={c.onGreen} strokeWidth={2.4} />
        </Press>
      </Animated.View>

      <Animated.View entering={rise(1)}>
        <Hero
          shared={!!snap?.shared}
          open={mine.length}
          friendsFree={friends.filter((f) => friendStatus(f, now).free).length}
          busy={busy === 'share'}
          disabled={status !== 'ready'}
          onToggle={toggleShare}
        />
      </Animated.View>

      {phase === 'live' && (
        <Press onPress={() => router.push('/smash')} scale={0.98} accessibilityLabel="Open the throne room">
          <View pointerEvents="none"><ThroneCard compact /></View>
        </Press>
      )}

      {status === 'offline' && (
        <Press onPress={refresh} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.lg, backgroundColor: c.warnSoft }}>
          <WifiOff size={20} color={c.warn} />
          <View style={{ flex: 1 }}>
            <T v="headline">Can’t reach Circles</T>
            <T v="footnote" color={c.ink2}>Check your connection. Tap to try again.</T>
          </View>
        </Press>
      )}

      {code && <CodeCard code={code.value} expires={code.expires} onDone={() => { setCode(null); showCard(false) }} onOpen={() => showCard(true)} onCancel={() => act('code', 'revoke').then(() => setCode(null))} />}
      {code && (
        <InviteCardSheet
          code={code.value}
          name={firstName}
          left={`${Math.max(1, Math.ceil((code.expires - now) / 60000))} min`}
          open={card}
          onClose={() => showCard(false)}
          onCancel={() => { showCard(false); act('code', 'revoke').then(() => setCode(null)) }}
        />
      )}

      <Animated.View entering={rise(2)}>
        {entering ? (
          <CodeEntry
            initial={params.code}
            busy={busy === 'connect'}
            onClose={() => setEntering(false)}
            onSubmit={async (value) => {
              const ok = await act('connect', 'connect', { name: firstName, code: value }, "You're connected! 🎉")
              if (ok) setEntering(false)
            }}
          />
        ) : (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <ActionTile icon={Send} title="Invite a friend" sub="Send a 6-letter code" hero onPress={() => (code ? showCard(true) : createCode())} loading={busy === 'code'} />
            <ActionTile icon={KeyRound} title="Enter a code" sub="Got one from a friend?" onPress={() => setEntering(true)} />
          </View>
        )}
      </Animated.View>

      {status === 'loading' ? (
        <Skeleton />
      ) : !friends.length ? (
        <Animated.View entering={rise(3)}>
          <EmptyCard
            image={require('@/assets/mascots/dormosaur-greeting.webp')}
            title="Circles are better with friends"
            body="Add a classmate and Dormo will spot the breaks you both have free."
            steps={['Send your code privately', 'Your friend types it in', 'See shared breaks instantly']}
          />
        </Animated.View>
      ) : (
        <>
          {together.length > 0 && (
            <Animated.View entering={rise(3)} style={{ gap: 12 }}>
              <Heading title="Breaks you share" note={breaks.length > 1 && friends.length > 1 ? 'Everyone free at ' + slotLabel(breaks[0]) : 'Next 24 hours'} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
                {together.map((x) => (
                  <BreakCard key={x.slot} slot={x.slot} people={x.people} onPress={() => pick(x.slot)} />
                ))}
              </ScrollView>
            </Animated.View>
          )}
          {!snap?.shared && (
            <Hint icon={EyeOff} text="Turn on “Share my free time” to see breaks you share with friends." />
          )}

          {plans.length > 0 && (
            <Animated.View entering={rise(4)} style={{ gap: 12 }}>
              <Heading title="Plans" />
              {plans.map((p) => (
                <PlanCard key={p.sender + p.recipient + p.slot} plan={p} me={me} friends={friends} busy={busy} act={act} />
              ))}
            </Animated.View>
          )}

          <Animated.View entering={rise(5)} style={{ gap: 12 }}>
            <Heading title="Friends" />
            <View style={[{ backgroundColor: c.card, borderRadius: radius.lg, overflow: 'hidden' }, elevation(c, 1)]}>
              {friends.map((f, i) => (
                <FriendRow key={f.id} friend={f} now={now} last={i === friends.length - 1} act={act} />
              ))}
            </View>
          </Animated.View>
        </>
      )}

      <Animated.View entering={rise(6)}>
        <Focus initial={params.focus} />
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
        <Lock size={13} color={c.ink3} />
        <T v="footnote" color={c.ink3} center style={{ flexShrink: 1 }}>
          Friends see your first name and free half-hours only. Never your classes.
        </T>
      </View>

      <InviteSheet
        slot={picked}
        friends={friends.filter((f) => picked !== null && f.slots?.includes(picked))}
        onClose={() => pick(null)}
        onSend={async (peers, what) => {
          if (picked === null) return
          for (const peer of peers) {
            const ok = await act('invite', 'invite', { peer, slot: picked, activity: what })
            if (!ok) return
          }
          pick(null)
          notice('Invite sent', `${what} · ${dayLabel(picked)} ${slotLabel(picked)}`)
        }}
        busy={busy === 'invite'}
      />
    </Shell>
  )
}

function Shell({ top, children }: { top: number; children: React.ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: insets.bottom + 32, gap: 22 }}
    >
      {children}
    </ScrollView>
  )
}

function Heading({ title, note }: { title: string; note?: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 4, gap: 8 }}>
      <T v="title3" style={{ flex: 1 }}>{title}</T>
      {note ? <T v="footnote" color={c.ink3}>{note}</T> : null}
    </View>
  )
}

/** Orbit rings: the Circles motif, drawn faintly behind the hero. */
function Orbits() {
  return (
    <Svg width={260} height={260} style={{ position: 'absolute', right: -70, top: -60 }} pointerEvents="none">
      {[50, 80, 110, 128].map((r, i) => (
        <Circle key={r} cx={130} cy={130} r={r} stroke="rgba(15,61,42,0.10)" strokeWidth={1.2} strokeDasharray={i % 2 ? '3 6' : undefined} fill="none" />
      ))}
      <Circle cx={130 + 80} cy={130} r={5} fill="rgba(31,143,87,0.45)" />
      <Circle cx={130} cy={130 - 110} r={4} fill="rgba(255,255,255,0.9)" />
      <Circle cx={130 - 90} cy={130 + 74} r={3.5} fill="rgba(31,143,87,0.3)" />
    </Svg>
  )
}

function Hero({ shared, open, friendsFree, busy, disabled, onToggle }: { shared: boolean; open: number; friendsFree: number; busy: boolean; disabled: boolean; onToggle: (on: boolean) => void }) {
  return (
    <LinearGradient colors={['#D4F2DF', '#A9E4C0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.xl, overflow: 'hidden' }}>
      <Orbits />
      <View style={{ padding: 20, paddingBottom: 16, flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: friendsFree ? '#1F8F57' : 'rgba(15,61,42,0.3)' }} />
            <T v="footnote" color="#1F6B45" style={{ fontWeight: '700' }} numberOfLines={1}>
              {friendsFree ? `${friendsFree} ${friendsFree === 1 ? 'friend is' : 'friends are'} free now` : 'Find a break together'}
            </T>
          </View>
          <T v="title1" color="#0F3D2A" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{open ? `${Math.floor(open / 2)}h${open % 2 ? ' 30m' : ''} free` : 'Fully booked'}</T>
          <T v="subhead" color="#2E5C45">{open ? 'Open time in your next 24 hours, 8 AM to 8 PM.' : 'No open half-hours left today.'}</T>
        </View>
        <Image source={require('@/assets/mascots/dormosaur-greeting.webp')} style={{ width: 96, height: 96, marginTop: -2, marginRight: -6 }} contentFit="contain" accessible={false} />
      </View>
      <View style={{ margin: 8, marginTop: 0, padding: 14, paddingLeft: 16, borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.6)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="headline" color="#0F3D2A">Share my free time</T>
          <T v="footnote" color="#2E5C45">{shared ? 'Friends can see it · turns off after 2 hours' : 'Hidden · only you can see it'}</T>
        </View>
        <Switch {...webThumb}
          accessibilityLabel="Share my free time"
          value={shared}
          disabled={busy || disabled}
          onValueChange={(v) => {
            haptic.select()
            onToggle(v)
          }}
          trackColor={{ false: 'rgba(15,61,42,0.18)', true: '#2FAE6B' }}
          thumbColor="#FFFFFF"
          ios_backgroundColor="rgba(15,61,42,0.18)"
        />
      </View>
    </LinearGradient>
  )
}

function ActionTile({ icon: Icon, title, sub, hero, onPress, loading }: { icon: LucideIcon; title: string; sub: string; hero?: boolean; onPress: () => void; loading?: boolean }) {
  const { c } = useTheme()
  return (
    <Press
      onPress={onPress}
      disabled={loading}
      accessibilityLabel={title}
      scale={0.96}
      style={[{ flex: 1, minHeight: 118, borderRadius: radius.lg, padding: 16, justifyContent: 'space-between', backgroundColor: hero ? c.greenSoft : c.card, opacity: loading ? 0.6 : 1 }, elevation(c, 1)]}
    >
      <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: hero ? c.green : c.fill, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={20} color={hero ? c.onGreen : c.green} strokeWidth={2.3} />
      </View>
      <View style={{ gap: 1 }}>
        <T v="headline" style={{ fontWeight: '700' }}>{loading ? 'Making code…' : title}</T>
        <T v="footnote" color={c.ink2}>{sub}</T>
      </View>
    </Press>
  )
}

function useCountdown(until: number) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!until) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [until])
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  return { left, text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` }
}

function CodeCard({ code, expires, onDone, onOpen, onCancel }: { code: string; expires: number; onDone: () => void; onOpen: () => void; onCancel: () => void }) {
  const { c } = useTheme()
  const { left, text } = useCountdown(expires)
  useEffect(() => {
    if (!left) onDone()
  }, [left, onDone])
  return (
    <Animated.View layout={layout} style={[{ backgroundColor: c.card, borderRadius: radius.lg, padding: 18, gap: 14 }, elevation(c, 2)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T v="headline" style={{ flex: 1 }}>Your invite code</T>
        <Clock3 size={14} color={c.ink3} />
        <T v="footnote" color={c.ink3} style={{ fontVariant: ['tabular-nums'] }}>{text}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={'Code ' + code.split('').join(' ')}>
        {code.split('').map((ch, i) => (
          <View key={i} style={{ flex: 1, maxWidth: 50, aspectRatio: 0.86, borderRadius: 14, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontSize: 24, lineHeight: 30, fontWeight: '800', color: c.greenInk }} maxFontSizeMultiplier={1.2}>{ch}</T>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button size="md" kind="secondary" icon={Copy} title="Copy" style={{ flex: 1 }} onPress={() => Clipboard.setStringAsync(code).then(() => { haptic.success(); notice('Code copied') })} />
        <Button size="md" icon={QrCode} title="QR card" style={{ flex: 1 }} onPress={onOpen} />
      </View>
      <Press onPress={onCancel} hitSlop={8} style={{ alignSelf: 'center' }}>
        <T v="footnote" color={c.ink3}>Cancel this code</T>
      </Press>
    </Animated.View>
  )
}

function CodeEntry({ initial, busy, onClose, onSubmit }: { initial?: string; busy: boolean; onClose: () => void; onSubmit: (code: string) => void }) {
  const { c } = useTheme()
  const [value, setValue] = useState((initial ?? '').toUpperCase().slice(0, 6))
  const input = useRef<React.ComponentRef<typeof TextInput>>(null)
  const ready = value.length === 6
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: radius.lg, padding: 18, gap: 14 }, elevation(c, 2)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T v="headline">Enter your friend’s code</T>
          <T v="footnote" color={c.ink2}>6 letters and numbers</T>
        </View>
        <Press onPress={onClose} accessibilityLabel="Close" hitSlop={10} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
          <X size={16} color={c.ink2} />
        </Press>
      </View>
      <Press haptics={false} scale={1} onPress={() => input.current?.focus()} style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
        {Array.from({ length: 6 }, (_, i) => {
          const on = i === value.length
          return (
            <View key={i} style={{ flex: 1, maxWidth: 50, aspectRatio: 0.86, borderRadius: 14, backgroundColor: c.fill, borderWidth: 2, borderColor: on ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontSize: 24, lineHeight: 30, fontWeight: '800' }} maxFontSizeMultiplier={1.2}>{value[i] ?? ''}</T>
            </View>
          )
        })}
        <TextInput
          ref={input}
          autoFocus
          value={value}
          onChangeText={(t) => setValue(t.toUpperCase().split('').filter((ch) => CODE_ALPHABET.includes(ch)).join('').slice(0, 6))}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          maxLength={12}
          accessibilityLabel="Friend code"
          caretHidden
          style={{ position: 'absolute', inset: 0, opacity: 0.02, color: 'transparent' }}
        />
      </Press>
      <Button title={busy ? 'Connecting…' : 'Connect'} loading={busy} disabled={!ready} onPress={() => onSubmit(value)} />
    </View>
  )
}

function BreakCard({ slot, people, onPress }: { slot: number; people: Friend[]; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} accessibilityLabel={`${dayLabel(slot)} ${slotLabel(slot)}, ${people.map((p) => p.name).join(', ')} free. Plan something`} scale={0.95}
      style={[{ width: 138, borderRadius: radius.lg, padding: 14, gap: 12, backgroundColor: c.card }, elevation(c, 1)]}>
      <View style={{ gap: 2 }}>
        <T v="caption" color={c.green} style={{ fontWeight: '700', textTransform: 'uppercase' }}>{dayLabel(slot)}</T>
        <T v="title3" style={{ fontVariant: ['tabular-nums'] }}>{slotLabel(slot)}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AvatarStack people={people} />
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}>
          <Sparkles size={14} color={c.onGreen} strokeWidth={2.4} />
        </View>
      </View>
    </Press>
  )
}

type Act = (key: string, op: string, args?: Record<string, unknown>, done?: string) => Promise<unknown>

function PlanCard({ plan: p, me, friends, busy, act }: { plan: Plan; me: string; friends: Friend[]; busy: string; act: Act }) {
  const { c } = useTheme()
  const a = activity(p.activity)
  const incoming = p.recipient === me
  const peer = incoming ? p.sender : p.recipient
  const name = friends.find((f) => f.id === peer)?.name ?? 'A friend'
  const state = p.accepted === null ? (incoming ? 'Wants to meet' : 'Waiting for reply') : p.accepted ? 'Confirmed' : 'Declined'
  const pending = incoming && p.accepted === null
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: radius.lg, padding: 14, gap: 12, opacity: p.accepted === false ? 0.6 : 1 }, elevation(c, 1)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: a.tint, alignItems: 'center', justifyContent: 'center' }}>
          <a.icon size={22} color={a.ink} strokeWidth={2.2} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" numberOfLines={1}>{p.activity} with {name}</T>
          <T v="footnote" color={c.ink2}>{dayLabel(p.slot)} · {slotLabel(p.slot)}</T>
        </View>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: p.accepted ? c.greenSoft : p.accepted === false ? c.dangerSoft : c.warnSoft }}>
          <T v="caption" style={{ fontWeight: '700' }} color={p.accepted ? c.greenInk : p.accepted === false ? c.danger : c.ink}>{state}</T>
        </View>
      </View>
      {pending && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button size="sm" kind="secondary" title="Decline" style={{ flex: 1 }} disabled={!!busy} onPress={() => act('plan', 'decline', { peer: p.sender, slot: p.slot })} />
          <Button size="sm" icon={Check} title="Accept" style={{ flex: 1 }} loading={busy === 'plan'} onPress={() => act('plan', 'accept', { peer: p.sender, slot: p.slot }, 'See you there!')} />
        </View>
      )}
    </View>
  )
}

function FriendRow({ friend: f, now, last, act }: { friend: Friend; now: number; last: boolean; act: Act }) {
  const { c } = useTheme()
  const s = friendStatus(f, now)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14 }}>
      <FriendAvatar name={f.name} id={f.id} size={46} free={s.free} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingRight: 8, borderBottomWidth: last ? 0 : 0.5, borderColor: c.line }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" numberOfLines={1}>{f.name}</T>
          <T v="footnote" color={s.free ? c.green : c.ink2} style={{ fontWeight: s.free ? '600' : '400' }}>{s.text}</T>
        </View>
        <Press
          accessibilityLabel={`Options for ${f.name}`}
          hitSlop={8}
          onPress={() =>
            notice(f.name, 'Remove stops sharing both ways. Block also stops them from adding you again.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Remove friend', style: 'destructive', onPress: () => act('remove', 'remove', { peer: f.id }) },
              { text: 'Block', style: 'destructive', onPress: () => act('remove', 'block', { peer: f.id }) },
            ])
          }
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
        >
          <MoreHorizontal size={20} color={c.ink3} />
        </Press>
      </View>
    </View>
  )
}

function InviteSheet({ slot, friends, onClose, onSend, busy }: { slot: number | null; friends: Friend[]; onClose: () => void; onSend: (peers: string[], what: Activity) => void; busy: boolean }) {
  const { c } = useTheme()
  const [what, setWhat] = useState<Activity>('Lunch')
  const [off, setOff] = useState<string[]>([])
  const chosen = friends.filter((f) => !off.includes(f.id)).map((f) => f.id)
  return (
    <BottomSheet open={slot !== null} onClose={onClose} title="Plan a break" subtitle={slot !== null ? `${dayLabel(slot)} · ${slotLabel(slot)} – ${slotLabel(slot + 1800000)}` : ''}>
      <View style={{ gap: 10 }}>
        {ACTIVITIES.map((a) => {
          const on = a.name === what
          return (
            <Press key={a.name} onPress={() => { haptic.select(); setWhat(a.name) }} scale={0.97} accessibilityState={{ selected: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 2, borderColor: on ? c.green : 'transparent' }}>
              <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: a.tint, alignItems: 'center', justifyContent: 'center' }}>
                <a.icon size={22} color={a.ink} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="headline">{a.name}</T>
                <T v="footnote" color={c.ink2}>{a.line}</T>
              </View>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 2, borderColor: c.fillStrong, backgroundColor: on ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on && <Check size={14} color={c.onGreen} strokeWidth={3} />}
              </View>
            </Press>
          )
        })}
      </View>
      {friends.length > 1 && (
        <View style={{ gap: 10 }}>
          <T v="footnote" color={c.ink3} style={{ fontWeight: '700', textTransform: 'uppercase', marginLeft: 4 }}>Who’s coming</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {friends.map((f) => {
              const on = !off.includes(f.id)
              return (
                <Press key={f.id} onPress={() => setOff(on ? [...off, f.id] : off.filter((x) => x !== f.id))} scale={0.95}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4, paddingRight: 14, height: 40, borderRadius: 20, backgroundColor: on ? c.greenSoft : c.card }}>
                  <FriendAvatar name={f.name} id={f.id} size={32} />
                  <T v="subhead" style={{ fontWeight: '600' }} color={on ? c.greenInk : c.ink2}>{f.name}</T>
                </Press>
              )
            })}
          </View>
        </View>
      )}
      <Button
        icon={Send}
        title={friends.length === 1 ? `Invite ${friends[0].name}` : `Send to ${chosen.length}`}
        disabled={!chosen.length}
        loading={busy}
        onPress={() => onSend(chosen, what)}
      />
    </BottomSheet>
  )
}

/** Shared 25-minute focus session: one timer, many phones. */
function Focus({ initial }: { initial?: string }) {
  const { c } = useTheme()
  const { life, update } = useLife()
  const [busy, setBusy] = useState(false)
  const { left, text } = useCountdown(life.until)
  const running = left > 0
  const total = 25 * 60
  const progress = running ? Math.min(1, left / total) : 1
  const joined = useRef(false)

  async function call(token: string | null) {
    if (busy) return
    setBusy(true)
    const { data, error } = await supabase.rpc('study_invite', { token })
    setBusy(false)
    if (error || !data) {
      haptic.warn()
      notice(token ? 'That session has ended' : "Couldn't start a session", token ? 'Ask your friend for a new invite.' : 'Check your connection and try again.')
      return
    }
    haptic.success()
    update({ until: Date.parse(data.ends) })
    if (!token)
      Share.share({ message: `Focus with me for 25 minutes on Dormosaur 📚\ndormosaur://circles?focus=${data.code}\nOr copy this message and tap “Join” in Circles.` }).catch(() => {})
  }

  useEffect(() => {
    if (initial && !joined.current) {
      joined.current = true
      call(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial])

  async function paste() {
    const text = await Clipboard.getStringAsync()
    const token = text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0]
    if (!token) return notice('No invite found', "Copy your friend's focus invite message first, then tap Join.")
    call(token)
  }

  const finished = life.until > 0 && left === 0
  const R = 40
  const C = 2 * Math.PI * R
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: radius.xl, padding: 18, gap: 16, overflow: 'hidden' }, elevation(c, 1)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={92} height={92} style={{ position: 'absolute' }}>
            <Circle cx={46} cy={46} r={R} stroke={c.fill} strokeWidth={8} fill="none" />
            <Circle cx={46} cy={46} r={R} stroke={c.green} strokeWidth={8} fill="none" strokeLinecap="round"
              strokeDasharray={`${C * progress} ${C}`} transform="rotate(-90 46 46)" />
          </Svg>
          {running ? (
            <T style={{ fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.1}>{text}</T>
          ) : (
            <Image source={require('@/assets/mascots/dormosaur-you-got-this.webp')} style={{ width: 60, height: 60 }} contentFit="contain" accessible={false} />
          )}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="overline" color={c.green} style={{ textTransform: 'uppercase' }}>Focus together</T>
          <T v="headline" style={{ fontWeight: '800' }}>{running ? 'Stay with it' : finished ? 'Session complete!' : '25 minutes, side by side'}</T>
          <T v="footnote" color={c.ink2}>
            {running ? 'Everyone in this session sees the same timer.' : finished ? `Nice work. ${life.sessions + 1} sessions done.` : 'Start a timer and invite friends to focus with you.'}
          </T>
        </View>
      </View>
      {running ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button size="md" kind="secondary" title="Leave" style={{ flex: 1 }} onPress={() => update({ until: 0 })} />
          <Button size="md" icon={Send} title="Invite" style={{ flex: 1 }} loading={busy} onPress={() => call(null)} />
        </View>
      ) : finished ? (
        <Button size="md" icon={Check} title="Collect and close" onPress={() => { haptic.success(); update({ until: 0, sessions: life.sessions + 1 }) }} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button size="md" kind="secondary" title="Join" style={{ flex: 1 }} disabled={busy} onPress={paste} />
          <Button size="md" title="Start" style={{ flex: 1 }} loading={busy} onPress={() => call(null)} />
        </View>
      )}
    </View>
  )
}

function EmptyCard({ image, title, body, steps }: { image: number; title: string; body: string; steps?: string[] }) {
  const { c } = useTheme()
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: radius.xl, padding: 22, gap: 16, alignItems: 'center' }, elevation(c, 1)]}>
      <Image source={image} style={{ width: 120, height: 150 }} contentFit="contain" accessible={false} />
      <View style={{ gap: 6 }}>
        <T v="title3" center>{title}</T>
        <T v="subhead" color={c.ink2} center>{body}</T>
      </View>
      {steps && (
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {steps.map((s, i) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                <T v="footnote" color={c.greenInk} style={{ fontWeight: '800' }}>{i + 1}</T>
              </View>
              <T v="subhead" style={{ flex: 1 }}>{s}</T>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

function Hint({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: c.fill }}>
      <Icon size={18} color={c.ink2} />
      <T v="footnote" color={c.ink2} style={{ flex: 1 }}>{text}</T>
    </View>
  )
}

function Skeleton() {
  const { c } = useTheme()
  const bar = (w: number | `${number}%`, h = 12) => <View style={{ width: w, height: h, borderRadius: 6, backgroundColor: c.fill }} />
  return (
    <View accessibilityLabel="Loading friends" style={[{ backgroundColor: c.card, borderRadius: radius.lg, padding: 14, gap: 18 }, elevation(c, 1)]}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.fill }} />
          <View style={{ flex: 1, gap: 8 }}>
            {bar('45%', 14)}
            {bar('70%')}
          </View>
        </View>
      ))}
    </View>
  )
}
