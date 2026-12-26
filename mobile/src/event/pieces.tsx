import { Image } from 'expo-image'
import { router, useIsFocused } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import Animated, {
  Easing, ReduceMotion, cancelAnimation, interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withTiming, type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { Press, T, blackletter, haptic } from '@/ui'
import { useSeason, type Courtier } from './season'
import { play } from './sound'

export const ART = {
  royal: require('@/assets/event/doom-royal.png'),
  battle: require('@/assets/event/doom-battle.png'),
  roar: require('@/assets/event/doom-roar.png'),
  cracked: require('@/assets/event/doom-cracked.png'),
  ball: require('@/assets/event/ball.png'),
  mask: require('@/assets/event/mask-icon.png'),
  throne: require('@/assets/event/throne.png'),
  cape: require('@/assets/event/cape.png'),
  curtain: require('@/assets/event/curtain.png'),
}
const BASE = require('@/assets/event/doom-base.png')
const MASKS = [
  require('@/assets/event/mask-0.png'), require('@/assets/event/mask-1.png'), require('@/assets/event/mask-2.png'),
  require('@/assets/event/mask-3.png'), require('@/assets/event/mask-4.png'), require('@/assets/event/mask-5.png'),
]
export const INK = { ivory: '#FBF6E4', dark: '#0E1C15', black: '#050C09', gold: '#DDAF45', cloth: '#1B5637' }

// ─── Plates: stepped pixel corners and a lit top edge ────────────────────────

const METAL = {
  steel: { hi: '#F3F6F1', mid: '#CBD3CD', lo: '#98A5A0' },
  iron: { hi: '#55645F', mid: '#2B3632', lo: '#1B2320' },
  cloth: { hi: '#4C9A66', mid: '#1B5637', lo: '#103A26' },
  gold: { hi: '#FBE08A', mid: '#DDAF45', lo: '#A67522' },
}
export type Metal = keyof typeof METAL
const S = 3

export function Plate({ metal = 'iron', style, children }: { metal?: Metal; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const m = METAL[metal]
  const slab = (x: number, y: number, color: string) => <View pointerEvents="none" style={{ position: 'absolute', left: x, right: x, top: y, bottom: y, backgroundColor: color }} />
  return (
    <View style={{ padding: S }}>
      {slab(2 * S, 0, INK.black)}{slab(S, S, INK.black)}{slab(0, 2 * S, INK.black)}
      {slab(2 * S, S, m.mid)}{slab(S, 2 * S, m.mid)}
      <View pointerEvents="none" style={{ position: 'absolute', left: 2 * S, right: 2 * S, top: S, height: S, backgroundColor: m.hi }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 2 * S, right: 2 * S, bottom: S, height: S * 1.7, backgroundColor: m.lo }} />
      <View style={style}>{children}</View>
    </View>
  )
}

export function GoldButton({ title, onPress, metal = 'gold', disabled, wide }: { title: string; onPress: () => void; metal?: Metal; disabled?: boolean; wide?: boolean }) {
  const dark = metal === 'gold' || metal === 'steel'
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={title} style={wide && { alignSelf: 'stretch' }}>
      <Plate metal={metal} style={{ minHeight: 46, paddingHorizontal: 18, paddingTop: 2, paddingBottom: 5, alignItems: 'center', justifyContent: 'center' }}>
        <T v="headline" center color={dark ? INK.dark : INK.ivory} style={{ fontWeight: '700' }}>{title}</T>
      </Plate>
    </Press>
  )
}

/** How a round went: up to three masks. */
export function Masks({ won, size = 26 }: { won: number; size?: number }) {
  return (
    <View accessible accessibilityLabel={`${won} of 3 masks`} style={{ flexDirection: 'row', gap: size * 0.18 }}>
      {[0, 1, 2].map(i => <Image key={i} source={ART.mask} style={{ width: size * 1.2, height: size, opacity: i < won ? 1 : 0.22 }} contentFit="contain" />)}
    </View>
  )
}

// ─── Doomosaur with a working visor ──────────────────────────────────────────

