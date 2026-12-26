import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { useTheme } from '@/design/theme'
import { Button, T } from '@/ui'
import { useNow } from '@/ui/blocks'
import { CampusHero } from '@/ui/place'

/** First screen for signed-out users: campus, at the hour it is outside. */
export default function Welcome() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const now = useNow(60000)

  return (
    <ScrollView style={{ backgroundColor: c.grouped }} contentContainerStyle={{ flexGrow: 1 }} bounces={false} showsVerticalScrollIndicator={false}>
      <CampusHero now={now} mood="jump" lines={['Hi! I’m Dormo.', 'Ready for class?']} />

      <View style={{ paddingHorizontal: 24, paddingTop: 44, paddingBottom: insets.bottom + 16, gap: 30 }}>
        <Animated.View entering={rise(1)} style={{ alignItems: 'center', gap: 6 }}>
          <T v="largeTitle" center accessibilityRole="header" style={{ fontSize: 42, lineHeight: 48, letterSpacing: -1.4 }}>Dormosaur</T>
          <T v="body" color={c.ink2} center style={{ maxWidth: 230 }}>Classes, alarms and dorm meals in one place.</T>
        </Animated.View>

        <Animated.View entering={rise(3)} style={{ gap: 12 }}>
          <Button title="Get started" onPress={() => router.push('/sign-up')} />
          <Button title="I have an account" kind="secondary" onPress={() => router.push('/sign-in')} />
          <Animated.View entering={fade(500)}><T v="footnote" color={c.ink2} center style={{ marginTop: 4 }}>No ads. Works offline.</T></Animated.View>
        </Animated.View>
      </View>
    </ScrollView>
  )
}
