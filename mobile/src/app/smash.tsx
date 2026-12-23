import { Image } from 'expo-image'
import { router, useIsFocused, useLocalSearchParams } from 'expo-router'
import { Accessibility, Lock, Volume2, VolumeX, X } from '@/ui/icons'
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { AccessibilityInfo, Platform, ScrollView, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, Easing } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { Battle } from '@/event/battle'
import { LEVELS, conquestLevel, masksFor } from '@/event/conquest'
import type { SurfaceProps } from '@/event/paint'
import { ART, GoldButton, INK, Masks, Plate, ThroneCard } from '@/event/pieces'
import { drawGround, drawSky } from '@/event/scenery'
import { useSeason } from '@/event/season'
import { WORLD, scheduleLevel, score, siegeLevel, type Block } from '@/event/sim'
import { play, readySounds } from '@/event/sound'
import { Surface, readyArt } from '@/event/surface'
import { useApp } from '@/state/app'
import { IconButton, Press, T, blackletter, haptic } from '@/ui'

type Mode = 'week' | 'siege' | 'conquest'
const POWER = [
  { name: 'Blast', cry: 'Doom Blast', hint: 'A green explosion where he hits', icon: require('@/assets/event/power-blast.png') },
  { name: 'Storm', cry: 'Hex Storm', hint: 'Lightning on the three highest classes nearby', icon: require('@/assets/event/power-storm.png') },
  { name: 'Rift', cry: 'Rift', hint: 'Falls from the sky onto the tallest tower nearby', icon: require('@/assets/event/power-rift.png') },
  { name: 'Incursion', cry: 'Incursion', hint: 'Drags everything in, then two worlds collide', icon: require('@/assets/event/power-incursion.png') },
]

/** The power names, in the order the game counts them. */
const ANY = [0, 1, 2, 3]

