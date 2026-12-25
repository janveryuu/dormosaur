import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { useTheme } from '@/design/theme'
import { parseDeadlines } from '@/lib/api'
import { openPaywall, pro } from '@/lib/pro'
import { useMyPro } from '@/ui/pro-gate'
import { uid, type Deadline, type DeadlineType } from '@/lib/repo'
import { formatTime } from '@/lib/time'
import { prepareFile, prepareImage } from '@/lib/upload'
import { useApp } from '@/state/app'
import { Button, Field, NavHeader, T, haptic } from '@/ui'
import { PeekingDormo } from '@/ui/campus'
import { PickerField } from '@/ui/picker-field'
import { Reading, ReviewBar, ReviewCard, ScansLeft, SourceList } from '@/ui/scan-kit'

/** A found deadline. Date/time stay empty until the source (or the student) gives them. */
type Draft = { id: string; title: string; code: string; type: DeadlineType; date: string; time: string; color: Deadline['color']; include: boolean; check: string[] }
const TYPES: DeadlineType[] = ['exam', 'assignment', 'project', 'quiz', 'other']
const STEPS = ['Reading every line', 'Finding due dates', 'Matching your classes', 'Putting it all together']
const PEEK = 128
const norm = (s?: string) => (s ?? '').replace(/\s/g, '').toLowerCase()

