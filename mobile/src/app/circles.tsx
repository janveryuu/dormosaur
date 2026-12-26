import * as Clipboard from 'expo-clipboard'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Platform, ScrollView, Share, Switch, TextInput, View } from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'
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
import { useNow } from '@/ui/blocks'
import { Button, NavHeader, Panel, Press, T, haptic, webThumb } from '@/ui'
import { BottomSheet } from '@/ui/bottom-sheet'
import { AvatarStack, FriendAvatar } from '@/ui/friend-avatar'
import { notice } from '@/ui/notice'
import { InviteCardSheet } from '@/ui/invite-card'
import { CampusScene, useSkyInk } from '@/ui/campus'
import { Check, X } from '@/ui/icons'
import {
  AddFriendGlyph, CopyGlyph, DinnerIcon, DoneIcon, HangoutIcon, HiddenGlyph, InviteIcon, KeyIcon, LockGlyph, MoreGlyph, OfflineGlyph, PlusIcon, QrGlyph, SendGlyph, StudyIcon, TimerGlyph,
} from '@/ui/icons/dormo-icons'

const ACTIVITIES: { name: Activity; Icon: (p: { size?: number }) => ReactNode; line: string }[] = [
  { name: 'Lunch', Icon: DinnerIcon, line: 'Grab food together' },
  { name: 'Study', Icon: StudyIcon, line: 'Same table, quiet focus' },
  { name: 'Hang out', Icon: HangoutIcon, line: 'A drink, a walk, a chat' },
]
const activity = (name: string) => ACTIVITIES.find((a) => a.name === name) ?? ACTIVITIES[0]

