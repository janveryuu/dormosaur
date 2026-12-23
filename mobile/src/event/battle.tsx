import { Image } from 'expo-image'
import { memo, useEffect } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from 'react-native-reanimated'
import { useTheme } from '@/design/theme'
import { T } from '@/ui'
import { boltAt, chipAt, fxAt } from './frame'
import { ART, INK } from './pieces'
import { WORLD, type Block } from './sim'
import { CELL, SHEET } from './sprites'

type Frame = SharedValue<number[]>
type Aim = SharedValue<{ x: number; y: number }>
type Hold = SharedValue<number>
/** World units per art pixel. */
const PX = 1.5
const BLOCKS = require('@/assets/event/blocks.png')
const EFFECTS = require('@/assets/event/fx.png')
const BOLT = require('@/assets/event/bolts.png')
const pin = { position: 'absolute' as const, left: 0, top: 0 }

const art = (b: Block) => b.kind === 'class' ? `c${b.mat}${b.h}` : b.kind === 'pillar' ? `p${b.mat}${b.h}` : b.kind === 'beam' ? `b${b.mat}${b.w}` : 'k'

const Brick = memo(function Brick({ i, block, k, f, wear, held, inAir, blink }: { i: number; block: Block; k: number; f: Frame; wear: Frame; held: Hold; inAir: SharedValue<boolean>; blink: Hold }) {
  const { subject } = useTheme()
  const at = i * 4, s = k * PX, bell = block.kind === 'bell'
  const cells = bell ? [CELL.k0, CELL.k0, CELL.k0] : [0, 1, 2].map(n => CELL[art(block) + n])
  const w = bell ? block.w * k : cells[0][2] * s, h = bell ? block.h * k : cells[0][3] * s
  const turn = i % 3
  const move = useAnimatedStyle(() => {
    const v = f.get()
    return { opacity: v[at + 3] ? 1 : 0, transform: [{ translateX: v[at] * k - w / 2 }, { translateY: v[at + 1] * k - h / 2 }, { rotate: `${v[at + 2]}rad` }] }
  })
  const cracks = useAnimatedStyle(() => { const c = cells[Math.max(0, wear.get()[i] - 1)]; return { transform: [{ translateX: -c[0] * s }, { translateY: -c[1] * s }] } })
  // Calm, blinking, frightened as he draws back, and hurt once cracked.
  const mood = useAnimatedStyle(() => {
    const c = wear.get()[i] >= 2 ? CELL.f3 : held.get() || inAir.get() ? CELL.f2 : blink.get() === turn ? CELL.f1 : CELL.f0
    return { transform: [{ translateX: -c[0] * s }, { translateY: -c[1] * s }] }
  })
  if (bell) return <Animated.View style={[pin, { width: w, height: h }, move]}><Image source={require('@/assets/event/bell.png')} style={{ width: w, height: h }} accessible={false} /></Animated.View>
  const sheet = <Image source={BLOCKS} allowDownscaling={false} style={{ width: SHEET.w * s, height: SHEET.h * s }} contentFit="fill" accessible={false} />
  const plate = Math.min(h * 0.44, 19 * Math.max(1, k)), inner = w - 6 * s
  const longest = Math.max(...block.label.split(' ').map(x => x.length), 1), rows = block.label.includes(' ') && block.label.length > 7 ? 2 : 1
  const font = Math.max(6.5, Math.min(plate * (rows === 2 ? 0.5 : 0.72), inner / ((rows === 2 ? longest : Math.max(block.label.length, 3)) * 0.68)))
  const fw = CELL.f0[2] * s, fh = CELL.f0[3] * s
  return (
    <Animated.View style={[pin, { width: w, height: h }, move]}>
      <View style={{ width: w, height: h, overflow: 'hidden' }}><Animated.View style={[pin, cracks]}>{sheet}</Animated.View></View>
      {block.kind === 'class' && (
        <>
          <View style={{ position: 'absolute', left: (w - fw) / 2, top: Math.max(2 * s, (h - plate - 3 * s - fh) / 2), width: fw, height: fh, overflow: 'hidden' }}><Animated.View style={[pin, mood]}>{sheet}</Animated.View></View>
          <View style={{ position: 'absolute', left: 2 * s, right: 2 * s, bottom: 3 * s, height: plate, backgroundColor: subject(block.color).bar, borderWidth: Math.max(1, s * 0.8), borderColor: INK.black, alignItems: 'center', justifyContent: 'center' }}>
            <T center allowFontScaling={false} numberOfLines={rows} color={INK.dark} style={{ fontSize: font, lineHeight: font * 1.02, fontWeight: '900', letterSpacing: -0.2 }}>{block.label}</T>
          </View>
        </>
      )}
    </Animated.View>
  )
})

