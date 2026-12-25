import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router, useIsFocused } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { Platform, Pressable, View, useWindowDimensions } from 'react-native'
import Animated, {
  Easing, ReduceMotion, cancelAnimation, interpolate, runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { ART } from '@/event/pieces'
import { useSeason } from '@/event/season'
import { greeting } from '@/lib/time'
import { Avatar } from './avatar'
import { Press, T, haptic } from './index'

/** The campus at the top of Today, in the light of the student's own clock. Pixel art, like Dormo in the app; 3D stays on the website. */
type Light = 'morning' | 'noon' | 'sunset' | 'night'
const SCENES: Record<Light, { land: number; sky: [string, string, string]; dim: [string, string, string]; ink: string; soft: string; at: [number, number] }> = {
  morning: { land: require('@/assets/home/campus-morning.png'), sky: ['#9AD5F2', '#C6E8F1', '#E4F3EA'], dim: ['#1B4F6B', '#2F6F80', '#5B8C80'], ink: '#0C2B1D', soft: '#1F4735', at: [0.8, 106] },
  noon: { land: require('@/assets/home/campus-noon.png'), sky: ['#83CBF3', '#BFE6F4', '#FBF3D2'], dim: ['#154C70', '#266580', '#648879'], ink: '#0C2B1D', soft: '#1F4735', at: [0.82, 92] },
  sunset: { land: require('@/assets/home/campus-sunset.png'), sky: ['#F49A88', '#FBBE9E', '#FFDDC2'], dim: ['#6B2F3F', '#9A4D48', '#B9705A'], ink: '#3B1218', soft: '#5C2A2A', at: [0.8, 140] },
  night: { land: require('@/assets/home/campus-night.png'), sky: ['#081A30', '#122E4D', '#22456A'], dim: ['#050F1D', '#0C2239', '#193653'], ink: '#FFFFFF', soft: '#D5E3F1', at: [0.82, 100] },
}
const lightAt = (now: Date): Light => {
  const h = now.getHours() + now.getMinutes() / 60
  return h < 5.25 || h >= 18.5 ? 'night' : h < 10.5 ? 'morning' : h < 16.5 ? 'noon' : 'sunset'
}
const STARS = [[0.6, 14, 0.9], [0.68, 40, 0.8], [0.73, 8, 1.2], [0.79, 30, 0.9], [0.95, 88, 1.2], [0.97, 6, 0.8], [0.66, 78, 1.1], [0.92, 134, 0.8], [0.7, 122, 1], [0.6, 148, 0.8], [0.52, 6, 0.8]]

/** Share of the campus picture cropped off the left, so the clock tower stands under the greeting. */
const CROP = 0.29
/** One art pixel. Dormo, the campus, the clouds and the sun all share it, so they sit in one world. */
const CELL = 1.56
const DORMO_W = (592 / 6) * CELL
const DORMO_H = (468 / 6) * CELL
/** How far his paws hang over the edge of the card. */
const PAW_W = 23 * CELL
const PAW_H = 15 * CELL
const GRIP = 6 * CELL
/** How far the campus runs on behind the card before it melts into the page. */
const UNDER = 77

type Props = { name?: string; now: Date; line: string; scroll: SharedValue<number>; hiding: boolean }

export function HomeBanner({ name, now, line, scroll, hiding }: Props) {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const window = useWindowDimensions()
  const width = Platform.OS === 'web' ? Math.min(window.width, 540) : window.width
  const reduce = useReducedMotion()
  const focused = useIsFocused()
  const light = lightAt(now)
  const scene = SCENES[light]
  const night = light === 'night'
  // Dark mode keeps the time of day but turns the lights down, so the page under it never glares.
  const sky = dark ? scene.dim : scene.sky
  const ink = dark ? '#FFFFFF' : scene.ink
  const soft = dark ? '#E6F0EA' : scene.soft

  const drift = useSharedValue(0)
  useEffect(() => {
    // Clouds stop while another screen covers them.
    if (reduce || !focused) return
    drift.set(withRepeat(withTiming(1, { duration: 26000, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true))
    return () => cancelAnimation(drift)
  }, [reduce, focused, drift])
  const far = useAnimatedStyle(() => ({ transform: [{ translateY: reduce ? 0 : interpolate(scroll.get(), [0, 320], [0, 110], 'clamp') }] }))
  const near = useAnimatedStyle(() => ({ transform: [{ translateY: reduce ? 0 : interpolate(scroll.get(), [0, 320], [0, 46], 'clamp') }] }))
  const cloudA = useAnimatedStyle(() => ({ transform: [{ translateX: -16 + drift.get() * 44 }] }))
  const cloudB = useAnimatedStyle(() => ({ transform: [{ translateX: 14 - drift.get() * 34 }] }))

  const landW = Math.max(360 * CELL, width / (1 - CROP))
  const orb = (night ? 64 : 72) * CELL
  return (
    <View style={{ marginHorizontal: -20, minHeight: insets.top + 254 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -600, bottom: -UNDER, overflow: 'hidden', backgroundColor: sky[0] }}>
        <LinearGradient colors={sky} locations={[0, 0.42, 0.78]} style={{ position: 'absolute', left: 0, right: 0, top: 600, bottom: 0 }} />
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 600 + insets.top, height: 200 }, far]}>
          {night && (
            STARS.map(([x, y, r]) => <View key={`${x}-${y}`} style={{ position: 'absolute', left: x * width, top: y, width: r * CELL * 1.3, height: r * CELL * 1.3, backgroundColor: '#FFFFFF', opacity: 0.45 + r * 0.35 }} />)
          )}
          <Image source={night ? require('@/assets/home/moon.png') : require('@/assets/home/sun.png')} style={{ position: 'absolute', width: orb, height: orb, left: scene.at[0] * width - orb / 2, top: scene.at[1] - orb / 2, opacity: dark && !night ? 0.8 : 1 }} accessible={false} />
          {!night && (
            <>
              <Animated.View style={[{ position: 'absolute', left: width * 0.6, top: 98 }, cloudA]}><Image source={require('@/assets/home/cloud-a.png')} style={{ width: 76 * CELL, height: 29 * CELL, opacity: dark ? 0.4 : light === 'sunset' ? 0.7 : 0.95 }} accessible={false} /></Animated.View>
              <Animated.View style={[{ position: 'absolute', left: width * 0.56, top: 6 }, cloudB]}><Image source={require('@/assets/home/cloud-b.png')} style={{ width: 46 * CELL, height: 19 * CELL, opacity: dark ? 0.3 : 0.7 }} accessible={false} /></Animated.View>
            </>
          )}
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: -CROP * landW, bottom: 0, width: landW, height: landW * 0.4 }, near]}>
          <Image source={scene.land} style={{ width: '100%', height: '100%' }} contentFit="fill" transition={400} accessible={false} />
          {dark && <Image source={scene.land} tintColor={night ? '#040C16' : '#062019'} style={{ position: 'absolute', width: '100%', height: '100%', opacity: night ? 0.22 : 0.5 }} contentFit="fill" accessible={false} />}
        </Animated.View>
        <LinearGradient colors={[c.grouped + '00', c.grouped + 'B0', c.grouped]} locations={[0, 0.6, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: UNDER + 14 }} />
      </View>

      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 122, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="subhead" color={soft} style={{ fontWeight: '600' }}>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
          <T v="largeTitle" color={ink} accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.2} style={{ marginTop: 2 }}>{greeting(now)}{name ? `,\n${name}` : ''}</T>
          <T v="subhead" color={soft} style={{ marginTop: 4, fontWeight: '600' }}>{line}</T>
        </View>
        <Press onPress={() => router.navigate('/settings')} accessibilityLabel="Your profile and settings" scale={0.9} hitSlop={4}
          style={{ width: 46, height: 46, borderRadius: 23, padding: 2, backgroundColor: dark || night ? 'rgba(255,255,255,0.3)' : '#FFFFFF' }}>
          <View style={{ borderRadius: 21, backgroundColor: c.card }}><Avatar size={42} /></View>
        </Press>
      </View>

      <Dormo hiding={hiding} />
    </View>
  )
}

