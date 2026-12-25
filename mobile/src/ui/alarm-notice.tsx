import * as Linking from 'expo-linking'
import { useEffect, useState } from 'react'
import { Alert, AppState, Platform, View } from 'react-native'
import { radius, useTheme } from '@/design/theme'
import { alarmAccess, ensurePermission } from '@/lib/notifications'
import { needsInstallForPush, webPushSupported } from '@/lib/web-push'
import { Button, T, haptic } from '@/ui'
import { AlarmIcon } from './icons/dormo-icons'

type Trouble = 'install' | 'ask' | 'blocked' | 'unsupported'

function onWeb(): Trouble | null {
  if (needsInstallForPush()) return 'install'
  if (!webPushSupported()) return 'unsupported'
  return Notification.permission === 'granted' ? null : Notification.permission === 'denied' ? 'blocked' : 'ask'
}

const web = Platform.OS === 'web'
const COPY: Record<Trouble, { title: string; body: string; action?: string }> = {
  install: { title: 'Add Dormosaur to your Home Screen', body: 'iPhone only sends alarms to installed apps. Tap Share, then Add to Home Screen, then open Dormosaur from there.' },
  ask: { title: web ? 'Turn on alarms for this browser' : 'Your alarms are silent', body: web ? 'You get a notification before each class and deadline.' : 'Allow notifications so Dormosaur can ring before class.', action: 'Turn on notifications' },
  blocked: { title: web ? 'Notifications are blocked' : 'Your alarms are silent', body: web ? 'Allow notifications for app.dormosaur.xyz in your browser settings, then come back.' : 'Notifications are off for Dormosaur. Turn them on in your phone settings.', action: web ? undefined : 'Open settings' },
  unsupported: { title: 'This browser can’t get alarms', body: 'Use Chrome, Edge, Firefox or Safari, or install the Android app.' },
}

/** Shows only when alarms cannot ring here, with the way to fix it. `onAllowed` runs once they can. */
export function AlarmNotice({ onAllowed }: { onAllowed: () => void }) {
  const { c, doom } = useTheme()
  // The web build is a client-only SPA, so browser APIs are safe to read on first render.
  const [trouble, setTrouble] = useState<Trouble | null>(() => (web ? onWeb() : null))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (web) return
    let live = true
    const look = () => alarmAccess().then(a => { if (live) setTrouble(a === 'on' ? null : a) }).catch(() => {})
    look()
    // Coming back from the phone's settings is the usual way this gets fixed.
    const sub = AppState.addEventListener('change', s => { if (s === 'active') look() })
    return () => { live = false; sub.remove() }
  }, [])

  if (!trouble) return null
  const { title, body, action } = COPY[trouble]

  async function fix() {
    if (busy) return
    if (trouble === 'blocked') { Linking.openSettings().catch(() => {}); return }
    setBusy(true)
    try {
      if (await ensurePermission()) { haptic.success(); onAllowed() }
    } catch {
      Alert.alert('Could not turn on notifications', 'Try again, or allow them for Dormosaur in your phone settings.')
    } finally {
      const now = web ? onWeb() : await alarmAccess().catch(() => 'ask' as const)
      setTrouble(now === 'on' ? null : now)
      setBusy(false)
    }
  }

  return (
    <View accessibilityLiveRegion="polite" style={{ padding: 18, gap: 14, borderRadius: radius.xl, backgroundColor: doom ? c.card : c.warnSoft }}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <AlarmIcon size={38} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="headline">{title}</T>
          <T v="footnote" color={c.ink2}>{body}</T>
        </View>
      </View>
      {action && <Button size="md" title={action} loading={busy} onPress={fix} />}
    </View>
  )
}
