import { BlurView } from 'expo-blur'
import type { SFSymbol } from 'expo-symbols'
import { router } from 'expo-router'
import { CalendarDays, ChefHat, House, Plus, Settings, type LucideIcon } from 'lucide-react-native'
import { Platform, Pressable, View } from 'react-native'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { elevation, useTheme } from '@/design/theme'
import { Plate } from '@/event/pieces'
import { Press, haptic } from './index'
import { Sym } from './symbol'

const ICONS: Record<string, { icon: LucideIcon; sf: [SFSymbol, SFSymbol]; label: string }> = {
  today: { icon: House, sf: ['house', 'house.fill'], label: 'Today' },
  schedule: { icon: CalendarDays, sf: ['calendar', 'calendar'], label: 'Schedule' },
  kitchen: { icon: ChefHat, sf: ['fork.knife', 'fork.knife'], label: 'Kitchen' },
  settings: { icon: Settings, sf: ['gearshape', 'gearshape.fill'], label: 'Settings' },
}

type Props = { state: { index: number; routes: { key: string; name: string }[] } }

/** Floating glass pill: icons only, the chosen tab grows to show its name. Glass + button beside it. */
export function TabBar({ state }: Props) {
  const { c, dark, doom } = useTheme()
  const insets = useSafeAreaInsets()

  const glass = (child: React.ReactNode, style: object, tint?: string) => doom ? (
    <View style={[style, { borderRadius: 0 }]}><Plate metal="iron">{child}</Plate></View>
  ) : (
    <View style={[{ overflow: 'hidden', borderWidth: 1, borderColor: c.glassBorder }, elevation(c, 3), style]}>
      {Platform.OS === 'ios'
        ? <BlurView intensity={60} tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={{ position: 'absolute', inset: 0 }} />
        : <View style={{ position: 'absolute', inset: 0, backgroundColor: dark ? 'rgba(24,26,25,0.96)' : 'rgba(255,255,255,0.97)' }} />}
      {tint && <View style={{ position: 'absolute', inset: 0, backgroundColor: tint }} />}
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
              <Animated.View key={r.key} layout={LinearTransition.springify().damping(20).stiffness(220)} style={{ flex: on ? 2.1 : 1 }}>
                <Pressable accessibilityRole="tab" accessibilityLabel={meta.label} accessibilityState={{ selected: on }}
                  onPress={() => { if (!on) { haptic.select(); router.navigate(`/${r.name}` as never) } }}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: doom ? 2 : 26, backgroundColor: on ? c.greenSoft : 'transparent', paddingHorizontal: 8 }}>
                  <Sym name={meta.sf[on ? 1 : 0]} fallback={meta.icon} size={22} color={on ? c.green : c.ink2} weight={on ? 'semibold' : 'regular'} />
                  {on && (
                    <Animated.Text entering={FadeIn.duration(180)} allowFontScaling maxFontSizeMultiplier={1.2} numberOfLines={1}
                      style={{ fontSize: 13, fontWeight: '700', color: c.green, flexShrink: 1 }}>{meta.label}</Animated.Text>
                  )}
                </Pressable>
              </Animated.View>
            )
          })}
        </View>,
        { flex: 1, borderRadius: 32 },
      )}
      <Press onPress={() => router.push('/add')} accessibilityLabel="Add" scale={0.88} style={{ borderRadius: 32 }}>
        {glass(
          <View style={{ width: doom ? 58 : 64, height: doom ? 60 : 64, alignItems: 'center', justifyContent: 'center' }}>
            <Sym name="plus" fallback={Plus} size={26} color={dark ? c.green : c.greenInk} weight="semibold" />
          </View>,
          { width: 64, height: 64, borderRadius: 32, borderColor: dark ? c.glassBorder : 'rgba(255,255,255,0.9)' },
          dark ? 'rgba(61,214,140,0.18)' : 'rgba(47,174,107,0.26)',
        )}
      </Press>
    </View>
  )
}

/** Space to leave under scroll content so it clears the floating tab bar. */
export const TAB_CLEARANCE = 110
