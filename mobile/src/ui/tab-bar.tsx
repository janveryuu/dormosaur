import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { face } from '@/design/font'
import { useTheme } from '@/design/theme'
import { Plate } from '@/event/pieces'
import { Press, haptic } from './index'
import { ClearGlass, ClearLiquid, glow, lens } from './liquid'
import { CalendarTab, HomeTab, KitchenTab, PlusIcon, SettingsTab, type DuoIcon } from './icons/dormo-icons'

const ICONS: Record<string, { icon: DuoIcon; label: string }> = {
  today: { icon: HomeTab, label: 'Today' },
  schedule: { icon: CalendarTab, label: 'Schedule' },
  kitchen: { icon: KitchenTab, label: 'Kitchen' },
  settings: { icon: SettingsTab, label: 'Settings' },
}

/** How much wider the chosen tab is than the others. */
const WIDE = 2.6
const GAP = 4
const PAD = 6

type TabState = { index: number; routes: { key: string; name: string }[] }

/** Floating glass pill: icons only, the chosen tab grows to show its name. Glass + button beside it. */
export function TabBar({ state }: { state: TabState }) {
  const { c, dark, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const [width, setWidth] = useState(0)

  const tabs = (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', padding: PAD, height: doom ? 60 : 64, gap: GAP }}>
      {!doom && width > 0 && <Lens index={state.index} count={state.routes.length} width={width - PAD * 2} />}
      {state.routes.map((r, i) => {
        const meta = ICONS[r.name]
        if (!meta) return null
        const on = state.index === i
        return (
          <Animated.View key={r.key} layout={LinearTransition.springify().damping(20).stiffness(220)} style={{ flex: on ? WIDE : 1 }}>
            <Pressable accessibilityRole="tab" accessibilityLabel={meta.label} accessibilityState={{ selected: on }}
              onPress={() => { if (!on) { haptic.select(); router.navigate(`/${r.name}` as never) } }}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: doom ? 2 : 26, backgroundColor: on && doom ? c.greenSoft : 'transparent', paddingHorizontal: 8 }}>
              <meta.icon color={on ? c.icon : doom ? c.icon2 : dark ? '#C9CFCC' : '#4B514E'} />
              {on && (
                <Animated.Text entering={FadeIn.duration(180)} allowFontScaling maxFontSizeMultiplier={1.2} numberOfLines={1}
                  style={{ fontSize: 13, ...face('700'), color: doom ? c.green : c.ink, flexShrink: 1 }}>{meta.label}</Animated.Text>
              )}
            </Pressable>
          </Animated.View>
        )
      })}
    </View>
  )

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      {doom
        ? <View style={{ flex: 1 }}><Plate metal="iron">{tabs}</Plate></View>
        : (
          <View style={{ flex: 1, borderRadius: 32, boxShadow: dark ? '0px 12px 28px -8px rgba(0,0,0,0.7)' : '0px 12px 28px -10px rgba(15,40,28,0.32), 0px 2px 6px -2px rgba(15,40,28,0.12)' }}>
            <ClearGlass round={32} />
            {tabs}
          </View>
        )}
      <Press onPress={() => router.push('/add')} accessibilityLabel="Add" scale={0.88} style={doom ? undefined : [{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' }, glow(c)]}>
        {doom
          ? <Plate metal="iron"><View style={{ width: 58, height: 60, alignItems: 'center', justifyContent: 'center' }}><PlusIcon size={27} color={c.green} /></View></Plate>
          : <><ClearLiquid /><PlusIcon size={27} /></>}
      </Press>
    </View>
  )
}

/** Slides to the chosen tab like a drop of liquid: the front edge leaves first and the back edge catches up. */
function Lens({ index, count, width }: { index: number; count: number; width: number }) {
  const { dark } = useTheme()
  const unit = (width - GAP * (count - 1)) / (count - 1 + WIDE)
  const from = index * (unit + GAP)
  const to = from + unit * WIDE
  const left = useSharedValue(from)
  const right = useSharedValue(to)
  useEffect(() => {
    const ahead = { damping: 24, stiffness: 340 }, behind = { damping: 21, stiffness: 170 }
    const forward = from > left.get()
    left.set(withSpring(from, forward ? behind : ahead))
    right.set(withSpring(to, forward ? ahead : behind))
  }, [from, to, left, right])
  const slide = useAnimatedStyle(() => ({ left: PAD + left.get(), width: Math.max(0, right.get() - left.get()) }))
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: PAD, bottom: PAD, borderRadius: 26 }, lens(dark), slide]} />
}

/** Space to leave under scroll content so it clears the floating tab bar. */
export const TAB_CLEARANCE = 110