function Cel({ i, f, source, size }: { i: number; f: SharedValue<number>; source: number; size: number }) {
  const on = useAnimatedStyle(() => ({ opacity: Math.round(f.get()) === i ? 1 : 0 }))
  return <Animated.View style={[{ position: 'absolute', inset: 0 }, on]}><Image source={source} style={{ width: size, height: size }} accessible={false} /></Animated.View>
}

export function Visor({ size, down, quiet, onReady, onLand, style }: { size: number; down: boolean; quiet?: boolean; onReady?: () => void; onLand?: () => void; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion()
  const f = useSharedValue(down ? 5 : 0)
  const jolt = useSharedValue(0)
  // The mask waits for him, or it hangs in the air on its own while he loads.
  const [here, setHere] = useState(false)
  useEffect(() => {
    const to = down ? 5 : 0
    f.set(reduce ? to : withTiming(to, { duration: down ? 260 : 330, easing: down ? Easing.in(Easing.quad) : Easing.out(Easing.quad) }))
  }, [down, f, reduce])
  function land() {
    if (!quiet) { play('clang'); haptic.warn() }
    onLand?.()
  }
  useAnimatedReaction(() => f.get() >= 4, (hit, was) => {
    if (!hit || was !== false) return
    jolt.set(withSequence(withTiming(1, { duration: 45 }), withTiming(-0.6, { duration: 60 }), withTiming(0, { duration: 90 })))
    runOnJS(land)()
  })
  const shake = useAnimatedStyle(() => ({ transform: [{ translateY: jolt.get() * size * 0.025 }, { translateX: jolt.get() * size * -0.012 }] }))
  return (
    <Animated.View style={[{ width: size, height: size, opacity: here ? 1 : 0 }, shake, style]}>
      <Image source={BASE} style={{ width: size, height: size }} onLoadEnd={() => { setHere(true); onReady?.() }} accessible={false} />
      {MASKS.map((m, i) => <Cel key={i} i={i} f={f} source={m} size={size} />)}
    </Animated.View>
  )
}

// ─── Today ───────────────────────────────────────────────────────────────────

/** The cape over Today: it hangs, breathes, and stretches as the page is pulled. */
export function CapeHeader({ name, date, line, scroll, masked, onMask, right }: {
  name?: string; date: string; line: string; scroll: SharedValue<number>; masked: boolean; onMask: () => void; right?: ReactNode
}) {
  const insets = useSafeAreaInsets()
  const reduce = useReducedMotion()
  const focused = useIsFocused()
  const sway = useSharedValue(0)
  useEffect(() => {
    // Hangs still while another screen covers it, so it never takes frames from the battle.
    if (reduce || !focused) return
    sway.set(withRepeat(withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true))
    return () => cancelAnimation(sway)
  }, [reduce, focused, sway])
  const h = insets.top + 216
  const cloth = useAnimatedStyle(() => ({
    transformOrigin: 'top',
    transform: [{ scaleY: 1 + sway.get() * 0.018 + interpolate(scroll.get(), [-120, 0, 200], [0.35, 0, -0.12], 'clamp') }, { skewX: `${(sway.get() - 0.5) * 0.7}deg` }],
  }))
  return (
    <View style={{ height: h, marginHorizontal: -20, marginTop: -(insets.top + 12), marginBottom: -18 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -8, right: -8, top: 0, height: h + 34 }, cloth]}>
        <Image source={ART.cape} style={{ width: '100%', height: '100%' }} contentFit="fill" accessible={false} />
      </Animated.View>
      <View style={{ position: 'absolute', left: 20, top: insets.top + 22, right: 176, gap: 10 }}>
        <T accessibilityRole="header" color={INK.ivory} numberOfLines={3} maxFontSizeMultiplier={1.1} style={blackletter(name && name.length > 8 ? 42 : 52)}>{name ? `Kneel,\n${name}` : 'Kneel'}</T>
        <T v="footnote" color="#E4EEDD">{date}{'\n'}{line}</T>
      </View>
      <Pressable onPress={onMask} accessibilityRole="button" accessibilityLabel={masked ? 'Doomosaur, masked. Tap to lift his mask.' : 'Doomosaur. Tap to drop his mask.'}
        style={{ position: 'absolute', right: 0, bottom: -4 }}>
        <Visor size={188} down={masked} />
      </Pressable>
      <View style={{ position: 'absolute', right: 14, top: insets.top + 6 }}>{right}</View>
    </View>
  )
}

