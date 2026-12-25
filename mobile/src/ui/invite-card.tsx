import * as Clipboard from 'expo-clipboard'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import * as Sharing from 'expo-sharing'
import { useRef, useState, type ComponentRef } from 'react'
import { Platform, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { captureRef } from 'react-native-view-shot'
import { radius, useTheme } from '@/design/theme'
import { BottomSheet } from './bottom-sheet'
import { CopyGlyph, SaveGlyph, SendGlyph } from './icons/dormo-icons'
import { Button, T, haptic } from './index'
import { notice } from './notice'

const INK = '#0F3D2A'

/** A downloadable invite card: dino, name, QR and the 6-letter code. */
export function InviteCardSheet({ code, name, left, open, onClose, onCancel }: { code: string; name: string; left: string; open: boolean; onClose: () => void; onCancel: () => void }) {
  const { c } = useTheme()
  const shot = useRef<ComponentRef<typeof View>>(null)
  const [busy, setBusy] = useState<'save' | 'share' | null>(null)
  const capture = () => captureRef(shot, { format: 'png', quality: 1, width: 1080 })

  async function save() {
    setBusy('save')
    try {
      const perm = await requestPermissionsAsync(true)
      if (!perm.granted) throw new Error('Allow Photos access in Settings to save your card.')
      await Asset.create(await capture())
      haptic.success()
      notice('Saved to Photos', 'Send it to your friend. They can scan the QR or type the code.')
    } catch (e) {
      notice('Couldn’t save', e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(null)
    }
  }

  async function share() {
    setBusy('share')
    if (Platform.OS === 'web') {
      // The browser can't snapshot this card, so share the code as text.
      const text = `Add me on Dormosaur! Open Circles and enter code ${code}. It expires in 15 minutes.`
      try {
        if (navigator.share) await navigator.share({ title: 'Dormosaur invite', text })
        else { await Clipboard.setStringAsync(text); notice('Invite copied', 'Paste it to your friend.') }
      } catch { /* Share sheet dismissed. */ } finally { setBusy(null) }
      return
    }
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this device.')
      await Sharing.shareAsync(await capture(), { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share invite' })
    } catch (e) {
      notice('Couldn’t share', e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Invite a friend" subtitle={`Code works for ${left} more`}>
      <View ref={shot} collapsable={false} style={{ borderRadius: radius.xl, overflow: 'hidden' }}>
        <LinearGradient colors={['#E4F6EB', '#B9EACB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 22, alignItems: 'center', gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch' }}>
            <Image source={require('@/assets/mascots/dormosaur-greeting.webp')} style={{ width: 64, height: 64 }} contentFit="contain" accessible={false} />
            <View style={{ flex: 1 }}>
              <T v="subhead" color="#2E5C45" style={{ fontWeight: '600' }}>Dormosaur Circles</T>
              <T v="title2" color={INK} numberOfLines={2}>Add {name} as a friend</T>
            </View>
          </View>
          <View style={{ padding: 16, borderRadius: 24, backgroundColor: '#FFFFFF' }}>
            <QRCode value={`dormosaur://circles?code=${code}`} size={188} color={INK} backgroundColor="#FFFFFF" ecl="M" />
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignSelf: 'stretch' }}>
            {code.split('').map((ch, i) => (
              <View key={i} style={{ flex: 1, aspectRatio: 0.82, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.75)', alignItems: 'center', justifyContent: 'center' }}>
                <T style={{ fontSize: 22, lineHeight: 26, fontWeight: '800', color: INK }}>{ch}</T>
              </View>
            ))}
          </View>
          <T v="footnote" color="#2E5C45" center>Scan with your camera or type the code in Circles.{'\n'}Expires 15 minutes after it was made.</T>
        </LinearGradient>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {Platform.OS !== 'web' && <Button size="md" kind="secondary" icon={SaveGlyph} title="Save" style={{ flex: 1 }} loading={busy === 'save'} disabled={!!busy} onPress={save} />}
        <Button size="md" icon={SendGlyph} title="Share" style={{ flex: 1 }} loading={busy === 'share'} disabled={!!busy} onPress={share} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button size="sm" kind="ghost" icon={CopyGlyph} title="Copy code" style={{ flex: 1 }} onPress={() => Clipboard.setStringAsync(code).then(() => { haptic.success(); notice('Code copied') })} />
        <Button size="sm" kind="ghost" title="Cancel code" style={{ flex: 1 }} onPress={onCancel} />
      </View>
      <T v="footnote" color={c.ink2} center>Only share with people you know. Anyone with the code can add you.</T>
    </BottomSheet>
  )
}