export const Bricks = memo(function Bricks({ level, ...rest }: { level: Block[]; k: number; f: Frame; wear: Frame; held: Hold; inAir: SharedValue<boolean> }) {
  const reduce = useReducedMotion()
  // Which third of the class is blinking, or -1.
  const blink = useSharedValue(-1)
  useEffect(() => {
    if (reduce) return
    let n = 0
    const t = setInterval(() => { blink.set(n++ % 3); setTimeout(() => blink.set(-1), 130) }, 1300)
    return () => clearInterval(t)
  }, [blink, reduce])
  return <>{level.map((b, i) => <Brick key={i} i={i} block={b} blink={blink} {...rest} />)}</>
})

const RUBBLE = [0, 1, 2, 3].flatMap(m => [0, 1, 2, 3].map(n => CELL[`r${m}${n}`]))
export const Pebble = memo(function Pebble({ i, at, k, f }: { i: number; at: number; k: number; f: Frame }) {
  const s = 2 * k, w = 9 * s, a = chipAt(at, i)
  const move = useAnimatedStyle(() => {
    const v = f.get()
    return { opacity: v[a + 2] > 0 ? 1 : 0, transform: [{ translateX: v[a] * k - w / 2 }, { translateY: v[a + 1] * k - w / 2 }, { rotate: `${v[a + 4]}rad` }, { scale: v[a + 2] / 14 }] }
  })
  const pick = useAnimatedStyle(() => { const c = RUBBLE[f.get()[a + 3]]; return { transform: [{ translateX: -c[0] * s }, { translateY: -c[1] * s }] } })
  return (
    <Animated.View style={[pin, { width: w, height: w, overflow: 'hidden' }, move]}>
      <Animated.View style={[pin, pick]}><Image source={BLOCKS} allowDownscaling={false} style={{ width: SHEET.w * s, height: SHEET.h * s }} contentFit="fill" accessible={false} /></Animated.View>
    </Animated.View>
  )
})

const CELLSIZE = 160
export const Fx = memo(function Fx({ i, at, k, f }: { i: number; at: number; k: number; f: Frame }) {
  const a = fxAt(at, i)
  const move = useAnimatedStyle(() => {
    const v = f.get()
    return { opacity: v[a + 2] > 0 ? 1 : 0, transform: [{ translateX: v[a] * k - CELLSIZE / 2 }, { translateY: v[a + 1] * k - CELLSIZE / 2 }, { scale: Math.max(0.01, v[a + 2] * k / CELLSIZE) }] }
  })
  const pick = useAnimatedStyle(() => { const v = f.get(); return { transform: [{ translateX: -v[a + 4] * CELLSIZE }, { translateY: -v[a + 3] * CELLSIZE }] } })
  return (
    <Animated.View style={[pin, { width: CELLSIZE, height: CELLSIZE, overflow: 'hidden' }, move]}>
      <Animated.View style={[pin, pick]}><Image source={EFFECTS} allowDownscaling={false} style={{ width: CELLSIZE * 10, height: CELLSIZE * 6 }} contentFit="fill" accessible={false} /></Animated.View>
    </Animated.View>
  )
})

export const Bolt = memo(function Bolt({ i, at, k, f }: { i: number; at: number; k: number; f: Frame }) {
  const a = boltAt(at, i), h = 760 * k, w = h * 48 / 200
  const move = useAnimatedStyle(() => { const v = f.get(); return { opacity: v[a + 2], transform: [{ translateX: v[a] * k - w / 2 }, { translateY: v[a + 1] * k - h }] } })
  const pick = useAnimatedStyle(() => ({ transform: [{ translateX: -f.get()[a + 3] * w }] }))
  return (
    <Animated.View style={[pin, { width: w, height: h, overflow: 'hidden' }, move]}>
      <Animated.View style={[pin, pick]}><Image source={BOLT} allowDownscaling={false} style={{ width: w * 4, height: h }} contentFit="fill" accessible={false} /></Animated.View>
    </Animated.View>
  )
})