export default function Circles() {
  const { c } = useTheme()
  const { takeover } = useSeason()
  const params = useLocalSearchParams<{ code?: string; focus?: string }>()
  const { me, snap, status, refresh, run, mine, firstName, now } = useCircle()
  const [busy, setBusy] = useState('')
  const [code, setCode] = useState<{ value: string; expires: number } | null>(null)
  const [card, showCard] = useState(false)
  const [entering, setEntering] = useState(!!params.code)
  const [picked, pick] = useState<number | null>(null)

  // Whoever is free right now comes first.
  const friends = [...(snap?.friends ?? [])].sort((a, b) => Number(friendStatus(b, now).free) - Number(friendStatus(a, now).free))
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

  const invite = () => (code ? showCard(true) : createCode())

  if (!me)
    return (
      <Shell>
        <Panel style={{ padding: 24, gap: 8, alignItems: 'center' }}>
          <Image source={require('@/assets/mascots/dormosaur-welcome.webp')} style={{ width: 148, height: 148 }} contentFit="contain" accessible={false} />
          <T v="title2" center>Find breaks you share</T>
          <T v="callout" color={c.ink2} center>Sign in to add classmates and see when you are all free.</T>
        </Panel>
      </Shell>
    )

  return (
    <Shell right={friends.length > 0 && (
      <Press onPress={invite} disabled={!!busy} accessibilityLabel="Invite a friend" hitSlop={4} scale={0.9} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
        <AddFriendGlyph size={23} color={c.ink} />
      </Press>
    )}>
      <Animated.View entering={rise(0)}>
        <Hero
          shared={!!snap?.shared}
          open={mine.length}
          friendsFree={friends.filter((f) => friendStatus(f, now).free).map((f) => f.name)}
          busy={busy === 'share'}
          disabled={status !== 'ready'}
          onToggle={toggleShare}
        />
      </Animated.View>

      {takeover && (
        <Press onPress={() => router.push('/smash')} scale={0.98} accessibilityLabel="Open the throne room">
          <View pointerEvents="none"><ThroneCard compact /></View>
        </Press>
      )}

      {status === 'offline' && (
        <Press onPress={refresh} accessibilityLabel="Can’t reach Circles. Try again" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: radius.xl, backgroundColor: c.warnSoft }}>
          <OfflineGlyph size={26} color={c.warn} />
          <View style={{ flex: 1, gap: 1 }}>
            <T v="headline">Can’t reach Circles</T>
            <T v="subhead" color={c.ink2}>Check your connection, then tap to try again.</T>
          </View>
        </Press>
      )}

      {code && <CodeCard code={code.value} expires={code.expires} onDone={() => { setCode(null); showCard(false) }} onOpen={() => showCard(true)} onCancel={() => act('code', 'revoke').then(() => setCode(null))} />}
      {code && (
        <InviteCardSheet
          code={code.value}
          name={firstName}
          left={`${Math.min(15, Math.max(1, Math.ceil((code.expires - now) / 60000)))} min`}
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
              const ok = await act('connect', 'connect', { name: firstName, code: value }, 'You’re connected')
              if (ok) setEntering(false)
            }}
          />
        ) : (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <ActionTile icon={<InviteIcon size={40} />} title={busy === 'code' ? 'Making a code' : 'Invite a friend'} sub="Send a 6-letter code" onPress={invite} loading={busy === 'code'} />
            <ActionTile icon={<KeyIcon size={40} />} title="Enter a code" sub="From a friend" onPress={() => setEntering(true)} />
          </View>
        )}
      </Animated.View>

      {status === 'loading' ? (
        <Skeleton />
      ) : !friends.length ? (
        <Animated.View entering={rise(3)}>
          <HowItWorks />
        </Animated.View>
      ) : (
        <>
          {together.length > 0 && (
            <Animated.View entering={rise(3)} style={{ gap: 12 }}>
              <Heading title="Breaks you share" note={breaks.length > 1 && friends.length > 1 ? 'Everyone free at ' + slotLabel(breaks[0]) : 'Next 24 hours'} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingVertical: 2 }}>
                {together.map((x) => (
                  <BreakCard key={x.slot} slot={x.slot} people={x.people} onPress={() => pick(x.slot)} />
                ))}
              </ScrollView>
            </Animated.View>
          )}
          {!snap?.shared && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: radius.lg, backgroundColor: c.fill }}>
              <HiddenGlyph size={24} color={c.ink2} />
              <T v="subhead" color={c.ink2} style={{ flex: 1 }}>Turn on “Share my free time” to find breaks with friends.</T>
            </View>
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
            <Panel>
              {friends.map((f, i) => (
                <FriendRow key={f.id} friend={f} now={now} last={i === friends.length - 1} act={act} />
              ))}
            </Panel>
          </Animated.View>
        </>
      )}

      <Animated.View entering={rise(6)}>
        <Focus initial={params.focus} />
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
        <LockGlyph size={17} color={c.ink2} />
        <T v="footnote" color={c.ink2} style={{ flexShrink: 1 }}>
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
          notice('Invite sent', `${what}, ${dayLabel(picked).toLowerCase()} at ${slotLabel(picked)}`)
        }}
        busy={busy === 'invite'}
      />
    </Shell>
  )
}

function Shell({ right, children }: { right?: ReactNode; children: ReactNode }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Circles" right={right} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: insets.bottom + 32, gap: 26 }}
      >
        {children}
      </ScrollView>
    </View>
  )
}

function Heading({ title, note }: { title: string; note?: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 4, gap: 8 }}>
      <T v="title3" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
      {note ? <T v="footnote" color={c.ink2}>{note}</T> : null}
    </View>
  )
}

