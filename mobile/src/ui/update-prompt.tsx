import { Image } from 'expo-image'
import { Download } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { AppState, BackHandler, Linking, Modal, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, useTheme } from '@/design/theme'
import { checkForUpdate, dismissUpdate, installedVersionName, type UpdateState } from '@/lib/app-update'
import { Button, T } from './index'
import { DORMO } from './dormo'

/**
 * Tells students a newer APK is on dormosaur.xyz. Optional updates can be put off once per
 * version; builds below the published minimum cannot be dismissed.
 */
export function UpdatePrompt() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [update, setUpdate] = useState<UpdateState | null>(null)
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    let active = true
    const run = () => checkForUpdate().then(next => { if (active) setUpdate(next) }).catch(() => {})
    run()
    // Students keep the app open for days; check again when it comes back to the foreground.
    const sub = AppState.addEventListener('change', state => { if (state === 'active') run() })
    return () => { active = false; sub.remove() }
  }, [])

  useEffect(() => {
    if (!update?.required) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [update?.required])

  if (!update) return null
  const { latest, required } = update

  async function download() {
    setOpening(true)
    try {
      await Linking.openURL(latest.downloadUrl)
    } finally {
      setOpening(false)
    }
  }

  function later() {
    dismissUpdate(latest.versionCode)
    setUpdate(null)
  }

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" visible onRequestClose={required ? () => {} : later}>
      <Animated.View entering={FadeIn.duration(180)} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5,14,9,0.48)' }}>
        <Animated.View entering={FadeInDown.duration(260)} accessibilityViewIsModal
          style={{ backgroundColor: c.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: 24, paddingTop: 24, paddingBottom: insets.bottom + 20, gap: 16 }}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Image source={DORMO.jump} style={{ width: 112, height: 112 }} contentFit="contain" accessible={false} />
            <T v="title2" center accessibilityRole="header">{required ? 'Update required' : 'Update available'}</T>
            <T v="subhead" center color={c.ink2}>
              {required
                ? `This version of Dormosaur is no longer supported. Install version ${latest.versionName} to keep using the app.`
                : `Version ${latest.versionName} is ready. You have ${installedVersionName || 'an older version'}.`}
            </T>
          </View>
          {latest.notes.length > 0 && (
            <View style={{ backgroundColor: c.grouped, borderRadius: radius.md, padding: 14, gap: 8 }}>
              <T v="footnote" color={c.ink2} style={{ fontWeight: '700' }}>What’s new</T>
              {latest.notes.map(note => (
                <View key={note} style={{ flexDirection: 'row', gap: 8 }}>
                  <T v="subhead" color={c.green}>•</T>
                  <T v="subhead" style={{ flex: 1 }}>{note}</T>
                </View>
              ))}
            </View>
          )}
          <T v="footnote" center color={c.ink2}>Your classes and tasks stay. Install the download over this app.</T>
          <View style={{ gap: 10 }}>
            <Button title="Download update" icon={Download} loading={opening} onPress={download} />
            {!required && <Button title="Later" kind="ghost" size="md" onPress={later} />}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  )
}