const TINT = ['#7CFF6B', '#FFFFFF', '#FF5A3C']
export function Flash({ at, f }: { at: number; f: Frame }) {
  const s = useAnimatedStyle(() => { const v = f.get(); return { opacity: v[at + 5], backgroundColor: TINT[v[at + 6]] } })
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0 }, s]} />
}

export function Ball({ at, k, f, aim, held, shown }: { at: number; k: number; f: Frame; aim: Aim; held: Hold; shown: boolean }) {
  const size = WORLD.r * 2.3 * k
  const s = useAnimatedStyle(() => {
    const v = f.get(), { x, y } = aim.get(), fly = v[at + 3] > 0
    return {
      // Mid-rift he is nowhere at all.
      opacity: v[at + 3] < 0 ? 0 : 1,
      transform: [
        { translateX: (fly ? v[at] : WORLD.sling.x + (held.get() ? x * 66 : 0)) * k - size / 2 },
        { translateY: (fly ? v[at + 1] : WORLD.sling.y + (held.get() ? y * 66 : 0)) * k - size / 2 },
        { rotate: `${fly ? v[at + 2] : 0}rad` },
      ],
    }
  })
  return <Animated.View style={[pin, s]}><Image source={ART.ball} style={{ width: size, height: size, opacity: shown ? 1 : 0 }} accessible={false} /></Animated.View>
}

export function Dot({ i, k, aim }: { i: number; k: number; aim: Aim }) {
  const s = useAnimatedStyle(() => {
    const { x, y } = aim.get(), pull = Math.sqrt(x * x + y * y), t = (i + 1) * 0.055
    const vx = -x * WORLD.maxPull, vy = -y * WORLD.maxPull
    return { opacity: pull > 0.2 ? 1 - i * 0.1 : 0, transform: [{ translateX: (WORLD.sling.x + vx * t) * k - 4 }, { translateY: (WORLD.sling.y + vy * t + 450 * t * t) * k - 4 }] }
  })
  return <Animated.View style={[pin, { width: 8, height: 8, backgroundColor: '#D9FF8A', borderWidth: 1.5, borderColor: INK.black }, s]} />
}

/** A cord of green energy from one prong to wherever he is. */
export function Band({ from, k, aim, held }: { from: { x: number; y: number }; k: number; aim: Aim; held: Hold }) {
  const s = useAnimatedStyle(() => {
    const { x, y } = aim.get()
    const tx = held.get() ? WORLD.sling.x + x * 66 - 10 : WORLD.sling.x, ty = held.get() ? WORLD.sling.y + y * 66 : WORLD.sling.y + 6
    const dx = (tx - from.x) * k, dy = (ty - from.y) * k
    return { width: Math.sqrt(dx * dx + dy * dy), transform: [{ translateX: from.x * k }, { translateY: from.y * k - 4 }, { rotate: `${Math.atan2(dy, dx)}rad` }] }
  })
  return (
    <Animated.View style={[pin, { height: 8, backgroundColor: '#1B9A4C', borderWidth: 1.5, borderColor: INK.black, transformOrigin: 'left', justifyContent: 'center' }, s]}>
      <View style={{ height: 2, backgroundColor: '#D9FF8A' }} />
    </Animated.View>
  )
}

export type Popup = { n: number; x: number; y: number; text: string; big: boolean }
function Points({ p, k }: { p: Popup; k: number }) {
  const t = useSharedValue(0)
  useEffect(() => { t.set(withSequence(withTiming(1, { duration: 160, easing: Easing.out(Easing.back(2.4)) }), withDelay(360, withTiming(2, { duration: 380 })))) }, [t])
  const s = useAnimatedStyle(() => { const v = t.get(); return { opacity: v > 1 ? 2 - v : 1, transform: [{ translateX: p.x * k - 60 }, { translateY: p.y * k - 20 - v * 26 }, { scale: v > 1 ? 1 : 0.4 + v * 0.6 }] } })
  const size = p.big ? 30 : 22
  return <Animated.View style={[pin, { width: 120 }, s]}><T center allowFontScaling={false} color={p.big ? '#FBE08A' : '#FFFFFF'} style={{ fontSize: size, lineHeight: size * 1.2, fontWeight: '900', textShadowColor: INK.black, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 }}>{p.text}</T></Animated.View>
}
export const Popups = memo(function Popups({ list, k }: { list: Popup[]; k: number }) { return <>{list.map(p => <Points key={p.n} p={p} k={k} />)}</> })
