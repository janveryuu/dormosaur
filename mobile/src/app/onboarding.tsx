import AsyncStorage from '@react-native-async-storage/async-storage'
import { router, useIsFocused } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, Pressable, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { fade, layout } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { ensurePermission } from '@/lib/notifications'
import { needsInstallForPush } from '@/lib/web-push'
import { DAYS, type Alarm } from '@/lib/repo'
import { YEARS } from '@/lib/schools'
import { classesOn, dayOf, formatTime, nextClass } from '@/lib/time'
import { useApp } from '@/state/app'
import { Button, Field, Press, T, haptic } from '@/ui'
import { ClassRow } from '@/ui/blocks'
import { Dormo } from '@/ui/dormo'
import { Check, ChevronDown } from '@/ui/icons'
import { BellGlyph, CameraIcon, CommuteIcon, DormIcon, FileIcon, PasteIcon, PencilIcon, PlusIcon, SchoolIcon, type DuoIcon } from '@/ui/icons/dormo-icons'
import { Liquid } from '@/ui/liquid'
import { OnboardingFrame } from '@/ui/onboarding-frame'
import { ProPill, useMyPro } from '@/ui/pro-gate'
import { SchoolSearch } from '@/ui/school-search'

const TOTAL = 6
const LEADS: Alarm['lead'][] = [15, 30, 60]
const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }

type Draft = { step: number; name: string; school: string; year: string; dorm: boolean; lead: Alarm['lead']; reminders: boolean }

/** First-run setup: name, school, schedule, review, reminders, done. Saves a draft at every step. */
export default function Onboarding() {
  const { session, profile, classes, alarms, saveProfile, saveAlarms } = useApp()
  const { isPro } = useMyPro()
  const draftKey = session?.user.id ? `dormosaur.onboarding.draft.${session.user.id}` : 'dormosaur.onboarding.draft'
  const [d, setD] = useState<Draft>({
    step: 1, name: profile?.name ?? '', school: profile?.school ?? '', year: profile?.year ?? '',
    dorm: profile?.is_dorm_student ?? true, lead: 15, reminders: true,
  })
  const [busy, setBusy] = useState(false)
  const loaded = useRef(false)
  const set = (patch: Partial<Draft>) => setD(p => ({ ...p, ...patch }))

  // Restore the draft once per account, then keep it saved on every change.
  useEffect(() => {
    loaded.current = false
    AsyncStorage.getItem(draftKey).then(v => { if (v) setD(p => ({ ...p, ...JSON.parse(v) })) }).catch(() => {}).finally(() => { loaded.current = true })
  }, [draftKey])
  useEffect(() => { if (loaded.current) AsyncStorage.setItem(draftKey, JSON.stringify(d)).catch(() => {}) }, [d, draftKey])

  // Coming back from the scanner or class editor with new classes: move on to review.
  const seen = useRef(classes.length)
  useEffect(() => {
    if (d.step === 3 && classes.length > seen.current) set({ step: 4 })
    seen.current = classes.length
  }, [classes.length, d.step])

  const go = (step: number) => { haptic.select(); set({ step }) }
  const canGoBack = d.step > 1 && d.step < TOTAL
  const back = canGoBack ? () => set({ step: d.step - 1 }) : undefined

  // The phone's own back button goes back a step too. Left alone, it closes the app.
  const focused = useIsFocused()
  useEffect(() => {
    if (!canGoBack || !focused) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setD(p => ({ ...p, step: p.step - 1 })); return true })
    return () => sub.remove()
  }, [canGoBack, focused])

  async function saveAbout() {
    if (busy) return
    setBusy(true)
    try {
      const name = d.name.trim()
      const initials = name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
      const ok = await saveProfile({ name, school: d.school.trim(), year: d.year, is_dorm_student: d.dorm, initials })
      if (ok) go(3)
    } finally { setBusy(false) }
  }

  async function reminders(on: boolean) {
    if (busy) return
    setBusy(true)
    try {
      const granted = on ? await ensurePermission() : false
      if (on && !granted) Alert.alert('Notifications are off', needsInstallForPush()
        ? 'On iPhone, add Dormosaur to your Home Screen first (Share, then Add to Home Screen). Then turn reminders on in Class alarms.'
        : 'You can turn reminders on later in Settings > Class alarms.')
      const chosenLead: Alarm['lead'] = isPro ? d.lead : 15
      if (alarms.length) {
        const ok = await saveAlarms(alarms.map(a => ({ ...a, lead: chosenLead, enabled: on && granted })))
        if (!ok) return
      }
      set({ lead: chosenLead, reminders: on && granted, step: TOTAL })
      haptic.select()
    } finally { setBusy(false) }
  }

  async function finish() {
    if (busy) return
    setBusy(true)
    try {
      const ok = await saveProfile({ onboarding_completed: true })
      if (!ok) return
      await AsyncStorage.removeItem(draftKey).catch(() => {})
      haptic.success()
    } finally { setBusy(false) }
  }

  switch (d.step) {
    case 1: return <NameStep name={d.name} onName={name => set({ name })} onNext={() => go(2)} />
    case 2: return <SchoolStep d={d} set={set} onBack={back} busy={busy} onNext={saveAbout} />
    case 3: return <MethodStep hasClasses={classes.length > 0} onBack={back} onReview={() => go(4)} onSkip={() => go(TOTAL)} />
    case 4: return <ReviewStep onBack={back} onNext={() => go(5)} />
    case 5: return <ReminderStep lead={isPro ? d.lead : 15} isPro={isPro} onLead={lead => set({ lead })} busy={busy} onBack={back} onAnswer={reminders} />
    default: return <DoneStep lead={d.reminders ? (isPro ? d.lead : 15) : null} busy={busy} onFinish={finish} />
  }
}

