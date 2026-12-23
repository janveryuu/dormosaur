import { Image } from 'expo-image'
import { memo, useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated'

const GLOBES = [
  { map: require('@/assets/event/globe-doom.png'), shade: require('@/assets/event/globe-doom-shade.png'), d: 44, spin: 34000, from: [0.38, -1.46], to: [0.46, -1.6], away: [0.34, -1.72] },
  { map: require('@/assets/event/globe-ember.png'), shade: require('@/assets/event/globe-ember-shade.png'), d: 50, spin: 46000, from: [0.17, -1.22], to: [0.31, -1.41], away: [-0.3, -1.4] },
  { map: require('@/assets/event/globe-earth.png'), shade: require('@/assets/event/globe-earth-shade.png'), d: 64, spin: 60000, from: [0.79, -1.17], to: [0.61, -1.36], away: [0.8, -1.2] },
] as const
/** Art pixels across the screen: a little finer than the castle, because they are far away. */
const ART = 187

function Globe({ g, w, tall, near, bang, spin }: { g: (typeof GLOBES)[number]; w: number; tall: number; near: SharedValue<number>; bang: SharedValue<number>; spin: boolean }) {
  const u = w / ART, d = g.d * u, pad = 8 * u
  const turn = useSharedValue(0)
  useEffect(() => { if (spin) turn.set(withRepeat(withTiming(1, { duration: g.spin, easing: Easing.linear }), -1)) }, [g.spin, spin, turn])
  const place = useAnimatedStyle(() => {
    // 0 to 3 is the approach; past that the worlds press together, and below zero they part.
    const n = near.get(), t = n < 0 ? -n : n / 3, a = n < 0 ? g.away : g.to
    // Nothing is left once they have collided.
    return { opacity: bang.get() > 0.06 ? 0 : 1, transform: [{ translateX: (g.from[0] + (a[0] - g.from[0]) * t) * w - d / 2 }, { translateY: (g.from[1] + (a[1] - g.from[1]) * t) * w * tall - d / 2 }, { scale: 1 + Math.max(0, t) * (n < 0 ? -0.15 : 0.12) }] }
  })
  const roll = useAnimatedStyle(() => ({ transform: [{ translateX: -turn.get() * d * 2 }] }))
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: d, height: d }, place]}>
      <View style={{ width: d, height: d, borderRadius: d / 2, overflow: 'hidden' }}>
        <Animated.View style={roll}><Image source={g.map} allowDownscaling={false} style={{ width: d * 3, height: d }} contentFit="fill" accessible={false} /></Animated.View>
      </View>
      <Image source={g.shade} style={{ position: 'absolute', left: -pad, top: -pad, width: d + pad * 2, height: d + pad * 2 }} contentFit="fill" accessible={false} />
    </Animated.View>
  )
}

const MOTES = [[0.08, 0.1, 5], [0.22, 0.55, 4], [0.33, 0.3, 6], [0.5, 0.8, 4], [0.61, 0.05, 5], [0.74, 0.45, 4], [0.86, 0.7, 6], [0.94, 0.25, 4]]
function Mote({ x, phase, size, w, h, clock }: { x: number; phase: number; size: number; w: number; h: number; clock: SharedValue<number> }) {
  const s = useAnimatedStyle(() => { const t = (clock.get() + phase) % 1; return { opacity: t < 0.15 ? t / 0.15 : (1 - t) * 0.9, transform: [{ translateX: x * w + Math.sin(t * 9 + phase * 6) * 14 }, { translateY: h * (1 - t * 0.75) }] } })
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, backgroundColor: '#A9FF5E' }, s]} />
}

