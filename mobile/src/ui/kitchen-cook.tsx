import AsyncStorage from '@react-native-async-storage/async-storage'
import { useKeepAwake } from 'expo-keep-awake'
import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, AppState, Modal, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle } from 'react-native-svg'
import { fade } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { updateKitchenNotification } from '@/lib/notifications'
import { formatRecipeTime, type Recipe, type RecipeStep } from '@/lib/recipes'
import { Button, IconButton, Press, T, haptic } from '@/ui'
import { Liquid } from '@/ui/liquid'
import { ChevronLeft, X } from '@/ui/icons'
import { PauseGlyph, PlayGlyph, ResetGlyph, TimerGlyph } from '@/ui/icons/dormo-icons'

export function useIngredientChecklist(storageKey: string) {
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const [ready, setReady] = useState(false)
  const current = useRef(new Set<number>())
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    let live = true
    const load = async () => {
      let next = new Set<number>()
      try {
        const value = await AsyncStorage.getItem(storageKey)
        if (value) {
          const list: unknown = JSON.parse(value)
          if (Array.isArray(list)) next = new Set(list.filter(item => Number.isInteger(item) && item >= 0))
        }
      } catch { /* An unreadable local checklist starts empty. */ }
      if (live) {
        current.current = next
        setChecked(next)
        setReady(true)
      }
    }
    void load()
    return () => { live = false }
  }, [storageKey])

  function toggle(index: number) {
    const next = new Set(current.current)
    if (next.has(index)) next.delete(index)
    else next.add(index)
    current.current = next
    setChecked(next)
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(storageKey, JSON.stringify([...next])))
      .catch(() => {})
  }

  return { checked, toggle, ready }
}

type TimerState = { endsAt: number; seconds: number }
type Timers = Record<number, TimerState>
const secondsLeft = (timer: TimerState, now: number) => timer.endsAt ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.seconds

export function useKitchenTimers(storageKey: string, recipeTitle: string) {
  const [timers, setTimers] = useState<Timers>({})
  const [now, setNow] = useState(Date.now)
  const [ready, setReady] = useState(false)
  const current = useRef<Timers>({})
  const queue = useRef(Promise.resolve())
  const reported = useRef(new Set<number>())
  const running = Object.values(timers).some(timer => timer.endsAt > now)

  useEffect(() => {
    let live = true
    const load = async () => {
      let next: Timers = {}
      try {
        const value = await AsyncStorage.getItem(storageKey)
        if (value) {
          const saved = JSON.parse(value) as Timers | null
          next = Object.fromEntries(Object.entries(saved ?? {}).filter(([index, timer]) =>
            /^\d+$/.test(index) && timer && Number.isFinite(timer.endsAt) && Number.isFinite(timer.seconds) && timer.endsAt >= 0 && timer.seconds >= 0))
        }
      } catch { /* An unreadable local timer starts empty. */ }
      if (live) {
        const time = Date.now()
        for (const [index, timer] of Object.entries(next)) {
          if (timer.endsAt && timer.endsAt <= time) reported.current.add(Number(index))
        }
        current.current = next
        setTimers(next)
        setNow(time)
        setReady(true)
      }
    }
    void load()
    return () => { live = false }
  }, [storageKey])

  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    const interval = setInterval(tick, 250)
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') tick() })
    return () => { clearInterval(interval); subscription.remove() }
  }, [running])

  useEffect(() => {
    const finished = Object.entries(timers).filter(([, timer]) => timer.endsAt && secondsLeft(timer, now) === 0)
    for (const [index] of finished) {
      const step = Number(index)
      if (reported.current.has(step)) continue
      reported.current.add(step)
      haptic.success()
      AccessibilityInfo.announceForAccessibility?.(`Step ${step + 1} timer finished`)
    }
  }, [now, timers])

  function save(index: number, timer: TimerState | null, time: number) {
    const next = { ...current.current }
    if (timer) next[index] = timer
    else delete next[index]
    current.current = next
    setTimers(next)
    setNow(time)
    queue.current = queue.current.then(() => AsyncStorage.setItem(storageKey, JSON.stringify(next))).catch(() => {})
    updateKitchenNotification(`${storageKey}:${index}`, recipeTitle, index, timer?.endsAt ?? 0)
  }

  function start(index: number, minutes: number) {
    const time = Date.now()
    const existing = current.current[index]
    const seconds = existing ? secondsLeft(existing, time) || minutes * 60 : minutes * 60
    reported.current.delete(index)
    save(index, { endsAt: time + seconds * 1000, seconds }, time)
  }

  function pause(index: number) {
    const time = Date.now()
    const existing = current.current[index]
    if (existing) save(index, { endsAt: 0, seconds: secondsLeft(existing, time) }, time)
  }

  function reset(index: number) {
    reported.current.delete(index)
    save(index, null, Date.now())
  }

  function state(index: number) {
    const timer = timers[index]
    if (!timer) return
    const seconds = secondsLeft(timer, now)
    return { seconds, running: Boolean(timer.endsAt && seconds > 0) }
  }

  return { start, pause, reset, state, ready }
}

