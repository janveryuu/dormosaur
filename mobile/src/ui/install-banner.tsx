import { X } from '@/ui/icons'
import { SaveGlyph, ShareGlyph } from '@/ui/icons/dormo-icons'
import { useEffect, useState } from 'react'
import { Platform, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { fade } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { installPrompt } from '@/lib/web-shims'
import { isStandalone, needsInstallForPush } from '@/lib/web-push'
import { Button, Press, T, haptic } from '@/ui'

const DISMISS_KEY = 'dormosaur.install.dismissedAt'
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000

function snoozed() {
  const at = Number(localStorage.getItem(DISMISS_KEY) || 0)
  return Date.now() - at < SNOOZE_MS
}

/** Web only: nudges browser visitors to install Dormosaur to their home screen. */
export function InstallBanner() {
  const { c } = useTheme()
  const [mode, setMode] = useState<'ios' | 'prompt' | null>(null)

  useEffect(() => {
    if (Platform.OS !== 'web' || isStandalone() || snoozed()) return
    const update = () => setMode(needsInstallForPush() ? 'ios' : installPrompt.event ? 'prompt' : null)
    update()
    installPrompt.listeners.add(update)
    return () => { installPrompt.listeners.delete(update) }
  }, [])

  if (!mode) return null

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setMode(null)
  }

  const install = async () => {
    const event = installPrompt.event
    if (!event) return
    await event.prompt()
    const { outcome } = await event.userChoice
    if (outcome === 'accepted') haptic.success()
    installPrompt.event = null
    setMode(null)
  }

  return (
    <Animated.View entering={fade(0, 220)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingRight: 8, borderRadius: radius.lg, backgroundColor: c.card }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}>
        {mode === 'ios' ? <ShareGlyph size={23} color={c.green} /> : <SaveGlyph size={23} color={c.green} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="subhead" style={{ fontWeight: '700' }}>Get the Dormosaur app</T>
        <T v="footnote" color={c.ink2}>
          {mode === 'ios' ? 'Tap Share, then Add to Home Screen. You’ll get class alarms too.' : 'Install it for full screen and class alarms.'}
        </T>
      </View>
      {mode === 'prompt' && <Button size="sm" title="Install" onPress={install} />}
      <Press onPress={dismiss} accessibilityLabel="Hide install tip" hitSlop={8} style={{ padding: 6 }}>
        <X size={18} color={c.ink3} />
      </Press>
    </Animated.View>
  )
}
