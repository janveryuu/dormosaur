import { Image } from 'expo-image'
import { usePathname } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { BackHandler, View, useWindowDimensions } from 'react-native'
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'
import { useApp } from '@/state/app'
import { Press, T, blackletter, haptic } from '@/ui'
import { ART, GoldButton, INK, Visor, slam } from './pieces'
import { useSeason } from './season'
import { play, readySounds } from './sound'

/** A curtain of Doomosaur's cape. Falls over the app, plays its scene, and lifts to reveal what changed. */
function Curtain({ children, onGone, lifting }: { children: React.ReactNode; onGone: () => void; lifting: boolean }) {
  const { height } = useWindowDimensions()
  const reduce = useReducedMotion()
  const tall = height * 1.12
  const y = useSharedValue(0)
  const inner = useSharedValue(0)
  useEffect(() => {
    if (lifting) {
      inner.set(withTiming(0, { duration: 160 }))
      y.set(withDelay(reduce ? 0 : 120, withTiming(0, { duration: reduce ? 200 : 620, easing: Easing.in(Easing.cubic) }, ok => { if (ok) runOnJS(onGone)() })))
    } else {
      y.set(withTiming(1, { duration: reduce ? 200 : 520, easing: Easing.out(Easing.cubic) }))
      inner.set(withDelay(reduce ? 0 : 380, withTiming(1, { duration: 200 })))
    }
  }, [inner, lifting, onGone, reduce, y])
  const cloth = useAnimatedStyle(() => reduce ? { opacity: y.get() } : { transform: [{ translateY: (y.get() - 1) * tall }] })
  const show = useAnimatedStyle(() => ({ opacity: inner.get() }))
  // The scene owns the screen: Android's back button must not navigate the hidden app underneath.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [])
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 50 }}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: tall }, cloth]}>
        <Image source={ART.curtain} style={{ width: '100%', height: '100%' }} contentFit="fill" accessible={false} />
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, show]}>{children}</Animated.View>
    </View>
  )
}

function Lines({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ paddingHorizontal: 28, paddingBottom: insets.bottom + 28, gap: 14 }}>
      <T center accessibilityRole="header" color={INK.ivory} maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={blackletter(title.length > 10 ? 50 : 66)}>{title}</T>
      <T center color="#E4EEDD">{body}</T>
      <View style={{ gap: 10, marginTop: 10 }}>{children}</View>
    </View>
  )
}

const Quiet = ({ title, onPress }: { title: string; onPress: () => void }) => (
  <Press onPress={onPress} accessibilityLabel={title} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
    <T v="headline" color="#E4EEDD">{title}</T>
  </Press>
)

function Takeover({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions()
  const { update } = useSeason()
  const [down, setDown] = useState(false)
  const [lifting, setLifting] = useState(false)
  const size = Math.min(width * 0.92, height * 0.46, 420)
  const pop = useSharedValue(0)
  useEffect(() => {
    readySounds(['clang'])
    const t = setTimeout(() => setDown(true), 1250)
    return () => clearTimeout(t)
  }, [])
  const text = useAnimatedStyle(() => ({ opacity: Math.min(1, pop.get()), transform: [{ scale: Math.max(0.01, pop.get()) }] }))
  function choose(theme: boolean) {
    if (lifting) return
    // Saved before the curtain lifts, so the app underneath has already changed.
    update({ met: true, theme })
    if (theme) haptic.success()
    setLifting(true)
  }
  return (
    <Curtain lifting={lifting} onGone={onDone}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Visor size={size} down={down} onLand={() => pop.set(slam(120))} />
      </View>
      <Animated.View style={text}>
        <Lines title="Doomosaur" body={'Dormo found a mask.\nNow he thinks he rules your school.'}>
          <GoldButton wide title="Kneel" onPress={() => choose(true)} />
          <Quiet title="Keep my normal look" onPress={() => choose(false)} />
        </Lines>
      </Animated.View>
    </Curtain>
  )
}

function Farewell({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions()
  const { update } = useSeason()
  const { demo } = useApp()
  const [beat, setBeat] = useState(0)
  const [lifting, setLifting] = useState(false)
  const size = Math.min(width * 0.92, height * 0.46, 420)
  useEffect(() => {
    readySounds(['shatter'])
    const a = setTimeout(() => { setBeat(1); play('shatter'); haptic.warn() }, 1500)
    const b = setTimeout(() => setBeat(2), 3600)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  function keep(costume: boolean) {
    if (lifting) return
    update({ farewell: true, costume, theme: false })
    // Kept on the account too, so the costume survives a new phone.
    if (!demo) supabase.auth.updateUser({ data: { doomosaur: true } }).catch(() => {})
    haptic.success()
    setLifting(true)
  }
  const dormo = beat === 0 ? ART.battle : beat === 1 ? ART.cracked : require('@/assets/mascots/dormosaur-greeting.webp')
  return (
    <Curtain lifting={lifting} onGone={onDone}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={dormo} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
      </View>
      <View style={{ opacity: beat === 2 ? 1 : 0 }} pointerEvents={beat === 2 ? 'auto' : 'none'}>
        <Lines title="It’s just Dormo" body={'Sorry about all that.\nThe mask was really heavy. You can keep the costume.'}>
          <GoldButton wide title="Wear the costume" onPress={() => keep(true)} />
          <Quiet title="Put it in the closet" onPress={() => keep(false)} />
        </Lines>
      </View>
    </Curtain>
  )
}

/**
 * Shows the right scene, once, and only on Today: never over a scan, an alarm or a class link.
 * Students who kept the original theme never see the ending: the event was never theirs.
 */
export function SeasonScenes() {
  const { phase, saved, ready } = useSeason()
  const path = usePathname()
  const [scene, setScene] = useState<'takeover' | 'farewell' | null>(null)
  const due = !ready || path !== '/today' ? null : phase === 'live' && !saved.met ? 'takeover' : phase === 'ended' && saved.theme ? 'farewell' : null
  // Latched, because finishing a scene flips the state that made it due while the curtain is still lifting.
  if (due && !scene) setScene(due)
  const done = useCallback(() => setScene(null), [])
  return scene === 'takeover' ? <Takeover onDone={done} /> : scene === 'farewell' ? <Farewell onDone={done} /> : null
}
