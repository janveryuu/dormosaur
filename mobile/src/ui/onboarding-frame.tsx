import { ChevronLeft } from '@/ui/icons'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise, springSoft } from '@/design/motion'
import { useTheme } from '@/design/theme'
import { IconButton, T } from '@/ui'
import { useKeyboardOpen } from './keyboard'

type Props = {
  step: number
  total: number
  onBack?: () => void
  /** Extra control at the right of the progress bar (e.g. add). */
  action?: ReactNode
  hero?: ReactNode
  title: string
  sub?: string
  children?: ReactNode
  /** Pinned under the scroll area: primary button and links. */
  footer?: ReactNode
  /** Centre content vertically (welcome-style steps). */
  centered?: boolean
}

/** Shared shell for onboarding steps: progress, heading, body, pinned footer. */
export function OnboardingFrame({ step, total, onBack, action, hero, title, sub, children, footer, centered }: Props) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  // Android counts the keyboard as part of the bottom inset.
  const typing = useKeyboardOpen()
  const progress = useAnimatedStyle(() => ({ width: withSpring(`${(step / total) * 100}%`, springSoft) }))

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior="padding">
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, opacity: onBack ? 1 : 0 }} pointerEvents={onBack ? 'auto' : 'none'}>
          <IconButton icon={ChevronLeft} label="Back" tone="clear" onPress={onBack} />
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of ${total}`}
          style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.fill, overflow: 'hidden' }}>
          <Animated.View style={[{ height: '100%', borderRadius: 3, backgroundColor: c.green }, progress]} />
        </View>
        <T v="subhead" color={c.ink3} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{step} of {total}</T>
        <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{action}</View>
      </View>

      <ScrollView key={step} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 16, gap: 24, justifyContent: centered ? 'center' : 'flex-start' }}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {hero && <Animated.View entering={rise(0)} style={{ alignItems: 'center' }}>{hero}</Animated.View>}
        <Animated.View entering={rise(1)} style={{ gap: 8 }}>
          <T v="title1" center accessibilityRole="header" style={{ fontSize: 30, lineHeight: 36 }}>{title}</T>
          {sub ? <T v="callout" color={c.ink2} center style={{ lineHeight: 22 }}>{sub}</T> : null}
        </Animated.View>
        {children ? <Animated.View entering={rise(2)}>{children}</Animated.View> : null}
      </ScrollView>

      {footer ? <View style={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: typing ? 12 : insets.bottom + 12, gap: 4 }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  )
}
