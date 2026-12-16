import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { Check, Image as ImageIcon, LayoutGrid, Plus, type LucideIcon } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { WALLPAPER_THEMES } from '@/lib/wallpapers'
import { useApp } from '@/state/app'
import { demoClasses, demoDeadlines } from '@/state/demo'
import { useLife } from '@/state/life'
import { Button, NavHeader, Press, T, haptic } from '@/ui'
import { useNow } from '@/ui/blocks'
import { notice } from '@/ui/notice'
import type { GlassStyle } from '@/widgets/data'
import { WidgetCanvas } from '@/widgets/preview'
import { DEFAULT_PREFS, buildSnapshot, canHostWidgets, loadPrefs, pinWidget, savePrefs, syncWidgets, type WidgetPrefs } from '@/widgets/sync'
import { renderWidget, type WidgetName } from '@/widgets/views'

const PHOTOS = WALLPAPER_THEMES.filter((t) => t.image)

const STYLES: { id: GlassStyle; name: string; line: string; swatch: [string, string] }[] = [
  { id: 'midnight', name: 'Midnight', line: 'Smoked glass, green glow', swatch: ['#1A201C', '#050706'] },
  { id: 'clear', name: 'Clear', line: 'See-through, light sheen', swatch: ['#DDE7E1', '#9FB4A8'] },
  { id: 'aura', name: 'Aura', line: 'Tinted by your wallpaper', swatch: ['#FF9AC2', '#983456'] },
]

const CATALOG: { name: WidgetName; title: string; size: string }[] = [
  { name: 'NextClass', title: 'Next class', size: 'Small · also on Lock Screen*' },
  { name: 'DayCount', title: 'Classes left', size: 'Small' },
  { name: 'Timeline', title: 'Today timeline', size: 'Wide' },
  { name: 'Countdown', title: 'Up next bar', size: 'Slim · also on Lock Screen*' },
  { name: 'Planner', title: 'Day planner', size: 'Large' },
]