export type KitchenTimers = ReturnType<typeof useKitchenTimers>
export const phaseText = { prep: 'Prep', cook: 'Cook', rest: 'Rest' }

export function displayCountdown(seconds: number) {
  const min = Math.floor(seconds / 60)
  const hours = Math.floor(min / 60)
  const second = String(seconds % 60).padStart(2, '0')
  return hours ? `${hours}:${String(min % 60).padStart(2, '0')}:${second}` : `${min}:${second}`
}

/** A step's timer inside the recipe: one pill that starts it, then counts down. */
export function StepTimer({ timers, step, index }: { timers: KitchenTimers; step: RecipeStep; index: number }) {
  const { c } = useTheme()
  if (!step.timer) return null
  const timer = timers.state(index)
  const running = timer?.running
  const over = timer && !timer.seconds
  const Glyph = !timer ? TimerGlyph : running ? PauseGlyph : over ? ResetGlyph : PlayGlyph
  const label = !timer ? `Start ${formatRecipeTime(step.minutes)} timer` : over ? 'Time’s up' : displayCountdown(timer.seconds)
  const action = !timer ? label : over ? 'Time’s up. Start again' : `${running ? 'Pause' : 'Resume'} timer, ${label} left`
  const ink = running ? c.onGreen : c.greenInk
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Press onPress={() => running ? timers.pause(index) : timers.start(index, step.minutes)} disabled={!timers.ready} scale={0.95} accessibilityLabel={action}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingLeft: 13, paddingRight: 17, borderRadius: radius.pill, backgroundColor: running ? c.jewel : c.greenSoft }}>
        {running && <Liquid small />}
        <Glyph size={20} color={ink} />
        <T v="subhead" color={ink} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{label}</T>
      </Press>
      {timer && !over && <Press onPress={() => timers.reset(index)} accessibilityLabel="Reset timer" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><ResetGlyph size={20} color={c.icon2} /></Press>}
    </View>
  )
}

const RING = 216
const STROKE = 12
const ROUND = Math.PI * (RING - STROKE)

/** The same timer, big enough to read from across the room. */
function TimerRing({ timers, step, index }: { timers: KitchenTimers; step: RecipeStep; index: number }) {
  const { c } = useTheme()
  const timer = timers.state(index)
  const total = step.minutes * 60
  const seconds = timer ? timer.seconds : total
  const running = timer?.running
  const over = timer && !timer.seconds
  const Glyph = running ? PauseGlyph : over ? ResetGlyph : PlayGlyph
  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <View accessible accessibilityRole="timer" accessibilityLabel={over ? 'Time’s up' : `${displayCountdown(seconds)} left`} style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={RING} height={RING} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={RING / 2} cy={RING / 2} r={(RING - STROKE) / 2} stroke={c.fill} strokeWidth={STROKE} fill="none" />
          {seconds > 0 && <Circle cx={RING / 2} cy={RING / 2} r={(RING - STROKE) / 2} stroke={c.green} strokeWidth={STROKE} strokeLinecap="round" fill="none" strokeDasharray={[ROUND, ROUND]} strokeDashoffset={ROUND * (1 - Math.min(1, seconds / total))} />}
        </Svg>
        <T color={over ? c.green : c.ink} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.05} style={{ fontSize: over ? 32 : 50, lineHeight: 60, fontWeight: '800', letterSpacing: -1.5, fontVariant: ['tabular-nums'], maxWidth: RING - 44 }}>{over ? 'Time’s up' : displayCountdown(seconds)}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Press onPress={() => running ? timers.pause(index) : timers.start(index, step.minutes)} disabled={!timers.ready} scale={0.95} accessibilityLabel={running ? 'Pause timer' : over ? 'Start timer again' : timer ? 'Resume timer' : 'Start timer'}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 9, height: 52, paddingLeft: 20, paddingRight: 24, borderRadius: radius.pill, backgroundColor: c.greenSoft }}>
          <Glyph size={22} color={c.greenInk} />
          <T v="headline" color={c.greenInk} style={{ fontWeight: '700' }}>{running ? 'Pause' : over ? 'Again' : timer ? 'Resume' : 'Start timer'}</T>
        </Press>
        {timer && !over && <Press onPress={() => timers.reset(index)} accessibilityLabel="Reset timer" style={{ width: 52, height: 52, borderRadius: radius.pill, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}><ResetGlyph size={22} color={c.icon2} /></Press>}
      </View>
    </View>
  )
}

