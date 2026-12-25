import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useTheme, type ThemePref } from '@/design/theme'
import { ART, INK } from '@/event/pieces'
import { SCENES } from './campus'
import { Check } from './icons'
import { Press, T, haptic } from './index'

/** Small drawings of the app, so a look is chosen by seeing it. */
const SHOT = 116

function Page({ width, dark }: { width: number; dark: boolean }) {
  const scene = SCENES[dark ? 'night' : 'noon']
  const land = Math.max(150, width * 1.25)
  const top = 58
  const bar = (w: number, y: number, color: string) => <View style={{ position: 'absolute', left: 10, top: y, width: w, height: 5, borderRadius: 3, backgroundColor: color }} />
  return (
    <View style={{ width, height: SHOT, backgroundColor: dark ? '#000000' : '#FFFFFF' }}>
      <LinearGradient colors={scene.sky} style={{ height: top + 10, overflow: 'hidden' }}>
        <Image source={scene.land} style={{ position: 'absolute', right: -8, bottom: 0, width: land, height: land * 0.4 }} contentFit="fill" accessible={false} />
      </LinearGradient>
      {bar(30, 12, scene.ink)}
      <View style={{ position: 'absolute', left: 0, right: 0, top, bottom: 0, borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: dark ? '#000000' : '#FFFFFF' }} />
      <View style={{ position: 'absolute', left: 10, right: 10, top: top + 10, height: 20, borderRadius: 7, backgroundColor: dark ? '#3DD68C' : '#1F8F57' }} />
      {bar(width * 0.56, top + 37, dark ? '#3A413D' : '#DCEBE2')}
      {bar(width * 0.38, top + 47, dark ? '#272C29' : '#EAF4EE')}
    </View>
  )
}

function Split({ width }: { width: number }) {
  return (
    <View style={{ width, height: SHOT }}>
      <Page width={width} dark={false} />
      <View style={{ position: 'absolute', right: 0, top: 0, width: width / 2, height: SHOT, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: 0 }}><Page width={width} dark /></View>
      </View>
    </View>
  )
}

function Throne({ width }: { width: number }) {
  return (
    <View style={{ width, height: SHOT, backgroundColor: '#151C19' }}>
      <Image source={require('@/assets/event/sky.png')} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 78 }} contentFit="cover" accessible={false} />
      <Image source={ART.royal} style={{ position: 'absolute', right: 4, top: 4, width: 74, height: 74 }} contentFit="contain" accessible={false} />
      <View style={{ position: 'absolute', left: 10, top: 12, width: 34, height: 5, backgroundColor: INK.ivory }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 74, bottom: 0, backgroundColor: '#2B3632', borderTopWidth: 2, borderColor: '#55645F' }} />
      <View style={{ position: 'absolute', left: 10, right: 10, top: 86, height: 18, backgroundColor: INK.gold }} />
    </View>
  )
}

function Tile({ label, on, onPress, width, children }: { label: string; on: boolean; onPress: () => void; width: number; children: ReactNode }) {
  const { c } = useTheme()
  return (
    <Press onPress={() => { if (!on) { haptic.select(); onPress() } }} haptics={false} scale={0.96} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}
      style={{ alignItems: 'center', gap: 10 }}>
      <View style={{ padding: 3, borderRadius: 19, borderWidth: 2.5, borderColor: on ? c.green : 'transparent' }}>
        <View style={{ width: width - 11, height: SHOT, borderRadius: 14, overflow: 'hidden' }}>
          {children}
          <View pointerEvents="none" style={{ position: 'absolute', inset: 0, borderRadius: 14, borderWidth: 1, borderColor: c.scheme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(15,61,42,0.12)' }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: on ? 0 : 1.75, borderColor: c.ink3, backgroundColor: on ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on && <Check size={13} color={c.onGreen} strokeWidth={3.6} />}
        </View>
        <T v="subhead" numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontWeight: on ? '700' : '500' }}>{label}</T>
      </View>
    </Press>
  )
}

/** `width` is the room inside the card. */
export function AppearancePicker({ width }: { width: number }) {
  const { pref, setPref } = useTheme()
  const w = Math.floor((width - 16) / 3)
  const looks: { value: ThemePref; label: string }[] = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Auto' }]
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {looks.map(l => (
        <Tile key={l.value} label={l.label} on={pref === l.value} onPress={() => setPref(l.value)} width={w}>
          {l.value === 'system' ? <Split width={w - 11} /> : <Page width={w - 11} dark={l.value === 'dark'} />}
        </Tile>
      ))}
    </View>
  )
}

/** While the event is live: the app's own look, or Doomosaur's. */
export function ThemePicker({ width, event, onChange }: { width: number; event: boolean; onChange: (event: boolean) => void }) {
  const w = Math.floor((width - 12) / 2)
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Theme" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Tile label="Original" on={!event} onPress={() => onChange(false)} width={w}><Page width={w - 11} dark={false} /></Tile>
      <Tile label="Doomosaur" on={event} onPress={() => onChange(true)} width={w}><Throne width={w - 11} /></Tile>
    </View>
  )
}