/** Castle Doom under three Earths. `near` counts shots: each one brings the worlds closer and reddens the sky. */
export const Stage = memo(function Stage({ floor, near, ending }: { floor: number; near: number; ending: 'won' | 'lost' | null }) {
  const reduce = useReducedMotion()
  const [box, setBox] = useState({ w: 0, h: 0 })
  const { w } = box, ground = box.h - floor
  const n = useSharedValue(0), clock = useSharedValue(0), pulse = useSharedValue(0.7), bang = useSharedValue(0), rift = useSharedValue(0)
  useEffect(() => {
    if (ending === 'won') { n.set(withTiming(-1, { duration: 1500, easing: Easing.out(Easing.cubic) })); return }
    if (ending === 'lost') {
      n.set(withTiming(3.7, { duration: 700, easing: Easing.in(Easing.cubic) }))
      bang.set(withDelay(640, withTiming(1, { duration: reduce ? 300 : 1500, easing: Easing.linear })))
      return
    }
    n.set(withTiming(near * 0.95, { duration: reduce ? 0 : 1600, easing: Easing.inOut(Easing.cubic) }))
  }, [bang, ending, n, near, reduce])
  useEffect(() => {
    if (reduce) return
    clock.set(withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1))
    rift.set(withRepeat(withTiming(10, { duration: 900, easing: Easing.linear }), -1))
    pulse.set(withRepeat(withSequence(withTiming(1, { duration: 1300 }), withTiming(0.6, { duration: 1700 })), -1))
  }, [clock, pulse, reduce, rift])
  const red = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, n.get() / 3)) }))
  const glow = useAnimatedStyle(() => ({ opacity: pulse.get() }))
  // Short, wide screens let the castle sink behind the rampart so its spire always shows.
  const sink = Math.max(0, Math.min(w * 0.5, w * 1.36 + 70 - ground)), top = ground - w * 1.4 + sink
  const tall = Math.min(1, ground / (w * 1.72 || 1))
  const hole = w * 0.62
  const vortex = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(0.85, n.get() / 3 - 0.1)) }))
  const spinVortex = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.floor(rift.get() % 10) * hole }, { translateY: -4 * hole }] }))
  const boom = useAnimatedStyle(() => { const t = bang.get(); return { opacity: t > 0 && t < 1 ? 1 : 0 } })
  const boomFrame = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.min(9, 4 + Math.floor(bang.get() * 6)) * w * 1.15 }, { translateY: -5 * w * 1.15 }] }))
  const white = useAnimatedStyle(() => { const t = bang.get(); return { opacity: t > 0 && !reduce ? Math.max(0, 0.9 - t * 3) : 0 } })
  const fx = (size: number) => <Image source={require('@/assets/event/fx.png')} allowDownscaling={false} style={{ width: size * 10, height: size * 6 }} contentFit="fill" accessible={false} />
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: '#071614', overflow: 'hidden' }} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {w > 0 && (
        <>
          <Image source={require('@/assets/event/sky.png')} style={{ position: 'absolute', left: 0, right: 0, bottom: floor - w * 0.35, height: Math.max(w * 2, ground + w * 0.35) }} contentFit="cover" contentPosition="bottom" accessible={false} />
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: floor - w * 0.35, height: Math.max(w * 2, ground + w * 0.35) }, red]}><Image source={require('@/assets/event/sky-red.png')} style={{ width: '100%', height: '100%' }} contentFit="cover" contentPosition="bottom" accessible={false} /></Animated.View>
          <View style={{ position: 'absolute', left: 0, top: ground, width: 0, height: 0 }}>
            <Animated.View style={[{ position: 'absolute', left: 0.47 * w - hole / 2, top: -1.45 * w * tall - hole / 2, width: hole, height: hole, overflow: 'hidden' }, vortex]}><Animated.View style={spinVortex}>{fx(hole)}</Animated.View></Animated.View>
            {GLOBES.map((g, i) => <Globe key={i} g={g} w={w} tall={tall} near={n} bang={bang} spin={!reduce} />)}
            <Animated.View style={[{ position: 'absolute', left: 0.47 * w - w * 0.575, top: -1.45 * w * tall - w * 0.575, width: w * 1.15, height: w * 1.15, overflow: 'hidden' }, boom]}><Animated.View style={boomFrame}>{fx(w * 1.15)}</Animated.View></Animated.View>
          </View>
          <Image source={require('@/assets/event/castle.png')} style={{ position: 'absolute', left: 0, top, width: w, height: w * 1.4 }} contentFit="fill" accessible={false} />
          <Animated.View style={[{ position: 'absolute', left: 0, top, width: w, height: w * 1.4 }, glow]}><Image source={require('@/assets/event/castle-glow.png')} style={{ width: '100%', height: '100%' }} contentFit="fill" accessible={false} /></Animated.View>
          {!reduce && MOTES.map(([x, phase, size], i) => <Mote key={i} x={x} phase={phase} size={size} w={w} h={ground} clock={clock} />)}
          <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: '#FFF3D6' }, white]} />
        </>
      )}
    </View>
  )
})

export function Rampart({ floor }: { floor: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: floor + 3, backgroundColor: '#2B3A35' }}>
      <Image source={require('@/assets/event/ground.png')} style={{ width: '100%', height: '100%' }} contentFit="cover" contentPosition="top" accessible={false} />
    </View>
  )
}
