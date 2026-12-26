import * as ImagePicker from 'expo-image-picker'
import { router, useNavigation, usePreventRemove } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { avatar, useAvatar } from '@/lib/avatar'
import { YEARS } from '@/lib/schools'
import { useApp } from '@/state/app'
import { Button, Field, NavHeader, Panel, Press, T, haptic } from '@/ui'
import { Avatar, initialsOf } from '@/ui/avatar'
import { BottomSheet, SheetOption } from '@/ui/bottom-sheet'
import { Check, ChevronRight } from '@/ui/icons'
import { CameraIcon, CommuteIcon, DormIcon, PhotoIcon, SchoolIcon, TrashGlyph, type DuoIcon } from '@/ui/icons/dormo-icons'
import { Liquid } from '@/ui/liquid'
import { SchoolSheet } from '@/ui/school-search'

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
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        {/* Photo */}
        <Animated.View entering={rise(0)} style={{ alignItems: 'center', gap: 10 }}>
          <Press onPress={() => setPhotoOpen(true)} disabled={photoBusy} scale={0.95} accessibilityLabel="Change profile picture">
            <View style={[{ borderRadius: 64, padding: 4, backgroundColor: c.card }, elevation(c, 2)]}>
              <Avatar size={112} />
              {photoBusy && (
                <View style={{ position: 'absolute', inset: 4, borderRadius: 56, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
            </View>
            <View style={[{ position: 'absolute', right: 2, bottom: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: c.jewel, borderWidth: 3, borderColor: c.grouped, alignItems: 'center', justifyContent: 'center' }]}>
              <CameraIcon size={18} color={c.onGreen} />
            </View>
          </Press>
          <Pressable onPress={() => setPhotoOpen(true)} disabled={photoBusy} hitSlop={8} accessibilityRole="button">
            <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{photo ? 'Change photo' : 'Add a photo'}</T>
          </Pressable>
        </Animated.View>

        {/* Name */}
        <Animated.View entering={rise(1)} style={{ gap: 6 }}>
          <Field label="Name" value={name} onChangeText={t => setName(t.slice(0, NAME_MAX))} maxLength={NAME_MAX} placeholder="Your name"
            autoComplete="name" textContentType="name" autoCapitalize="words" autoCorrect={false} returnKeyType="done" />
          {!!name && !!nameError && <T v="footnote" color={c.danger} style={{ marginLeft: 4 }}>{nameError}</T>}
        </Animated.View>

        {/* School */}
        <Animated.View entering={rise(2)} style={{ gap: 6 }}>
          <Label>School</Label>
          <Press onPress={() => setSchoolOpen(true)} scale={0.98} accessibilityLabel={school ? `School: ${school}. Tap to change` : 'Choose your school'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: c.fill }}>
            <SchoolIcon size={30} />
            <T v="body" color={school ? c.ink : c.ink3} numberOfLines={2} style={{ flex: 1, fontWeight: school ? '600' : '400' }}>{school || 'Choose your school'}</T>
            <ChevronRight size={18} color={c.ink3} />
          </Press>
        </Animated.View>

        {/* Year */}
        <Animated.View entering={rise(3)} style={{ gap: 8 }}>
          <Label>Year level</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {YEARS.map(y => {
              const on = year === y
              return (
                <Press key={y} onPress={() => { haptic.select(); setYear(on ? '' : y) }} scale={0.94} accessibilityState={{ selected: on }} accessibilityLabel={y}
                  style={{ paddingHorizontal: 16, height: 42, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? c.jewel : c.fill }}>
                  {on && <Liquid small />}
                  {on && <Check size={15} color={c.onGreen} strokeWidth={3} />}
                  <T v="subhead" color={on ? c.onGreen : c.ink} style={{ fontWeight: '600' }}>{y}</T>
                </Press>
              )
            })}
          </View>
        </Animated.View>

        {/* Dorm */}
        <Animated.View entering={rise(4)} style={{ gap: 8 }}>
          <Label>Where do you stay?</Label>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Choice icon={DormIcon} title="Dorm life" sub="I live in a dorm" on={isDorm} onPress={() => setIsDorm(true)} />
            <Choice icon={CommuteIcon} title="Commuter" sub="I travel to school" on={!isDorm} onPress={() => setIsDorm(false)} />
          </View>
          {isDorm && (
            <Animated.View entering={fade(0, 200)} style={{ marginTop: 6 }}>
              <Field label="Dorm name (optional)" value={dorm} onChangeText={setDorm} maxLength={60} placeholder="Rizal Hall, Room 204" autoCapitalize="words" />
            </Animated.View>
          )}
        </Animated.View>

        <Button title={saved ? 'Saved' : 'Save changes'} icon={saved ? Check : undefined} onPress={save} loading={saving && !saved}
          disabled={saving || saved || !dirty || !!nameError} style={{ marginTop: 4 }} />
      </ScrollView>

      {/* School picker */}
      <Modal visible={schoolOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSchoolOpen(false)}>
        <SchoolSheet current={school} onClose={() => setSchoolOpen(false)} onPick={n => { haptic.select(); setSchool(n); setSchoolOpen(false) }} />
      </Modal>

      <BottomSheet open={photoOpen} onClose={() => setPhotoOpen(false)} title="Profile photo">
        <Panel>
          <SheetOption icon={<PhotoIcon size={32} />} title="Choose a photo" onPress={() => pickPhoto('library')} />
          <SheetOption icon={<CameraIcon size={32} />} title="Take a photo" last={!photo} onPress={() => pickPhoto('camera')} />
          {!!photo && <SheetOption icon={<TrashGlyph size={30} color={c.danger} />} title="Remove photo" danger last onPress={removePhoto} />}
        </Panel>
      </BottomSheet>
    </KeyboardAvoidingView>
  )
}

function Choice({ icon: Icon, title, sub, on, onPress }: { icon: DuoIcon; title: string; sub: string; on: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={() => { haptic.select(); onPress() }} scale={0.96} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={title}
      style={{ flex: 1, padding: 14, gap: 8, borderRadius: radius.lg, backgroundColor: on ? c.greenSoft : c.fill, borderWidth: 1.5, borderColor: on ? c.green : 'transparent' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Icon size={32} color={on ? c.icon : c.icon2} />
        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? c.green : c.ink3, backgroundColor: on ? c.jewel : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on && <Check size={12} color={c.onGreen} strokeWidth={3.5} />}
        </View>
      </View>
      <View>
        <T v="callout" style={{ fontWeight: '700' }}>{title}</T>
        <T v="footnote" color={c.ink2}>{sub}</T>
      </View>
    </Press>
  )
}

function Label({ children }: { children: string }) {
  const { c } = useTheme()
  return <T v="footnote" color={c.ink2} style={{ fontWeight: '600', marginLeft: 4 }}>{children}</T>
}
