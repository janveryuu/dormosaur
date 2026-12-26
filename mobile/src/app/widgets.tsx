import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Redirect, router } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { Platform, ScrollView, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SvgXml } from 'react-native-svg'
import { fade, rise } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { WALLPAPER_THEMES } from '@/lib/wallpapers'
import { useApp } from '@/state/app'
import { demoClasses, demoDeadlines } from '@/state/demo'
import { useLife } from '@/state/life'
import { Button, NavHeader, Panel, Press, T, haptic } from '@/ui'
import { useNow } from '@/ui/blocks'
import { Check, ChevronRight } from '@/ui/icons'
import { WallpaperIcon } from '@/ui/icons/dormo-icons'
import { notice } from '@/ui/notice'
import { openPaywall } from '@/lib/pro'
import { GoldCrown } from '@/ui/pro-badge'
import { useMyPro } from '@/ui/pro-gate'
import type { GlassStyle } from '@/widgets/data'
import { glassSvg } from '@/widgets/glass'
import { WidgetCanvas } from '@/widgets/preview'
import { DEFAULT_PREFS, auraOf, buildSnapshot, canHostWidgets, loadPrefs, pinWidget, savePrefs, syncWidgets, type WidgetPrefs } from '@/widgets/sync'
import { renderWidget, type WidgetName } from '@/widgets/views'

const PHOTOS = WALLPAPER_THEMES.filter((t) => t.image)

const STYLES: { id: GlassStyle; name: string }[] = [
  { id: 'midnight', name: 'Midnight' },
  { id: 'clear', name: 'Clear' },
  { id: 'aura', name: 'Aura' },
]

