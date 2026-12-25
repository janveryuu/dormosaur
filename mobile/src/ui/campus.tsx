import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useIsFocused } from 'expo-router'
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
import { haptic } from './index'

/** The campus behind the tab headers, in the light of the student's own clock. Pixel art, like Dormo in the app; 3D stays on the website. */
type Light = 'morning' | 'noon' | 'sunset' | 'night'
export const SCENES: Record<Light, { land: number; sky: [string, string, string]; dim: [string, string, string]; ink: string; soft: string; at: [number, number] }> = {
  morning: { land: require('@/assets/home/campus-morning.png'), sky: ['#9AD5F2', '#C6E8F1', '#E4F3EA'], dim: ['#1B4F6B', '#2F6F80', '#5B8C80'], ink: '#0C2B1D', soft: '#1F4735', at: [0.83, 58] },
  noon: { land: require('@/assets/home/campus-noon.png'), sky: ['#83CBF3', '#BFE6F4', '#FBF3D2'], dim: ['#154C70', '#266580', '#648879'], ink: '#0C2B1D', soft: '#1F4735', at: [0.84, 46] },
  sunset: { land: require('@/assets/home/campus-sunset.png'), sky: ['#F49A88', '#FBBE9E', '#FFDDC2'], dim: ['#6B2F3F', '#9A4D48', '#B9705A'], ink: '#3B1218', soft: '#5C2A2A', at: [0.8, 112] },
  night: { land: require('@/assets/home/campus-night.png'), sky: ['#081A30', '#122E4D', '#22456A'], dim: ['#050F1D', '#0C2239', '#193653'], ink: '#FFFFFF', soft: '#D5E3F1', at: [0.83, 58] },
}
export const lightAt = (now: Date): Light => {
  const h = now.getHours() + now.getMinutes() / 60
  return h < 5.25 || h >= 18.5 ? 'night' : h < 10.5 ? 'morning' : h < 16.5 ? 'noon' : 'sunset'
}
const STARS = [[0.6, 14, 0.9], [0.68, 40, 0.8], [0.73, 8, 1.2], [0.79, 30, 0.9], [0.95, 88, 1.2], [0.97, 6, 0.8], [0.71, 92, 1.1], [0.92, 134, 0.8], [0.7, 122, 1], [0.6, 148, 0.8], [0.52, 6, 0.8]]

/** One art pixel. Dormo, the campus, the clouds and the sun all share it, so they sit in one world. */
export const CELL = 1.56
/** Shorter headers show the same world from a little further away. */
export const CELL_FAR = 1.17
/** How far the campus runs on behind the card before it melts into the page. */
export const UNDER = 77

/** The screen is a phone-width column on the web. */
export function useColumnWidth() {
  const { width } = useWindowDimensions()
  return Platform.OS === 'web' ? Math.min(width, 540) : width
}

/** Text colours that stay readable on the sky. Dark mode keeps the time of day but turns the lights down. */
export function useSkyInk(now: Date) {
  const { dark } = useTheme()
  const scene = SCENES[lightAt(now)]
  return dark ? { ink: '#FFFFFF', soft: '#E6F0EA' } : { ink: scene.ink, soft: scene.soft }
}