/** Your free time today, under the sky of the hour, and the one switch that shares it. */
function Hero({ shared, open, friendsFree, busy, disabled, onToggle }: { shared: boolean; open: number; friendsFree: string[]; busy: boolean; disabled: boolean; onToggle: (on: boolean) => void }) {
  const { c, doom } = useTheme()
  const now = useNow(60000)
  const still = useSharedValue(0)
  const sky = useSkyInk(now)
  const { ink, soft } = doom ? { ink: c.ink, soft: c.ink2 } : sky
  const hours = Math.floor(open / 2)
  const amount = open ? [hours ? `${hours}h` : '', open % 2 ? '30m' : ''].filter(Boolean).join(' ') : 'Booked'
  const big = amount.length > 6 ? 30 : amount.length > 3 ? 35 : 46
  const who = friendsFree.length > 1 ? `${friendsFree.length} friends are free now` : friendsFree.length ? `${friendsFree[0]} is free now` : 'in the next 24 hours'
  return (
    <Panel level={2} style={{ overflow: 'hidden' }}>
      <View accessible accessibilityLabel={`Your free time: ${amount}, ${who}`} style={{ minHeight: doom ? 0 : 176, justifyContent: 'center', overflow: 'hidden' }}>
        {!doom && <CampusScene now={now} scroll={still} far card />}
        {!doom && <Image source={require('@/assets/mascots/dormosaur-welcome.webp')} style={{ position: 'absolute', right: -2, bottom: -10, width: 158, height: 158 }} contentFit="contain" accessible={false} />}
        <View style={{ padding: 20, paddingRight: doom ? 20 : 144 }}>
          <T v="subhead" color={soft} maxFontSizeMultiplier={1.2} style={{ fontWeight: '600' }}>Your free time</T>
          <T color={ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.1} style={{ fontSize: big, lineHeight: Math.round(big * 1.24), fontWeight: '800', letterSpacing: big * -0.033, fontVariant: ['tabular-nums'] }}>{amount}</T>
          <T v="subhead" color={ink} numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ fontWeight: '600' }}>{who}</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, paddingLeft: 20, paddingRight: 16, backgroundColor: c.card }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline">Share my free time</T>
          <T v="subhead" color={c.ink2}>{shared ? 'Friends can see it for 2 hours' : 'Only you can see it'}</T>
        </View>
        <Switch {...webThumb}
          accessibilityLabel="Share my free time"
          value={shared}
          disabled={busy || disabled}
          onValueChange={(v) => {
            haptic.select()
            onToggle(v)
          }}
          trackColor={{ false: c.fillStrong, true: c.green }}
          thumbColor="#FFFFFF"
        />
      </View>
    </Panel>
  )
}