/** Dormo behind the card: he pops up when Today opens, and ducks when tapped or while the page refreshes. */
function Dormo({ hiding }: { hiding: boolean }) {
  const { saved } = useSeason()
  const reduce = useReducedMotion()
  const costume = saved.farewell && saved.costume
  const down = useSharedValue(reduce ? 0 : 1)
  const breathe = useSharedValue(0)
  const focused = useIsFocused()
  useEffect(() => {
    if (reduce) { down.set(0); return }
    down.set(hiding ? withTiming(1, { duration: 190, easing: Easing.in(Easing.quad) }) : withDelay(260, withSpring(0, { damping: 13, stiffness: 190 })))
  }, [hiding, down, reduce])
  useEffect(() => {
    if (reduce || !focused) return
    breathe.set(withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true))
    return () => cancelAnimation(breathe)
  }, [reduce, focused, breathe])
  // Blinks now and then, and squeezes his eyes shut whenever he ducks.
  const blink = useSharedValue(0)
  useEffect(() => {
    if (reduce || !focused) return
    blink.set(withRepeat(withSequence(withDelay(3600, withTiming(1, { duration: 1 })), withDelay(150, withTiming(0, { duration: 1 }))), -1))
    return () => cancelAnimation(blink)
  }, [reduce, focused, blink])
  // The bounce past the top becomes a stretch from the card's edge, so he never lifts off it.
  const body = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [{ translateY: Math.max(0, down.get()) * (DORMO_H + 4) }, { scaleY: 1 + Math.max(0, -down.get()) * 0.5 - breathe.get() * 0.018 }],
  }))
  const shut = useAnimatedStyle(() => ({ opacity: blink.get() > 0.5 || down.get() > 0.12 ? 1 : 0 }))
  function duck() {
    haptic.tap()
    if (reduce || hiding) return
    down.set(withSequence(withTiming(1, { duration: 170, easing: Easing.in(Easing.quad) }), withDelay(420, withSpring(0, { damping: 11, stiffness: 210 }))))
  }
  return (
    <Animated.View style={[{ position: 'absolute', right: 20, bottom: -3 }, body]}>
      <Pressable onPress={duck} accessibilityRole="button" accessibilityLabel="Dormo, peeking over your next class. Tap to make him duck.">
        <Image source={costume ? ART.royal : require('@/assets/home/dormo-peek.png')} style={{ width: DORMO_W, height: DORMO_H }} contentFit={costume ? 'cover' : 'fill'} contentPosition="top" accessible={false} />
        {!costume && <Animated.View style={[{ position: 'absolute', inset: 0 }, shut]}><Image source={require('@/assets/home/dormo-peek-blink.png')} style={{ width: DORMO_W, height: DORMO_H }} contentFit="fill" accessible={false} /></Animated.View>}
      </Pressable>
    </Animated.View>
  )
}

