import '@/lib/web-shims'
import { Platform } from 'react-native'
import { LifeProvider } from '@/state/life'
import { SplashScreen, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useEffect, useState } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ThemeProvider, useTheme } from '@/design/theme'
import { AppProvider, useApp } from '@/state/app'
import { AnimatedSplash } from '@/ui/splash'
import { UpdatePrompt } from '@/ui/update-prompt'

SplashScreen.preventAutoHideAsync()

function Routes() {
  const { ready, demo, session, profile } = useApp()
  const { c, dark } = useTheme()
  const signedIn = demo || !!session
  const onboarded = demo || !!profile?.onboarding_completed

  // Native splash is hidden by AnimatedSplash on its first frame; it then covers the app while data loads.
  const [splash, setSplash] = useState(true)
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {})
  }, [c.bg])
  const overlay = splash && <AnimatedSplash ready={ready} onDone={() => setSplash(false)} />
  // Same tree shape before and after `ready`, so the splash never remounts mid-animation.
  if (!ready)
    return (
      <>
        {null}
        {overlay}
      </>
    )

  const sheet = {
    presentation: 'formSheet' as const,
    sheetGrabberVisible: true,
    sheetCornerRadius: 28,
    contentStyle: { backgroundColor: c.grouped },
  }
  const modal = { presentation: 'modal' as const, contentStyle: { backgroundColor: c.grouped } }

  return (
    <>
      <>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: c.bg },
            animation: 'default',
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && !onboarded}>
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          </Stack.Protected>
          {/* Scanner and class editor are also reachable from onboarding's schedule step. */}
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="scan" />
            <Stack.Screen name="class" options={modal} />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && onboarded}>
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="add" options={{ ...sheet, sheetAllowedDetents: [0.78, 1] }} />
            <Stack.Screen name="task" options={modal} />
            <Stack.Screen name="import-tasks" />
            <Stack.Screen name="alarms" />
            <Stack.Screen name="changes" />
            <Stack.Screen name="circles" />
            <Stack.Screen name="tasks" />
            <Stack.Screen name="profile" />
            <Stack.Screen
              name="pro"
              options={{ presentation: 'modal', contentStyle: { backgroundColor: c.bg } }}
            />
            <Stack.Screen
              name="pay"
              options={{ presentation: 'modal', contentStyle: { backgroundColor: c.grouped } }}
            />
            <Stack.Screen name="wallpaper" />
            <Stack.Screen name="widgets" />
            <Stack.Screen name="copilot" />
            <Stack.Screen name="meal-pick" options={{ ...sheet, sheetAllowedDetents: [0.7, 1] }} />
            <Stack.Screen name="recipe/[slug]" />
          </Stack.Protected>
        </Stack>
      </>
      {overlay}
      {!splash && <UpdatePrompt />}
    </>
  )
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView
      style={[{ flex: 1 }, Platform.OS === 'web' && { width: '100%', maxWidth: 540, alignSelf: 'center' }]}
    >
      <SafeAreaProvider>
        <ThemeProvider>
          <AppProvider>
            <LifeProvider>
              <Routes />
            </LifeProvider>
          </AppProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