/** The way into the game from Today. Also greets students who kept the normal look. */
export function SmashCard() {
  const { doom, c } = useTheme()
  const inside = (
    <>
      <Image source={ART.ball} style={{ width: 56, height: 56 }} accessible={false} />
      <View style={{ flex: 1, gap: 2 }}>
        {doom ? <T color={INK.ivory} style={blackletter(27)}>Smash{'\n'}your sched</T> : <T v="headline">Smash your sched</T>}
        <T v="footnote" color={doom ? '#DCE9DB' : c.ink2}>Your week is the fortress.</T>
      </View>
    </>
  )
  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 }
  const go = () => router.push('/smash')
  return doom ? (
    <Press onPress={go} scale={0.98} accessibilityLabel="Smash your sched. Your week is the fortress. Attack">
      <Plate metal="cloth" style={[row, { padding: 12, paddingBottom: 15 }]}>
        {inside}
        <View pointerEvents="none"><Plate metal="gold" style={{ paddingHorizontal: 14, paddingTop: 11, paddingBottom: 14 }}><T v="subhead" color={INK.dark} style={{ fontWeight: '800' }}>Attack</T></Plate></View>
      </Plate>
    </Press>
  ) : (
    <Press onPress={go} scale={0.98} accessibilityLabel="Smash your sched. Your week is the fortress."
      style={[row, { padding: 14, borderRadius: 22, backgroundColor: c.greenSoft }]}>{inside}</Press>
  )
}

// ─── The throne ──────────────────────────────────────────────────────────────

export function ThroneCard({ compact }: { compact?: boolean }) {
  const { throne, online } = useSeason()
  const king: Courtier | undefined = throne[0]
  const others = throne.slice(1, compact ? 3 : 8)
  const name = (x: Courtier) => (x.me ? 'You' : x.name)
  return (
    <Plate metal="iron" style={{ padding: 16, paddingBottom: 19, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 84, height: 106 }}>
          <Image source={ART.throne} style={{ width: 84, height: 106 }} contentFit="contain" accessible={false} />
          {king && <Image source={ART.roar} style={{ position: 'absolute', width: 72, height: 72, left: 6, bottom: 15 }} accessible={false} />}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T color={INK.ivory} style={blackletter(29)}>{king ? (king.me ? 'You rule' : `${king.name} rules`) : 'The throne is empty'}</T>
          <T v="footnote" color="#C3CEC7">
            {!online ? 'Reconnect to see who rules your Circle.'
              : king ? `${king.score.toLocaleString('en-US')} points today. ${king.me ? 'Defend it until midnight.' : 'Beat it to take the throne.'}`
              : 'Best siege in your Circle today takes it.'}
          </T>
        </View>
      </View>
      {others.map((x, i) => (
        <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, borderTopWidth: 1, borderColor: 'rgba(243,239,223,0.12)' }}>
          <T v="subhead" color="#C3CEC7" style={{ width: 20, fontVariant: ['tabular-nums'] }}>{i + 2}</T>
          <T v="headline" color="#F3EFDF" numberOfLines={1} style={{ flex: 1 }}>{name(x)}</T>
          <T v="subhead" color="#F3EFDF" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{x.score.toLocaleString('en-US')}</T>
        </View>
      ))}
      {!compact && online && throne.every(x => x.me) && (
        <GoldButton metal="cloth" title="Invite a friend to rule" onPress={() => router.push('/circles')} />
      )}
    </Plate>
  )
}

/** Used by both story scenes. */
export const slam = (delay: number) => withDelay(delay, withSequence(withTiming(1.12, { duration: 150, easing: Easing.out(Easing.quad) }), withTiming(1, { duration: 120 })))