function WidgetsScreen() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { classes, deadlines, session } = useApp()
  const { life } = useLife()
  const now = useNow(60000)
  const [prefs, setPrefs] = useState<WidgetPrefs>(DEFAULT_PREFS)
  const [backdrop, setBackdrop] = useState('blue-hour')
  // Free: preview all three styles, keep one. Pro: switch any time.
  const { isPro, loaded } = useMyPro()
  const [peek, setPeek] = useState<GlassStyle | null>(null)
  const shown = peek ?? prefs.style
  const peeking = shown !== prefs.style
  const canApply = (id: GlassStyle) => isPro || !loaded || !prefs.chosen || id === prefs.style

  useEffect(() => {
    loadPrefs().then(setPrefs)
  }, [])

  const sample = !classes.length
  const snapshot = buildSnapshot({ ...prefs, style: shown }, sample ? demoClasses : classes, sample ? [] : life.changes, sample ? demoDeadlines : deadlines, !!session)
  const wallpaper = shown === 'aura' ? prefs.auraId : backdrop
  const art = PHOTOS.find((t) => t.id === wallpaper) ?? PHOTOS[0]

  function pickStyle(id: GlassStyle) {
    if (id === prefs.style) { haptic.select(); setPeek(null); return }
    if (isPro) { setPeek(null); update({ ...prefs, style: id, chosen: true }); return }
    haptic.select()
    setPeek(id)
  }

  function applyShown() {
    if (!canApply(shown)) { openPaywall('widgets'); return }
    setPeek(null)
    update({ ...prefs, style: shown, chosen: true })
  }

  function update(next: WidgetPrefs) {
    haptic.select()
    setPrefs(next)
    savePrefs(next)
    syncWidgets(buildSnapshot(next, classes, life.changes, deadlines, !!session)).catch(() => {})
  }

  async function add(name: WidgetName, title: string) {
    haptic.tap()
    const ok = await pinWidget(name)
    if (!ok)
      notice(
        `Add “${title}”`,
        canHostWidgets
          ? 'Long-press an empty spot on your home screen, tap Widgets, find Dormosaur and drag it in.'
          : 'Widgets need the Dormosaur app installed on Android. There, long-press your home screen, tap Widgets and find Dormosaur.',
      )
  }

  const page = Math.min(width, 520) - 40
  const col = (page - 12) / 2
  const small = col - 28
  const wide = page - 32
  const choosing = peeking || (!isPro && loaded && !prefs.chosen)
  const styleName = STYLES.find((s) => s.id === shown)?.name
  const pickWallpaper = (id: string) => {
    if (shown !== 'aura') { haptic.select(); setBackdrop(id); return }
    if (peeking) { haptic.select(); setPrefs({ ...prefs, auraId: id }); return }
    update({ ...prefs, auraId: id })
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Widgets" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, gap: 26, paddingBottom: 40 + (choosing ? 0 : insets.bottom), width: page + 40, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)} accessibilityRole="radiogroup" accessibilityLabel="Glass style" style={{ flexDirection: 'row', gap: 12 }}>
          {STYLES.map((s) => {
            const on = prefs.style === s.id
            const looking = shown === s.id
            const locked = loaded && !canApply(s.id)
            return (
              <Press key={s.id} onPress={() => pickStyle(s.id)} haptics={false} scale={0.95} accessibilityRole="radio"
                accessibilityLabel={`${s.name} glass${on ? ', in use' : locked ? ', Pro, preview only' : ''}`} accessibilityState={{ checked: looking }}
                style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                <View style={{ alignSelf: 'stretch', padding: 3, borderRadius: radius.lg + 3, borderWidth: 2.5, borderColor: looking ? c.green : 'transparent' }}>
                  <View style={{ height: 88, borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                    <Image source={art.image} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />
                    <SvgXml xml={glassSvg(s.id, auraOf(wallpaper), 58, 58, 17)} width={58} height={58} />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 22 }}>
                  <T v="subhead" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontWeight: looking ? '700' : '500' }}>{s.name}</T>
                  {on ? <Check size={15} color={c.green} strokeWidth={3.4} /> : locked ? <GoldCrown size={15} /> : null}
                </View>
              </Press>
            )
          })}
        </Animated.View>

        <Animated.View entering={rise(1)} style={{ gap: 12 }}>
          <T v="title3" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>{shown === 'aura' ? 'Match your wallpaper' : 'Try it on'}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 17 }}>
            {PHOTOS.map((t) => {
              const on = t.id === wallpaper
              return (
                <Press key={t.id} onPress={() => pickWallpaper(t.id)} haptics={false} scale={0.92} accessibilityLabel={t.name} accessibilityState={{ selected: on }}
                  style={{ padding: 3, borderRadius: radius.md + 3, borderWidth: 2.5, borderColor: on ? c.green : 'transparent' }}>
                  <Image source={t.image} style={{ width: 52, height: 82, borderRadius: radius.md }} contentFit="cover" />
                </Press>
              )
            })}
          </ScrollView>
        </Animated.View>

        <Animated.View entering={rise(2)} style={{ gap: 22 }}>
          <View style={{ gap: 4, paddingHorizontal: 4 }}>
            <T v="title3" accessibilityRole="header">Pick your widgets</T>
            <T v="subhead" color={c.ink2}>{sample ? 'Shown with sample classes until you add yours.' : 'Tap Add to put one on your home screen.'}</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Showcase art={art.image} title="Next class" onAdd={() => add('NextClass', 'Next class')} style={{ width: col }}>
              <WidgetCanvas>{renderWidget('NextClass', snapshot, small, small, now)}</WidgetCanvas>
            </Showcase>
            <Showcase art={art.image} title="Classes left" onAdd={() => add('DayCount', 'Classes left')} style={{ width: col }}>
              <WidgetCanvas>{renderWidget('DayCount', snapshot, small, small, now)}</WidgetCanvas>
            </Showcase>
          </View>
          <Showcase art={art.image} title="Today" wide onAdd={() => add('Timeline', 'Today')}>
            <WidgetCanvas>{renderWidget('Timeline', snapshot, wide, Math.round(wide * 0.47), now)}</WidgetCanvas>
          </Showcase>
          <Showcase art={art.image} title="Up next bar" wide onAdd={() => add('Countdown', 'Up next bar')}>
            <WidgetCanvas>{renderWidget('Countdown', snapshot, wide, 54, now)}</WidgetCanvas>
          </Showcase>
          <Showcase art={art.image} title="Day planner" wide onAdd={() => add('Planner', 'Day planner')}>
            <WidgetCanvas>{renderWidget('Planner', snapshot, wide, wide, now)}</WidgetCanvas>
          </Showcase>
          <T v="footnote" color={c.ink2} style={{ paddingHorizontal: 4 }}>
            Next class and Up next bar also fit the Lock Screen on Android 16 and newer. Widgets update about every 30 minutes, and each time you open Dormosaur.
          </T>
        </Animated.View>

        <Panel>
          <Press onPress={() => router.push('/wallpaper')} scale={0.98} accessibilityLabel="Schedule wallpaper. Your week on the Lock Screen" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
            <WallpaperIcon size={38} />
            <View style={{ flex: 1, gap: 1 }}>
              <T v="headline">Schedule wallpaper</T>
              <T v="subhead" color={c.ink2}>Your week on the Lock Screen</T>
            </View>
            <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />
          </Press>
        </Panel>
      </ScrollView>

      {choosing && (
        <Animated.View entering={fade(0, 180)} style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: Math.max(insets.bottom, 10) + 8, gap: 10 }}>
          <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} style={{ position: 'absolute', left: 0, right: 0, top: -28, height: 28 }} />
          <T v="footnote" center style={{ fontWeight: '600' }}>
            {!canApply(shown) ? 'Pro lets you switch styles any time.' : isPro || prefs.chosen ? `You are looking at ${styleName}.` : 'Free includes one style. Pick the one you like most.'}
          </T>
          <Button title={canApply(shown) ? `Use ${styleName}` : 'Unlock with Pro'} onPress={applyShown} />
        </Animated.View>
      )}
    </View>
  )
}

/** A widget as it looks on the student's wallpaper, with the button that places it. */
function Showcase({ art, title, wide, onAdd, style, children }: { art?: number; title: string; wide?: boolean; onAdd: () => void; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { c } = useTheme()
  return (
    <View style={[{ gap: 10 }, style]}>
      <View accessible accessibilityRole="image" accessibilityLabel={`${title} widget`} style={{ borderRadius: radius.xl, overflow: 'hidden', alignItems: 'center', paddingVertical: wide ? 16 : 14 }}>
        <Image source={art} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={200} />
        {children}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 4 }}>
        <T v={wide ? 'headline' : 'subhead'} numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ flex: 1, fontWeight: '600' }}>{title}</T>
        <Press onPress={onAdd} hitSlop={6} scale={0.92} accessibilityLabel={`Add ${title} widget`} style={{ minWidth: 60, height: 36, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
          <T v="subhead" color={c.scheme === 'dark' ? c.green : c.greenInk} maxFontSizeMultiplier={1.2} style={{ fontWeight: '700' }}>Add</T>
        </Press>
      </View>
    </View>
  )
}

/** Home-screen and lock-screen features need the phone app; the web app sends students home. */
export default function Widgets() {
  return Platform.OS === 'web' ? <Redirect href="/" /> : <WidgetsScreen />
}