/** Fills the header it sits in. `far` is the compact view, where the page starts as a solid sheet instead of melting in. `card` is for a card inside a page, with no status bar above it. */
export function CampusScene({ now, scroll, far: compact = false, card = false }: { now: Date; scroll: SharedValue<number>; far?: boolean; card?: boolean }) {
  const { c, dark } = useTheme()
  const { top: bar } = useSafeAreaInsets()
  const insetTop = card ? 0 : bar
  const width = useColumnWidth()
  const reduce = useReducedMotion()
  const focused = useIsFocused()
  const light = lightAt(now)
  const scene = SCENES[light]
  const night = light === 'night'
  const sky = dark ? scene.dim : scene.sky
  const cell = compact ? CELL_FAR : CELL
  // Share of the picture cropped off the left. It keeps the clock tower clear of the title and of Dormo.
  const crop = compact ? 0 : 0.29
  const at = compact ? [0.6, light === 'sunset' ? 62 : 26] : scene.at
  const puffs = compact ? [[0.72, 58], [0.45, 2]] : [[0.62, 84], [0.56, 6]]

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

  const landW = Math.max(360 * cell, width / (1 - crop))
  const orb = (night ? 64 : 72) * cell
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -600, bottom: compact ? 0 : -UNDER, overflow: 'hidden', backgroundColor: sky[0] }}>
      <LinearGradient colors={sky} locations={[0, 0.42, 0.78]} style={{ position: 'absolute', left: 0, right: 0, top: 600, bottom: 0 }} />
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 600 + insetTop, height: 200 }, far]}>
        {night && (
          STARS.map(([x, y, r]) => <View key={`${x}-${y}`} style={{ position: 'absolute', left: x * width, top: y, width: r * cell * 1.3, height: r * cell * 1.3, backgroundColor: '#FFFFFF', opacity: 0.45 + r * 0.35 }} />)
        )}
        <Image source={night ? require('@/assets/home/moon.png') : require('@/assets/home/sun.png')} style={{ position: 'absolute', width: orb, height: orb, left: at[0] * width - orb / 2, top: at[1] - orb / 2, opacity: dark && !night ? 0.8 : 1 }} accessible={false} />
        {!night && (
          <>
            <Animated.View style={[{ position: 'absolute', left: width * puffs[0][0], top: puffs[0][1] }, cloudA]}><Image source={require('@/assets/home/cloud-a.png')} style={{ width: 76 * cell, height: 29 * cell, opacity: dark ? 0.4 : light === 'sunset' ? 0.7 : 0.95 }} accessible={false} /></Animated.View>
            <Animated.View style={[{ position: 'absolute', left: width * puffs[1][0], top: puffs[1][1] }, cloudB]}><Image source={require('@/assets/home/cloud-b.png')} style={{ width: 46 * cell, height: 19 * cell, opacity: dark ? 0.3 : 0.7 }} accessible={false} /></Animated.View>
          </>
        )}
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: -crop * landW, bottom: compact ? -40 : 0, width: landW, height: landW * 0.4 }, near]}>
        <Image source={scene.land} style={{ width: '100%', height: '100%' }} contentFit="fill" transition={400} accessible={false} />
        {dark && <Image source={scene.land} tintColor={night ? '#040C16' : '#062019'} style={{ position: 'absolute', width: '100%', height: '100%', opacity: night ? 0.22 : 0.5 }} contentFit="fill" accessible={false} />}
      </Animated.View>
      {compact && <LinearGradient colors={[sky[1], sky[1] + 'C8', sky[1] + '00']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, width: width * 0.5, top: card ? 600 : 600 + insetTop + 50, bottom: 0 }} />}
      {!compact && <LinearGradient colors={[c.grouped + '00', c.grouped + 'B0', c.grouped]} locations={[0, 0.6, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: UNDER + 14 }} />}
    </View>
  )
}

type PeekProps = { hiding: boolean; width: number; height: number; art: number; blinkArt?: number; label: string }

/** Dormo behind the page's edge: he pops up when the screen opens, and ducks when tapped or while it refreshes. */
export function PeekingDormo({ hiding, width, height, art, blinkArt, label }: PeekProps) {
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
    transform: [{ translateY: Math.max(0, down.get()) * (height + 4) }, { scaleY: 1 + Math.max(0, -down.get()) * 0.5 - breathe.get() * 0.018 }],
  }))
  const shut = useAnimatedStyle(() => ({ opacity: blink.get() > 0.5 || down.get() > 0.12 ? 1 : 0 }))
  function duck() {
    haptic.tap()
    if (reduce || hiding) return
    down.set(withSequence(withTiming(1, { duration: 170, easing: Easing.in(Easing.quad) }), withDelay(420, withSpring(0, { damping: 11, stiffness: 210 }))))
  }
  return (
    <Animated.View style={body}>
      <Pressable onPress={duck} accessibilityRole="button" accessibilityLabel={label}>
        <Image source={costume ? ART.royal : art} style={{ width, height }} contentFit={costume ? 'cover' : 'fill'} contentPosition="top" accessible={false} />
        {!costume && blinkArt && <Animated.View style={[{ position: 'absolute', inset: 0 }, shut]}><Image source={blinkArt} style={{ width, height }} contentFit="fill" accessible={false} /></Animated.View>}
      </Pressable>
    </Animated.View>
  )
}

/** Keeps the clock and battery readable: matched to the sky at the top, to the page once the banner has gone. */
export function CampusStatusBar({ scroll, now, edge = 170, color }: { scroll: SharedValue<number>; now: Date; edge?: number; color?: string }) {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const focused = useIsFocused()
  const [past, setPast] = useState(false)
  useAnimatedReaction(() => scroll.get() > edge, (is, was) => { if (is !== was) runOnJS(setPast)(is) })
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [edge - 50, edge], [0, 1], 'clamp') }))
  return (
    <>
      {focused && <StatusBar style={dark || (!past && lightAt(now) === 'night') ? 'light' : 'dark'} />}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top, backgroundColor: color ?? c.grouped }, shade]} />
    </>
  )
}
