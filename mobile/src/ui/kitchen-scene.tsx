import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { View } from 'react-native'
import { useTheme } from '@/design/theme'
import { CELL_FAR, SCENES, lightAt, useColumnWidth } from './campus'

/** The dorm kitchen behind the Kitchen header. The clock tower stands outside its window, in the light of the student's own clock. */
export function KitchenScene({ now }: { now: Date }) {
  const { dark } = useTheme()
  const width = useColumnWidth()
  const light = lightAt(now)
  const scene = SCENES[light]
  const lampOn = dark || light === 'night'
  // The picture is 470 by 200 art pixels, pinned to the right so the window always stands beside Dormo.
  const cell = Math.max(CELL_FAR, width / 470)
  const pane = { width: 46 * cell, height: 42 * cell }
  // Small phones slide the window a little behind him, so it stays off the title.
  const tuck = Math.max(0, 390 - width) * 0.6
  const landW = 253 * cell / CELL_FAR
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -600, bottom: 0, overflow: 'hidden', backgroundColor: lampOn ? '#17332F' : '#F8EED6' }}>
      <View style={{ position: 'absolute', right: 134 * cell - tuck, bottom: 70 * cell, overflow: 'hidden', ...pane }}>
        <LinearGradient colors={dark ? scene.dim : scene.sky} style={{ position: 'absolute', inset: 0 }} />
        <Image source={scene.land} style={{ position: 'absolute', top: 8 * cell, left: pane.width * 0.5 - landW * 0.464, width: landW, height: landW * 0.4, opacity: dark && light !== 'night' ? 0.75 : 1 }} contentFit="fill" accessible={false} />
      </View>
      <Image source={lampOn ? require('@/assets/home/kitchen-night.png') : require('@/assets/home/kitchen-day.png')} style={{ position: 'absolute', right: -tuck, bottom: 0, width: 470 * cell, height: 200 * cell }} contentFit="fill" accessible={false} />
    </View>
  )
}

export function useKitchenInk(now: Date) {
  const { dark } = useTheme()
  return dark || lightAt(now) === 'night' ? { ink: '#FFFFFF', soft: '#DCE9E2' } : { ink: '#2A1B0D', soft: '#5B4327' }
}
