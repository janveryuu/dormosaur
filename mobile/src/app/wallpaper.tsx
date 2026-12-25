import { Redirect } from 'expo-router'
import { Image } from 'expo-image'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import * as Sharing from 'expo-sharing'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Alert, PixelRatio, Platform, ScrollView, Share, Switch, View, useWindowDimensions } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { captureRef } from 'react-native-view-shot'
import { fade } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { WALLPAPER_THEMES } from '@/lib/wallpapers'
import { openPaywall } from '@/lib/pro'
import { useMyPro } from '@/ui/pro-gate'
import { ProBadge } from '@/ui/pro-badge'
import { useApp } from '@/state/app'
import { Button, NavHeader, Panel, Press, Segmented, T, haptic, webThumb } from '@/ui'
import { useNow } from '@/ui/blocks'
import { BottomSheet, SheetOption } from '@/ui/bottom-sheet'
import { Check } from '@/ui/icons'
import { CrownIcon, LockGlyph, PasteIcon, SaveGlyph, ShareGlyph, WallpaperIcon } from '@/ui/icons/dormo-icons'
import { LockGuides, ScheduleCanvas, scheduleText, type CanvasLayout } from '@/ui/schedule-canvas'

function WallpaperScreen() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const safeW = Math.max(320, width)
  const safeH = Math.max(600, height)
  const aspect = Math.min(2.25, Math.max(1.9, safeH / safeW))
  const outW = Math.round(Math.min(1290, safeW * PixelRatio.get()))
  const { classes } = useApp()
  const now = useNow()
  const [themeId, setThemeId] = useState(WALLPAPER_THEMES[0].id)
  const [layout, setLayout] = useState<CanvasLayout>('list')
  const [rooms, setRooms] = useState(true)
  const [guides, setGuides] = useState(true)
  const [busy, setBusy] = useState<'save' | 'share' | null>(null)
  const [sharing, setSharing] = useState(false)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 2500)
    return () => clearTimeout(t)
  }, [saved])
  const shot = useRef<ComponentRef<typeof View>>(null)
  const { isPro, loaded } = useMyPro()
  // Free: saves the first theme (watermarked) and can preview the next PREVIEWS themes.
  // Pro: saves every theme with no watermark.
  const PREVIEWS = 3
  const index = Math.max(0, WALLPAPER_THEMES.findIndex(t => t.id === themeId))
  const theme = (isPro || index <= PREVIEWS ? WALLPAPER_THEMES[index] : undefined) ?? WALLPAPER_THEMES[0]
  const previewing = !isPro && theme.id !== WALLPAPER_THEMES[0].id
  const hasClasses = classes.some(e => e.days.length)

  const w = Math.min(Math.round(safeW * 0.62), 272)
  const BAR = 56 + 36 + Math.max(insets.bottom, 10)

  const capture = () => captureRef(shot, { format: 'png', quality: 1, width: outW, height: Math.round(outW * aspect) })

  async function save() {
    if (previewing) { haptic.select(); openPaywall('wallpaper'); return }
    setBusy('save')
    try {
      const perm = await requestPermissionsAsync(true)
      if (!perm.granted) throw new Error('Allow Photos access in Settings to save your wallpaper.')
      await Asset.create(await capture())
      haptic.success()
      setSaved(true)
      Alert.alert('Saved to Photos', Platform.OS === 'ios'
        ? 'In Photos, open the image, tap Share, then Use as Wallpaper.'
        : 'Open it in Photos or Gallery and choose Set as wallpaper.')
    } catch (e) {
      Alert.alert('Couldn’t save', e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(null)
    }
  }

  async function shareImage() {
    if (previewing) { openPaywall('wallpaper'); return }
    setBusy('share')
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this device.')
      await Sharing.shareAsync(await capture(), { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share schedule' })
    } catch (e) {
      Alert.alert('Couldn’t share', e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(null)
    }
  }

  const shareText = () => Share.share({ message: scheduleText(classes) }).catch(() => {})

  // The sheet has to be gone before the phone's own share panel can open.
  const pick = (action: () => void) => { setSharing(false); setTimeout(action, 350) }

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Wallpaper" />
      <ScrollView contentContainerStyle={{ paddingBottom: BAR + 24, gap: 24 }} showsVerticalScrollIndicator={false}>
        {/* Preview */}
        <View style={{ alignItems: 'center', paddingTop: 8 }}>
          <View style={[{ padding: 5, borderRadius: 44 * (w / 272) + 5, backgroundColor: '#0B0B0C', borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.fillStrong }, elevation(c, 3)]}>
            <View style={{ width: w, height: w * aspect, borderRadius: 44 * (w / 272), overflow: 'hidden' }}>
              <Animated.View key={`${themeId}-${layout}`} entering={fade(0, 220)}>
                <View ref={shot} collapsable={false}>
                  <ScheduleCanvas theme={theme} classes={classes} layout={layout} showRooms={rooms} width={w} aspect={aspect} watermark={!isPro} />
                </View>
              </Animated.View>
              {guides && <LockGuides theme={theme} width={w} aspect={aspect} now={now} />}
              {previewing && <ProBadge style={{ position: 'absolute', top: 14 }} />}
            </View>
          </View>
          <T v="footnote" color={c.ink2} center style={{ marginTop: 14, paddingHorizontal: 40 }}>
            {!hasClasses ? 'Add your classes first, then save them as a wallpaper.' : previewing ? 'This background comes with Pro.' : guides ? 'The clock and buttons are only here to check the fit.' : 'This is exactly what gets saved.'}
          </T>
        </View>

        {/* Background */}
        <View style={{ gap: 12 }}>
          <T v="title3" accessibilityRole="header" style={{ marginLeft: 24 }}>Background</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 17 }}>
            {WALLPAPER_THEMES.map((t, i) => {
              const on = t.id === theme.id
              // Before Pro status loads, show no locks rather than flashing them at a Pro student.
              const proOnly = loaded && !isPro && i > 0
              const sealed = proOnly && i > PREVIEWS
              return (
                <Press key={t.id} onPress={() => { haptic.select(); if (sealed) openPaywall('wallpaper'); else setThemeId(t.id) }} haptics={false} scale={0.94}
                  accessibilityLabel={`${t.name} background${sealed ? ', Pro only' : proOnly ? ', Pro, preview available' : ''}`} accessibilityState={{ selected: on }} style={{ alignItems: 'center', gap: 7, width: 78 }}>
                  <View style={{ padding: 3, borderRadius: radius.md + 3, borderWidth: 2.5, borderColor: on ? c.green : 'transparent' }}>
                    <View style={{ width: 62, height: 106, borderRadius: radius.md, overflow: 'hidden', backgroundColor: t.bg, borderWidth: 1, borderColor: c.line }}>
                      {t.image ? <Image source={t.image} style={{ position: 'absolute', inset: 0 }} contentFit="cover" /> : null}
                      {sealed && <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,12,10,0.5)' }} />}
                      {proOnly && <View style={{ position: 'absolute', top: 5, right: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(6,41,27,0.85)', alignItems: 'center', justifyContent: 'center' }}><CrownIcon size={14} /></View>}
                    </View>
                  </View>
                  <T v="caption" numberOfLines={1} color={on ? c.ink : c.ink2} style={{ fontWeight: on ? '700' : '500' }}>{t.name}</T>
                </Press>
              )
            })}
          </ScrollView>
        </View>

        {/* Layout & options */}
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <T v="title3" accessibilityRole="header" style={{ marginLeft: 4 }}>Layout</T>
          <Segmented<CanvasLayout> tall value={layout} onChange={setLayout} options={[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Timetable' }]} />
          <Panel>
            <Toggle title="Show rooms" value={rooms} onChange={setRooms} />
            <Toggle title="Show the clock" sub="Preview only" last value={guides} onChange={setGuides} />
          </Panel>
        </View>
      </ScrollView>

      {/* Actions */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} locations={[0, 0.45]} style={{ position: 'absolute', inset: 0 }} />
        <View style={{ flexDirection: 'row', gap: 12, paddingTop: 28, paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 10) + 8 }}>
          <Button title={saved ? 'Saved' : previewing ? 'Unlock with Pro' : 'Save to Photos'} icon={saved ? Check : previewing ? LockGlyph : SaveGlyph} loading={busy === 'save'} disabled={!hasClasses || !!busy} onPress={save} style={{ flex: 1 }} />
          <Press onPress={() => setSharing(true)} disabled={!hasClasses || !!busy} accessibilityLabel="Share schedule" scale={0.9}
            style={[{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 2)]}>
            <ShareGlyph size={25} color={c.green} />
          </Press>
        </View>
      </View>

      <BottomSheet open={sharing} onClose={() => setSharing(false)} title="Share your schedule">
        <Panel>
          <SheetOption icon={<WallpaperIcon size={36} />} title="As a picture" sub="For chats and stories" onPress={() => pick(shareImage)} />
          <SheetOption icon={<PasteIcon size={36} />} title="As text" sub="Paste it anywhere" last onPress={() => pick(shareText)} />
        </Panel>
      </BottomSheet>
    </View>
  )
}

function Toggle({ title, sub, value, last, onChange }: { title: string; sub?: string; value: boolean; last?: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme()
  return (
    <View style={{ paddingLeft: 20 }}>
      <View style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingRight: 16, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1 }}>
          <T v="headline">{title}</T>
          {sub ? <T v="subhead" color={c.ink2}>{sub}</T> : null}
        </View>
        <Switch {...webThumb} value={value} onValueChange={v => { haptic.select(); onChange(v) }} trackColor={{ true: c.green, false: c.fillStrong }} thumbColor="#fff" accessibilityLabel={title} />
      </View>
    </View>
  )
}

/** Home-screen and lock-screen features need the phone app; the web app sends students home. */
export default function Wallpaper() {
  return Platform.OS === 'web' ? <Redirect href="/" /> : <WallpaperScreen />
}
