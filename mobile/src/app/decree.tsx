import { Image } from 'expo-image'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import { useLocalSearchParams } from 'expo-router'
import * as Sharing from 'expo-sharing'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import { useRef, useState, type ComponentRef } from 'react'
import { Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { captureRef } from 'react-native-view-shot'
import { useTheme } from '@/design/theme'
import { ART, GoldButton } from '@/event/pieces'
import { drawPoster } from '@/event/poster'
import { Field, IconButton, NavHeader, Screen, T, blackletter, haptic } from '@/ui'
import { notice } from '@/ui/notice'

const DECREES = [
  'The 7 AM class is hereby abolished.',
  'Groupmates who vanish shall be named on the title slide.',
  'Attendance is optional. Snacks are not.',
  'Asking “any questions?” at dismissal is now a crime.',
  'There shall be no quizzes on Mondays. Or any other day.',
  'The group leader shall never do everything again.',
  'Dorm Wi-Fi shall reach the last room, or heads will roll.',
  'Whoever reminds the prof about homework shall be exiled.',
  'All exams shall be open notes, open book and open aircon.',
  'Eight hours of sleep is now a major subject.',
]
const MAX = 90

/** A royal decree to post or send. Made on the phone; nothing is uploaded. */
export default function Decree() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ text?: string }>()
  const list = params.text ? [params.text.slice(0, MAX), ...DECREES] : DECREES
  const [i, setI] = useState(0)
  const [own, setOwn] = useState('')
  const [busy, setBusy] = useState<'save' | 'share' | null>(null)
  const shot = useRef<ComponentRef<typeof View>>(null)
  const words = own.trim() || list[i]
  const size = words.length > 62 ? 30 : words.length > 40 ? 35 : 41
  const turn = (by: number) => { haptic.select(); setOwn(''); setI((i + by + list.length) % list.length) }

  async function send(kind: 'save' | 'share') {
    if (busy) return
    setBusy(kind)
    try {
      if (Platform.OS === 'web') {
        const file = new File([await drawPoster(words)], 'royal-decree.png', { type: 'image/png' })
        if (kind === 'share' && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
        else {
          const url = URL.createObjectURL(file)
          Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
          setTimeout(() => URL.revokeObjectURL(url), 10000)
        }
        return
      }
      const uri = await captureRef(shot, { format: 'png', quality: 1, width: 1080, height: 1350 })
      if (kind === 'share') {
        if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this device. Save it instead.')
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share the decree' })
      } else {
        const perm = await requestPermissionsAsync(true)
        if (!perm.granted) throw new Error('Allow Photos access in Settings to save your decree.')
        await Asset.create(uri)
        haptic.success()
        notice('Saved to Photos')
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') notice(kind === 'share' ? 'Couldn’t share' : 'Couldn’t save', e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Screen grouped>
      <NavHeader title="Royal decree" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 4, gap: 18, paddingBottom: insets.bottom + 24 }}>
        <View ref={shot} collapsable={false} style={{ width: '100%', maxWidth: 400, alignSelf: 'center', aspectRatio: 0.8, backgroundColor: '#F3E9C9', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', inset: 10, borderWidth: 3, borderColor: '#A67522' }} />
          <Image source={ART.cape} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '17%' }} contentFit="fill" accessible={false} />
          <View style={{ position: 'absolute', left: 30, right: 30, top: '21%', bottom: '43%', alignItems: 'center', justifyContent: 'center' }}>
            <T center allowFontScaling={false} color="#0E1C15" style={blackletter(size)}>{words}</T>
          </View>
          <Image source={ART.royal} style={{ position: 'absolute', left: '-3%', bottom: '3%', width: '52%', aspectRatio: 1 }} contentFit="contain" accessible={false} />
          <View style={{ position: 'absolute', right: 28, bottom: '9%', width: '45%', alignItems: 'flex-end', gap: 4 }}>
            <T allowFontScaling={false} color="#4A3A12" style={{ fontSize: 13, lineHeight: 17, textAlign: 'right' }}>By order of</T>
            <T allowFontScaling={false} color="#1B5637" style={blackletter(32)}>Doomosaur</T>
            <T allowFontScaling={false} color="#4A3A12" style={{ fontSize: 13, lineHeight: 17, fontWeight: '700' }}>dormosaur.xyz</T>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton icon={ChevronLeft} label="Previous decree" onPress={() => turn(-1)} size={46} />
          <T center v="subhead" color={c.ink2} style={{ flex: 1 }}>{own.trim() ? 'Your own decree' : `Decree ${i + 1} of ${list.length}`}</T>
          <IconButton icon={ChevronRight} label="Next decree" onPress={() => turn(1)} size={46} />
        </View>
        <Field label="Or write your own" value={own} onChangeText={setOwn} maxLength={MAX} placeholder="From now on, all students shall..." returnKeyType="done" />
        <View style={{ gap: 10 }}>
          <GoldButton wide title={busy === 'share' ? 'Sealing the decree...' : 'Share decree'} disabled={!!busy} onPress={() => send('share')} />
          <GoldButton wide metal="iron" title={busy === 'save' ? 'Saving...' : 'Save image'} disabled={!!busy} onPress={() => send('save')} />
        </View>
      </ScrollView>
    </Screen>
  )
}
