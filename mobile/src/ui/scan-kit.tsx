import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useIsFocused } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { Easing, ReduceMotion, cancelAnimation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import type { ProFeature } from '@/lib/api'
import { openPaywall } from '@/lib/pro'
import { Button, Press, T, haptic } from './index'
import { Check, ChevronDown, ChevronRight } from './icons'
import { CameraIcon, FileIcon, PasteIcon, PhotoIcon } from './icons/dormo-icons'
import { useMyPro } from './pro-gate'

/** Pieces the schedule scanner and the syllabus scanner share. */

function Beam({ y, travel }: { y: SharedValue<number>; travel: number }) {
  const { c } = useTheme()
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() * travel - 44 }], opacity: interpolate(y.get(), [0, 0.04, 0.96, 1], [0, 1, 1, 0], 'clamp') }))
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 47 }, style]}>
      <LinearGradient colors={[c.greenBright + '00', c.greenBright + '40']} style={{ flex: 1 }} />
      <View style={{ height: 3, borderRadius: 2, backgroundColor: c.greenBright }} />
    </Animated.View>
  )
}

const ROW = 46
const GAP = 8
const SAMPLE = [
  { raw: 'MATH101 mwf 830-950a SCIHALL204', color: 1, code: 'MATH 101', days: 'Mon, Wed, Fri', time: '8:30 AM' },
  { raw: 'CHEM 120 -- TTH 1000-1120 LAB B11', color: 2, code: 'CHEM 120', days: 'Tue, Thu', time: '10:00 AM' },
  { raw: 'eng205 (MW) 13:00/14:20 rm 310', color: 3, code: 'ENG 205', days: 'Mon, Wed', time: '1:00 PM' },
]

/** A beam sweeps a messy timetable and leaves a tidy one behind it. */
export function ScanDemo() {
  const { c, subject } = useTheme()
  const reduce = useReducedMotion()
  const focused = useIsFocused()
  const h = SAMPLE.length * ROW + (SAMPLE.length - 1) * GAP
  const y = useSharedValue(0)
  useEffect(() => {
    if (reduce) { y.set(1); return }
    if (!focused) return
    y.set(0)
    y.set(withRepeat(withSequence(
      withDelay(900, withTiming(1, { duration: 2300, easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.System })),
      withDelay(2200, withTiming(0, { duration: 420, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System })),
    ), -1))
    return () => cancelAnimation(y)
  }, [reduce, focused, y])
  // A window slides down while its contents slide up, so the tidy rows stay still and only the edge moves.
  const pane = useAnimatedStyle(() => ({ transform: [{ translateY: (y.get() - 1) * h }] }))
  const still = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - y.get()) * h }] }))
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="A messy timetable turning into tidy classes"
      style={[{ padding: 16, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 2)]}>
      <View style={{ height: h, overflow: 'hidden' }}>
        <View style={{ gap: GAP }}>
          {SAMPLE.map((r, i) => (
            <View key={r.code} style={{ height: ROW, justifyContent: 'center', paddingLeft: 4 + i * 5 }}>
              <T color={c.ink2} numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontSize: 14, lineHeight: 19, letterSpacing: 0.2 }}>{r.raw}</T>
            </View>
          ))}
        </View>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h, overflow: 'hidden', backgroundColor: c.card }, pane]}>
          <Animated.View style={[{ gap: GAP }, still]}>
            {SAMPLE.map(r => {
              const tone = subject(r.color)
              return (
                <View key={r.code} style={{ height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: tone.bg }}>
                  <View style={{ width: 4, height: 24, borderRadius: 2, backgroundColor: tone.bar }} />
                  <T v="subhead" color={tone.ink} maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontWeight: '700' }}>{r.code}</T>
                  <T v="footnote" color={tone.ink} maxFontSizeMultiplier={1} numberOfLines={1} style={{ flex: 1 }}>{r.days}</T>
                  <T v="footnote" color={tone.ink} maxFontSizeMultiplier={1} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{r.time}</T>
                </View>
              )
            })}
          </Animated.View>
        </Animated.View>
        {!reduce && <Beam y={y} travel={h} />}
      </View>
    </View>
  )
}

export type Source = 'library' | 'file' | 'camera' | 'text'
const ICONS = { library: PhotoIcon, file: FileIcon, camera: CameraIcon, text: PasteIcon }

