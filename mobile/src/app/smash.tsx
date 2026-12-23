import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { Accessibility, Volume2, VolumeX, X } from 'lucide-react-native'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, ScrollView, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ART, GoldButton, INK, Masks, Plate, ThroneCard } from '@/event/pieces'
import { useSeason } from '@/event/season'
import { WORLD, fire, newGame, scheduleLevel, score, siegeLevel, step, type Block, type Game, type Shot } from '@/event/sim'
import { play, readySounds } from '@/event/sound'
import { useApp } from '@/state/app'
import { IconButton, Press, T, blackletter, haptic } from '@/ui'

type Mode = 'week' | 'siege'
const CAMPUS = require('@/assets/event/campus.png')
const GROUND = require('@/assets/event/ground.png')

export default function Smash() {
  const params = useLocalSearchParams<{ mode?: string }>()
  const [mode, setMode] = useState<Mode | null>(params.mode === 'week' || params.mode === 'siege' ? params.mode : null)
  const [round, setRound] = useState(0)
  const { phase, day } = useSeason()
  const { classes } = useApp()
  const level = useMemo(() => (mode === 'siege' ? siegeLevel(day) : scheduleLevel(classes)), [mode, day, classes])
  if (phase !== 'live') return <Closed />
  if (!mode) return <Hub empty={!classes.length} onPick={setMode} />
  // A fresh key is a fresh fortress.
  return <Arena key={`${mode}-${day}-${round}`} mode={mode} day={day} level={level} onAgain={() => setRound(r => r + 1)} onLeave={() => setMode(null)} />
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/today'))

function Sky({ bottom }: { bottom: number }) {
  return (
    <>
      <View style={{ position: 'absolute', inset: 0, backgroundColor: '#0F3527' }} />
      <Image source={CAMPUS} style={{ position: 'absolute', left: 0, right: 0, bottom, top: 0 }} contentFit="cover" contentPosition="bottom" accessible={false} />
      <Image source={GROUND} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottom + 4 }} contentFit="cover" contentPosition="top" accessible={false} />
    </>
  )
}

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
  return (
    <View style={{ flex: 1 }}>
      <Sky bottom={110} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, paddingHorizontal: 16, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Tool icon={X} label="Close" onPress={leave} />
          <Tool icon={saved.sound ? Volume2 : VolumeX} label={saved.sound ? 'Turn sound off' : 'Turn sound on'} onPress={() => update({ sound: !saved.sound })} />
        </View>
        <T accessibilityRole="header" center color={INK.ivory} maxFontSizeMultiplier={1.1} style={[blackletter(60), { marginBottom: 6 }]}>Smash{'\n'}your sched</T>
        <Choice metal="steel" title="Your week" body={empty ? 'Add your classes to build your own fortress. For now, a free day.' : 'Your real classes, stacked in stone. Your schedule itself stays safe.'}
          note={saved.week ? <Masks won={saved.week.masks} size={24} /> : undefined} onPress={() => onPick('week')} />
        <Choice metal="cloth" title="Today’s siege" body="Same fortress for everyone. Three shots. Best score in your Circle takes the throne."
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

function Choice({ metal, title, body, note, onPress }: { metal: 'steel' | 'cloth'; title: string; body: string; note?: React.ReactNode; onPress: () => void }) {
  const ink = metal === 'steel' ? INK.dark : INK.ivory
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={`${title}. ${body}`}>
      <Plate metal={metal} style={{ padding: 16, paddingBottom: 20, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T color={ink} style={[blackletter(34), { flex: 1 }]}>{title}</T>
          {note}
        </View>
        <T v="subhead" color={metal === 'steel' ? '#2C3A35' : '#DCE9DB'}>{body}</T>
      </Plate>
    </Press>
  )
}

// ─── Arena ───────────────────────────────────────────────────────────────────

// Everything that moves is packed into one array per frame:
// blocks [x, y, angle, state] · ball [x, y, angle, visible] · shake · rubble [x, y, size, tone]
const RUBBLE = 26, FULL_PULL = 120, BAND = 66
type Chip = { x: number; y: number; vx: number; vy: number; size: number; tone: number }
const STONE = ['#8D9A94', '#93ABC8', '#8FB79F', '#CDA0AB', '#D3A982', '#ABA0CE']
const DUST = ['#6B7D70', '#93ABC8', '#8FB79F', '#CDA0AB', '#D3A982', '#ABA0CE', '#8A5A30', '#DDAF45']

function pack(g: Game, chips: Chip[], shake: number): number[] {
  const f: number[] = []
  for (const b of g.bodies) f.push(b.x, b.y, Math.atan2(b.s, b.c), !b.alive ? 0 : b.hp <= b.full * 0.6 ? 2 : 1)
  const p = g.ball
  f.push(p?.x ?? 0, p?.y ?? 0, p ? Math.atan2(p.s, p.c) : 0, p ? 1 : 0, shake)
  for (let i = 0; i < RUBBLE; i++) { const k = chips[i]; f.push(k?.x ?? 0, k?.y ?? 0, k?.size ?? 0, k?.tone ?? 0) }
  return f
}

const Stone = memo(function Stone({ i, block, k, f }: { i: number; block: Block; k: number; f: SharedValue<number[]> }) {
  const at = i * 4, w = block.w * k, h = block.h * k
  const move = useAnimatedStyle(() => {
    const v = f.get()
    return { opacity: v[at + 3] ? 1 : 0, transform: [{ translateX: v[at] * k - w / 2 }, { translateY: v[at + 1] * k - h / 2 }, { rotate: `${v[at + 2]}rad` }] }
  })
  const cracked = useAnimatedStyle(() => ({ opacity: f.get()[at + 3] === 2 ? 1 : 0 }))
  const base = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h }
  if (block.kind === 'bell') return <Animated.View style={[base, move]}><Image source={require('@/assets/event/bell.png')} style={{ width: w, height: h }} accessible={false} /></Animated.View>
  const wood = block.kind === 'plank'
  // Sized to the longest word, so a course name never snaps in half mid-word.
  const longest = Math.max(...block.label.split(' ').map(x => x.length), 1)
  const font = Math.max(7, Math.min(13, (w - 8) / (longest * 0.7)))
  return (
    <Animated.View style={[base, { backgroundColor: wood ? '#8A5A30' : STONE[block.color] ?? STONE[0], borderWidth: 2, borderColor: INK.black }, move]}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, backgroundColor: 'rgba(255,255,255,0.45)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: wood ? 2 : 4, backgroundColor: 'rgba(0,0,0,0.25)' }} />
      {!wood && (
        <>
          <Animated.View style={[{ position: 'absolute', inset: 0 }, cracked]}><Image source={require('@/assets/event/crack.png')} style={{ width: '100%', height: '100%' }} contentFit="fill" accessible={false} /></Animated.View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
            <T center allowFontScaling={false} color={INK.dark} numberOfLines={2} style={{ fontSize: font, lineHeight: font * 1.16, fontWeight: '800' }}>{block.label}</T>
          </View>
        </>
      )}
    </Animated.View>
  )
})

function Pebble({ at, k, f }: { at: number; k: number; f: SharedValue<number[]> }) {
  const s = useAnimatedStyle(() => {
    const v = f.get()
    return { opacity: v[at + 2] > 0 ? 1 : 0, backgroundColor: DUST[v[at + 3]], transform: [{ translateX: v[at] * k }, { translateY: v[at + 1] * k }, { scale: v[at + 2] / 16 }] }
  })
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 16 * k, height: 16 * k, transformOrigin: 'top left' }, s]} />
}