/** His paws, drawn after the card so they hold its edge. */
export function DormoPaws() {
  const { saved } = useSeason()
  if (saved.farewell && saved.costume) return null
  return (
    <View pointerEvents="none" collapsable={false} style={{ position: 'absolute', right: 0, top: GRIP - PAW_H, width: DORMO_W, height: PAW_H }}>
      {[2, DORMO_W - PAW_W - 10].map(left => <Image key={left} source={require('@/assets/home/dormo-paw.png')} style={{ position: 'absolute', left, width: PAW_W, height: PAW_H }} accessible={false} />)}
    </View>
  )
}

/** Keeps the clock and battery readable: matched to the sky at the top, to the page once the banner has gone. */
export function HomeStatusBar({ scroll, now }: { scroll: SharedValue<number>; now: Date }) {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const focused = useIsFocused()
  const [past, setPast] = useState(false)
  const edge = 170
  useAnimatedReaction(() => scroll.get() > edge, (is, was) => { if (is !== was) runOnJS(setPast)(is) })
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [edge - 50, edge], [0, 1], 'clamp') }))
  return (
    <>
      {focused && <StatusBar style={dark || (!past && lightAt(now) === 'night') ? 'light' : 'dark'} />}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top, backgroundColor: c.grouped }, shade]} />
    </>
  )
}