export default function Smash() {
  const params = useLocalSearchParams<{ mode?: string; level?: string }>()
  const [mode, setMode] = useState<Mode | null>(params.mode === 'week' || params.mode === 'siege' || params.mode === 'conquest' ? params.mode : null)
  const [stop, setStop] = useState<number | null>(params.level ? Number(params.level) - 1 : null)
  const [round, setRound] = useState(0)
  const { phase, day, saved } = useSeason()
  const { classes } = useApp()
  const open = Math.min(saved.conquest.masks.length, LEVELS.length - 1)
  // A link can name a level, but never one that is still locked.
  const at = stop === null || !(stop >= 0 && stop <= open) ? null : stop
  const level = useMemo(() => mode === 'conquest' ? (at === null ? [] : conquestLevel(at, classes.map(c => ({ label: (c.code || c.subject).trim() || 'Class', color: c.color })))) : mode === 'siege' ? siegeLevel(day) : scheduleLevel(classes), [mode, at, day, classes])
  if (phase !== 'live') return <Closed />
  if (!mode) return <Hub empty={!classes.length} onPick={setMode} />
  if (mode === 'conquest' && at === null) return <Conquest open={open} onPick={setStop} onLeave={() => setMode(null)} />
  const again = () => setRound(r => r + 1)
  // A fresh key is a fresh fortress.
  return <Arena key={`${mode}-${day}-${at}-${round}`} mode={mode} day={day} at={at ?? 0} level={level} onAgain={again}
    onNext={at !== null && at < LEVELS.length - 1 ? () => { setStop(at + 1); again() } : null}
    onLeave={() => (mode === 'conquest' ? setStop(null) : setMode(null))} />
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/today'))

/** Castle Doom behind the menus. */
function Sky({ bottom }: { bottom: number }) {
  const still = useReducedMotion(), focused = useIsFocused()
  const draw = useCallback<SurfaceProps['draw']>((p, w, h, now) => {
    drawSky(p, w, h - bottom, now, { near: 0, bang: 0 }, { pan: 0, zoom: 1 }, still)
    drawGround(p, w, h, h - bottom, 0, w / WORLD.w)
  }, [bottom, still])
  return <View style={{ position: 'absolute', inset: 0 }}><Surface draw={draw} calm={always} paused={!focused} /><View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(5,12,9,0.45)' }} /></View>
}
const always = () => true

function Closed() {
  return (
    <View style={{ flex: 1 }}>
      <Sky bottom={110} />
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Plate metal="iron" style={{ padding: 20, gap: 14 }}>
          <T center color={INK.ivory} style={blackletter(38)}>The gates are shut</T>
          <T center color="#C3CEC7">Doomosaur isn’t ruling right now. Your schedule is safe.</T>
          <GoldButton title="Back to Today" onPress={() => router.replace('/today')} />
        </Plate>
      </View>
    </View>
  )
}

// ─── War room ────────────────────────────────────────────────────────────────

function Hub({ empty, onPick }: { empty: boolean; onPick: (m: Mode) => void }) {
  const insets = useSafeAreaInsets()
  const { saved, update, throne } = useSeason()
  const mine = throne.find(x => x.me)
  const won = saved.conquest.masks.length, masks = saved.conquest.masks.reduce((n, x) => n + x, 0)
  useEffect(() => { readyArt(); readySounds() }, [])
  return (
    <View style={{ flex: 1 }}>
      <Sky bottom={110} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, paddingHorizontal: 16, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Tool icon={X} label="Close" onPress={leave} />
          <Tool icon={saved.sound ? Volume2 : VolumeX} label={saved.sound ? 'Turn sound off' : 'Turn sound on'} onPress={() => update({ sound: !saved.sound })} />
        </View>
        <T accessibilityRole="header" center color={INK.ivory} maxFontSizeMultiplier={1.1} style={[blackletter(60), { marginBottom: 6 }]}>Smash{'\n'}your sched</T>
        <Choice metal="gold" title="Conquest" body={won >= LEVELS.length ? 'Castle Doom is yours. Go back for every mask.' : won ? `Level ${won + 1} of ${LEVELS.length}: ${LEVELS[won].title}. ${LEVELS[won].tip}.` : 'Fifteen fortresses, easiest to hardest. Heroes guard every class.'}
          note={masks ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Image source={ART.mask} style={{ width: 27, height: 23 }} contentFit="contain" accessible={false} /><T v="subhead" color={INK.dark} style={{ fontWeight: '800', fontVariant: ['tabular-nums'] }}>{masks}/{LEVELS.length * 3}</T></View> : undefined} onPress={() => onPick('conquest')} />
        <Choice metal="steel" title="Your week" body={empty ? 'Add your classes to build your own fortress. For now, a free day.' : 'Your real classes. The longer the class, the tougher its hero. Your schedule itself stays safe.'}
          note={saved.week ? <Masks won={saved.week.masks} size={24} /> : undefined} onPress={() => onPick('week')} />
        <Choice metal="cloth" title="Today’s siege" body="Same fortress for everyone. Three shots, four powers. Best score in your Circle takes the throne."
          note={mine ? <T v="subhead" color={INK.ivory} style={{ fontWeight: '700' }}>Best {mine.score.toLocaleString('en-US')}</T> : undefined} onPress={() => onPick('siege')} />
        <ThroneCard />
        <GoldButton metal="iron" title="Write a royal decree" onPress={() => router.push('/decree')} />
      </ScrollView>
    </View>
  )
}

const Tool = ({ icon, label, onPress }: { icon: typeof X; label: string; onPress: () => void }) => (
  <Plate metal="iron" style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}><IconButton icon={icon} label={label} tone="clear" size={42} onPress={onPress} /></Plate>
)