function Dot({ i, k, aim }: { i: number; k: number; aim: SharedValue<{ x: number; y: number }> }) {
  const s = useAnimatedStyle(() => {
    const { x, y } = aim.get(), pull = Math.sqrt(x * x + y * y), t = (i + 1) * 0.055
    const vx = -x * WORLD.maxPull, vy = -y * WORLD.maxPull
    return { opacity: pull > 0.2 ? 1 - i * 0.1 : 0, transform: [{ translateX: (WORLD.sling.x + vx * t) * k - 4 }, { translateY: (WORLD.sling.y + vy * t + 450 * t * t) * k - 4 }] }
  })
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 8, height: 8, backgroundColor: INK.ivory, borderWidth: 1.5, borderColor: INK.black }, s]} />
}

/** One rubber band from a prong to wherever the ball is. */
function Band({ from, k, aim, held }: { from: { x: number; y: number }; k: number; aim: SharedValue<{ x: number; y: number }>; held: SharedValue<number> }) {
  const s = useAnimatedStyle(() => {
    const { x, y } = aim.get()
    const tx = held.get() ? WORLD.sling.x + x * BAND - 10 : WORLD.sling.x, ty = held.get() ? WORLD.sling.y + y * BAND : WORLD.sling.y + 6
    const dx = (tx - from.x) * k, dy = (ty - from.y) * k, len = Math.sqrt(dx * dx + dy * dy)
    return { width: len, transform: [{ translateX: from.x * k }, { translateY: from.y * k - 3 }, { rotate: `${Math.atan2(dy, dx)}rad` }] }
  })
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, height: 6, backgroundColor: '#2B7449', borderWidth: 1.5, borderColor: INK.black, transformOrigin: 'left' }, s]} />
}