/** One step at a time in large type, with the screen kept awake. */
export function CookMode({ recipe, timers, initialStep, onClose }: { recipe: Recipe; timers: KitchenTimers; initialStep: number; onClose: () => void }) {
  useKeepAwake('dormosaur-kitchen')
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [index, setIndex] = useState(initialStep)
  const [done, setDone] = useState(false)
  const step = recipe.steps[index]
  const last = index === recipe.steps.length - 1
  // Timers from other steps keep going; they stay in sight so nothing burns.
  const others = recipe.steps.map((_, i) => ({ i, timer: timers.state(i) })).filter(x => x.timer && (x.timer.running || !x.timer.seconds) && (done || x.i !== index))

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
            <View style={{ flex: 1 }}>
              <T v="headline" accessibilityLiveRegion="polite" style={{ fontWeight: '700' }}>{done ? 'All done' : `Step ${index + 1} of ${recipe.steps.length}`}</T>
              <T v="subhead" color={c.ink2} numberOfLines={1}>{recipe.title}</T>
            </View>
            <IconButton icon={X} label="Close cook mode" onPress={onClose} size={44} />
          </View>
          <View accessible={false} style={{ flexDirection: 'row', gap: 5, paddingHorizontal: 20, marginTop: 14 }}>
            {recipe.steps.map((_, i) => <View key={i} style={{ height: 6, flex: 1, borderRadius: 3, backgroundColor: done || i <= index ? c.green : c.fillStrong }} />)}
          </View>

          {others.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: 14 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
              {others.map(({ i, timer }) => (
                <Press key={i} onPress={() => { setDone(false); setIndex(i) }} accessibilityLabel={`Step ${i + 1} timer, ${timer!.seconds ? displayCountdown(timer!.seconds) : 'time’s up'}. Go to step`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingLeft: 11, paddingRight: 14, borderRadius: radius.pill, backgroundColor: timer!.seconds ? c.greenSoft : c.green }}>
                  <TimerGlyph size={18} color={timer!.seconds ? c.greenInk : c.onGreen} />
                  <T v="footnote" color={timer!.seconds ? c.greenInk : c.onGreen} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>Step {i + 1}, {timer!.seconds ? displayCountdown(timer!.seconds) : 'time’s up'}</T>
                </Press>
              ))}
            </ScrollView>
          )}

          <ScrollView key={done ? 'done' : index} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 26, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
            <Animated.View entering={fade(0, 220)} style={{ flexGrow: 1, gap: 34 }}>
              {done ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Image source={require('@/assets/images/chef-dormosaur.webp')} style={{ width: 208, height: 208, marginBottom: 14 }} contentFit="contain" accessible={false} />
                  <T v="title1" center>Time to eat</T>
                  <T v="callout" color={c.ink2} center style={{ maxWidth: 280 }}>Enjoy your {recipe.title}.</T>
                </View>
              ) : (
                <>
                  <View style={{ gap: 10 }}>
                    <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{phaseText[step.phase]}, {formatRecipeTime(step.minutes)}</T>
                    <T style={{ fontSize: 26, lineHeight: 36, fontWeight: '600', letterSpacing: -0.4 }}>{step.text}</T>
                  </View>
                  {step.timer && <TimerRing timers={timers} step={step} index={index} />}
                </>
              )}
            </Animated.View>
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 10, paddingTop: 10, paddingHorizontal: 20 }}>
            {(done || index > 0) && (
              <Press onPress={() => done ? setDone(false) : setIndex(index - 1)} accessibilityLabel="Previous step" style={{ width: 56, height: 56, borderRadius: radius.pill, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
                <ChevronLeft size={24} color={c.ink} strokeWidth={2.6} />
              </Press>
            )}
            <Button style={{ flex: 1 }} title={done ? 'Back to recipe' : last ? 'Finish' : 'Next step'} onPress={() => { if (done) onClose(); else if (last) { haptic.success(); setDone(true) } else setIndex(index + 1) }} />
          </View>
        </View>
      </View>
    </Modal>
  )
}
