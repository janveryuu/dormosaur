import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise, springSoft } from '@/design/motion'
import { useTheme } from '@/design/theme'
import { ChevronLeft } from '@/ui/icons'
import { IconButton, T } from '@/ui'
import { PlaceCard, type Place } from './place'
import { useKeyboardOpen } from './keyboard'

type Props = {
  step: number
  total: number
  onBack?: () => void
  /** Extra control at the right of the progress bar (e.g. add). */
  action?: ReactNode
  title: string
  sub?: string
  /** Dormo's pose. With one, the heading sits on a card beside him. */
  art?: number
  place?: Place
  children?: ReactNode
  /** Pinned under the scroll area: primary button and links. */
  footer?: ReactNode
}

/** Shared shell for onboarding steps: progress, heading, body, pinned footer. */
export function OnboardingFrame({ step, total, onBack, action, title, sub, art, place = 'hallway', children, footer }: Props) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const typing = useKeyboardOpen()
  const progress = useAnimatedStyle(() => ({ width: withSpring(`${(step / total) * 100}%`, springSoft) }))

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior="padding">
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 12, paddingBottom: 8, minHeight: insets.top + 54, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {onBack ? <IconButton icon={ChevronLeft} label="Back" onPress={onBack} /> : <View style={{ width: 8 }} />}
        <View accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of ${total}`} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c.fillStrong, overflow: 'hidden' }}>
          <Animated.View style={[{ height: '100%', borderRadius: 4, backgroundColor: c.green }, progress]} />
        </View>
        {action ?? <View style={{ width: 8 }} />}
      </View>

      <ScrollView key={step} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, gap: 24 }}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)}>
          {art ? (
            <PlaceCard place={place} art={art}>
              {({ ink, soft }) => <Heading title={title} sub={sub} ink={ink} soft={soft} />}
            </PlaceCard>
          ) : <View style={{ paddingHorizontal: 4 }}><Heading title={title} sub={sub} ink={c.ink} soft={c.ink2} /></View>}
        </Animated.View>
        {children ? <Animated.View entering={rise(1)}>{children}</Animated.View> : null}
      </ScrollView>

      {footer ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: typing ? 10 : Math.max(insets.bottom, 10) + 8 }}>
          <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} style={{ position: 'absolute', left: 0, right: 0, top: -28, height: 28 }} />
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  )
}

function Heading({ title, sub, ink, soft }: { title: string; sub?: string; ink: string; soft: string }) {
  return (
    <>
      <T v="title1" color={ink} accessibilityRole="header" maxFontSizeMultiplier={1.15}>{title}</T>
      {sub ? <T v="subhead" color={soft} maxFontSizeMultiplier={1.2} style={{ marginTop: 5, fontWeight: '600' }}>{sub}</T> : null}
    </>
  )
}