/** Every way in, as one list. */
export function SourceList({ sources, onPick }: { sources: { id: Source; title: string; sub: string }[]; onPick: (s: Source) => void }) {
  const { c } = useTheme()
  return (
    <View style={[{ borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
      {sources.map(({ id, title, sub }, i) => {
        const Icon = ICONS[id]
        return (
          <Press key={id} onPress={() => onPick(id)} scale={0.98} accessibilityLabel={`${title}. ${sub}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 18 }}>
            <Icon size={38} />
            <View style={{ flex: 1, minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 16, borderBottomWidth: i === sources.length - 1 ? 0 : 1, borderColor: c.line }}>
              <View style={{ flex: 1, gap: 1 }}>
                <T v="headline">{title}</T>
                <T v="subhead" color={c.ink2}>{sub}</T>
              </View>
              <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />
            </View>
          </Press>
        )
      })}
    </View>
  )
}

/** Free accounts see how many scans are left before they use one. */
export function ScansLeft({ feature }: { feature: Extract<ProFeature, 'schedule_scan' | 'syllabus_scan'> }) {
  const { c } = useTheme()
  const { status, isPro } = useMyPro()
  if (isPro || !status) return null
  const { used, limit } = status.usage[feature]
  const left = Math.max(0, limit - used)
  return (
    <Press onPress={() => openPaywall(feature)} haptics={false} hitSlop={10} accessibilityLabel={`${left} of ${limit} free scans left. See Pro`} style={{ alignSelf: 'center' }}>
      <T v="footnote" color={left ? c.ink2 : c.danger} center>{left} of {limit} free scans left. <T v="footnote" color={c.green} style={{ fontWeight: '700' }}>Get Pro</T></T>
    </Press>
  )
}

/** While the scan runs: the page being read, a beam over it, and what is happening now. */
export function Reading({ preview, label, steps, onCancel }: { preview?: string; label: string; steps: string[]; onCancel: () => void }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [h, setH] = useState(360)
  const [step, setStep] = useState(0)
  const y = useSharedValue(0)
  useEffect(() => {
    y.set(withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.System }), -1, true))
    // Move through the stages and hold on the last one instead of looping.
    const id = setInterval(() => setStep(s => Math.min(s + 1, steps.length - 1)), 1800)
    return () => { clearInterval(id); cancelAnimation(y) }
  }, [y, steps.length])
  return (
    <View style={{ flex: 1, backgroundColor: c.grouped, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20, gap: 32 }}>
      <View onLayout={e => setH(e.nativeEvent.layout.height)} style={[{ flexShrink: 1, width: '100%', maxWidth: 300, aspectRatio: 0.76, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 3)]}>
        <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}>
          {preview ? <Image source={{ uri: preview }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" accessible={false} /> : <Page label={label} />}
          <Beam y={y} travel={h} />
        </View>
      </View>
      <View accessibilityLiveRegion="polite" style={{ minHeight: 28, alignItems: 'center' }}>
        <Animated.View key={step} entering={fade(0, 260)}><T v="title3" center>{steps[step]}</T></Animated.View>
      </View>
      <Button title="Cancel" kind="secondary" size="md" onPress={onCancel} accessibilityLabel="Cancel scan" style={{ paddingHorizontal: 32, marginTop: -8 }} />
    </View>
  )
}

/** Stands in for a PDF or pasted text, which have no picture to show. */
function Page({ label }: { label: string }) {
  const { c, subject } = useTheme()
  return (
    <View style={{ flex: 1, padding: 24, gap: 18 }}>
      <T v="headline" numberOfLines={1}>{label}</T>
      {[0.92, 0.7, 0.84, 0.58, 0.78, 0.66].map((w, i) => (
        <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 24, height: 24, borderRadius: 7, backgroundColor: subject(i % 5 + 1).bg }} />
          <View style={{ height: 10, width: `${w * 74}%`, borderRadius: 5, backgroundColor: c.fillStrong }} />
        </View>
      ))}
    </View>
  )
}

type ReviewProps = {
  tone: { bg: string; bar: string; ink: string }
  i: number; title: string; sub?: string; label: string; checks: string[]
  included: boolean; open: boolean; onOpen: () => void; onInclude: () => void
  /** Shown under the title: days, time, place. */
  detail: ReactNode
  /** The editor, shown while open. */
  children: ReactNode
}

/** One thing the scan found: tap to edit, untick to leave out. */
export function ReviewCard({ tone, i, title, sub, label, checks, included, open, onOpen, onInclude, detail, children }: ReviewProps) {
  const { c } = useTheme()
  return (
    <Animated.View entering={rise(Math.min(i + 1, 10))} layout={layout} style={[{ borderRadius: radius.lg, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
      <View style={{ flexDirection: 'row', paddingLeft: 16, opacity: included ? 1 : 0.5 }}>
        <View style={{ width: 4, marginVertical: 18, borderRadius: 2, backgroundColor: tone.bar }} />
        <Press onPress={onOpen} scale={0.99} accessibilityLabel={`${label}. ${open ? 'Close editor' : 'Edit'}`} accessibilityState={{ expanded: open }} style={{ flex: 1, paddingVertical: 15, paddingLeft: 12, gap: 8 }}>
          <View style={{ gap: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T v="headline" numberOfLines={2} style={{ flexShrink: 1, fontWeight: '700' }}>{title}</T>
              <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><ChevronDown size={16} color={c.ink2} strokeWidth={2.6} /></View>
            </View>
            {sub ? <T v="subhead" color={c.ink2} numberOfLines={1}>{sub}</T> : null}
          </View>
          {detail || null}
          {checks.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {checks.map(text => (
                <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 26, borderRadius: radius.pill, backgroundColor: c.warnSoft }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.warn }} />
                  <T v="footnote" style={{ fontWeight: '600' }}>{text}</T>
                </View>
              ))}
            </View>
          )}
        </Press>
        <Press onPress={() => { haptic.select(); onInclude() }} haptics={false} accessibilityRole="checkbox" accessibilityState={{ checked: included }} accessibilityLabel={`Include ${title}`} scale={0.85}
          style={{ width: 58, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2.5, borderColor: included ? c.green : c.ink3, backgroundColor: included ? c.jewel : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {included && <Check size={15} color={c.onGreen} strokeWidth={3.6} />}
          </View>
        </Press>
      </View>
      {open && <Animated.View entering={fade(0, 180)} style={{ marginHorizontal: 16, paddingTop: 14, paddingBottom: 16, gap: 14, borderTopWidth: 1, borderColor: c.line }}>{children}</Animated.View>}
    </Animated.View>
  )
}

/** The save button, resting on a fade so the list slides away under it. */
export function ReviewBar({ note, children }: { note?: string; children: ReactNode }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} locations={[0, note ? 0.28 : 0.4]} style={{ position: 'absolute', inset: 0 }} />
      <View pointerEvents="box-none" style={{ paddingHorizontal: 20, paddingTop: note ? 44 : 34, paddingBottom: Math.max(insets.bottom, 10) + 8, gap: 10 }}>
        {note && <T v="footnote" center style={{ fontWeight: '600' }}>{note}</T>}
        {children}
      </View>
    </View>
  )
}
