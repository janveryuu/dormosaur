import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { Asset as BundledAsset } from 'expo-asset'
import { Image } from 'expo-image'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { Asset as LibraryAsset, requestPermissionsAsync } from 'expo-media-library'
import { router, useLocalSearchParams } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { proApi, type PaidPlan, type Wallet } from '@/lib/api'
import { PLANS, WALLETS, pro } from '@/lib/pro'
import { Button, Field, NavHeader, Panel, Press, Segmented, T, haptic } from '@/ui'
import { Label } from '@/ui/choice'
import { Check } from '@/ui/icons'
import { CopyGlyph, PrivacyIcon, ReceiptIcon, SaveGlyph } from '@/ui/icons/dormo-icons'
import { useKeyboardOpen } from '@/ui/keyboard'
import { useMyPro } from '@/ui/pro-gate'

type Draft = { plan: PaidPlan; wallet: Wallet; step: 1 | 2; txn: string; key: string }
const MAX_RECEIPT_BYTES = 850 * 1024
const newKey = () => `pay-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** Two steps: pay with a QR code, then upload the receipt for review. Progress survives app restarts. */
export default function Pay() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ plan?: string }>()
  const { status, userId, demo } = useMyPro()
  const draftKey = userId ? `dormosaur.pay.draft.v1.${userId}` : 'dormosaur.pay.draft.v1'
  const initialPlan = (PLANS.some(p => p.id === params.plan) ? params.plan : 'semester') as PaidPlan
  const [d, setD] = useState<Draft>({ plan: initialPlan, wallet: 'gcash', step: 1, txn: '', key: newKey() })
  const [receipt, setReceipt] = useState<{ uri: string; dataUrl: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loaded = useRef(false)
  const plan = PLANS.find(p => p.id === d.plan)!
  const wallet = WALLETS.find(w => w.id === d.wallet)!
  const refReady = Boolean(status?.referenceCode)
  const ref = status?.referenceCode ?? 'Getting your code'
  const typing = useKeyboardOpen()

  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current) }, [])

  // Restore an unfinished payment (same plan & user) so a dropped connection never means paying twice.
  useEffect(() => {
    loaded.current = false
    AsyncStorage.getItem(draftKey).then(raw => {
      const saved = raw ? (JSON.parse(raw) as Draft) : null
      if (saved && saved.plan === initialPlan) setD(saved)
    }).catch(() => {}).finally(() => { loaded.current = true })
  }, [draftKey, initialPlan])
  useEffect(() => { if (loaded.current) AsyncStorage.setItem(draftKey, JSON.stringify(d)).catch(() => {}) }, [d, draftKey])
  const set = (p: Partial<Draft>) => setD(prev => ({ ...prev, ...p }))

  const copy = async () => {
    if (!refReady) return
    await Clipboard.setStringAsync(ref)
    haptic.success(); setCopied(true)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(false), 1800)
  }

  const saveQr = async () => {
    if (Platform.OS === 'web') {
      // Browsers have no photo library: download the QR file instead.
      const [asset] = await BundledAsset.loadAsync(wallet.qr).catch(() => [])
      const href = asset?.localUri ?? asset?.uri
      if (!href) { Alert.alert('Not saved', 'We could not download the QR code. Take a screenshot instead.'); return }
      const link = document.createElement('a')
      link.href = href
      link.download = `${wallet.name}-qr.png`
      link.click()
      haptic.success()
      return
    }
    try {
      const perm = await requestPermissionsAsync(true)
      if (!perm.granted) { Alert.alert('Photo access needed', 'Allow Dormosaur to save photos, then try again.'); return }
      const [asset] = await BundledAsset.loadAsync(wallet.qr)
      if (!asset.localUri) throw new Error()
      await LibraryAsset.create(asset.localUri)
      haptic.success()
      Alert.alert('QR saved to Photos', `Open ${wallet.name}, choose Scan QR, then upload it from your gallery.`)
    } catch {
      Alert.alert('Not saved', 'We could not save the QR code. Take a screenshot instead.')
    }
  }

  const pickReceipt = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) { Alert.alert('Photo access needed', 'Allow photo access to attach your receipt.'); return }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
      const a = res.canceled ? null : res.assets[0]
      if (!a) return
      // Receipts stay readable at <= 1400px while remaining strictly under server 900 KB limit.
      const edges = [1400, 1080]
      const qualities = [0.8, 0.65, 0.5]
      let out: { uri: string; base64?: string } | null = null
      for (const edge of edges) {
        const long = Math.max(a.width, a.height)
        let ctx = ImageManipulator.manipulate(a.uri)
        if (long > edge) ctx = ctx.resize(a.width >= a.height ? { width: edge } : { height: edge })
        const rendered = await ctx.renderAsync()
        for (const q of qualities) {
          const candidate = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: q, base64: true })
          out = candidate
          if (candidate.base64 && candidate.base64.length * 0.75 <= MAX_RECEIPT_BYTES) break
        }
        if (out?.base64 && out.base64.length * 0.75 <= MAX_RECEIPT_BYTES) break
      }
      if (!out?.base64) throw new Error('Could not read that screenshot.')
      if (out.base64.length * 0.75 > MAX_RECEIPT_BYTES) {
        Alert.alert('Image too large', 'Please pick or crop a smaller receipt screenshot (under 900 KB).')
        return
      }
      setReceipt({ uri: out.uri, dataUrl: `data:image/jpeg;base64,${out.base64}` })
      haptic.select()
    } catch {
      Alert.alert('Could not use that image', 'Please pick another screenshot of your receipt.')
    }
  }

  const txn = d.txn.replace(/\s+/g, '').toUpperCase()
  const txnOk = /^[A-Z0-9-]{6,40}$/.test(txn)

  const submit = async () => {
    if (busy || !receipt || !txnOk || !userId) return
    setBusy(true)
    try {
      if (demo) throw new Error('Sign in to submit a payment.')
      const next = await proApi.submitPayment({ plan: d.plan, wallet: d.wallet, transactionRef: txn, receipt: receipt.dataUrl, idempotencyKey: d.key })
      pro.apply(userId, next)
      await AsyncStorage.removeItem(draftKey).catch(() => {})
      haptic.success()
      Alert.alert('Receipt sent', 'We’ll check it and turn on Pro, usually within 24 hours. You’ll get a notification.', [
        { text: 'OK', onPress: () => router.dismissTo('/pro') },
      ])
    } catch (e) {
      haptic.warn()
      Alert.alert('Not sent yet', e instanceof Error ? e.message : 'Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const wallets = <Segmented tall value={d.wallet} options={WALLETS.map(w => ({ value: w.id, label: w.name }))} onChange={w => set({ wallet: w })} />

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior="padding">
      <NavHeader title={d.step === 1 ? 'Pay with QR' : 'Send your receipt'} onBack={d.step === 2 ? () => set({ step: 1 }) : undefined} />
      <ScrollView key={d.step} style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 24, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
        <Steps step={d.step} />

        {d.step === 1 ? (
          <>
            {/* The amount and code come first: a payment without the code is hard to match. */}
            <Animated.View entering={rise(0)}>
              <Panel level={2} style={{ padding: 20, gap: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
                  <View style={{ flex: 1, gap: 1 }}>
                    <T v="subhead" color={c.ink2} style={{ fontWeight: '600' }}>Send exactly</T>
                    <T v="numeric" maxFontSizeMultiplier={1.1}>₱{plan.amount}</T>
                  </View>
                  <View style={{ alignItems: 'flex-end', paddingBottom: 6 }}>
                    <T v="headline">{plan.name}</T>
                    <T v="footnote" color={c.ink2}>{plan.length}</T>
                  </View>
                </View>
                <View style={{ gap: 8 }}>
                  <T v="subhead" color={c.ink2} style={{ fontWeight: '600' }}>Put this code in the note</T>
                  <Press onPress={copy} disabled={!refReady} scale={0.97} accessibilityLabel={refReady ? `Copy code ${ref}` : 'Getting your code'}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 56, paddingLeft: 18, paddingRight: 14, borderRadius: radius.md, backgroundColor: c.greenSoft }}>
                    <T v="title3" color={c.greenInk} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, letterSpacing: refReady ? 1 : 0, fontVariant: ['tabular-nums'] }}>{ref}</T>
                    {refReady && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {copied ? <Check size={18} color={c.green} strokeWidth={3.2} /> : <CopyGlyph size={20} color={c.green} />}
                        <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{copied ? 'Copied' : 'Copy'}</T>
                      </View>
                    )}
                  </Press>
                </View>
              </Panel>
            </Animated.View>

            <Animated.View entering={rise(1)} style={{ gap: 14 }}>
              {wallets}
              <Panel style={{ padding: 14, gap: 14, alignItems: 'center' }}>
                <Animated.View key={d.wallet} entering={fade(0, 200)} style={{ width: '100%', maxWidth: 280, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                  <Image source={wallet.qr} style={{ width: '100%', aspectRatio: { gcash: 720 / 1113, maya: 720 / 795, maribank: 720 / 687, gotyme: 720 / 878 }[d.wallet] }} contentFit="contain" accessibilityLabel={`${wallet.name} payment QR code`} />
                </Animated.View>
                <Button title={Platform.OS === 'web' ? 'Download QR' : 'Save QR to Photos'} icon={SaveGlyph} kind="secondary" size="md" onPress={saveQr} style={{ alignSelf: 'stretch' }} />
              </Panel>
              <T v="footnote" color={c.ink2} center>Any bank or e-wallet can scan these. Screenshot your receipt after.</T>
            </Animated.View>
          </>
        ) : (
          <Animated.View entering={fade(0, 200)} style={{ gap: 24 }}>
            <Press onPress={pickReceipt} scale={0.98} accessibilityLabel={receipt ? 'Change receipt screenshot' : 'Add receipt screenshot'}>
              <Panel level={2} style={{ overflow: 'hidden' }}>
                {receipt ? (
                  <>
                    <Image source={{ uri: receipt.uri }} style={{ width: '100%', height: 320, backgroundColor: c.fill }} contentFit="contain" />
                    <View style={{ position: 'absolute', right: 12, bottom: 12, paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'center' }}>
                      <T v="subhead" color="#FFFFFF" style={{ fontWeight: '700' }}>Change</T>
                    </View>
                  </>
                ) : (
                  <View style={{ alignItems: 'center', gap: 4, paddingVertical: 34, paddingHorizontal: 20 }}>
                    <ReceiptIcon size={72} />
                    <T v="title3" center style={{ marginTop: 10 }}>Add your receipt</T>
                    <T v="subhead" color={c.ink2} center>A screenshot from the app you paid with</T>
                  </View>
                )}
              </Panel>
            </Press>

            <View style={{ gap: 8 }}><Label>Paid with</Label>{wallets}</View>

            <View style={{ gap: 6 }}>
              <Field label="Reference number on your receipt" value={d.txn} onChangeText={t => set({ txn: t.slice(0, 40) })} placeholder="1234 567 891011"
                autoCapitalize="characters" autoCorrect={false} keyboardType={Platform.OS === 'ios' ? 'default' : 'visible-password'} returnKeyType="done" />
              {!!d.txn && !txnOk && <T v="footnote" color={c.danger} accessibilityLiveRegion="polite" style={{ marginLeft: 4 }}>Use the letters and numbers next to “Ref No.” on your receipt.</T>}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 }}>
              <PrivacyIcon size={30} />
              <T v="footnote" color={c.ink2} style={{ flex: 1 }}>Your receipt stays private. We only use it to confirm this payment.</T>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: typing ? 10 : Math.max(insets.bottom, 10) + 8 }}>
        <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} style={{ position: 'absolute', left: 0, right: 0, top: -28, height: 28 }} />
        {d.step === 1
          ? <Button title="I’ve paid" onPress={() => { haptic.select(); set({ step: 2 }) }} />
          : <Button title="Send for review" onPress={submit} loading={busy} disabled={!receipt || !txnOk} />}
      </View>
    </KeyboardAvoidingView>
  )
}

function Steps({ step }: { step: 1 | 2 }) {
  const { c } = useTheme()
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of 2`} style={{ flexDirection: 'row', gap: 8 }}>
      {['Pay', 'Send receipt'].map((label, i) => {
        const on = step > i
        return (
          <View key={label} style={{ flex: 1, gap: 8 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: on ? c.green : c.fillStrong }} />
            <T v="footnote" color={on ? c.ink : c.ink2} style={{ fontWeight: '700' }}>{label}</T>
          </View>
        )
      })}
    </View>
  )
}