// ─── 1. Name ─────────────────────────────────────────────────────────────────

function NameStep({ name, onName, onNext }: { name: string; onName: (v: string) => void; onNext: () => void }) {
  const ok = name.trim().length > 0
  return (
    <OnboardingFrame step={1} total={TOTAL} hero={<Dormo mood="hi" size={150} lines={['Hi there!', "I'm Dormo."]} />}
      title={'Hi! What should\nwe call you?'} sub="Dormo likes to say hello properly."
      footer={<Button title="Continue" disabled={!ok} onPress={onNext} />}>
      <Field value={name} onChangeText={onName} placeholder="Your first name" autoFocus autoComplete="given-name" textContentType="givenName" maxLength={40}
        autoCapitalize="words" returnKeyType="next" onSubmitEditing={() => ok && onNext()} accessibilityLabel="Your first name" />
    </OnboardingFrame>
  )
}

// ─── 2. School, year, dorm ───────────────────────────────────────────────────

function SchoolStep({ d, set, onBack, onNext, busy }: { d: Draft; set: (p: Partial<Draft>) => void; onBack?: () => void; onNext: () => void; busy: boolean }) {
  const { c } = useTheme()
  const [query, setQuery] = useState(d.school)
  const [picking, setPicking] = useState(!d.school)
  const pick = (name: string) => { haptic.select(); set({ school: name }); setQuery(name); setPicking(false) }

  return (
    <OnboardingFrame step={2} total={TOTAL} onBack={onBack} title="Where do you study?" sub="So your schedule and Kitchen feel like home."
      footer={<Button title="Continue" disabled={!d.school.trim()} loading={busy} onPress={onNext} />}>
      <View style={{ gap: 22 }}>
        {picking ? (
          <SchoolSearch query={query} setQuery={setQuery} onPick={pick} />
        ) : (
          <Press onPress={() => setPicking(true)} scale={0.98} accessibilityLabel={`School: ${d.school}. Tap to change`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: c.greenSoft, borderWidth: 1.5, borderColor: c.green }}>
            <SchoolIcon size={34} />
            <View style={{ flex: 1 }}>
              <T v="headline" numberOfLines={2}>{d.school}</T>
              <T v="footnote" color={c.green} style={{ fontWeight: '600' }}>Change</T>
            </View>
          </Press>
        )}

        <View style={{ gap: 10 }}>
          <T v="footnote" color={c.ink3} style={{ fontWeight: '600', marginLeft: 4 }}>Year level</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {YEARS.map(y => {
              const on = d.year === y
              return (
                <Press key={y} onPress={() => set({ year: on ? '' : y })} scale={0.94} accessibilityState={{ selected: on }} accessibilityLabel={y}
                  style={{ paddingHorizontal: 16, height: 40, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: on ? c.jewel : c.fill }}>
                  {on && <Liquid small />}
                  <T v="subhead" color={on ? c.onGreen : c.ink} style={{ fontWeight: '600' }}>{y}</T>
                </Press>
              )
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <T v="footnote" color={c.ink3} style={{ fontWeight: '600', marginLeft: 4 }}>Living in a dorm?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[{ v: true, l: 'Yes, dorm life', Icon: DormIcon }, { v: false, l: 'No, I commute', Icon: CommuteIcon }].map(o => {
              const on = d.dorm === o.v
              return (
                <Press key={o.l} onPress={() => set({ dorm: o.v })} scale={0.96} accessibilityState={{ selected: on }} accessibilityLabel={o.l}
                  style={{ flex: 1, height: 54, borderRadius: radius.md, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.jewel : c.fill }}>
                  {on && <Liquid small round={radius.md} />}
                  <o.Icon size={24} color={on ? c.onGreen : c.ink2} />
                  <T v="callout" color={on ? c.onGreen : c.ink} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontWeight: '600' }}>{o.l}</T>
                </Press>
              )
            })}
          </View>
          <T v="footnote" color={c.ink3} style={{ marginLeft: 4 }}>We tune Kitchen recipes to what you can cook.</T>
        </View>
      </View>
    </OnboardingFrame>
  )
}

