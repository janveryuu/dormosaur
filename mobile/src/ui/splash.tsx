import AsyncStorage from '@react-native-async-storage/async-storage'
import { Image } from 'expo-image'
import { addNotificationResponseReceivedListener, getLastNotificationResponse } from '@/lib/notification-tap'
import { SplashScreen } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Linking, Platform, Pressable, StyleSheet, useColorScheme, View } from 'react-native'
import Animated, {
  cancelAnimation, Easing, ReduceMotion, runOnJS, useAnimatedReaction, useAnimatedStyle,
  useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { T, haptic } from '@/ui'
import { frameCount, SplashScene } from './splash-scene'
import { launchMode, QUICK, SEEN, STORY, type Launch } from './splash-timing'

const hideNative = () => SplashScreen.hideAsync().catch(() => {})

async function chooseLaunch() {
  const [seen, url] = await Promise.all([AsyncStorage.getItem(SEEN), Linking.getInitialURL()])
  const tapped = Platform.OS !== 'web' && !!getLastNotificationResponse()
  return launchMode(!!seen, url ?? null, tapped)
}

export function AnimatedSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { dark } = useTheme()
  const nativeDark = useColorScheme() === 'dark'
  const reduced = useReducedMotion()
  const insets = useSafeAreaInsets()
  const [mode, setMode] = useState<Launch | null>(null)
  const [bounds, setBounds] = useState({ width: 0, height: 0 })
  const [loaded, setLoaded] = useState(false)
  const [settled, setSettled] = useState(false)
  const [interrupted, setInterrupted] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const loadedNames = useRef(new Set<string>())
  const complete = useRef(false)
  const done = useRef(onDone)
  const time = useSharedValue(0)
  const reveal = useSharedValue(0)
  const opacity = useSharedValue(1)
  const direct = interrupted || reduced || mode === 'direct'
  const quick = mode === 'quick'
  const laidOut = bounds.width > 0
  const started = loaded && laidOut && mode !== null
  const interrupt = useCallback(() => setInterrupted(true), [])
  const finish = useCallback(() => {
    if (complete.current) return
    complete.current = true
    hideNative()
    done.current()
  }, [])
  useEffect(() => { done.current = onDone }, [onDone])

  useEffect(() => {
    let active = true
    chooseLaunch().then(value => { if (active) setMode(value) }).catch(() => { if (active) interrupt() })
    const link = Linking.addEventListener('url', interrupt)
    const notification = Platform.OS !== 'web' ? addNotificationResponseReceivedListener(interrupt) : null
    const app = AppState.addEventListener('change', state => { if (state === 'background') interrupt() })
    const slow = setTimeout(() => setWaiting(true), 4000)
    return () => {
      active = false
      clearTimeout(slow)
      link.remove()
      notification?.remove()
      app.remove()
    }
  }, [interrupt])

  // A failed or stalled decode must never strand the native launch screen.
  useEffect(() => {
    if (direct || started) return
    const watchdog = setTimeout(interrupt, 1250)
    return () => clearTimeout(watchdog)
  }, [direct, started, interrupt])

  const markLoaded = useCallback((name: string) => {
    loadedNames.current.add(name)
    if (loadedNames.current.size === frameCount(quick)) setLoaded(true)
  }, [quick])

  useEffect(() => {
    if (direct) {
      if (laidOut) hideNative()
      return
    }
    if (!started || settled) return
    hideNative()
    if (!quick) AsyncStorage.setItem(SEEN, '1').catch(() => {})
    const { intro } = quick ? QUICK : STORY
    const markSettled = () => setSettled(true)
    time.set(withTiming(intro, { duration: intro, easing: Easing.linear }, ok => {
      if (ok) runOnJS(markSettled)()
    }))
    const fallback = setTimeout(interrupt, intro + 600)
    return () => { clearTimeout(fallback); cancelAnimation(time) }
  }, [started, quick, direct, time, laidOut, settled, interrupt])

  useAnimatedReaction(() => !direct && !quick && time.get() >= 1740, (landed, before) => {
    if (landed && before === false) runOnJS(haptic.tap)()
  })

  // Allow the router's redirect and the destination view to commit before exposing the hole.
  useEffect(() => {
    if (!ready || (!settled && !direct)) return
    const duration = direct ? 120 : (quick ? QUICK : STORY).reveal
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (direct) {
          opacity.set(withTiming(0, { duration, reduceMotion: ReduceMotion.Never }, ok => {
            if (ok) runOnJS(finish)()
          }))
        } else {
          reveal.set(withTiming(1, { duration, easing: Easing.linear }, ok => {
            if (ok) runOnJS(finish)()
          }))
        }
      })
    })
    const fallback = setTimeout(finish, duration + 450)
    return () => {
      clearTimeout(fallback)
      cancelAnimationFrame(frame)
      cancelAnimation(reveal)
      cancelAnimation(opacity)
    }
  }, [ready, settled, direct, quick, reveal, opacity, finish])

  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }))
  const showScene = bounds.width > 0 && (mode === 'quick' || mode === 'story') && (!direct || loaded)
  const night = started ? dark : nativeDark
  const ink = night ? '#FFF8E9' : '#18432F'
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, fade]} accessibilityViewIsModal
      onLayout={({ nativeEvent: { layout } }) => setBounds({ width: layout.width, height: layout.height })}>
      <StatusBar style={night ? 'light' : 'dark'} />
      {showScene ? (
        <SplashScene {...bounds} dark={night} time={time} reveal={reveal} quick={quick}
          onLoad={markLoaded} onError={interrupt} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: night ? '#0C241C' : '#FFF8E9' }]}>
          <Image source={require('@/assets/splash/sleep.png')} style={{ width: 180, height: 180 }} contentFit="contain" />
        </View>
      )}
      {!direct && !settled && started && (
        <Pressable accessibilityRole="button" accessibilityLabel="Skip intro" onPress={interrupt}
          style={[StyleSheet.absoluteFill, styles.skip, { paddingBottom: insets.bottom + 24 }]}>
          {!quick && <T color={ink} style={styles.label}>Tap to skip</T>}
        </Pressable>
      )}
      {waiting && !ready && (
        <ActivityIndicator accessibilityLabel="Opening Dormosaur" color={ink} style={{ position: 'absolute', bottom: insets.bottom + 36 }} />
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  overlay: { zIndex: 100, overflow: 'hidden', alignItems: 'center' },
  skip: { alignItems: 'center', justifyContent: 'flex-end' },
  label: { fontSize: 14, fontWeight: '500', opacity: 0.72 },
})
