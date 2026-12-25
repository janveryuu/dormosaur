import { Image } from 'expo-image'
import { View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeason } from '@/event/season'
import { greeting } from '@/lib/time'
import { CELL, CampusScene, PeekingDormo, useSkyInk } from './campus'
import { T } from './index'

const DORMO_W = (592 / 6) * CELL
const DORMO_H = (468 / 6) * CELL
/** How far his paws hang over the edge of the card. */
const PAW_W = 23 * CELL
const PAW_H = 15 * CELL
const GRIP = 6 * CELL

type Props = { name?: string; now: Date; line: string; scroll: SharedValue<number>; hiding: boolean }

export function HomeBanner({ name, now, line, scroll, hiding }: Props) {
  const insets = useSafeAreaInsets()
  const { ink, soft } = useSkyInk(now)
  return (
    <View style={{ marginHorizontal: -20, minHeight: insets.top + 254 }}>
      <CampusScene now={now} scroll={scroll} />

      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 122 }}>
        <T v="subhead" color={soft} style={{ fontWeight: '600' }}>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
        <T v="largeTitle" color={ink} accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.2} style={{ marginTop: 2 }}>{greeting(now)}{name ? `,\n${name}` : ''}</T>
        <T v="subhead" color={soft} style={{ marginTop: 4, fontWeight: '600' }}>{line}</T>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', right: 20, bottom: -3 }}>
        <PeekingDormo hiding={hiding} width={DORMO_W} height={DORMO_H} art={require('@/assets/home/dormo-peek.png')} blinkArt={require('@/assets/home/dormo-peek-blink.png')} label="Dormo, peeking over your next class. Tap to make him duck." />
      </View>
    </View>
  )
}

/** His paws, drawn after the card so they hold its edge. */
export function DormoPaws() {
  const { saved } = useSeason()
  if (saved.farewell && saved.costume) return null
  return (
    <View pointerEvents="none" collapsable={false} style={{ position: 'absolute', right: 0, top: GRIP - PAW_H, width: DORMO_W, height: PAW_H }}>
      {[2, DORMO_W - PAW_W - 10].map(left => <Image key={left} source={require('@/assets/home/dormo-paw.png')} style={{ position: 'absolute', left, width: PAW_W, height: PAW_H }} accessible={false} />)}
    </View>
  )
}