// ─── 3. How to add the schedule ──────────────────────────────────────────────

function MethodStep({ hasClasses, onBack, onReview, onSkip }: { hasClasses: boolean; onBack?: () => void; onReview: () => void; onSkip: () => void }) {
  const { c } = useTheme()
  const scan = (src: string) => router.push({ pathname: '/scan', params: { src, from: 'onboarding' } })
  return (
    <OnboardingFrame step={3} total={TOTAL} onBack={onBack} title="Add your schedule" sub="Choose how you want to start."
      footer={hasClasses
        ? <Button title="Review my classes" onPress={onReview} />
        : <LinkButton title="Skip for now" onPress={onSkip} />}>
      <View style={{ gap: 12, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Tile hero icon={CameraIcon} title="Scan photo" sub="Fastest way in" onPress={() => scan('library')} />
          <Tile icon={PasteIcon} title="Paste text" sub="From your portal" onPress={() => scan('text')} />
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Tile icon={FileIcon} title="Import a file" sub="PDF or image" onPress={() => scan('file')} />
          <Tile icon={PencilIcon} title="Add manually" sub="Type it yourself" onPress={() => router.push('/class')} />
        </View>
        <T v="footnote" color={c.ink3} center style={{ marginTop: 6 }}>Your registration form or portal screenshot works best.</T>
      </View>
    </OnboardingFrame>
  )
}

function Tile({ icon: Icon, title, sub, onPress, hero }: { icon: DuoIcon; title: string; sub: string; onPress: () => void; hero?: boolean }) {
  const { c } = useTheme()
  const fg = hero ? c.onGreen : c.ink
  return (
    <Press onPress={onPress} scale={0.96} accessibilityLabel={`${title}. ${sub}`}
      style={{ flex: 1, minHeight: 148, padding: 18, borderRadius: radius.lg, justifyContent: 'space-between', backgroundColor: hero ? c.jewel : c.greenSoft }}>
      {hero && <Liquid round={radius.lg} />}
      <Icon size={36} color={hero ? c.onGreen : c.green} />
      <View style={{ gap: 2 }}>
        <T v="headline" color={fg} style={{ fontSize: 18, fontWeight: '700' }}>{title}</T>
        <T v="footnote" color={hero ? c.onGreen : c.ink2} style={{ opacity: hero ? 0.85 : 1 }}>{sub}</T>
      </View>
    </Press>
  )
}

// ─── 4. Review ───────────────────────────────────────────────────────────────

function ReviewStep({ onBack, onNext }: { onBack?: () => void; onNext: () => void }) {
  const { c } = useTheme()
  const { classes } = useApp()
  const [closed, setClosed] = useState<string[]>([])
  const days = DAYS.filter(day => classesOn(classes, day).length)
  const sub = classes.length
    ? `${count(classes.length, 'class', 'classes')} across ${count(days.length, 'day', 'days')}. Tap a class to fix anything.`
    : 'No classes yet. Add one to continue.'
  const toggle = (day: string) => { haptic.select(); setClosed(x => x.includes(day) ? x.filter(y => y !== day) : [...x, day]) }

  return (
    <OnboardingFrame step={4} total={TOTAL} onBack={onBack} title="Review schedule" sub={sub}
      action={<Press onPress={() => router.push('/class')} accessibilityLabel="Add a class" hitSlop={8} style={{ padding: 8 }}><PlusIcon size={24} /></Press>}
      footer={
        <View style={{ gap: 10 }}>
          {days.length > 0 && days.length < 5 && (
            <T v="footnote" color={c.ink3} center>Found classes on {listOf(days.map(x => DAY_NAMES[x]))} only.</T>
          )}
          <Button title="Looks good" icon={Check} disabled={!classes.length} onPress={onNext} />
        </View>
      }>
      <View style={{ gap: 14 }}>
        {days.map(day => {
          const list = classesOn(classes, day)
          const open = !closed.includes(day)
          return (
            <Animated.View key={day} layout={layout} style={{ gap: 8 }}>
              <Pressable onPress={() => toggle(day)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${DAY_NAMES[day]}, ${list.length}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 4 }}>
                <ChevronDown size={18} color={c.ink3} style={{ transform: [{ rotate: open ? '0deg' : '-90deg' }] }} />
                <T v="headline" color={c.ink2} style={{ flex: 1 }}>{DAY_NAMES[day]}</T>
                <View style={{ minWidth: 26, height: 24, paddingHorizontal: 8, borderRadius: 12, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
                  <T v="caption" color={c.ink2} style={{ fontWeight: '700' }}>{list.length}</T>
                </View>
              </Pressable>
              {open && list.map(e => <Animated.View key={e.id} entering={fade(0, 180)}><ClassRow entry={e} /></Animated.View>)}
            </Animated.View>
          )
        })}
        {!classes.length && (
          <Press onPress={() => router.push('/class')} scale={0.98} accessibilityLabel="Add class"
            style={{ height: 96, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.fillStrong, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
            <PlusIcon size={20} color={c.ink2} />
            <T v="headline" color={c.ink2}>Add class</T>
          </Press>
        )}
      </View>
    </OnboardingFrame>
  )
}

// ─── 5. Reminders ────────────────────────────────────────────────────────────

function ReminderStep({ lead, isPro, onLead, onAnswer, onBack, busy }: { lead: Alarm['lead']; isPro: boolean; onLead: (l: Alarm['lead']) => void; onAnswer: (on: boolean) => void; onBack?: () => void; busy: boolean }) {
  const { c } = useTheme()
  return (
    <OnboardingFrame step={5} total={TOTAL} onBack={onBack} hero={<Dormo mood="thinking" size={140} hops={false} />}
      title="Never miss a class" sub="Dormo nudges you before each class starts, even offline."
      footer={
        <View style={{ gap: 2 }}>
          <Button title="Turn on reminders" icon={BellGlyph} loading={busy} onPress={() => onAnswer(true)} />
          <LinkButton title="Not now" onPress={() => onAnswer(false)} disabled={busy} />
        </View>
      }>
      <View style={{ gap: 10 }}>
        <T v="footnote" color={c.ink3} center style={{ fontWeight: '600' }}>Remind me</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {LEADS.map(l => {
            const locked = !isPro && l !== 15
            const on = lead === l
            return (
              <Press key={l} onPress={() => {
                if (locked) {
                  Alert.alert('15-minute Free default', 'Custom 30 and 60 minute alarm lead times unlock with Dormosaur Pro.')
                  return
                }
                haptic.select()
                onLead(l)
              }} scale={0.95} accessibilityState={{ selected: on }} accessibilityLabel={locked ? `${l} minutes before, Pro` : `${l} minutes before`}
                style={{ flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center', backgroundColor: on ? c.jewel : c.fill }}>
                {on && <Liquid small round={radius.md} />}
                <T v="title3" color={on ? c.onGreen : locked ? c.ink3 : c.ink}>{l}</T>
                <T v="caption" color={on ? c.onGreen : c.ink2}>min before</T>
                {locked && <View style={{ marginTop: 4 }}><ProPill /></View>}
              </Press>
            )
          })}
        </View>
      </View>
    </OnboardingFrame>
  )
}

// ─── 6. Done ─────────────────────────────────────────────────────────────────

function DoneStep({ lead, onFinish, busy }: { lead: Alarm['lead'] | null; onFinish: () => void; busy: boolean }) {
  const { classes, profile } = useApp()
  const days = DAYS.filter(day => classesOn(classes, day).length).length
  const next = nextClass(classes)
  const parts = classes.length
    ? [
        `${count(classes.length, 'class', 'classes')} across ${count(days, 'day', 'days')}.`,
        next ? `Next: ${dayOf(next.startsAt)} ${formatTime(next.entry.start)}.` : '',
        lead ? `${lead}-min heads-up.` : '',
      ]
    : ['Add your classes any time with the + button.']
  const first = profile?.name?.split(/\s+/)[0]

  return (
    <OnboardingFrame step={TOTAL} total={TOTAL} centered
      hero={<Dormo mood="cheer" size={180} lines={['We did it!', 'See you in class!']} />}
      title={first ? `You're all set, ${first}!` : "You're all set!"} sub={parts.filter(Boolean).join(' ')}
      footer={<Button title="Go to Today" loading={busy} onPress={onFinish} />} />
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function LinkButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  const { c } = useTheme()
  return (
    <Pressable onPress={() => { haptic.select(); onPress() }} disabled={disabled} accessibilityRole="button" hitSlop={6}
      style={{ alignSelf: 'center', paddingVertical: 14, paddingHorizontal: 20, opacity: disabled ? 0.4 : 1 }}>
      <T v="callout" color={c.ink2} style={{ fontWeight: '600' }}>{title}</T>
    </Pressable>
  )
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const listOf = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
