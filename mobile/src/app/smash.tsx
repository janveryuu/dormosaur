import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { Accessibility, Volume2, VolumeX, X } from 'lucide-react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, ScrollView, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, Easing } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ball, Band, Bolt, Bricks, Dot, Flash, Fx, Pebble, Popups, type Popup } from '@/event/battle'
import { ART, GoldButton, INK, Masks, Plate, ThroneCard } from '@/event/pieces'
import { useSeason } from '@/event/season'
import { BOLTS, CHIPS, FXS, pack, type Bolted, type Chip, type Effect } from '@/event/frame'
import { POWERS, WORLD, fire, newGame, scheduleLevel, score, siegeLevel, step, type Block, type Shot } from '@/event/sim'
import { play, readySounds } from '@/event/sound'
import { Rampart, Stage } from '@/event/stage'
import { useApp } from '@/state/app'
import { IconButton, Press, T, blackletter, haptic } from '@/ui'

type Mode = 'week' | 'siege'
const POWER = [
  { name: 'Blast', cry: 'Doom Blast', hint: 'A green explosion where he hits', icon: require('@/assets/event/power-blast.png') },
  { name: 'Storm', cry: 'Hex Storm', hint: 'Lightning on the three highest classes', icon: require('@/assets/event/power-storm.png') },
  { name: 'Rift', cry: 'Rift', hint: 'Falls from the sky onto the tallest tower', icon: require('@/assets/event/power-rift.png') },
  { name: 'Incursion', cry: 'Incursion', hint: 'Drags everything in, then two worlds collide', icon: require('@/assets/event/power-incursion.png') },
]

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
  return <View style={{ position: 'absolute', inset: 0 }}><Stage floor={bottom} near={0} ending={null} /><Rampart floor={bottom} /><View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(5,12,9,0.45)' }} /></View>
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
        <Choice metal="steel" title="Your week" body={empty ? 'Add your classes to build your own fortress. For now, a free day.' : 'Your real classes. The longer the class, the tougher the crate. Your schedule itself stays safe.'}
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

const FULL_PULL = 120, BAND = 66
type Done = ReturnType<typeof score> & { boast: string }