function ActionTile({ icon, title, sub, onPress, loading }: { icon: ReactNode; title: string; sub: string; onPress: () => void; loading?: boolean }) {
  const { c } = useTheme()
  return (
    <Press
      onPress={onPress}
      disabled={loading}
      accessibilityLabel={`${title}. ${sub}`}
      scale={0.96}
      style={[{ flex: 1, minHeight: 128, borderRadius: radius.lg, padding: 16, gap: 14, justifyContent: 'space-between', backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}
    >
      {icon}
      <View style={{ gap: 1 }}>
        <T v="headline">{title}</T>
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
    <Animated.View layout={layout} style={[{ backgroundColor: c.card, borderRadius: radius.xl, padding: 20, gap: 16 }, elevation(c, 2)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T v="headline" style={{ flex: 1 }}>Your invite code</T>
        <TimerGlyph size={18} color={c.ink2} />
        <T v="subhead" color={c.ink2} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{text}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={'Code ' + code.split('').join(' ')}>
        {code.split('').map((ch, i) => (
          <View key={i} style={{ flex: 1, maxWidth: 50, aspectRatio: 0.86, borderRadius: radius.md, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontSize: 24, lineHeight: 30, fontWeight: '800', color: c.greenInk }} maxFontSizeMultiplier={1.2}>{ch}</T>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button size="md" kind="secondary" icon={CopyGlyph} title="Copy" style={{ flex: 1 }} onPress={() => Clipboard.setStringAsync(code).then(() => { haptic.success(); notice('Code copied') })} />
        <Button size="md" icon={QrGlyph} title="QR card" style={{ flex: 1 }} onPress={onOpen} />
      </View>
      <Press onPress={onCancel} hitSlop={12} style={{ alignSelf: 'center' }}>
        <T v="subhead" color={c.ink2} style={{ fontWeight: '600' }}>Cancel this code</T>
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
    <View style={[{ backgroundColor: c.card, borderRadius: radius.xl, padding: 20, gap: 16 }, elevation(c, 2)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T v="headline">Enter your friend’s code</T>
          <T v="subhead" color={c.ink2}>6 letters and numbers</T>
        </View>
        <Press onPress={onClose} accessibilityLabel="Close" hitSlop={8} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
          <X size={17} color={c.ink2} strokeWidth={3} />
        </Press>
      </View>
      <Press haptics={false} scale={1} onPress={() => input.current?.focus()} style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
        {Array.from({ length: 6 }, (_, i) => {
          const on = i === value.length
          return (
            <View key={i} style={{ flex: 1, maxWidth: 50, aspectRatio: 0.86, borderRadius: radius.md, backgroundColor: c.fill, borderWidth: 2, borderColor: on ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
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
          style={[{ position: 'absolute', inset: 0, opacity: 0.02, color: 'transparent' }, Platform.OS === 'web' && ({ outlineStyle: 'none', borderWidth: 0 } as object)]}
        />
      </Press>
      <Button title="Connect" loading={busy} disabled={!ready} onPress={() => onSubmit(value)} />
    </View>
  )
}

function BreakCard({ slot, people, onPress }: { slot: number; people: Friend[]; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} accessibilityLabel={`${dayLabel(slot)} ${slotLabel(slot)}, ${people.map((p) => p.name).join(', ')} free. Plan something`} scale={0.95}
      style={[{ width: 152, borderRadius: radius.lg, padding: 16, gap: 16, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
      <View>
        <T v="footnote" color={c.ink2} style={{ fontWeight: '600' }}>{dayLabel(slot)}</T>
        <T v="title2" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontVariant: ['tabular-nums'] }}>{slotLabel(slot)}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AvatarStack people={people} size={34} />
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}>
          <PlusIcon size={18} color={c.onGreen} />
        </View>
      </View>
    </Press>
  )
}

type Act = (key: string, op: string, args?: Record<string, unknown>, done?: string) => Promise<unknown>

function PlanCard({ plan: p, me, friends, busy, act }: { plan: Plan; me: string; friends: Friend[]; busy: string; act: Act }) {
  const { c } = useTheme()
  const { Icon } = activity(p.activity)
  const incoming = p.recipient === me
  const peer = incoming ? p.sender : p.recipient
  const name = friends.find((f) => f.id === peer)?.name ?? 'A friend'
  const state = p.accepted === null ? 'Waiting' : p.accepted ? 'Confirmed' : 'Declined'
  const pending = incoming && p.accepted === null
  return (
    <Panel style={{ padding: 18, gap: 16, opacity: p.accepted === false ? 0.6 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon size={42} />
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" numberOfLines={1}>{p.activity} with {name}</T>
          <T v="subhead" color={c.ink2}>{dayLabel(p.slot)}, {slotLabel(p.slot)}</T>
        </View>
        {!pending && (
          <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: p.accepted ? c.greenSoft : p.accepted === false ? c.dangerSoft : c.fill }}>
            <T v="footnote" style={{ fontWeight: '700' }} color={p.accepted ? c.greenInk : p.accepted === false ? c.danger : c.ink2}>{state}</T>
          </View>
        )}
      </View>
      {pending && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button size="md" kind="secondary" title="Decline" style={{ flex: 1 }} disabled={!!busy} onPress={() => act('plan', 'decline', { peer: p.sender, slot: p.slot })} />
          <Button size="md" title="Accept" style={{ flex: 1 }} loading={busy === 'plan'} onPress={() => act('plan', 'accept', { peer: p.sender, slot: p.slot }, 'See you there!')} />
        </View>
      )}
    </Panel>
  )
}

function FriendRow({ friend: f, now, last, act }: { friend: Friend; now: number; last: boolean; act: Act }) {
  const { c } = useTheme()
  const s = friendStatus(f, now)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 }}>
      <FriendAvatar name={f.name} id={f.id} size={46} free={s.free} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingRight: 8, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" numberOfLines={1}>{f.name}</T>
          <T v="subhead" color={s.free ? c.green : c.ink2} style={{ fontWeight: s.free ? '600' : '400' }}>{s.text}</T>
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
          <MoreGlyph size={22} color={c.ink2} />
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
    <BottomSheet open={slot !== null} onClose={onClose} title="Plan a break" subtitle={slot !== null ? `${dayLabel(slot)}, ${slotLabel(slot)} to ${slotLabel(slot + 1800000)}` : ''}>
      <View style={{ gap: 10 }}>
        {ACTIVITIES.map((a) => {
          const Icon = a.Icon
          const on = a.name === what
          return (
            <Press key={a.name} onPress={() => { haptic.select(); setWhat(a.name) }} scale={0.97} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${a.name}. ${a.line}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 2, borderColor: on ? c.green : 'transparent' }}>
              <Icon size={38} />
              <View style={{ flex: 1 }}>
                <T v="headline">{a.name}</T>
                <T v="subhead" color={c.ink2}>{a.line}</T>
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
          <T v="headline" style={{ marginLeft: 4 }}>Who’s coming</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {friends.map((f) => {
              const on = !off.includes(f.id)
              return (
                <Press key={f.id} onPress={() => setOff(on ? [...off, f.id] : off.filter((x) => x !== f.id))} scale={0.95}
                  accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={f.name}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4, paddingRight: 14, height: 44, borderRadius: 22, backgroundColor: on ? c.greenSoft : c.card }}>
                  <FriendAvatar name={f.name} id={f.id} size={32} />
                  <T v="subhead" style={{ fontWeight: '600' }} color={on ? c.greenInk : c.ink2}>{f.name}</T>
                  {on && <Check size={15} color={c.green} strokeWidth={3.4} />}
                </Press>
              )
            })}
          </View>
        </View>
      )}
      <Button
        icon={SendGlyph}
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
      Share.share({ message: `Focus with me for 25 minutes on Dormosaur.\ndormosaur://circles?focus=${data.code}\nOr copy this message and tap “Join” in Circles.` }).catch(() => {})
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
    <Panel style={{ padding: 20, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={92} height={92} style={{ position: 'absolute' }}>
            <Circle cx={46} cy={46} r={R} stroke={c.fill} strokeWidth={8} fill="none" />
            <Circle cx={46} cy={46} r={R} stroke={c.green} strokeWidth={8} fill="none" strokeLinecap="round"
              strokeDasharray={`${C * (finished ? 0 : progress)} ${C}`} transform="rotate(-90 46 46)" />
          </Svg>
          {finished
            ? <DoneIcon size={52} />
            : <T style={{ fontSize: 21, lineHeight: 27, fontWeight: '800', letterSpacing: -0.3, fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.1}>{running ? text : '25:00'}</T>}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="title3" accessibilityRole="header">{running ? 'Stay with it' : finished ? 'Session done' : 'Focus together'}</T>
          <T v="subhead" color={c.ink2}>
            {running ? 'Everyone here sees the same timer.' : finished ? `That makes ${life.sessions + 1}. Nice work.` : 'One 25-minute timer, shared with friends.'}
          </T>
        </View>
      </View>
      {running ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button size="md" kind="secondary" title="Leave" style={{ flex: 1 }} onPress={() => update({ until: 0 })} />
          <Button size="md" icon={SendGlyph} title="Invite" style={{ flex: 1 }} loading={busy} onPress={() => call(null)} />
        </View>
      ) : finished ? (
        <Button size="md" title="Done" onPress={() => { haptic.success(); update({ until: 0, sessions: life.sessions + 1 }) }} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button size="md" kind="secondary" title="Join" style={{ flex: 1 }} disabled={busy} onPress={paste} />
          <Button size="md" title="Start" style={{ flex: 1 }} loading={busy} onPress={() => call(null)} />
        </View>
      )}
    </Panel>
  )
}

const STEPS = ['Send a friend your code', 'They type it in Circles', 'You both see breaks you share']
function HowItWorks() {
  const { c } = useTheme()
  return (
    <Panel style={{ padding: 20, gap: 16 }}>
      <T v="title3" accessibilityRole="header">How it works</T>
      {STEPS.map((s, i) => (
        <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <T v="subhead" color={c.greenInk} style={{ fontWeight: '800' }}>{i + 1}</T>
          </View>
          <T v="callout" style={{ flex: 1 }}>{s}</T>
        </View>
      ))}
    </Panel>
  )
}

function Skeleton() {
  const { c } = useTheme()
  const bar = (w: number | `${number}%`, h = 12) => <View style={{ width: w, height: h, borderRadius: 6, backgroundColor: c.fill }} />
  return (
    <View accessibilityLabel="Loading friends" style={[{ backgroundColor: c.card, borderRadius: radius.xl, padding: 18, gap: 20 }, elevation(c, 1)]}>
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
