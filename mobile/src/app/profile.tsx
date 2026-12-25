import * as ImagePicker from 'expo-image-picker'
import { LinearGradient } from 'expo-linear-gradient'
import { router, useNavigation, usePreventRemove } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { avatar, useAvatar } from '@/lib/avatar'
import { YEARS } from '@/lib/schools'
import { useApp } from '@/state/app'
import { Button, Chip, Field, NavHeader, Panel, Press, T, haptic } from '@/ui'
import { Avatar, initialsOf } from '@/ui/avatar'
import { useNow } from '@/ui/blocks'
import { BottomSheet, SheetOption } from '@/ui/bottom-sheet'
import { CampusScene, useSkyInk } from '@/ui/campus'
import { Check, ChevronRight } from '@/ui/icons'
import { CameraGlyph, CameraIcon, CommuteIcon, DormIcon, PhotoIcon, SchoolIcon, TrashGlyph } from '@/ui/icons/dormo-icons'
import { useKeyboardOpen } from '@/ui/keyboard'
import { SchoolSearch } from '@/ui/school-search'

const NAME_MAX = 40
// Letters (any language), spaces, apostrophes, hyphens and periods: "O'Brien", "Dela Cruz-Santos", "Ma. Clara".
const NAME_OK = /^[\p{L}\p{M}][\p{L}\p{M} '’.-]*$/u
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Edit photo, name, school, year level and dorm. Opened from Settings. */
export default function Profile() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation()
  const { profile, saveProfile, session, demo } = useApp()
  const userId = session?.user.id ?? (demo ? 'demo' : undefined)
  const photo = useAvatar(userId, demo)

  const initial = {
    name: profile?.name ?? '',
    school: profile?.school ?? '',
    year: profile?.year ?? '',
    isDorm: profile?.is_dorm_student ?? true,
    dorm: profile?.dorm ?? '',
  }
  const [name, setName] = useState(initial.name)
  const [school, setSchool] = useState(initial.school)
  const [year, setYear] = useState(initial.year)
  const [isDorm, setIsDorm] = useState(initial.isDorm)
  const [dorm, setDorm] = useState(initial.dorm)
  const [schoolOpen, setSchoolOpen] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const typing = useKeyboardOpen()

  const cleanName = tidy(name)
  const nameError = !cleanName ? 'Please enter your name.' : !NAME_OK.test(cleanName) ? 'Use letters only. Apostrophes and hyphens are fine.' : ''
  const dirty = cleanName !== tidy(initial.name) || school !== initial.school || year !== initial.year || isDorm !== initial.isDorm || (isDorm && tidy(dorm) !== tidy(initial.dorm))

  // Ask before throwing away unsaved edits (back button, swipe or Android back).
  const [allowLeave, setAllowLeave] = useState(false)
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (navTimer.current) clearTimeout(navTimer.current) }, [])
  usePreventRemove(dirty && !allowLeave, ({ data }) => {
    Alert.alert('Discard changes?', 'Your edits to your profile have not been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => { setAllowLeave(true); navigation.dispatch(data.action) } },
    ])
  })

  const save = async () => {
    if (saving || nameError) return
    setSaving(true)
    try {
      const ok = await saveProfile({
        name: cleanName, initials: initialsOf(cleanName), school: tidy(school), year,
        is_dorm_student: isDorm, dorm: isDorm ? tidy(dorm) : '',
      })
      if (!ok) {
        setSaving(false)
        return
      }
      haptic.success()
      setSaved(true)
      setAllowLeave(true)
      navTimer.current = setTimeout(() => { if (router.canGoBack()) router.back() }, 550)
    } catch {
      Alert.alert('Not saved', 'We could not save your profile. Check your connection and try again.')
      setSaving(false)
    }
  }

  const pickPhoto = async (source: 'camera' | 'library') => {
    setPhotoOpen(false)
    if (!userId) return
    try {
      const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        Alert.alert(source === 'camera' ? 'Camera access needed' : 'Photo access needed', 'Allow access in your phone settings to set a profile picture.')
        return
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 }
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts)
      const asset = res.canceled ? null : res.assets[0]
      if (!asset) return
      setPhotoBusy(true)
      await avatar.save(userId, asset, demo)
      haptic.success()
    } catch (e) {
      Alert.alert('Photo not saved', e instanceof Error && e.message ? e.message : 'Please try again in a moment.')
    } finally {
      setPhotoBusy(false)
    }
  }

  const removePhoto = async () => {
    setPhotoOpen(false)
    if (!userId) return
    setPhotoBusy(true)
    try { await avatar.remove(userId, demo); haptic.success() }
    catch { Alert.alert('Not removed', 'We could not remove your photo. Please try again.') }
    finally { setPhotoBusy(false) }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior="padding">
      <NavHeader title="Profile" />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 26, paddingBottom: dirty || saved ? 36 : insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <Animated.View entering={rise(0)}>
          <IdCard name={cleanName} school={school} meta={[year, isDorm ? tidy(dorm) || 'Dorm life' : 'Commuter'].filter(Boolean).join(' · ')} busy={photoBusy} hasPhoto={!!photo} onPhoto={() => setPhotoOpen(true)} />
        </Animated.View>

        <Animated.View entering={rise(1)} style={{ gap: 6 }}>
          <Field label="Name" value={name} onChangeText={t => setName(t.slice(0, NAME_MAX))} maxLength={NAME_MAX} placeholder="Your name"
            autoComplete="name" textContentType="name" autoCapitalize="words" autoCorrect={false} returnKeyType="done" />
          {!!nameError && <T v="footnote" color={c.danger} accessibilityLiveRegion="polite" style={{ marginLeft: 4 }}>{nameError}</T>}
        </Animated.View>

        <Animated.View entering={rise(2)} style={{ gap: 6 }}>
          <Label>School</Label>
          <Press onPress={() => setSchoolOpen(true)} scale={0.98} accessibilityLabel={school ? `School: ${school}. Tap to change` : 'Choose your school'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: c.fill }}>
            <SchoolIcon size={36} />
            <T v="body" color={school ? c.ink : c.ink2} numberOfLines={2} style={{ flex: 1, fontWeight: school ? '600' : '400' }}>{school || 'Choose your school'}</T>
            <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />
          </Press>
        </Animated.View>

        <Animated.View entering={rise(3)} style={{ gap: 8 }}>
          <Label>Year level</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {YEARS.map(y => <Chip key={y} label={y} on={year === y} onPress={() => setYear(year === y ? '' : y)} />)}
          </View>
        </Animated.View>

        <Animated.View entering={rise(4)} style={{ gap: 8 }}>
          <Label>Where do you stay?</Label>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 12 }}>
            <Choice icon={<DormIcon size={42} />} title="Dorm life" sub="I live in a dorm" on={isDorm} onPress={() => setIsDorm(true)} />
            <Choice icon={<CommuteIcon size={42} />} title="Commuter" sub="I travel to school" on={!isDorm} onPress={() => setIsDorm(false)} />
          </View>
          {isDorm && (
            <Animated.View entering={fade(0, 200)} style={{ marginTop: 8 }}>
              <Field label="Dorm name (optional)" value={dorm} onChangeText={setDorm} maxLength={60} placeholder="Rizal Hall, Room 204" autoCapitalize="words" />
            </Animated.View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Shows up once there is something to save, and stays above the keyboard. */}
      {(dirty || saved) && (
        <Animated.View entering={fade(0, 200)} style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: typing ? 10 : Math.max(insets.bottom, 10) + 8 }}>
          <LinearGradient pointerEvents="none" colors={[c.grouped + '00', c.grouped]} style={{ position: 'absolute', left: 0, right: 0, top: -28, height: 28 }} />
          <Button title={saved ? 'Saved' : 'Save changes'} icon={saved ? Check : undefined} onPress={save} loading={saving && !saved} disabled={!!nameError} />
        </Animated.View>
      )}

      <Modal visible={schoolOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSchoolOpen(false)}>
        <SchoolSheet current={school} onClose={() => setSchoolOpen(false)} onPick={n => { haptic.select(); setSchool(n); setSchoolOpen(false) }} />
      </Modal>

      <BottomSheet open={photoOpen} onClose={() => setPhotoOpen(false)} title="Profile photo">
        <Panel>
          <SheetOption icon={<PhotoIcon size={36} />} title="Choose a photo" onPress={() => pickPhoto('library')} />
          <SheetOption icon={<CameraIcon size={36} />} title="Take a photo" last={!photo} onPress={() => pickPhoto('camera')} />
          {!!photo && <SheetOption icon={<TrashGlyph size={27} color={c.danger} />} title="Remove photo" danger last onPress={removePhoto} />}
        </Panel>
      </BottomSheet>
    </KeyboardAvoidingView>
  )
}