function Arena({ mode, day, level, onAgain, onLeave }: { mode: Mode; day: string; level: Block[]; onAgain: () => void; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const reduce = useReducedMotion()
  const { saved, update, claim, throne } = useSeason()
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [assist, setAssist] = useState(false)
  // Tall phones lift the ground, so the fight sits near the middle and thumbs get room to pull.
  const floor = insets.bottom + 128 + Math.max(0, box.h - 640) * 0.2 + (assist ? 52 : 0)
  const k = box.w ? Math.min(box.w / WORLD.w, Math.max(0.5, (box.h - floor - insets.top - 96) / 440)) : 0
  const left = (box.w - WORLD.w * k) / 2

  const [game] = useState(() => newGame(level))
  const [left3, setLeft3] = useState(WORLD.shots)
  const [points, setPoints] = useState(0)
  const [flying, setFlying] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [claimed, setClaimed] = useState<{ busy: boolean; text: string }>({ busy: false, text: '' })
  const [power, setPower] = useState(0)
  const [cry, setCry] = useState<{ n: number; text: string } | null>(null)
  const [spentNow, setSpentNow] = useState(false)
  const [popups, setPopups] = useState<Popup[]>([])
  const [ending, setEnding] = useState<'won' | 'lost' | null>(null)
  const [aimed, setAimed] = useState({ angle: 30, power: 85 })
  const run = useRef({ raf: 0, last: 0, acc: 0, chips: [] as Chip[], fx: [] as Effect[], bolts: [] as Bolted[], shake: 0, flash: 0, tint: 0, zoom: 0, stop: 0, slow: 0, n: 0, shots: [] as Shot[], offset: { x: 0, y: 0 }, boast: '', alive: true, timer: 0 as unknown as ReturnType<typeof setTimeout> })

  const [first] = useState(() => pack(game, [], [], [], 0, 0, 0, 0))
  const f = useSharedValue(first)
  // How damaged each block is. Kept apart from the frame because it changes a few times a shot, not sixty times a second.
  const wear = useSharedValue(level.map(() => 1))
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

  /** Turns what the physics reports into light, noise and rubble. */
  const show = useCallback(() => {
    const r = run.current
    const fx = (row: number, x: number, y: number, size: number, life: number, wait = 0) => { r.fx.push({ row, x, y, size, life, age: -wait }); if (r.fx.length > FXS) r.fx.shift() }
    const jolt = (shake: number, flash: number, tint: number, stop: number, zoom: number) => {
      r.shake = Math.max(r.shake, shake); r.stop = Math.max(r.stop, reduce ? 0 : stop); r.zoom = Math.max(r.zoom, zoom)
      if (flash >= r.flash) { r.flash = reduce ? flash * 0.3 : flash; r.tint = tint }
    }
    const spray = (mat: number, x: number, y: number, w: number, h: number, count: number, speed: number) => {
      for (let n = 0; n < (reduce ? 2 : count); n++) {
        const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.75)
        r.chips.unshift({ x: x + (Math.random() - 0.5) * w, y: y + (Math.random() - 0.5) * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.5, size: mat === 3 ? 7 + Math.random() * 6 : 8 + Math.random() * 11, cell: mat * 4 + Math.floor(Math.random() * 4), rot: Math.random() * 6, spin: (Math.random() - 0.5) * 0.5 })
      }
      r.chips.length = Math.min(r.chips.length, CHIPS)
    }
    const shout = (i: number) => { setSpentNow(true); setCry(c => ({ n: (c?.n ?? 0) + 1, text: POWER[i].cry })) }
    if (game.hits.some(h => h.type === 'crack' || h.type === 'hit')) {
      const next = game.bodies.map(b => (b.hp > b.full * 0.6 ? 1 : b.hp > b.full * 0.3 ? 2 : 3)), was = wear.get()
      if (next.some((x, i) => x !== was[i])) wear.set(next)
    }
    for (const h of game.hits) {
      if (h.type === 'boom') {
        if (h.power === 3) { jolt(3, 0.85, 1, 10, 1); fx(2, h.x, h.y, 560, 34); fx(2, h.x, h.y, 380, 26, 5); spray(3, h.x, h.y, 60, 60, 20, 620); haptic.warn() }
        else {
          const big = h.power === 2
          if (big) shout(0)
          jolt(big ? 2.2 : 1.4, big ? 0.6 : 0.35, 0, big ? 7 : 3, big ? 0.7 : 0.3)
          fx(0, h.x, h.y, big ? 330 : 240, big ? 38 : 32); fx(2, h.x, h.y, big ? 400 : 270, big ? 26 : 22)
          spray(3, h.x, h.y, 30, 30, big ? 14 : 8, 460)
          play('blast', big ? 1 : 0.7); haptic.warn()
        }
      } else if (h.type === 'bolt') {
        r.bolts.push({ x: h.x, y: h.y, age: 0, look: r.n++ % 4 }); if (r.bolts.length > BOLTS) r.bolts.shift()
        jolt(1.7, r.bolts.length > 1 ? 0.12 : 0.4, 1, 4, 0.4); fx(0, h.x, h.y, 190, 26); fx(2, h.x, h.y, 230, 20); spray(3, h.x, h.y, 20, 20, 6, 380)
        play('thunder'); haptic.warn()
      } else if (h.type === 'pull') {
        if (h.power) { shout(3); fx(4, h.x, h.y, 340, 54); fx(5, h.x, h.y, 440, 46, 31); play('incursion'); jolt(0.6, 0.25, 2, 4, 0.5) }
        else { shout(1); fx(4, h.x, h.y, 130, 30); fx(2, h.x, h.y, 220, 22); jolt(0.4, 0.2, 0, 3, 0.2) }
      } else if (h.type === 'portal') {
        if (h.power) { jolt(0.5, 0.2, 0, 0, 0.3); fx(2, h.x, h.y, 200, 18) }
        else {
          shout(2); play('portal'); fx(3, h.x, h.y, 180, 30); jolt(0.4, 0.25, 0, 5, 0.2)
          const out = game.soon.find(e => e.type === 'exit')
          if (out) fx(3, out.x, out.y, 230, 46)
        }
      } else if (h.type === 'quake') {
        jolt(2.4, 0.5, 0, 7, 0.8); fx(2, h.x, h.y, 420, 26); fx(0, h.x, h.y, 220, 28); fx(1, h.x - 50, h.y, 130, 30); fx(1, h.x + 50, h.y, 130, 30); spray(3, h.x, h.y, 40, 10, 8, 420)
        play('blast'); haptic.warn()
      } else {
        const b = level[h.id]
        if (h.type !== 'break') { if (h.power !== 600) play('thud', Math.min(0.7, h.power / 1500)); if (h.type === 'crack') spray(b.mat, h.x, h.y, 8, 8, 2, 180); continue }
        const main = b.kind === 'class'
        if (b.kind === 'bell') play('bell'); else if (b.kind !== 'core') play(b.mat === 0 ? 'glass' : b.mat === 1 ? 'wood' : 'stone', main ? 1 : 0.55)
        if (main) { haptic.tap(); jolt(0.9, 0, 0, 2, 0.1); fx(1, h.x, h.y, 120, 26) }
        spray(b.mat, h.x, h.y, b.w * 0.8, b.h * 0.8, main ? 9 : 4, main ? 300 : 210)
        if (main || b.kind === 'bell' || b.kind === 'core') {
          const n = ++r.n
          setPopups(p => [...p.slice(-7), { n, x: h.x, y: h.y, text: `+${b.points}`, big: b.points >= 400 }])
        }
        const biggest = level.reduce((a, x) => (x.kind === 'class' && x.points > a.points ? x : a), { points: 0, label: '' } as { points: number; label: string })
        if (b.label && b.label === biggest.label && !r.boast) r.boast = `I destroyed ${b.label} in ${game.shotsUsed} ${game.shotsUsed === 1 ? 'shot' : 'shots'}.`
        const now = score(game)
        setPoints(now.points)
        if (main && now.cleared) { r.slow = reduce ? 0 : 70; jolt(2, 0.7, 1, 12, 1) }
      }
    }
  }, [game, level, reduce, wear])

  const tick = useCallback(function loop(t: number) {
    const r = run.current
    if (!r.alive) return
    // The last class falls in slow motion.
    const pace = r.slow > 0 ? 0.35 : 1
    r.acc = Math.min(r.acc + (t - (r.last || t)) / 1000 * pace, 0.05)
    r.last = t
    while (r.acc >= 1 / 60) {
      r.acc -= 1 / 60
      if (r.slow > 0) r.slow--
      // A big hit holds the world still for a few frames, which is most of what makes it feel big.
      if (r.stop > 0) r.stop--
      else {
        step(game)
        show()
        const p = game.ball
        if (p && !reduce && game.tick % 2 === 0) {
          r.chips.unshift({ x: p.x + (Math.random() - 0.5) * 16, y: p.y + (Math.random() - 0.5) * 16, vx: -p.vx * 0.05, vy: -40, size: game.diving ? 15 : 10, cell: 12 + Math.floor(Math.random() * 4), rot: 0, spin: 0.1 })
          r.chips.length = Math.min(r.chips.length, CHIPS)
        }
        for (const c of r.chips) {
          const ember = c.cell >= 12
          c.vy += ember ? 4 : 15; c.x += c.vx / 60; c.y += c.vy / 60; c.rot += c.spin
          if (ember) { c.size -= 0.3; c.vx *= 0.97 }
          else if (c.y > -c.size * 0.4) { c.y = -c.size * 0.4; c.vx *= 0.8; c.vy *= -0.3; c.spin *= 0.6; c.size -= 0.3 }
        }
        r.chips = r.chips.filter(c => c.size > 1.5)
      }
      for (const e of r.fx) e.age += r.stop > 0 ? 0.4 : 1
      r.fx = r.fx.filter(e => e.age < e.life)
      for (const b of r.bolts) b.age += 1
      r.bolts = r.bolts.filter(b => b.age < 16)
      r.shake *= 0.89; r.flash *= 0.86; r.zoom *= 0.93
    }
    if (r.flash < 0.02) r.flash = 0
    const frame = pack(game, r.chips, r.fx, r.bolts, reduce ? 0 : r.shake * 5 * Math.sin(t * 0.09), r.flash, r.tint, reduce ? 0 : r.zoom)
    // The physics starts at the fork; ease the picture there from where the finger let go.
    const ease = Math.max(0, 1 - game.tick / 5), b = level.length * 4
    if (!game.used) { frame[b] += r.offset.x * ease; frame[b + 1] += r.offset.y * ease }
    f.set(frame)
    if (game.flying || r.chips.length || r.fx.length || r.flash) { r.raf = requestAnimationFrame(loop); if (game.flying) return }
    if (!inAir.get()) return
    inAir.set(false)
    setFlying(false)
    const over = score(game).cleared || game.shotsUsed >= WORLD.shots
    if (!over) { setPower(p => (game.spent.includes(p) ? POWERS.findIndex((_, i) => !game.spent.includes(i)) : p)); return }
    const won = score(game).cleared
    setEnding(won ? 'won' : 'lost')
    if (!won) r.timer = setTimeout(() => play('blast', 0.8), 700)
    r.timer = setTimeout(finish, won ? 900 : 1900)
  }, [f, finish, game, inAir, level, reduce, show])

  const launch = useCallback((x: number, y: number) => {
    const r = run.current
    const shot = { vx: Math.round(-x * WORLD.maxPull), vy: Math.round(-y * WORLD.maxPull), tap: -1, power }
    if (!fire(game, shot)) return
    r.shots.push(shot)
    r.offset = { x: x * BAND, y: y * BAND }
    r.last = 0; r.acc = 0
    inAir.set(true)
    setFlying(true)
    setSpentNow(false)
    setLeft3(WORLD.shots - game.shotsUsed)
    play('launch'); haptic.tap()
    cancelAnimationFrame(r.raf)
    r.raf = requestAnimationFrame(tick)
  }, [game, inAir, power, tick])

  const unleash = useCallback(() => {
    if (!game.flying || game.used || game.tap >= 0 || game.tick < 4 || !game.ball) return
    game.tap = game.tick + 1
    run.current.shots[run.current.shots.length - 1].tap = game.tap
    haptic.select()
  }, [game])

  const pan = useMemo(() => Gesture.Pan().minDistance(0).maxPointers(1)
    .onBegin(() => { if (inAir.get()) runOnJS(unleash)(); else held.set(1) })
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
    }), [aim, held, inAir, launch, unleash])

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
    if (flying) { unleash(); return }
    const rad = aimed.angle * Math.PI / 180, p = aimed.power / 100
    held.set(0); aim.set({ x: 0, y: 0 })
    launch(-Math.cos(rad) * p, Math.sin(rad) * p)
  }, [aim, aimed, flying, held, launch, unleash])
  useEffect(() => {
    if (Platform.OS !== 'web' || done) return
    const key = (e: KeyboardEvent) => {
      const move = { ArrowUp: [3, 0], ArrowDown: [-3, 0], ArrowRight: [0, 5], ArrowLeft: [0, -5] }[e.key]
      const pick = Number(e.key) - 1
      if (pick >= 0 && pick < 4 && !flying && !game.spent.includes(pick)) { setPower(pick); return }
      if (move) { e.preventDefault(); nudge(move[0], move[1]) } else if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON') { e.preventDefault(); shoot() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [done, flying, game, nudge, shoot])

  const at = level.length * 4
  const quake = useAnimatedStyle(() => { const v = f.get(); return { transform: [{ translateX: v[at + 4] }, { translateY: v[at + 4] * 0.6 }, { scale: 1 + v[at + 7] * 0.05 }] } })
  const loaded = !flying && left3 > 0 && !done
  const used = WORLD.shots - left3
  const hint = done || ending || (flying && spentNow) ? '' : flying ? `Tap to unleash ${POWER[power].cry}` : left3 === WORLD.shots && power === 0 ? 'Pick a power, pull back, let go' : POWER[power].hint

  return (
    <View style={{ flex: 1, overflow: 'hidden' }} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Stage floor={floor} near={ending ? 3 : used} ending={ending} />
      <Rampart floor={floor} />
      <GestureDetector gesture={pan}>
        <View style={[{ flex: 1 }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as object)]}
          accessible accessibilityLabel={`${mode === 'week' ? 'Your week' : 'Today’s siege'}. ${left3} shots left. ${points} points.`}>
          {k > 0 && (
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, bottom: floor, width: 0, height: 0 }, quake]}>
              <Image source={require('@/assets/event/sling-back.png')} style={{ position: 'absolute', left: (WORLD.sling.x - 35) * k, top: -110 * k, width: 69 * k, height: 110 * k }} accessible={false} />
              <Band from={{ x: 97, y: -91 }} k={k} aim={aim} held={held} />
              <Bricks level={level} k={k} f={f} wear={wear} held={held} inAir={inAir} />
              {loaded && [0, 1, 2, 3, 4, 5, 6, 7].map(i => <Dot key={i} i={i} k={k} aim={aim} />)}
              <Ball at={at} k={k} f={f} aim={aim} held={held} shown={loaded || flying} />
              <Band from={{ x: 59, y: -91 }} k={k} aim={aim} held={held} />
              <Image source={require('@/assets/event/sling-front.png')} style={{ position: 'absolute', left: (WORLD.sling.x - 35) * k, top: -110 * k, width: 69 * k, height: 110 * k }} accessible={false} />
              {Array.from({ length: CHIPS }, (_, i) => <Pebble key={i} i={i} at={at} k={k} f={f} />)}
              {Array.from({ length: FXS }, (_, i) => <Fx key={i} i={i} at={at} k={k} f={f} />)}
              {Array.from({ length: BOLTS }, (_, i) => <Bolt key={i} i={i} at={at} k={k} f={f} />)}
              <Popups list={popups} k={k} />
            </Animated.View>
          )}
        </View>
      </GestureDetector>
      <Flash at={at} f={f} />
      {cry && <Cry key={cry.n} text={cry.text} top={insets.top + 64} />}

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
            <View pointerEvents="none" accessible accessibilityLabel={`${left3} shots left`} style={{ width: 40, height: 66 }}>
              {Array.from({ length: WORLD.shots }, (_, i) => <Image key={i} source={ART.ball} style={{ position: 'absolute', left: i === 1 ? 14 : 0, top: i * 20, width: 26, height: 26, opacity: i < left3 ? 1 : 0.2 }} accessible={false} />)}
            </View>
            {POWER.map((p, i) => {
              const spent = used > 0 && game.spent.includes(i), on = i === power && !spent
              return (
                <Press key={p.name} onPress={() => { haptic.select(); setPower(i) }} disabled={spent || flying || !!ending} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: spent }} accessibilityLabel={`${p.cry}. ${p.hint}.${spent ? ' Used.' : ''}`} style={{ flex: 1, opacity: spent ? 0.35 : 1 }}>
                  <Plate metal={on ? 'cloth' : 'iron'} style={{ height: 62, alignItems: 'center', justifyContent: 'center', gap: 1, paddingBottom: 3 }}>
                    <Image source={p.icon} style={{ width: 34, height: 34 }} accessible={false} />
                    <T maxFontSizeMultiplier={1} numberOfLines={1} color={on ? '#FBE08A' : INK.ivory} style={{ fontSize: 12, lineHeight: 15, fontWeight: '700' }}>{p.name}</T>
                  </Plate>
                </Press>
              )
            })}
          </View>
        </View>
      )}

      {done && <Result mode={mode} done={done} claimed={claimed} onAgain={onAgain} onLeave={onLeave} />}
    </View>
  )
}

