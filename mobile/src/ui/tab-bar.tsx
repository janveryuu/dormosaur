import { BlurView } from 'expo-blur'
import { router } from 'expo-router'
import { Platform, Pressable, View } from 'react-native'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { face } from '@/design/font'
import { elevation, useTheme } from '@/design/theme'
import { Plate } from '@/event/pieces'
import { Press, haptic } from './index'
import { Liquid, glow } from './liquid'
import { CalendarTab, HomeTab, KitchenTab, PlusIcon, SettingsTab, type DuoIcon } from './icons/dormo-icons'

const ICONS: Record<string, { icon: DuoIcon; label: string }> = {
  today: { icon: HomeTab, label: 'Today' },
  schedule: { icon: CalendarTab, label: 'Schedule' },
  kitchen: { icon: KitchenTab, label: 'Kitchen' },
  settings: { icon: SettingsTab, label: 'Settings' },
}

type Props = { state: { index: number; routes: { key: string; name: string }[] } }

/** Floating glass pill: icons only, the chosen tab grows to show its name. Glass + button beside it. */
export function TabBar({ state }: Props) {
  const { c, dark, doom } = useTheme()
  const insets = useSafeAreaInsets()

  const glass = (child: React.ReactNode, style: object) => doom ? (
    <View style={[style, { borderRadius: 0 }]}><Plate metal="iron">{child}</Plate></View>
  ) : (
    <View style={[{ overflow: 'hidden', borderWidth: 1, borderColor: c.glassBorder }, elevation(c, 3), style]}>
      {Platform.OS === 'ios'
        ? <BlurView intensity={60} tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={{ position: 'absolute', inset: 0 }} />
        : <View style={{ position: 'absolute', inset: 0, backgroundColor: dark ? 'rgba(24,26,25,0.96)' : 'rgba(255,255,255,0.97)' }} />}
      {child}
    </View>
  )

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: 16, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      {glass(
        <View style={{ flexDirection: 'row', padding: 6, height: doom ? 60 : 64, gap: 4 }}>
          {state.routes.map((r, i) => {
            const meta = ICONS[r.name]
            if (!meta) return null
            const on = state.index === i
            return (
              <Animated.View key={r.key} layout={LinearTransition.springify().damping(20).stiffness(220)} style={{ flex: on ? 2.6 : 1 }}>
                <Pressable accessibilityRole="tab" accessibilityLabel={meta.label} accessibilityState={{ selected: on }}
                  onPress={() => { if (!on) { haptic.select(); router.navigate(`/${r.name}` as never) } }}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: doom ? 2 : 26, backgroundColor: on ? c.greenSoft : 'transparent', paddingHorizontal: 8 }}>
                  <meta.icon color={on ? c.green : c.ink2} />
                  {on && (
                    <Animated.Text entering={FadeIn.duration(180)} allowFontScaling maxFontSizeMultiplier={1.2} numberOfLines={1}
                      style={{ fontSize: 13, ...face('700'), color: c.green, flexShrink: 1 }}>{meta.label}</Animated.Text>
                  )}
                </Pressable>
              </Animated.View>
            )
          })}
        </View>,
        { flex: 1, borderRadius: 32 },
      )}
      <Press onPress={() => router.push('/add')} accessibilityLabel="Add" scale={0.88} style={doom ? undefined : [{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.jewel, alignItems: 'center', justifyContent: 'center' }, glow(c)]}>
        {doom
          ? <Plate metal="iron"><View style={{ width: 58, height: 60, alignItems: 'center', justifyContent: 'center' }}><PlusIcon size={27} color={c.green} /></View></Plate>
          : <><Liquid /><PlusIcon size={27} color={c.onGreen} /></>}
      </Press>
    </View>
  )
}

/** Space to leave under scroll content so it clears the floating tab bar. */
export const TAB_CLEARANCE = 110