/** The student's card, on campus. It follows every edit below it. */
function IdCard({ name, school, meta, busy, hasPhoto, onPhoto }: { name: string; school: string; meta: string; busy: boolean; hasPhoto: boolean; onPhoto: () => void }) {
  const { c, doom } = useTheme()
  const now = useNow(60000)
  const still = useSharedValue(0)
  const sky = useSkyInk(now)
  const { ink, soft } = doom ? { ink: c.ink, soft: c.ink2 } : sky
  return (
    <Panel level={2} style={{ minHeight: 184, overflow: 'hidden', borderWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20 }}>
      {!doom && <CampusScene now={now} scroll={still} far card />}
      <View style={{ flex: 1, gap: 3 }}>
        <T v="title1" color={ink} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.15}>{name || 'Your name'}</T>
        <T v="subhead" color={ink} numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ fontWeight: '600' }}>{school || 'Your school'}</T>
        <T v="footnote" color={soft} numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ fontWeight: '600' }}>{busy ? 'Saving your photo' : meta}</T>
      </View>
      <Press onPress={onPhoto} disabled={busy} scale={0.94} accessibilityLabel={hasPhoto ? 'Change profile photo' : 'Add a profile photo'}>
        <View style={{ width: 112, height: 112, borderRadius: 56, padding: 4, backgroundColor: c.card }}>
          <View style={{ borderRadius: 52, backgroundColor: c.card }}><Avatar size={104} /></View>
        </View>
        <View style={{ position: 'absolute', right: -2, bottom: -2, width: 40, height: 40, borderRadius: 20, backgroundColor: c.green, borderWidth: 3, borderColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
          <CameraGlyph size={21} color={c.onGreen} />
        </View>
      </Press>
    </Panel>
  )
}