export default function ImportTasks() {
  const { c, subject, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { classes, saveDeadlines } = useApp()
  const [textMode, setTextMode] = useState(false)
  const [text, setText] = useState('')
  const [reading, setReading] = useState<{ preview?: string; label: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const scanRunId = useRef(0)
  const proGate = useMyPro()
  const [found, setFound] = useState<Draft[] | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  async function run(make: () => Promise<{ mode: 'text' | 'photo' | 'file'; content: string }>, preview?: string, label = 'Syllabus') {
    if (!proGate.canUse('syllabus_scan')) { openPaywall('syllabus_scan'); return }
    const runId = ++scanRunId.current
    setReading({ preview, label })
    try {
      const drafts = await parseDeadlines(await make())
      if (scanRunId.current !== runId) return
      if (!drafts.length) throw new Error('No deadlines found.')
      setFound(drafts.map(d => {
        const cls = classes.find(x => x.code && d.code && norm(x.code) === norm(d.code))
        return {
          id: uid(), title: d.title || 'Task', code: cls?.code ?? d.code ?? '',
          type: (TYPES.includes(d.type as DeadlineType) ? d.type : 'assignment') as DeadlineType,
          date: d.dueDate ?? '', time: d.dueTime ?? '', color: cls?.color ?? 1, include: true,
          check: (d.lowFields ?? []).filter(f => f === 'dueDate' || f === 'dueTime'),
        }
      }))
      setOpen(null)
      haptic.success()
      if (proGate.userId) pro.refresh(proGate.userId, proGate.demo)
    } catch (e) {
      if (scanRunId.current !== runId) return
      if (proGate.onError(e)) return
      haptic.warn()
      Alert.alert("Couldn't read tasks", e instanceof Error ? e.message : 'Try again.')
    } finally {
      if (scanRunId.current === runId) setReading(null)
    }
  }

  async function pick(source: 'camera' | 'library') {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 }
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('Camera access needed', 'Allow camera access in your phone settings to snap your syllabus.')
        return
      }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access in your phone settings to choose an image.')
        return
      }
    }
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts)
    const a = res.assets?.[0]
    if (res.canceled || !a) return
    run(async () => ({ mode: 'photo', content: await prepareImage(a) }), a.uri)
  }

  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true })
    const a = res.assets?.[0]
    if (res.canceled || !a) return
    run(async () => ({ mode: 'file', content: (await prepareFile(a)).dataUrl }), a.mimeType?.startsWith('image/') ? a.uri : undefined, a.name)
  }

  if (reading) return <Reading {...reading} steps={STEPS} onCancel={() => { scanRunId.current += 1; setReading(null) }} />

  if (found) {
    const edit = (id: string, patch: Partial<Draft>, cleared: string[] = []) =>
      setFound(list => list && list.map(d => d.id === id ? { ...d, ...patch, check: d.check.filter(f => !cleared.includes(f)) } : d))
    const chosen = found.filter(d => d.include)
    const undated = chosen.filter(d => !d.date).length
    const unsure = chosen.filter(d => d.check.length).length
    return (
      <View style={{ flex: 1, backgroundColor: c.grouped }}>
        <NavHeader title="Review" />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 12, paddingBottom: 150 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 4, paddingHorizontal: 4, marginBottom: 12 }}>
            <T v="title1" accessibilityRole="header">{found.length} {found.length === 1 ? 'deadline' : 'deadlines'} found</T>
            <T v="callout" color={c.ink2}>{unsure ? `${unsure} ${unsure === 1 ? 'needs' : 'need'} a date or time check. Tap to fix.` : 'Every date was read clearly. Tap a deadline to edit it.'}</T>
          </View>
          {found.map((d, i) => {
            const due = d.date ? new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : ''
            const time = d.time ? formatTime(d.time) : '11:59 PM'
            const checks = [!d.date ? 'Set a date' : d.check.includes('dueDate') ? 'Check date' : '', d.check.includes('dueTime') && d.time ? 'Check time' : ''].filter(Boolean)
            return (
              <ReviewCard key={d.id} tone={subject(d.color)} i={i} title={d.title} sub={d.code} label={[d.title, due, due && time, ...checks].filter(Boolean).join(', ')} checks={checks}
                included={d.include} open={open === d.id} onOpen={() => setOpen(o => (o === d.id ? null : d.id))} onInclude={() => edit(d.id, { include: !d.include })}
                detail={due ? <T v="subhead" numberOfLines={1} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{due}<T v="subhead" color={c.ink2}>  ·  {time}</T></T> : null}>
                <Field label="Title" value={d.title} onChangeText={v => edit(d.id, { title: v })} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><PickerField label="Due date" mode="date" value={d.date} onChange={v => edit(d.id, { date: v }, ['dueDate'])} /></View>
                  <View style={{ flex: 1 }}><PickerField label="Due time" mode="time" value={d.time || '23:59'} onChange={v => edit(d.id, { time: v }, ['dueTime'])} /></View>
                </View>
              </ReviewCard>
            )
          })}
        </ScrollView>
        <ReviewBar note={undated > 0 ? `Set a date for ${undated === 1 ? '1 deadline' : `${undated} deadlines`}, or untick it.` : undefined}>
          <Button title={saving ? 'Saving…' : `Add ${chosen.length} ${chosen.length === 1 ? 'task' : 'tasks'}`} loading={saving} disabled={saving || !chosen.length || undated > 0} onPress={async () => {
            if (saving) return
            const invalid = chosen.find(d => !Number.isFinite(Date.parse(`${d.date}T${d.time || '23:59'}:00`)))
            if (invalid) {
              Alert.alert('Invalid due date', `Check the date for "${invalid.title}".`)
              return
            }
            setSaving(true)
            try {
              const ok = await saveDeadlines(chosen.map(d => ({
                id: d.id, title: d.title.trim() || 'Task', code: d.code, type: d.type, color: d.color, completed: false,
                due: new Date(`${d.date}T${d.time || '23:59'}:00`).toISOString(),
              })))
              if (!ok) return
              haptic.success()
              router.replace('/tasks')
            } finally {
              setSaving(false)
            }
          }} />
        </ReviewBar>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <NavHeader title="Scan syllabus" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 0, gap: 24, paddingBottom: insets.bottom + 28 }} keyboardShouldPersistTaps="handled">
        {textMode ? (
          <Animated.View key="text" entering={fade(0, 220)} style={{ gap: 18, paddingTop: 12 }}>
            <View style={{ gap: 4, paddingHorizontal: 4 }}>
              <T v="title1" accessibilityRole="header">Paste the details</T>
              <T v="callout" color={c.ink2}>A syllabus, an announcement or a class post.</T>
            </View>
            <Field value={text} onChangeText={setText} multiline autoFocus accessibilityLabel="Text with deadlines" placeholder={'Lab report due Friday 5pm\nMidterm Dec 4, 9:00'} style={{ minHeight: 180, backgroundColor: c.card }} />
            <View style={{ gap: 8 }}>
              <Button title="Find deadlines" disabled={!text.trim()} onPress={() => run(async () => ({ mode: 'text', content: text }), undefined, 'Pasted text')} />
              <Button title="Use a photo or file" kind="ghost" size="md" onPress={() => setTextMode(false)} />
            </View>
            <ScansLeft feature="syllabus_scan" />
          </Animated.View>
        ) : (
          <Animated.View key="pick" entering={rise(0)} style={{ gap: 24 }}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                <View style={{ flex: 1, paddingLeft: 4, paddingBottom: 18, gap: 4 }}>
                  <T v="title1" accessibilityRole="header" maxFontSizeMultiplier={1.2}>Never miss a deadline</T>
                  <T v="callout" color={c.ink2} maxFontSizeMultiplier={1.2}>Dormo finds every due date.</T>
                </View>
                <View style={{ width: PEEK, height: PEEK * 0.72, marginRight: 4, overflow: 'hidden' }}>
                  {!doom && <PeekingDormo hiding={false} width={PEEK} height={PEEK} art={require('@/assets/mascots/dormosaur-you-got-this.webp')} label="Dormo, cheering you on. Tap to make him duck." />}
                </View>
              </View>
              <SourceList onPick={s => { if (s === 'text') setTextMode(true); else if (s === 'file') pickFile(); else pick(s) }} sources={[
                { id: 'library', title: 'Choose image', sub: 'A screenshot or saved photo' },
                { id: 'file', title: 'Import PDF or file', sub: 'Best for a full syllabus' },
                { id: 'camera', title: 'Take photo', sub: 'Hold your phone flat over the page' },
                { id: 'text', title: 'Paste text', sub: 'An announcement or class post' },
              ]} />
            </View>
            <ScansLeft feature="syllabus_scan" />
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
