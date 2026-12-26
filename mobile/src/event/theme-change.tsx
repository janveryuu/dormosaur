import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useState } from 'react'
import { BackHandler, View, useColorScheme } from 'react-native'
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { haptic } from '@/ui'
import { ART, Visor } from './pieces'
import { useSeason } from './season'
import { readySounds } from './sound'

type Side = 'event' | 'original'
let ask: ((to: Side) => void) | null = null

/** Switches the look behind a short scene: Doomosaur's cape on the way in, a sunrise on the way back. */
export const changeTheme = (to: Side) => ask?.(to)

/** Lives above every screen. The look changes while the whole screen is covered, so nothing flickers. */
export function ThemeChange() {
  const { takeover } = useSeason()
  const [to, setTo] = useState<Side | null>(null)
  useEffect(() => {
    ask = next => setTo(now => now ?? ((next === 'event') === takeover ? null : next))
    return () => { ask = null }
  }, [takeover])
  const done = useCallback(() => setTo(null), [])
  if (!to) return null
  return to === 'event' ? <CapeScene onDone={done} /> : <SunriseScene onDone={done} />
}

/** Runs cover, change, hold and leave. `p` is 0 off screen, 1 covering, 2 gone. The hold starts once `ready`. */
function useCover(to: Side, onDone: () => void, hold: number, leave: number, ready = true) {
  const { update } = useSeason()
  const reduce = useReducedMotion()
  const p = useSharedValue(0)
  const [covered, setCovered] = useState(false)
  const cover = useCallback(() => { update({ met: true, theme: to === 'event' }); setCovered(true) }, [to, update])
  useEffect(() => { p.set(withTiming(1, { duration: reduce ? 200 : 560, easing: Easing.out(Easing.cubic) }, ok => { if (ok) runOnJS(cover)() })) }, [cover, p, reduce])
  useEffect(() => {
    if (!covered || !ready) return
    haptic.success()
    p.set(withDelay(reduce ? 150 : hold, withTiming(2, { duration: reduce ? 200 : leave, easing: Easing.inOut(Easing.cubic) }, ok => { if (ok) runOnJS(onDone)() })))
  }, [covered, hold, leave, onDone, p, ready, reduce])
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [])
  return { p, covered, reduce }
}

const Cover = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View accessibilityViewIsModal accessibilityLabel={label} accessibilityLiveRegion="polite" style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 60 }}>{children}</View>
)

function CapeScene({ onDone }: { onDone: () => void }) {
  const { width, height } = useSafeAreaFrame()
  const [here, setHere] = useState(false)
  const { p, covered, reduce } = useCover('event', onDone, 900, 640, here)
  const [down, setDown] = useState(false)
  useEffect(() => {
    readySounds(['clang'])
    // Never keep anyone behind the cape because a picture is slow.
    const t = setTimeout(() => setHere(true), 2000)
    return () => clearTimeout(t)
  }, [])
  // He looks at you first, then the mask comes down.
  useEffect(() => {
    if (!covered || !here) return
    const t = setTimeout(() => setDown(true), 180)
    return () => clearTimeout(t)
  }, [covered, here])
  const tall = height * 1.12
  const size = Math.min(width * 0.8, height * 0.42, 360)
  const cloth = useAnimatedStyle(() => reduce ? { opacity: 1 - Math.abs(p.get() - 1) } : { transform: [{ translateY: -Math.abs(p.get() - 1) * tall }] })
  const face = useAnimatedStyle(() => ({ opacity: interpolate(p.get(), [0.7, 1, 1.3], [0, 1, 0], 'clamp'), transform: [{ scale: interpolate(p.get(), [0.7, 1, 1.3], [0.9, 1, 0.96], 'clamp') }] }))
  return (
    <Cover label="Changing to the Doomosaur theme">
      <StatusBar style="light" />
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: tall }, cloth]}>
        <Image source={ART.curtain} style={{ width: '100%', height: '100%' }} contentFit="fill" accessible={false} />
      </Animated.View>
      <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, face]}><Visor size={size} down={down} onReady={() => setHere(true)} /></Animated.View>
    </Cover>
  )
}

function SunriseScene({ onDone }: { onDone: () => void }) {
  const { height } = useSafeAreaFrame()
  const { pref } = useTheme()
  const system = useColorScheme()
  const night = pref === 'system' ? system === 'dark' : pref === 'dark'
  const { p, reduce } = useCover('original', onDone, 620, 620)
  // The light climbs from the ground, the sun a little behind it, and then the sky clears to show the app.
  const sky = useAnimatedStyle(() => ({ opacity: p.get() > 1 ? 2 - p.get() : reduce ? p.get() : 1, transform: [{ translateY: reduce ? 0 : Math.max(0, 1 - p.get()) * height * 1.25 }] }))
  const orb = useAnimatedStyle(() => ({ transform: [{ translateY: reduce ? 0 : interpolate(p.get(), [0.35, 1, 2], [height * 0.42, 0, -height * 0.16], 'clamp') }] }))
  return (
    <Cover label="Changing back to the original theme">
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: -height * 0.25, height: height * 1.25 }, sky]}>
        <LinearGradient colors={night ? ['rgba(5,15,29,0)', '#050F1D', '#0C2239', '#193653'] : ['rgba(154,213,242,0)', '#9AD5F2', '#CDEBEF', '#FBF3D2']} locations={[0, 0.2, 0.6, 1]} style={{ position: 'absolute', inset: 0 }} />
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: height * 0.25, height, alignItems: 'center', justifyContent: 'center' }, orb]}>
          <Image source={night ? require('@/assets/home/moon.png') : require('@/assets/home/sun.png')} style={{ width: 150, height: 150 }} contentFit="contain" accessible={false} />
        </Animated.View>
      </Animated.View>
    </Cover>
  )
}