function SchoolSheet({ current, onPick, onClose }: { current: string; onPick: (name: string) => void; onClose: () => void }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 20 : insets.top + 12, paddingBottom: 12 }}>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button"><T v="body" color={c.green}>Cancel</T></Pressable>
        <T v="headline" center style={{ flex: 1 }}>Choose school</T>
        <View style={{ width: 50 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        {!!current && !query && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 12, borderRadius: radius.md, backgroundColor: c.greenSoft }}>
            <Check size={18} color={c.green} strokeWidth={3} />
            <T v="callout" numberOfLines={2} style={{ flex: 1, fontWeight: '600' }}>{current}</T>
          </View>
        )}
        <SchoolSearch query={query} setQuery={setQuery} onPick={onPick} />
      </ScrollView>
    </View>
  )
}

function Choice({ icon, title, sub, on, onPress }: { icon: ReactNode; title: string; sub: string; on: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={() => { haptic.select(); onPress() }} haptics={false} scale={0.96} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${sub}`}
      style={[{ flex: 1, padding: 16, gap: 12, borderRadius: radius.lg, backgroundColor: on ? c.greenSoft : c.card, borderWidth: 2, borderColor: on ? c.green : c.scheme === 'dark' ? c.line : 'transparent' }, !on && elevation(c, 1)]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {icon}
        {on && <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}><Check size={14} color={c.onGreen} strokeWidth={3.5} /></View>}
      </View>
      <View style={{ gap: 1 }}>
        <T v="headline">{title}</T>
        <T v="footnote" color={c.ink2}>{sub}</T>
      </View>
    </Press>
  )
}

function Label({ children }: { children: string }) {
  const { c } = useTheme()
  return <T v="footnote" color={c.ink2} style={{ fontWeight: '600', marginLeft: 4 }}>{children}</T>
}
