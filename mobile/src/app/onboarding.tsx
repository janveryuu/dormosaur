import AsyncStorage from '@react-native-async-storage/async-storage'
import { router, useIsFocused } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Alert, BackHandler, Modal, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { layout, rise } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { nextRing } from '@/lib/alarms'
import { ensurePermission } from '@/lib/notifications'
import { DAYS, type Alarm } from '@/lib/repo'
import { classesOn, dayOf, formatTime, nextClass } from '@/lib/time'
import { needsInstallForPush } from '@/lib/web-push'
import { useApp } from '@/state/app'
import { Button, Field, IconButton, Panel, Press, T, haptic } from '@/ui'
import { ScanCard, Tile } from '@/ui/add-kit'
import { ClassRow, useNow } from '@/ui/blocks'
import { CampusHero } from '@/ui/place'
import { Label, SchoolField, StayField, YearField } from '@/ui/choice'
import { DORMO } from '@/ui/dormo'
import { AlarmIcon, BellGlyph, ClassChangeIcon, CrownIcon, FileIcon, PasteIcon, PencilIcon, PlusIcon, StudyIcon } from '@/ui/icons/dormo-icons'
import { NextRingCard } from '@/ui/next-ring'
import { OnboardingFrame } from '@/ui/onboarding-frame'
import { useMyPro } from '@/ui/pro-gate'
import { DAY_NAMES } from '@/ui/schedule-header'
import { SchoolSheet } from '@/ui/school-search'

const TOTAL = 6
const LEADS: Alarm['lead'][] = [15, 30, 60]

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
    <OnboardingFrame step={1} total={TOTAL} place="hallway" art={DORMO.hi} title="Hi! What’s your name?" sub="I’m Dormo."
      footer={<Button title="Continue" disabled={!ok} onPress={onNext} />}>
      <Field value={name} onChangeText={onName} placeholder="Your first name" autoFocus autoComplete="given-name" textContentType="givenName" maxLength={40}
        autoCapitalize="words" returnKeyType="next" onSubmitEditing={() => ok && onNext()} accessibilityLabel="Your first name" />
    </OnboardingFrame>
  )
}

// ─── 2. School, year, dorm ───────────────────────────────────────────────────

function SchoolStep({ d, set, onBack, onNext, busy }: { d: Draft; set: (p: Partial<Draft>) => void; onBack?: () => void; onNext: () => void; busy: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <OnboardingFrame step={2} total={TOTAL} onBack={onBack} title="Where do you study?"
      footer={<Button title="Continue" disabled={!d.school.trim()} loading={busy} onPress={onNext} />}>
      <View style={{ gap: 26 }}>
        <SchoolField school={d.school} onPress={() => setOpen(true)} />
        <YearField year={d.year} onChange={year => set({ year })} />
        <StayField dorm={d.dorm} onChange={dorm => set({ dorm })} />
      </View>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SchoolSheet current={d.school} onClose={() => setOpen(false)} onPick={school => { haptic.select(); set({ school }); setOpen(false) }} />
      </Modal>
    </OnboardingFrame>
  )
}

// ─── 3. How to add the schedule ──────────────────────────────────────────────

function MethodStep({ hasClasses, onBack, onReview, onSkip }: { hasClasses: boolean; onBack?: () => void; onReview: () => void; onSkip: () => void }) {
  const scan = (src: string) => router.push({ pathname: '/scan', params: { src, from: 'onboarding' } })
  return (
    <OnboardingFrame step={3} total={TOTAL} onBack={onBack} place="classroom" art={DORMO.student} title="Add your schedule" sub="Pick the easiest way."
      footer={hasClasses
        ? <Button title="Review my classes" onPress={onReview} />
        : <Button title="Skip for now" kind="ghost" onPress={onSkip} />}>
      <View style={{ gap: 12 }}>
        <ScanCard onPress={() => scan('library')} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Tile icon={<PasteIcon size={36} />} title="Paste text" onPress={() => scan('text')} />
          <Tile icon={<FileIcon size={36} />} title="Pick a file" onPress={() => scan('file')} />
          <Tile icon={<PencilIcon size={36} />} title="Type it in" onPress={() => router.push('/class')} />
        </View>
      </View>
    </OnboardingFrame>
  )
}

// ─── 4. Review ───────────────────────────────────────────────────────────────

function ReviewStep({ onBack, onNext }: { onBack?: () => void; onNext: () => void }) {
  const { c } = useTheme()
  const { classes } = useApp()
  const days = DAYS.filter(day => classesOn(classes, day).length)

  return (
    <OnboardingFrame step={4} total={TOTAL} onBack={onBack} title="Is this right?" sub={classes.length ? 'Tap a class to fix it.' : 'No classes yet. Add one to continue.'}
      action={<IconButton icon={PlusIcon} label="Add a class" onPress={() => router.push('/class')} />}
      footer={<Button title="Looks good" disabled={!classes.length} onPress={onNext} />}>
      <View style={{ gap: 24 }}>
        {days.map(day => {
          const list = classesOn(classes, day)
          return (
            <Animated.View key={day} layout={layout} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 4 }}>
                <T v="title3" accessibilityRole="header" style={{ flex: 1 }}>{DAY_NAMES[day]}</T>
                <T v="footnote" color={c.ink2} style={{ fontWeight: '600' }}>{count(list.length, 'class', 'classes')}</T>
              </View>
              {list.map(e => <ClassRow key={e.id} entry={e} />)}
            </Animated.View>
          )
        })}
        {days.length > 0 && days.length < 5 && (
          <T v="footnote" color={c.ink2} center>Only {listOf(days.map(x => DAY_NAMES[x]))}? Tap + to add a missing class.</T>
        )}
        {!classes.length && <Tile icon={<PencilIcon size={36} />} title="Add a class" onPress={() => router.push('/class')} />}
      </View>
    </OnboardingFrame>
  )
}

