import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { CELL, CampusScene, CampusStatusBar } from './campus'
import { Dormo, type DormoMood } from './dormo'
import { Panel } from './index'

/** Where Dormo is. Every section has its own place, 300 by 150 art pixels, with a plain left side for the words. */
const PLACES = {
  bedroom: require('@/assets/places/bedroom.png'),
  board: require('@/assets/places/board.png'),
  canteen: require('@/assets/places/canteen.png'),
  classroom: require('@/assets/places/classroom.png'),
  desk: require('@/assets/places/desk.png'),
  gate: require('@/assets/places/gate.png'),
  hallway: require('@/assets/places/hallway.png'),
  library: require('@/assets/places/library.png'),
}
export type Place = keyof typeof PLACES

/** Text colours for words on a place. The event has no picture, so it keeps the page's own. */
export function usePlaceInk() {
  const { c, dark, doom } = useTheme()
  return doom ? { ink: c.ink, soft: c.ink2 } : dark ? { ink: '#FFFFFF', soft: '#E6F0EA' } : { ink: '#0C2B1D', soft: '#1F4735' }
}

/** Fills the card it sits in. Dark mode turns the lights down, and a wash on the left keeps the words clear of the floor. */
export function PlaceScene({ place }: { place: Place }) {
  const { dark } = useTheme()
  const wash = dark ? '#0B221C' : place === 'gate' ? '#D5F0E3' : '#F3E8CC'
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: wash }}>
      <Image source={PLACES[place]} style={{ width: '100%', height: '100%' }} contentFit="cover" contentPosition="right bottom" transition={200} accessible={false} />
      {dark && <View style={{ position: 'absolute', inset: 0, backgroundColor: '#061A15', opacity: 0.56 }} />}
      <LinearGradient colors={[wash + 'D0', wash + 'A8', wash + '00']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '60%' }} />
    </View>
  )
}

type CardProps = {
  place: Place
  /** Dormo's pose. */
  art: number
  /** Screen readers hear this instead of the parts. */
  label?: string
  minHeight?: number
  /** Sits under the picture, on the plain card. */
  footer?: ReactNode
  children: (ink: { ink: string; soft: string }) => ReactNode
}

/** A card with Dormo in one of his places: words on the left, him on the right. The event keeps the words only. */
export function PlaceCard({ place, art, label, minHeight = 176, footer, children }: CardProps) {
  const { doom } = useTheme()
  const ink = usePlaceInk()
  return (
    <Panel level={2} style={[{ overflow: 'hidden' }, !doom && { borderWidth: 0 }]}>
      <View accessible={!!label} accessibilityLabel={label} style={{ minHeight: doom ? undefined : minHeight, overflow: 'hidden', justifyContent: 'center' }}>
        {!doom && <PlaceScene place={place} />}
        {!doom && <Image source={art} style={{ position: 'absolute', right: 6, bottom: -4, width: 146, height: 146 }} contentFit="contain" accessible={false} />}
        <View style={{ padding: 20, paddingRight: doom ? 20 : 146 }}>{children(ink)}</View>
      </View>
      {footer}
    </Panel>
  )
}

/** The whole campus with Dormo standing on it, filling whatever height is left above the words. `party` hangs the flags out. */
export function CampusHero({ now, mood, lines, party }: { now: Date; mood: DormoMood; lines?: string[]; party?: boolean }) {
  const { dark, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const still = useSharedValue(0)
  const size = Math.min(300, Math.round(height * 0.33))
  return (
    <View style={{ flex: 1, minHeight: insets.top + size + 24, alignItems: 'center', justifyContent: 'flex-end' }}>
      {!doom && <CampusScene now={now} scroll={still} />}
      {!doom && party && <Image source={require('@/assets/places/flags.png')} style={{ position: 'absolute', top: insets.top + 6, left: '50%', marginLeft: -180 * CELL, width: 360 * CELL, height: 60 * CELL, opacity: dark ? 0.8 : 1 }} accessible={false} />}
      <CampusStatusBar scroll={still} now={now} />
      <Dormo mood={mood} size={size} lines={lines} />
    </View>
  )
}
