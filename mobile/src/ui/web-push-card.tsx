import { BellOff, BellRing, Share } from 'lucide-react-native'
import { useState } from 'react'
import { Platform, View } from 'react-native'
import { radius, useTheme } from '@/design/theme'
import { ensurePermission } from '@/lib/notifications'
import { needsInstallForPush, webPushSupported } from '@/lib/web-push'
import { Button, T, haptic } from '@/ui'

type State = 'install' | 'ask' | 'on' | 'blocked' | 'unsupported'

function current(): State {
  if (needsInstallForPush()) return 'install'
  if (!webPushSupported()) return 'unsupported'
  if (Notification.permission === 'granted') return 'on'
  if (Notification.permission === 'denied') return 'blocked'
  return 'ask'
}

/** Web only: tells the student whether this browser can ring their alarms, and turns it on. */
export function WebPushCard() {
  const { c } = useTheme()
  // The web build is a client-only SPA, so browser APIs are safe to read on first render.
  const [state, setState] = useState<State>(() => (Platform.OS === 'web' ? current() : 'unsupported'))
  const [busy, setBusy] = useState(false)
  if (Platform.OS !== 'web' || state === 'on') return null

  const copy: Record<Exclude<State, 'on'>, { icon: typeof BellRing; title: string; body: string }> = {
    install: { icon: Share, title: 'Add Dormosaur to your Home Screen', body: 'iPhone only sends alarms to installed apps. Tap Share, then Add to Home Screen, then open Dormosaur from there.' },
    ask: { icon: BellRing, title: 'Turn on alarms for this browser', body: 'We’ll send a notification before each class and deadline.' },
    blocked: { icon: BellOff, title: 'Notifications are blocked', body: 'Allow notifications for app.dormosaur.xyz in your browser settings, then come back.' },
    unsupported: { icon: BellOff, title: 'This browser can’t get alarms', body: 'Use Chrome, Edge, Firefox or Safari, or install the Android app.' },
  }
  const { icon: Icon, title, body } = copy[state]

  async function enable() {
    if (busy) return
    setBusy(true)
    try {
      await ensurePermission()
      haptic.success()
    } finally {
      setState(current())
      setBusy(false)
    }
  }

  return (
    <View style={{ padding: 18, gap: 12, borderRadius: radius.lg, backgroundColor: c.card }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Icon size={22} color={c.green} />
        <View style={{ flex: 1, gap: 4 }}>
          <T v="headline">{title}</T>
          <T v="footnote" color={c.ink2}>{body}</T>
        </View>
      </View>
      {state === 'ask' && <Button size="md" title="Turn on notifications" loading={busy} onPress={enable} />}
    </View>
  )
}