// ─── 5. Reminders ────────────────────────────────────────────────────────────

function ReminderStep({ lead, isPro, onLead, onAnswer, onBack, busy }: { lead: Alarm['lead']; isPro: boolean; onLead: (l: Alarm['lead']) => void; onAnswer: (on: boolean) => void; onBack?: () => void; busy: boolean }) {
  const { c } = useTheme()
  const { alarms, classes } = useApp()
  const now = useNow()
  // What the choice below really means: the first alarm it would ring.
  const next = nextRing(alarms.map(a => ({ ...a, lead, enabled: true })), classes, [], now)
  return (
    <OnboardingFrame step={5} total={TOTAL} onBack={onBack} title="Never miss a class" sub="Dormo rings before each one, even offline."
      footer={
        <View style={{ gap: 4 }}>
          <Button title="Turn on alarms" icon={BellGlyph} loading={busy} onPress={() => onAnswer(true)} />
          <Button title="Not now" kind="ghost" size="md" disabled={busy} onPress={() => onAnswer(false)} />
        </View>
      }>
      <View style={{ gap: 26 }}>
        {next && <NextRingCard next={next} now={now} title="First alarm" />}
        <View style={{ gap: 8 }}>
          <Label>How early should it ring?</Label>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
            {LEADS.map(l => {
              const locked = !isPro && l !== 15
              const on = lead === l
              return (
                <Press key={l} haptics={false} scale={0.95} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${l} minutes before${locked ? ', Pro' : ''}`}
                  onPress={() => {
                    if (locked) { Alert.alert('Comes with Pro', 'Free alarms ring 15 minutes before class. With Pro you can change this in Class alarms.'); return }
                    haptic.select()
                    onLead(l)
                  }}
                  style={{ flex: 1, height: 56, borderRadius: radius.md, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.green : c.fill }}>
                  <T v="headline" color={on ? c.onGreen : c.ink} maxFontSizeMultiplier={1.15} style={{ fontWeight: '700' }}>{l} min</T>
                  {locked && <CrownIcon size={17} />}
                </Press>
              )
            })}
          </View>
        </View>
      </View>
    </OnboardingFrame>
  )
}

// ─── 6. Done ─────────────────────────────────────────────────────────────────

function DoneStep({ lead, onFinish, busy }: { lead: Alarm['lead'] | null; onFinish: () => void; busy: boolean }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { classes, profile } = useApp()
  const now = useNow(60000)
  const days = DAYS.filter(day => classesOn(classes, day).length).length
  const next = nextClass(classes)
  const first = profile?.name?.split(/\s+/)[0]

  return (
    <ScrollView style={{ backgroundColor: c.grouped }} contentContainerStyle={{ flexGrow: 1 }} bounces={false} showsVerticalScrollIndicator={false}>
      <CampusHero now={now} party mood="cheer" lines={['We did it!', 'See you in class!']} />
      <View style={{ paddingHorizontal: 20, paddingTop: 44, paddingBottom: Math.max(insets.bottom, 10) + 8, gap: 22 }}>
        <Animated.View entering={rise(1)}>
          <T v="largeTitle" center accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.15}>{first ? `You’re all set, ${first}` : 'You’re all set'}</T>
        </Animated.View>
        <Animated.View entering={rise(2)}>
          {classes.length ? (
            <Panel>
              <Fact icon={<StudyIcon size={34} />} text={`${count(classes.length, 'class', 'classes')}, ${count(days, 'day', 'days')} a week`} />
              {next && <Fact icon={<ClassChangeIcon size={34} />} text={`Next class ${next.startsAt.toDateString() === now.toDateString() ? 'today' : DAY_NAMES[dayOf(next.startsAt)]}, ${formatTime(next.entry.start)}`} />}
              <Fact icon={<AlarmIcon size={34} />} text={lead ? `Alarms ${lead} min before class` : 'Alarms are off for now'} last />
            </Panel>
          ) : <T v="body" color={c.ink2} center>Add your classes any time with the + button.</T>}
        </Animated.View>
        <Animated.View entering={rise(3)}><Button title="Go to Today" loading={busy} onPress={onFinish} /></Animated.View>
      </View>
    </ScrollView>
  )
}

function Fact({ icon, text, last }: { icon: ReactNode; text: string; last?: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 }}>
      {icon}
      <View style={{ flex: 1, minHeight: 58, justifyContent: 'center', paddingVertical: 10, paddingRight: 16, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}><T v="headline">{text}</T></View>
    </View>
  )
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const listOf = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