function Choice({ metal, title, body, note, onPress }: { metal: 'gold' | 'steel' | 'cloth'; title: string; body: string; note?: React.ReactNode; onPress: () => void }) {
  const ink = metal === 'cloth' ? INK.ivory : INK.dark
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={`${title}. ${body}`}>
      <Plate metal={metal} style={{ padding: 16, paddingBottom: 20, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T color={ink} style={[blackletter(34), { flex: 1 }]}>{title}</T>
          {note}
        </View>
        <T v="subhead" color={metal === 'steel' ? '#2C3A35' : metal === 'gold' ? '#3B2A08' : '#DCE9DB'}>{body}</T>
      </Plate>
    </Press>
  )
}

// ─── Conquest ────────────────────────────────────────────────────────────────

const STEP = 128
/** The road up to Castle Doom. Level one is at the bottom; the screen opens on the one to fight next. */
function Conquest({ open, onPick, onLeave }: { open: number; onPick: (n: number) => void; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const { saved } = useSeason()
  const { masks } = saved.conquest
  const road = useRef<ComponentRef<typeof ScrollView>>(null)
  const [view, setView] = useState({ w: 0, h: 0 })
  const total = LEVELS.length * STEP, w = Math.min(view.w, 460)
  const spot = (n: number) => ({ x: (view.w - w) / 2 + w * [0.2, 0.36, 0.2, 0.62, 0.78, 0.6][n % 6], y: total - n * STEP - STEP / 2 })
  return (
    <View style={{ flex: 1 }} onLayout={e => setView({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Sky bottom={110} />
      {/* The sky steps back so the level names read over the planets. */}
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(5,12,9,0.5)' }} />
      {view.w > 0 && (
        <ScrollView ref={road} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 130, paddingBottom: insets.bottom + 70 }}
          onContentSizeChange={() => road.current?.scrollTo({ y: insets.top + 130 + spot(open).y - view.h * 0.55, animated: false })}>
          <View style={{ height: total }}>
            {LEVELS.slice(1).flatMap((_, n) => [0.3, 0.45, 0.6, 0.75].map(t => {
              const a = spot(n), b = spot(n + 1)
              return <View key={`${n}-${t}`} pointerEvents="none" style={{ position: 'absolute', left: a.x + (b.x - a.x) * t - 4, top: a.y + (b.y - a.y) * t - 4, width: 8, height: 8, backgroundColor: n < masks.length ? '#DDAF45' : '#4F665D', borderWidth: 1.5, borderColor: INK.black }} />
            }))}
            {LEVELS.map((l, n) => {
              const { x, y } = spot(n), won = n < masks.length, now = n === open && !won, shut = n > open, right = n % 6 < 3
              return (
                <View key={n} style={{ position: 'absolute', left: (view.w - w) / 2, width: w, top: y - STEP / 2, height: STEP }}>
                  <View pointerEvents="none" style={[{ position: 'absolute', top: 30, height: 70, justifyContent: 'center', gap: 2 }, right ? { left: x - (view.w - w) / 2 + 48, right: 10 } : { right: w - (x - (view.w - w) / 2) + 48, left: 10, alignItems: 'flex-end' }]}>
                    <T color={shut ? '#A9BAB2' : INK.ivory} numberOfLines={1} maxFontSizeMultiplier={1.1} style={blackletter(29)}>{l.title}</T>
                    {won ? <Masks won={masks[n]} size={18} /> : <T v="footnote" color={shut ? '#A9BAB2' : '#E4EEDD'} style={{ textAlign: right ? 'left' : 'right' }}>{l.tip}</T>}
                  </View>
                  <Press onPress={() => { haptic.select(); onPick(n) }} disabled={shut} accessibilityLabel={`Level ${n + 1}. ${l.title}. ${shut ? 'Locked' : won ? `${masks[n]} of 3 masks` : l.tip}`} style={{ position: 'absolute', left: x - (view.w - w) / 2 - 34, top: STEP / 2 - 34 }}>
                    <Plate metal={won ? 'gold' : now ? 'cloth' : 'iron'} style={{ width: 62, height: 62, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 }}>
                      {shut ? <Lock size={20} color="#7D9187" /> : <T maxFontSizeMultiplier={1} color={won ? INK.dark : '#FBE08A'} style={{ fontSize: 26, lineHeight: 32, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{n + 1}</T>}
                    </Plate>
                  </Press>
                  {now && <Image source={ART.battle} pointerEvents="none" style={{ position: 'absolute', width: 74, height: 74, left: x - (view.w - w) / 2 - 37, top: STEP / 2 - 98 }} accessible={false} />}
                </View>
              )
            })}
          </View>
        </ScrollView>
      )}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: insets.top + 8, paddingBottom: 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0B1613', borderBottomWidth: 3, borderColor: INK.black }}>
        <Tool icon={X} label="Back to the war room" onPress={onLeave} />
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', marginRight: 58 }}>
          <T accessibilityRole="header" color={INK.ivory} maxFontSizeMultiplier={1.1} style={[blackletter(44), { textShadowColor: INK.black, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 }]}>Conquest</T>
        </View>
      </View>
    </View>
  )
}

// ─── Arena ───────────────────────────────────────────────────────────────────

const FULL_PULL = 120
type Done = ReturnType<typeof score> & { boast: string; masks: number }

function Arena({ mode, day, at, level, onAgain, onNext, onLeave }: { mode: Mode; day: string; at: number; level: Block[]; onAgain: () => void; onNext: (() => void) | null; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const still = useReducedMotion()
  const focused = useIsFocused()
  const { subject } = useTheme()
  const { saved, update, claim, throne } = useSeason()
  const rules = mode === 'conquest' ? LEVELS[at] : null
  const shots = rules?.shots ?? WORLD.shots, powers = rules?.powers ?? ANY
  const [tall, setTall] = useState(0)
  const [assist, setAssist] = useState(false)
  // Tall phones lift the ground, so the fight sits near the middle and thumbs get room to pull.
  const floor = insets.bottom + 128 + Math.max(0, tall - 640) * 0.2 + (assist ? 52 : 0)
  const head = insets.top + 96

  const [left, setLeft] = useState(shots)
  const [points, setPoints] = useState(0)
  const [flying, setFlying] = useState(false)
  const [over, setOver] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [claimed, setClaimed] = useState<{ busy: boolean; text: string }>({ busy: false, text: '' })
  const [power, setPower] = useState(powers[0])
  const [spent, setSpent] = useState<number[]>([])
  const [cry, setCry] = useState<{ n: number; text: string; tip?: string } | null>(rules ? { n: 0, text: rules.title, tip: rules.tip } : null)
  const [spentNow, setSpentNow] = useState(false)
  const [aimed, setAimed] = useState({ angle: 30, power: 85 })
  const alive = useRef(true)

  // The battle lives outside React, so a moving brick never costs a render.
  const [battle] = useState(() => new Battle(level, shots, color => subject(color).bar, still))

  useEffect(() => {
    readySounds()
    alive.current = true
    // Browsers can't tell, and answer yes.
    if (Platform.OS !== 'web') AccessibilityInfo.isScreenReaderEnabled().then(on => { if (on) setAssist(true) }).catch(() => {})
    return () => { alive.current = false }
  }, [])

  const finish = useCallback(async () => {
    const s = score(battle.game), used = battle.game.shotsUsed
    const place = mode === 'week' ? 'my week' : mode === 'siege' ? 'today’s siege' : `level ${at + 1}`
    const masks = mode === 'conquest' ? masksFor(at, s.cleared, used) : s.masks
    const boast = battle.boast || (s.cleared ? (mode === 'week' ? 'My whole week lies in ruins.' : mode === 'siege' ? 'Today’s siege lies in ruins.' : `I conquered level ${at + 1}, ${LEVELS[at].title}.`) : `I smashed ${s.percent}% of ${place}.`)
    setDone({ ...s, masks, boast })
    if (s.cleared) { play('win'); haptic.success() }
    AccessibilityInfo.announceForAccessibility(`${s.percent} percent destroyed. ${s.points} points.`)
    if (mode === 'week') {
      if (!saved.week || s.points > saved.week.points) update({ week: { points: s.points, masks: s.masks, percent: s.percent } })
      return
    }
    if (mode === 'conquest') {
      const kept = [...saved.conquest.masks]
      if (s.cleared) kept[at] = Math.max(kept[at] ?? 0, masks)
      update({ conquest: { masks: kept, losses: s.cleared ? 0 : at === kept.length ? saved.conquest.losses + 1 : saved.conquest.losses } })
      return
    }
    if (!s.points) return
    const before = throne[0]
    setClaimed({ busy: true, text: 'Taking your score to the throne room...' })
    const { throne: now, error } = await claim(battle.shots, s.points, day)
    if (!alive.current) return
    const me = now?.find(x => x.me)
    const text = error ? error
      : !now ? 'You’re offline. Your score is saved and will be sent when you reconnect.'
      : now[0]?.me ? (before && !before.me ? `You took the throne from ${before.name}.` : 'You hold the throne.')
      : `${now[0]?.name} still rules. ${((now[0]?.score ?? 0) - (me?.score ?? 0)).toLocaleString('en-US')} points to go.`
    setClaimed({ busy: false, text })
    if (now?.[0]?.me) haptic.success()
  }, [at, battle, claim, day, mode, saved.conquest, saved.week, throne, update])

  useEffect(() => {
    battle.listen({
      points: setPoints,
      power: i => { setSpentNow(true); setCry(c => ({ n: (c?.n ?? 0) + 1, text: POWER[i].cry })) },
      settled: o => { setFlying(false); setOver(o); if (!o) setPower(p => (battle.game.spent.includes(p) ? powers.find(i => !battle.game.spent.includes(i)) ?? p : p)) },
      ended: finish, sound: play, buzz: k => haptic[k](),
    })
  }, [battle, finish, powers])
  useEffect(() => { battle.load(power) }, [battle, power])

  const launch = useCallback((x: number, y: number) => {
    if (!battle.launch(x, y)) return
    setFlying(true)
    setSpentNow(false)
    setSpent([...battle.game.spent])
    setLeft(battle.game.shots - battle.game.shotsUsed)
  }, [battle])

  // On the JS thread, next to the physics: the finger moves him directly, with no hop between threads.
  const pan = useMemo(() => Gesture.Pan().runOnJS(true).minDistance(0).maxPointers(1)
    .onBegin(() => { battle.skipIntro(); if (battle.game.flying) battle.unleash(); else battle.pull(0, 0) })
    .onUpdate(e => {
      if (!battle.held) return
      const len = Math.sqrt(e.translationX ** 2 + e.translationY ** 2), cap = Math.min(1, len / FULL_PULL)
      battle.pull(len ? e.translationX / len * cap : 0, len ? e.translationY / len * cap : 0)
    })
    .onFinalize(() => {
      if (!battle.held) return
      const { x, y } = battle.letGo()
      // A short pull is a change of mind, not a shot.
      if (Math.sqrt(x * x + y * y) > 0.2) launch(x, y)
    }), [battle, launch])

  // Buttons and keyboard aim, for anyone who can't or doesn't want to drag.
  const nudge = useCallback((da: number, dp: number) => {
    if (battle.game.flying) return
    const next = { angle: Math.max(-10, Math.min(80, aimed.angle + da)), power: Math.max(30, Math.min(100, aimed.power + dp)) }
    const rad = next.angle * Math.PI / 180, p = next.power / 100
    setAimed(next); battle.skipIntro(); battle.pull(-Math.cos(rad) * p, Math.sin(rad) * p)
  }, [aimed, battle])
  const shoot = useCallback(() => {
    if (battle.game.flying) { battle.unleash(); return }
    const rad = aimed.angle * Math.PI / 180, p = aimed.power / 100
    launch(-Math.cos(rad) * p, Math.sin(rad) * p)
  }, [aimed, battle, launch])
  useEffect(() => {
    if (Platform.OS !== 'web' || done) return
    const key = (e: KeyboardEvent) => {
      const move = { ArrowUp: [3, 0], ArrowDown: [-3, 0], ArrowRight: [0, 5], ArrowLeft: [0, -5] }[e.key]
      const pick = Number(e.key) - 1
      if (powers.includes(pick) && !flying && !battle.game.spent.includes(pick)) { setPower(pick); return }
      if (move) { e.preventDefault(); nudge(move[0], move[1]) } else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') { e.preventDefault(); shoot() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [battle, done, flying, nudge, powers, shoot])

  const draw = useCallback<SurfaceProps['draw']>((p, w, h, now) => battle.draw(p, w, h, now, floor, head), [battle, floor, head])
  const hint = done || over || (flying && spentNow) ? '' : flying ? `Tap to unleash ${POWER[power].cry}` : left === shots && !rules && power === 0 ? 'Pick a power, pull back, let go' : POWER[power].hint
  const skip = mode === 'conquest' && onNext && at === saved.conquest.masks.length && saved.conquest.losses >= 3
    ? () => { update({ conquest: { masks: [...saved.conquest.masks, 0], losses: 0 } }); onNext() } : null

  return (
    <View style={{ flex: 1, overflow: 'hidden' }} onLayout={e => setTall(e.nativeEvent.layout.height)}>
      {tall > 0 && <Surface draw={draw} calm={battle.calm} paused={!focused} />}
      <GestureDetector gesture={pan}>
        <View style={[{ flex: 1 }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as object)]}
          accessible accessibilityLabel={`${mode === 'week' ? 'Your week' : rules ? `Level ${at + 1}, ${rules.title}` : 'Today’s siege'}. ${left} shots left. ${points} points.`} />
      </GestureDetector>
      {cry && <Cry key={cry.n} text={cry.text} tip={cry.tip} top={insets.top + 64} />}

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, top: insets.top + 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Tool icon={X} label="Leave the battle" onPress={onLeave} />
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center' }}>
          <T color={INK.ivory} maxFontSizeMultiplier={1.1} style={{ fontSize: 34, lineHeight: 40, fontWeight: '900', fontVariant: ['tabular-nums'], textShadowColor: INK.black, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 }}>{points.toLocaleString('en-US')}</T>
        </View>
        <Tool icon={Accessibility} label={assist ? 'Hide aim buttons' : 'Aim with buttons'} onPress={() => setAssist(!assist)} />
      </View>

      {!done && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 10, gap: 8 }}>
          {assist && (
            <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
              {([['Lower', -4, 0], ['Higher', 4, 0], ['Softer', 0, -6], ['Harder', 0, 6]] as const).map(([t, a, p]) => (
                <Press key={t} onPress={() => nudge(a, p)} disabled={flying} accessibilityLabel={`${t}. Angle ${aimed.angle}, power ${aimed.power}`}>
                  <Plate metal="iron" style={{ minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' }}><T v="footnote" color={INK.ivory} style={{ fontWeight: '700' }}>{t}</T></Plate>
                </Press>
              ))}
              <Press onPress={shoot} accessibilityLabel={flying ? `Unleash ${POWER[power].cry}` : 'Launch'}>
                <Plate metal="gold" style={{ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' }}><T v="footnote" color={INK.dark} style={{ fontWeight: '800' }}>{flying ? 'Unleash' : 'Launch'}</T></Plate>
              </Press>
            </View>
          )}
          <View pointerEvents="none" style={{ alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 3, backgroundColor: 'rgba(5,12,9,0.78)', opacity: hint ? 1 : 0 }}><T center v="footnote" color={INK.ivory} numberOfLines={1} style={{ fontWeight: '700' }}>{hint || ' '}</T></View>
          <View pointerEvents="box-none" style={{ flexDirection: 'row', gap: 6, alignItems: 'center', alignSelf: 'center', width: '100%', maxWidth: 440 }}>
            <View pointerEvents="none" accessible accessibilityLabel={`${left} shots left`} style={{ width: 40, height: 66 }}>
              {Array.from({ length: shots }, (_, i) => <Image key={i} source={ART.ball} style={{ position: 'absolute', left: i % 2 ? 14 : 0, top: i * (shots > 3 ? 13.5 : 20), width: 26, height: 26, opacity: i < left ? 1 : 0.2 }} accessible={false} />)}
            </View>
            {POWER.map((p, i) => {
              const banned = !powers.includes(i), gone = banned || spent.includes(i), on = i === power && !gone
              return (
                <Press key={p.name} onPress={() => { haptic.select(); setPower(i) }} disabled={gone || flying || over} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: gone }} accessibilityLabel={`${p.cry}. ${p.hint}.${banned ? ' Not allowed on this level.' : gone ? ' Used.' : ''}`} style={{ flex: 1, opacity: gone ? 0.35 : 1 }}>
                  <Plate metal={on ? 'cloth' : 'iron'} style={{ height: 62, alignItems: 'center', justifyContent: 'center', gap: 1, paddingBottom: 3 }}>
                    {banned ? <View style={{ height: 34, justifyContent: 'center' }}><Lock size={18} color="#CBD3CD" /></View> : <Image source={p.icon} style={{ width: 34, height: 34 }} accessible={false} />}
                    <T maxFontSizeMultiplier={1} numberOfLines={1} color={on ? '#FBE08A' : INK.ivory} style={{ fontSize: 12, lineHeight: 15, fontWeight: '700' }}>{p.name}</T>
                  </Plate>
                </Press>
              )
            })}
          </View>
        </View>
      )}

      {done && <Result mode={mode} at={at} done={done} claimed={claimed} onAgain={onAgain} onNext={done.cleared ? onNext : null} onSkip={skip} onLeave={onLeave} />}
    </View>
  )
}

/** The name of the power, shouted once. */
function Cry({ text, tip, top }: { text: string; tip?: string; top: number }) {
  const t = useSharedValue(0)
  const hold = tip ? 1500 : 520
  useEffect(() => { t.set(withSequence(withTiming(1, { duration: 130, easing: Easing.out(Easing.back(2)) }), withDelay(hold, withTiming(2, { duration: 260 })))) }, [hold, t])
  const s = useAnimatedStyle(() => { const v = t.get(); return { opacity: v > 1 ? 2 - v : v, transform: [{ scale: v > 1 ? 1 + (v - 1) * 0.15 : 1.7 - v * 0.7 }] } })
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top }, s]}>
      <T center color="#E9FFB0" maxFontSizeMultiplier={1} style={[blackletter(58), { textShadowColor: '#0B4A30', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 1 }]}>{text}</T>
      {!!tip && <T center v="headline" color={INK.ivory} style={{ textShadowColor: INK.black, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{tip}</T>}
    </Animated.View>
  )
}

function Result({ mode, at, done, claimed, onAgain, onNext, onSkip, onLeave }: { mode: Mode; at: number; done: Done; claimed: { busy: boolean; text: string }; onAgain: () => void; onNext: (() => void) | null; onSkip: (() => void) | null; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const rise = useSharedValue(0)
  useEffect(() => { rise.set(withSpring(1, { damping: 18, stiffness: 190 })) }, [rise])
  const enter = useAnimatedStyle(() => ({ opacity: Math.min(1, rise.get() * 1.4), transform: [{ translateY: (1 - rise.get()) * 90 }] }))
  const title = done.cleared ? (mode === 'week' ? 'Your week has fallen' : mode === 'siege' ? 'The siege is won' : at === LEVELS.length - 1 ? 'Castle Doom is yours' : 'Level conquered') : done.percent >= 60 ? 'Nearly rubble' : done.percent ? 'It still stands' : 'Not a scratch'
  const gold = LEVELS[at].gold
  const goal = mode !== 'conquest' || !done.cleared || done.masks === 3 ? '' : `Win in ${gold} ${gold === 1 ? 'shot' : 'shots'} for all three masks.`
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', inset: 0, justifyContent: 'flex-end', backgroundColor: 'rgba(5,12,9,0.42)' }}>
      <Animated.View style={[{ paddingHorizontal: 12, paddingBottom: insets.bottom + 12 }, enter]}>
        <Image source={done.percent >= 25 ? ART.roar : ART.royal} style={{ width: 150, height: 150, alignSelf: 'center', marginBottom: -13, zIndex: 1 }} accessible={false} />
        <Plate metal="iron" style={{ padding: 18, paddingBottom: 22, gap: 12 }}>
          <T center accessibilityRole="header" color={INK.ivory} style={blackletter(40)}>{title}</T>
          <View style={{ alignItems: 'center' }}><Masks won={done.masks} size={40} /></View>
          <T center color="#C3CEC7">{done.smashed} of {done.classes} classes destroyed, {done.points.toLocaleString('en-US')} points{goal ? `\n${goal}` : ''}</T>
          {!!claimed.text && <T center v="subhead" accessibilityLiveRegion="polite" color={claimed.busy ? '#9DABA3' : '#FBE08A'} style={{ fontWeight: '600' }}>{claimed.text}</T>}
          <View style={{ gap: 8, marginTop: 4 }}>
            {onNext && <GoldButton wide title="Next level" onPress={onNext} />}
            <GoldButton wide metal={onNext ? 'steel' : 'gold'} title="Attack again" onPress={onAgain} />
            {onSkip && !onNext && <GoldButton wide metal="steel" title="Skip this level" onPress={onSkip} />}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><GoldButton metal="cloth" title="Boast" onPress={() => router.push({ pathname: '/decree', params: { text: done.boast } })} /></View>
              <View style={{ flex: 1 }}><GoldButton metal="iron" title={mode === 'conquest' ? 'Map' : 'Done'} onPress={onLeave} /></View>
            </View>
          </View>
        </Plate>
      </Animated.View>
    </View>
  )
}