type Done = ReturnType<typeof score> & { boast: string }

function Arena({ mode, day, level, onAgain, onLeave }: { mode: Mode; day: string; level: Block[]; onAgain: () => void; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const reduce = useReducedMotion()
  const { saved, update, claim, throne } = useSeason()
  const [box, setBox] = useState({ w: 0, h: 0 })
  // Tall phones lift the ground, so the fight sits near the middle and thumbs get room to pull.
  const floor = insets.bottom + 104 + Math.max(0, box.h - 640) * 0.3
  const k = box.w ? Math.min(box.w / WORLD.w, Math.max(0.5, (box.h - floor - insets.top - 96) / 440)) : 0
  const left = (box.w - WORLD.w * k) / 2

  const [game] = useState(() => newGame(level))
  const [left3, setLeft3] = useState(WORLD.shots)
  const [points, setPoints] = useState(0)
  const [flying, setFlying] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [claimed, setClaimed] = useState<{ busy: boolean; text: string }>({ busy: false, text: '' })
  const [assist, setAssist] = useState(false)
  const [aimed, setAimed] = useState({ angle: 30, power: 85 })
  const run = useRef({ raf: 0, last: 0, acc: 0, chips: [] as Chip[], shake: 0, shots: [] as Shot[], offset: { x: 0, y: 0 }, boast: '', alive: true, timer: 0 as unknown as ReturnType<typeof setTimeout> })

  const [first] = useState(() => pack(game, [], 0))
  const f = useSharedValue(first)
  const aim = useSharedValue({ x: 0, y: 0 })
  const held = useSharedValue(0)
  const inAir = useSharedValue(false)

  useEffect(() => {
    readySounds()
    // Browsers can't tell, and answer yes.
    if (Platform.OS !== 'web') AccessibilityInfo.isScreenReaderEnabled().then(on => { if (on) setAssist(true) }).catch(() => {})
    const r = run.current
    r.alive = true
    return () => { r.alive = false; cancelAnimationFrame(r.raf); clearTimeout(r.timer) }
  }, [])

  const finish = useCallback(async () => {
    const r = run.current, s = score(game)
    const boast = r.boast || (s.cleared ? (mode === 'week' ? 'My whole week lies in ruins.' : 'Today’s siege lies in ruins.') : mode === 'week' ? `${s.percent}% of my week has fallen.` : `I smashed ${s.percent}% of today’s siege.`)
    setDone({ ...s, boast })
    if (s.cleared) { play('win'); haptic.success() }
    AccessibilityInfo.announceForAccessibility(`${s.percent} percent destroyed. ${s.points} points.`)
    if (mode === 'week') {
      if (!saved.week || s.points > saved.week.points) update({ week: { points: s.points, masks: s.masks, percent: s.percent } })
      return
    }
    if (!s.points) return
    const before = throne[0]
    setClaimed({ busy: true, text: 'Taking your score to the throne room...' })
    const { throne: now, error } = await claim(r.shots, s.points, day)
    if (!r.alive) return
    const me = now?.find(x => x.me)
    const text = error ? error
      : !now ? 'You’re offline. Your score is saved and will be sent when you reconnect.'
      : now[0]?.me ? (before && !before.me ? `You took the throne from ${before.name}.` : 'You hold the throne.')
      : `${now[0]?.name} still rules. ${((now[0]?.score ?? 0) - (me?.score ?? 0)).toLocaleString('en-US')} points to go.`
    setClaimed({ busy: false, text })
    if (now?.[0]?.me) haptic.success()
  }, [claim, day, game, mode, saved.week, throne, update])

  const tick = useCallback(function loop(t: number) {
    const r = run.current
    if (!r.alive) return
    r.acc = Math.min(r.acc + (t - (r.last || t)) / 1000, 0.05)
    r.last = t
    while (r.acc >= 1 / 60) {
      r.acc -= 1 / 60
      step(game)
      for (const h of game.hits) {
        const b = level[h.id]
        if (h.type === 'break') {
          if (b.kind === 'bell') play('bell'); else play('smash', b.kind === 'plank' ? 0.5 : 1)
          if (b.kind === 'class') { haptic.tap(); r.shake = 1 }
          const biggest = level.reduce((a, x) => (x.kind === 'class' && x.points > a.points ? x : a), { points: 0, label: '' } as { points: number; label: string })
          if (b.label && b.label === biggest.label && !r.boast) r.boast = `I destroyed ${b.label} in ${game.shotsUsed} ${game.shotsUsed === 1 ? 'shot' : 'shots'}.`
          for (let n = 0; n < (reduce ? 2 : b.kind === 'class' ? 8 : 4); n++) r.chips.unshift({
            x: h.x + (Math.random() - 0.5) * b.w, y: h.y + (Math.random() - 0.5) * b.h, vx: (Math.random() - 0.4) * 320, vy: -Math.random() * 320 - 40,
            size: 6 + Math.random() * 10, tone: b.kind === 'plank' ? 6 : b.kind === 'bell' ? 7 : b.color,
          })
          r.chips.length = Math.min(r.chips.length, RUBBLE)
          setPoints(score(game).points)
        } else play('thud', Math.min(0.8, h.power / 1500))
      }
      for (const c of r.chips) { c.vy += 15; c.x += c.vx / 60; c.y += c.vy / 60; if (c.y > -c.size) { c.y = -c.size; c.vx *= 0.8; c.vy = 0; c.size -= 0.35 } }
      r.chips = r.chips.filter(c => c.size > 1)
      r.shake *= 0.86
    }
    const frame = pack(game, r.chips, reduce ? 0 : r.shake * (game.tick % 4 < 2 ? 5 : -5))
    // The physics starts at the fork; ease the picture there from where the finger let go.
    const ease = Math.max(0, 1 - game.tick / 5), b = level.length * 4
    frame[b] += r.offset.x * ease; frame[b + 1] += r.offset.y * ease
    f.set(frame)
    if (game.flying || r.chips.length) { r.raf = requestAnimationFrame(loop); if (game.flying) return }
    if (!inAir.get()) return
    inAir.set(false)
    setFlying(false)
    if (score(game).cleared || game.shotsUsed >= WORLD.shots) r.timer = setTimeout(finish, 650)
  }, [f, finish, game, inAir, level, reduce])

  const launch = useCallback((x: number, y: number) => {
    const r = run.current
    const shot = { vx: Math.round(-x * WORLD.maxPull), vy: Math.round(-y * WORLD.maxPull), slam: -1 }
    if (!fire(game, shot)) return
    r.shots.push(shot)
    r.offset = { x: x * BAND, y: y * BAND }
    r.last = 0; r.acc = 0
    inAir.set(true)
    setFlying(true)
    setLeft3(WORLD.shots - game.shotsUsed)
    play('launch'); haptic.tap()
    cancelAnimationFrame(r.raf)
    r.raf = requestAnimationFrame(tick)
  }, [game, inAir, tick])

  const slam = useCallback(() => {
    if (!game.flying || game.slam >= 0 || game.tick < 6 || !game.ball) return
    game.slam = game.tick + 1
    run.current.shots[run.current.shots.length - 1].slam = game.slam
    haptic.select()
  }, [game])

  const pan = useMemo(() => Gesture.Pan().minDistance(0).maxPointers(1)
    .onBegin(() => { if (inAir.get()) runOnJS(slam)(); else held.set(1) })
    .onUpdate(e => {
      if (inAir.get()) return
      const len = Math.sqrt(e.translationX ** 2 + e.translationY ** 2), cap = Math.min(1, len / FULL_PULL)
      aim.set(len ? { x: e.translationX / len * cap, y: e.translationY / len * cap } : { x: 0, y: 0 })
    })
    .onFinalize(() => {
      if (!held.get()) return
      const { x, y } = aim.get()
      held.set(0)
      aim.set({ x: 0, y: 0 })
      // A short pull is a change of mind, not a shot.
      if (Math.sqrt(x * x + y * y) > 0.2 && !inAir.get()) runOnJS(launch)(x, y)
    }), [aim, held, inAir, launch, slam])

  // Buttons and keyboard aim, for anyone who can't or doesn't want to drag.
  const showAim = useCallback((a: { angle: number; power: number }) => {
    const rad = a.angle * Math.PI / 180, p = a.power / 100
    held.set(1); aim.set({ x: -Math.cos(rad) * p, y: Math.sin(rad) * p })
  }, [aim, held])
  const nudge = useCallback((da: number, dp: number) => {
    const next = { angle: Math.max(-10, Math.min(80, aimed.angle + da)), power: Math.max(30, Math.min(100, aimed.power + dp)) }
    setAimed(next); showAim(next)
  }, [aimed, showAim])
  const shoot = useCallback(() => {
    if (flying) { slam(); return }
    const rad = aimed.angle * Math.PI / 180, p = aimed.power / 100
    held.set(0); aim.set({ x: 0, y: 0 })
    launch(-Math.cos(rad) * p, Math.sin(rad) * p)
  }, [aim, aimed, flying, held, launch, slam])
  useEffect(() => {
    if (Platform.OS !== 'web' || done) return
    const key = (e: KeyboardEvent) => {
      const move = { ArrowUp: [3, 0], ArrowDown: [-3, 0], ArrowRight: [0, 5], ArrowLeft: [0, -5] }[e.key]
      if (move) { e.preventDefault(); nudge(move[0], move[1]) } else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') { e.preventDefault(); shoot() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [done, nudge, shoot])

  const at = level.length * 4
  const ball = useAnimatedStyle(() => {
    const v = f.get(), size = WORLD.r * 2.3 * k
    const { x, y } = aim.get()
    const fly = v[at + 3] > 0
    return {
      transform: [
        { translateX: (fly ? v[at] : WORLD.sling.x + (held.get() ? x * BAND : 0)) * k - size / 2 },
        { translateY: (fly ? v[at + 1] : WORLD.sling.y + (held.get() ? y * BAND : 0)) * k - size / 2 },
        { rotate: `${fly ? v[at + 2] : 0}rad` },
      ],
    }
  })
  const quake = useAnimatedStyle(() => ({ transform: [{ translateX: f.get()[at + 4] }, { translateY: f.get()[at + 4] * 0.6 }] }))
  const loaded = !flying && left3 > 0 && !done
  const hint = flying ? 'Tap to slam down' : left3 === WORLD.shots ? 'Pull back, then let go' : ''

  return (
    <View style={{ flex: 1, overflow: 'hidden' }} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Sky bottom={floor} />
      <GestureDetector gesture={pan}>
        <View style={[{ flex: 1 }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as object)]}
          accessible accessibilityLabel={`${mode === 'week' ? 'Your week' : 'Today’s siege'}. ${left3} shots left. ${points} points.`}>
          {k > 0 && (
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, bottom: floor, width: 0, height: 0 }, quake]}>
              <Image source={require('@/assets/event/sling-back.png')} style={{ position: 'absolute', left: (WORLD.sling.x - 35) * k, top: -110 * k, width: 69 * k, height: 110 * k }} accessible={false} />
              <Band from={{ x: 98, y: -95 }} k={k} aim={aim} held={held} />
              {level.map((b, i) => <Stone key={i} i={i} block={b} k={k} f={f} />)}
              {loaded && [0, 1, 2, 3, 4, 5, 6, 7].map(i => <Dot key={i} i={i} k={k} aim={aim} />)}
              <Animated.View style={[{ position: 'absolute', left: 0, top: 0, opacity: loaded || flying ? 1 : 0 }, ball]}>
                <Image source={ART.ball} style={{ width: WORLD.r * 2.3 * k, height: WORLD.r * 2.3 * k }} accessible={false} />
              </Animated.View>
              <Band from={{ x: 60, y: -94 }} k={k} aim={aim} held={held} />
              <Image source={require('@/assets/event/sling-front.png')} style={{ position: 'absolute', left: (WORLD.sling.x - 35) * k, top: -110 * k, width: 69 * k, height: 110 * k }} accessible={false} />
              {Array.from({ length: RUBBLE }, (_, i) => <Pebble key={i} at={at + 5 + i * 4} k={k} f={f} />)}
            </Animated.View>
          )}
        </View>
      </GestureDetector>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, top: insets.top + 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Tool icon={X} label="Leave the battle" onPress={onLeave} />
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center' }}>
          <T color={INK.ivory} maxFontSizeMultiplier={1.1} style={{ fontSize: 32, lineHeight: 38, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{points.toLocaleString('en-US')}</T>
        </View>
        <Tool icon={Accessibility} label={assist ? 'Hide aim buttons' : 'Aim with buttons'} onPress={() => setAssist(!assist)} />
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14, minHeight: 60, justifyContent: 'center' }}>
        {assist && !done ? (
          <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
            {([['Lower', -4, 0], ['Higher', 4, 0], ['Softer', 0, -6], ['Harder', 0, 6]] as const).map(([t, a, p]) => (
              <Press key={t} onPress={() => nudge(a, p)} disabled={flying} accessibilityLabel={`${t}. Angle ${aimed.angle}, power ${aimed.power}`}>
                <Plate metal="iron" style={{ minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' }}><T v="footnote" color={INK.ivory} style={{ fontWeight: '700' }}>{t}</T></Plate>
              </Press>
            ))}
            <Press onPress={shoot} accessibilityLabel={flying ? 'Slam down' : 'Launch'}>
              <Plate metal="gold" style={{ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' }}><T v="footnote" color={INK.dark} style={{ fontWeight: '800' }}>{flying ? 'Slam' : 'Launch'}</T></Plate>
            </Press>
          </View>
        ) : (
          <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {Array.from({ length: WORLD.shots }, (_, i) => <Image key={i} source={ART.ball} style={{ width: 32, height: 32, opacity: i < left3 ? 1 : 0.25 }} accessible={false} />)}
            <T v="subhead" color={INK.ivory} style={{ flex: 1, textAlign: 'right', fontWeight: '600' }}>{hint}</T>
          </View>
        )}
      </View>

      {done && <Result mode={mode} done={done} claimed={claimed} onAgain={onAgain} onLeave={onLeave} />}
    </View>
  )
}

function Result({ mode, done, claimed, onAgain, onLeave }: { mode: Mode; done: Done; claimed: { busy: boolean; text: string }; onAgain: () => void; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const rise = useSharedValue(0)
  useEffect(() => { rise.set(withSpring(1, { damping: 18, stiffness: 190 })) }, [rise])
  const enter = useAnimatedStyle(() => ({ opacity: Math.min(1, rise.get() * 1.4), transform: [{ translateY: (1 - rise.get()) * 90 }] }))
  const title = done.cleared ? (mode === 'week' ? 'Your week has fallen' : 'The siege is won') : done.percent >= 60 ? 'Nearly rubble' : done.percent ? 'It still stands' : 'Not a scratch'
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', inset: 0, justifyContent: 'flex-end', backgroundColor: 'rgba(5,12,9,0.5)' }}>
      <Animated.View style={[{ paddingHorizontal: 12, paddingBottom: insets.bottom + 12 }, enter]}>
        <Image source={done.percent >= 25 ? ART.roar : ART.royal} style={{ width: 150, height: 150, alignSelf: 'center', marginBottom: -13, zIndex: 1 }} accessible={false} />
        <Plate metal="iron" style={{ padding: 18, paddingBottom: 22, gap: 12 }}>
          <T center accessibilityRole="header" color={INK.ivory} style={blackletter(40)}>{title}</T>
          <View style={{ alignItems: 'center' }}><Masks won={done.masks} size={40} /></View>
          <T center color="#C3CEC7">{done.smashed} of {done.classes} classes destroyed, {done.points.toLocaleString('en-US')} points</T>
          {!!claimed.text && <T center v="subhead" accessibilityLiveRegion="polite" color={claimed.busy ? '#9DABA3' : '#FBE08A'} style={{ fontWeight: '600' }}>{claimed.text}</T>}
          <View style={{ gap: 8, marginTop: 4 }}>
            <GoldButton wide title="Attack again" onPress={onAgain} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><GoldButton metal="cloth" title="Boast" onPress={() => router.push({ pathname: '/decree', params: { text: done.boast } })} /></View>
              <View style={{ flex: 1 }}><GoldButton metal="iron" title="Done" onPress={onLeave} /></View>
            </View>
          </View>
        </Plate>
      </Animated.View>
    </View>
  )
}