export default function Widgets() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { classes, deadlines, session } = useApp()
  const { life } = useLife()
  const now = useNow(60000)
  const [prefs, setPrefs] = useState<WidgetPrefs>(DEFAULT_PREFS)
  const [backdrop, setBackdrop] = useState('forest-911')

  useEffect(() => {
    loadPrefs().then(setPrefs)
  }, [])

  const sample = !classes.length
  const snapshot = buildSnapshot(prefs, sample ? demoClasses : classes, sample ? [] : life.changes, sample ? demoDeadlines : deadlines, !!session)
  const wallpaper = prefs.style === 'aura' ? prefs.auraId : backdrop
  const art = PHOTOS.find((t) => t.id === wallpaper) ?? PHOTOS[0]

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
          : 'Widgets work in the installed Dormosaur app on Android. On the APK: long-press your home screen → Widgets → Dormosaur.',
      )
  }

  // Phone preview sized like a 4-column Android home screen.
  const frame = Math.min(width - 40, 380)
  const inner = frame - 16
  const pad = 14
  const gap = 12
  const wide = inner - pad * 2
  const small = (wide - gap) / 2

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Widgets" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, gap: 22, paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)} style={{ gap: 4 }}>
          <T v="title1">Glass widgets</T>
          <T v="subhead" color={c.ink2}>Your classes, timeline and tasks on the home screen. They refresh on their own.</T>
        </Animated.View>

        {/* Style */}
        <Animated.View entering={rise(1)} style={{ flexDirection: 'row', gap: 10 }}>
          {STYLES.map((s) => {
            const on = prefs.style === s.id
            return (
              <Press key={s.id} onPress={() => update({ ...prefs, style: s.id })} scale={0.95} accessibilityLabel={`${s.name} glass`} accessibilityState={{ selected: on }}
                style={[{ flex: 1, padding: 10, gap: 8, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 2, borderColor: on ? c.green : 'transparent' }, elevation(c, 1)]}>
                <LinearGradient colors={s.swatch} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 14, alignItems: 'flex-end', padding: 6 }}>
                  {on && (
                    <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}>
                      <Check size={12} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  )}
                </LinearGradient>
                <View>
                  <T v="subhead" style={{ fontWeight: '800' }} numberOfLines={1}>{s.name}</T>
                  <T v="caption" color={c.ink2} numberOfLines={2}>{s.line}</T>
                </View>
              </Press>
            )
          })}
        </Animated.View>

        {/* Wallpaper: tints Aura, or just the preview background */}
        <View style={{ gap: 8 }}>
          <T v="footnote" color={c.ink3} style={{ fontWeight: '700', textTransform: 'uppercase', marginLeft: 4 }}>
            {prefs.style === 'aura' ? 'Match my wallpaper' : 'Preview on'}
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
            {PHOTOS.map((t) => {
              const on = t.id === wallpaper
              return (
                <Press key={t.id} onPress={() => (prefs.style === 'aura' ? update({ ...prefs, auraId: t.id }) : (haptic.select(), setBackdrop(t.id)))} scale={0.9}
                  accessibilityLabel={t.name} accessibilityState={{ selected: on }} style={{ padding: 2.5, borderRadius: 16, borderWidth: 2, borderColor: on ? c.green : 'transparent' }}>
                  <Image source={t.image} style={{ width: 44, height: 72, borderRadius: 12 }} contentFit="cover" />
                </Press>
              )
            })}
          </ScrollView>
        </View>

        {/* Live preview */}
        <Animated.View key={prefs.style + wallpaper} entering={fade(0, 220)} style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ width: frame, borderRadius: 44, padding: 8, backgroundColor: '#0B0B0C' }}>
            <View style={{ borderRadius: 37, overflow: 'hidden', paddingTop: 34, paddingBottom: pad, paddingHorizontal: pad, gap }}>
              <Image source={art.image} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />
              <View style={{ position: 'absolute', top: 12, left: 26, right: 22, flexDirection: 'row', justifyContent: 'space-between' }}>
                <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                  {now.getHours() % 12 || 12}:{String(now.getMinutes()).padStart(2, '0')}
                </T>
                <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>100%</T>
              </View>
              <View style={{ flexDirection: 'row', gap }}>
                <WidgetCanvas>{renderWidget('NextClass', snapshot, small, small, now)}</WidgetCanvas>
                <WidgetCanvas>{renderWidget('DayCount', snapshot, small, small, now)}</WidgetCanvas>
              </View>
              <WidgetCanvas>{renderWidget('Timeline', snapshot, wide, small, now)}</WidgetCanvas>
              <WidgetCanvas>{renderWidget('Countdown', snapshot, wide, 54, now)}</WidgetCanvas>
              <WidgetCanvas>{renderWidget('Planner', snapshot, wide, wide, now)}</WidgetCanvas>
            </View>
          </View>
          {sample && <T v="footnote" color={c.ink3} center>Showing a sample schedule. Add yours to see your own classes.</T>}
        </Animated.View>

        {/* Add */}
        <View style={{ gap: 10 }}>
          <T v="title3" style={{ paddingHorizontal: 4 }}>Add to your home screen</T>
          <View style={[{ backgroundColor: c.card, borderRadius: radius.lg, overflow: 'hidden' }, elevation(c, 1)]}>
            {CATALOG.map((w, i) => (
              <Press key={w.name} onPress={() => add(w.name, w.title)} scale={0.985} accessibilityLabel={`Add ${w.title} widget`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 0.5 : 0, borderColor: c.line }}>
                <IconTile icon={LayoutGrid} />
                <View style={{ flex: 1 }}>
                  <T v="headline">{w.title}</T>
                  <T v="footnote" color={c.ink2}>{w.size}</T>
                </View>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}>
                  <Plus size={18} color={c.onGreen} strokeWidth={2.6} />
                </View>
              </Press>
            ))}
          </View>
          <T v="caption" color={c.ink3} style={{ paddingHorizontal: 4 }}>
            *Lock Screen widgets need Android 16 (QPR2) or newer. Widgets refresh about every 30 minutes and whenever you open Dormosaur.
          </T>
        </View>

        <Button title="Make a schedule wallpaper" icon={ImageIcon} kind="secondary" onPress={() => router.push('/wallpaper')} />
      </ScrollView>
    </View>
  )
}

function IconTile({ icon: Icon }: { icon: LucideIcon }) {
  const { c } = useTheme()
  return (
    <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={19} color={c.green} strokeWidth={2.3} />
    </View>
  )
}