/** The name of the power, shouted once. */
function Cry({ text, top }: { text: string; top: number }) {
  const t = useSharedValue(0)
  useEffect(() => { t.set(withSequence(withTiming(1, { duration: 130, easing: Easing.out(Easing.back(2)) }), withDelay(520, withTiming(2, { duration: 260 })))) }, [t])
  const s = useAnimatedStyle(() => { const v = t.get(); return { opacity: v > 1 ? 2 - v : v, transform: [{ scale: v > 1 ? 1 + (v - 1) * 0.15 : 1.7 - v * 0.7 }] } })
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top }, s]}>
      <T center color="#E9FFB0" maxFontSizeMultiplier={1} style={[blackletter(58), { textShadowColor: '#0B4A30', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 1 }]}>{text}</T>
    </Animated.View>
  )
}

function Result({ mode, done, claimed, onAgain, onLeave }: { mode: Mode; done: Done; claimed: { busy: boolean; text: string }; onAgain: () => void; onLeave: () => void }) {
  const insets = useSafeAreaInsets()
  const rise = useSharedValue(0)
  useEffect(() => { rise.set(withSpring(1, { damping: 18, stiffness: 190 })) }, [rise])
  const enter = useAnimatedStyle(() => ({ opacity: Math.min(1, rise.get() * 1.4), transform: [{ translateY: (1 - rise.get()) * 90 }] }))
  const title = done.cleared ? (mode === 'week' ? 'Your week has fallen' : 'The siege is won') : done.percent >= 60 ? 'Nearly rubble' : done.percent ? 'It still stands' : 'Not a scratch'
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', inset: 0, justifyContent: 'flex-end', backgroundColor: 'rgba(5,12,9,0.42)' }}>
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
