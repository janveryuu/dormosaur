import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { parseSchedule } from '@/lib/api'
import { openPaywall, pro } from '@/lib/pro'
import { useMyPro } from '@/ui/pro-gate'
import { DAYS, uid, type ClassEntry, type SubjectColor } from '@/lib/repo'
import { formatRange } from '@/lib/time'
import { prepareFile, prepareImage } from '@/lib/upload'
import { useApp } from '@/state/app'
import { Button, Field, NavHeader, Press, T, haptic } from '@/ui'
import { Liquid } from '@/ui/liquid'
import { DayDots } from '@/ui/blocks'
import { PeekingDormo } from '@/ui/campus'
import { ResetGlyph } from '@/ui/icons/dormo-icons'
import { PickerField } from '@/ui/picker-field'
import { Reading, ReviewBar, ReviewCard, ScanDemo, ScansLeft, SourceList, type Source } from '@/ui/scan-kit'

/** `unsure` is set once, when the scan lands, so a class stays in its section while it is being fixed. */
type Draft = ClassEntry & { include: boolean; unsure: boolean }
type Phase = { k: 'pick' } | { k: 'scanning'; preview?: string; label: string } | { k: 'review'; found: Draft[]; duplicates: number; hint: string | null }

const STEPS = ['Reading your schedule', 'Finding subjects and rooms', 'Lining up days and times', 'Putting it all together']
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const needs = (d: ClassEntry, f: string) => !!d.lowFields?.includes(f)
const incomplete = (d: ClassEntry) => !d.days.length || !d.start || !d.end || d.end <= d.start

const PEEK = 128

/** The main feature: messy schedule in, organized schedule out. */
export default function Scan() {
  const { c, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { src, from } = useLocalSearchParams<{ src?: Source; from?: 'onboarding' }>()
  const { classes: existing, saveClasses } = useApp()
  const [phase, setPhase] = useState<Phase>({ k: 'pick' })
  const proGate = useMyPro()
  const [text, setText] = useState('')
  const [textMode, setTextMode] = useState(src === 'text')
  const [open, setOpen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const scanRunId = useRef(0)

  async function run(prepare: () => Promise<{ text: string } | { image: string }>, preview?: string, label = 'Schedule') {
    if (!proGate.canUse('schedule_scan')) { openPaywall('schedule_scan'); return }
    const runId = ++scanRunId.current
    setPhase({ k: 'scanning', preview, label })
    try {
      const res = await parseSchedule(await prepare())
      if (scanRunId.current !== runId) return
      if (!res.classes.length) throw new Error('No classes found. Try a sharper screenshot or the original PDF.')
      // Keep the colour a subject already has; otherwise use the scanner's per-subject colour.
      const known = new Map(existing.map(e => [key(e.code || e.subject), e.color]))
      const same = (a: ClassEntry, b: ClassEntry) => key(a.code || a.subject) === key(b.code || b.subject) && a.start === b.start && a.end === b.end && a.days.join() === b.days.join()
      const all: Draft[] = res.classes.map(p => ({
        ...p, id: uid(), code: p.code ?? '', subject: p.subject || p.code || '', instructor: p.instructor ?? '', room: p.room ?? '',
        days: (p.days ?? []).filter(d => DAYS.includes(d as never)),
        color: (known.get(key(p.code || p.subject)) ?? p.color ?? 1) as SubjectColor,
        include: true, unsure: !!p.lowFields?.length || incomplete({ ...p, days: p.days ?? [] } as ClassEntry),
      }))
      const fresh = all.filter(d => !existing.some(e => same(e, d)))
      if (!fresh.length) throw new Error('Every class in this schedule is already saved.')
      haptic.success()
      setOpen(null)
      setPhase({ k: 'review', found: fresh, duplicates: all.length - fresh.length, hint: res.hint })
      if (proGate.userId) pro.refresh(proGate.userId, proGate.demo)
    } catch (e) {
      if (scanRunId.current !== runId) return
      if (proGate.onError(e)) { setPhase({ k: 'pick' }); return }
      haptic.warn()
      Alert.alert("Couldn't read that", e instanceof Error ? e.message : 'Try again.')
      setPhase({ k: 'pick' })
    }
  }

  async function pickImage(source: 'camera' | 'library') {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 }
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('Camera access needed', 'Allow camera access in your phone settings to snap your schedule.')
        return
      }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access in your phone settings to choose a schedule screenshot.')
        return
      }
    }
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts)
    const a = res.assets?.[0]
    if (res.canceled || !a) return
    run(async () => ({ image: await prepareImage(a) }), a.uri)
  }

  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true })
    const a = res.assets?.[0]
    if (res.canceled || !a) return
    run(async () => ({ image: (await prepareFile(a)).dataUrl }), a.mimeType?.startsWith('image/') ? a.uri : undefined, a.name)
  }

  // Deep-linked from the + sheet: open the right picker straight away.
  useEffect(() => {
    const t = setTimeout(() => {
      if (src === 'library') pickImage('library')
      else if (src === 'camera') pickImage('camera')
      else if (src === 'file') pickFile()
    }, 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase.k === 'scanning') return <Reading preview={phase.preview} label={phase.label} steps={STEPS} onCancel={() => { scanRunId.current += 1; setPhase({ k: 'pick' }) }} />

  if (phase.k === 'review') {
    const update = (id: string, patch: Partial<Draft>, cleared?: string[]) => setPhase(p => p.k !== 'review' ? p : {
      ...p, found: p.found.map(d => d.id !== id ? d : {
        ...d, ...patch,
        lowFields: (d.lowFields ?? []).filter(f => !cleared?.includes(f)),
      }),
    })
    const chosen = phase.found.filter(d => d.include)
    const flagged = chosen.filter(d => d.lowFields?.length || incomplete(d)).length
    const sections = [{ title: 'Check these', items: phase.found.filter(d => d.unsure) }, { title: 'Ready', items: phase.found.filter(d => !d.unsure) }].filter(x => x.items.length)
    const blocked = chosen.filter(incomplete).length
    return (
      <View style={{ flex: 1, backgroundColor: c.grouped }}>
        <NavHeader title="Review" right={<Press onPress={() => setPhase({ k: 'pick' })} accessibilityLabel="Scan again" hitSlop={4} scale={0.9} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}><ResetGlyph size={21} color={c.icon2} /></Press>} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 26, paddingBottom: 150 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <Animated.View entering={rise(0)} style={{ gap: 4, paddingHorizontal: 4 }}>
            <T v="title1" accessibilityRole="header">{phase.found.length} {phase.found.length === 1 ? 'class' : 'classes'} found</T>
            <T v="callout" color={c.ink2}>
              {flagged ? `${flagged} ${flagged === 1 ? 'needs' : 'need'} a quick check. Tap to fix.` : 'Everything looks good. Tap a class to edit it.'}
              {phase.duplicates > 0 ? ` Skipped ${phase.duplicates} you already have.` : ''}
            </T>
          </Animated.View>
          {phase.hint === 'grid_text' && (
            <View style={{ gap: 3, padding: 18, borderRadius: radius.lg, backgroundColor: c.warnSoft }}>
              <T v="headline">Days and times are guesses</T>
              <T v="subhead" color={c.ink2}>Copied text loses its columns. For an exact read, use the PDF or a screenshot.</T>
            </View>
          )}
          {sections.map(x => (
            <View key={x.title} style={{ gap: 12 }}>
              {sections.length > 1 && <T v="title3" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>{x.title}</T>}
              {x.items.map((d, i) => (
                <ClassReview key={d.id} d={d} i={i} open={open === d.id}
                  onOpen={() => setOpen(o => (o === d.id ? null : d.id))}
                  onToggle={() => update(d.id, { include: !d.include })}
                  onChange={(patch, cleared) => update(d.id, patch, cleared)} />
              ))}
            </View>
          ))}
        </ScrollView>
        <ReviewBar note={blocked > 0 ? `Add the missing day or time to ${blocked === 1 ? '1 class' : `${blocked} classes`} first.` : undefined}>
          <Button title={saving ? 'Saving…' : `Add ${chosen.length} ${chosen.length === 1 ? 'class' : 'classes'}`} loading={saving} disabled={saving || !chosen.length || blocked > 0}
            onPress={async () => {
              if (saving) return
              setSaving(true)
              try {
                const ok = await saveClasses(chosen.map(({ include: _i, unsure: _u, ...d }) => ({ ...d, confidence: 'high', lowFields: [] })))
                if (!ok) return
                haptic.success()
                // Onboarding waits on its review step; everywhere else lands on the schedule.
                if (from === 'onboarding') router.back()
                else router.replace('/schedule')
              } finally {
                setSaving(false)
              }
            }} />
        </ReviewBar>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior="padding">
      <NavHeader title="Schedule scanner" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 0, gap: 24, paddingBottom: insets.bottom + 28 }} keyboardShouldPersistTaps="handled">
        {textMode ? (
          <Animated.View key="text" entering={fade(0, 220)} style={{ gap: 18, paddingTop: 12 }}>
            <View style={{ gap: 4, paddingHorizontal: 4 }}>
              <T v="title1" accessibilityRole="header">Paste your classes</T>
              <T v="callout" color={c.ink2}>One class per line works best.</T>
            </View>
            <Field value={text} onChangeText={setText} multiline autoFocus accessibilityLabel="Your classes" placeholder={'MATH 101 MWF 8:30-9:50am Sci Hall 204\nCHEM 120 TTh 1-2:30pm Lab B11'} style={{ minHeight: 180, backgroundColor: c.card }} />
            <View style={{ gap: 8 }}>
              <Button title="Organize schedule" disabled={!text.trim()} onPress={() => run(async () => ({ text }), undefined, 'Pasted text')} />
              <Button title="Use a photo or file" kind="ghost" size="md" onPress={() => setTextMode(false)} />
            </View>
            <ScansLeft feature="schedule_scan" />
          </Animated.View>
        ) : (
          <Animated.View key="pick" entering={rise(0)} style={{ gap: 24 }}>
            <View>
              {/* Dormo looks over the top edge of the card. */}
              <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                <View style={{ flex: 1, paddingLeft: 4, paddingBottom: 18, gap: 4 }}>
                  <T v="title1" accessibilityRole="header" maxFontSizeMultiplier={1.2}>Messy schedule?</T>
                  <T v="callout" color={c.ink2} maxFontSizeMultiplier={1.2}>Dormo sorts it.</T>
                </View>
                <View style={{ width: PEEK, height: PEEK * 0.72, marginRight: 4, overflow: 'hidden' }}>
                  {!doom && <PeekingDormo hiding={false} width={PEEK} height={PEEK} art={require('@/assets/mascots/dormosaur-thinking.webp')} label="Dormo, puzzling over your schedule. Tap to make him duck." />}
                </View>
              </View>
              <ScanDemo />
            </View>
            <SourceList onPick={s => { if (s === 'text') setTextMode(true); else if (s === 'file') pickFile(); else pickImage(s) }} sources={[
              { id: 'library', title: 'Choose screenshot', sub: 'Best for school portals' },
              { id: 'file', title: 'Import PDF or file', sub: 'Reads portal PDFs exactly' },
              { id: 'camera', title: 'Take a photo', sub: 'Hold your phone flat over the page' },
              { id: 'text', title: 'Paste text', sub: 'Like MATH 101 MWF 8:30-9:50' },
            ]} />
            <ScansLeft feature="schedule_scan" />
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** One scanned class, with its editor. */
function ClassReview({ d, i, open, onOpen, onToggle, onChange }: {
  d: Draft; i: number; open: boolean; onOpen: () => void; onToggle: () => void
  onChange: (patch: Partial<Draft>, cleared?: string[]) => void
}) {
  const { c, subject } = useTheme()
  const tone = subject(d.color)
  const timed = d.start && d.end
  const checks = [
    !d.days.length ? 'Day missing' : needs(d, 'days') ? 'Check days' : '',
    !timed ? 'Time missing' : d.end <= d.start ? 'Ends before it starts' : needs(d, 'time') ? 'Check time' : '',
    needs(d, 'room') ? 'Check room' : '',
    needs(d, 'code') || needs(d, 'subject') ? 'Check name' : '',
  ].filter(Boolean)
  const name = d.code || d.subject
  const when = timed ? formatRange(d.start, d.end) : ''
  const placed = !!when || !!d.room
  return (
    <ReviewCard tone={tone} i={i} title={name} sub={d.subject !== d.code && d.code ? d.subject : undefined} label={[name, d.days.join(' '), when, ...checks].filter(Boolean).join(', ')}
      checks={checks} included={d.include} open={open} onOpen={onOpen} onInclude={onToggle}
      detail={(d.days.length > 0 || placed) && (
        <View style={{ gap: 8 }}>
          {placed && <T v="subhead" numberOfLines={1} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{when}{when && d.room ? <T v="subhead" color={c.ink2}>  ·  {d.room}</T> : d.room}</T>}
          {d.days.length > 0 && <DayDots days={d.days} tone={tone} />}
        </View>
      )}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Code" value={d.code} onChangeText={v => onChange({ code: v }, ['code'])} autoCapitalize="characters" /></View>
        <View style={{ flex: 1 }}><Field label="Room" value={d.room} onChangeText={v => onChange({ room: v }, ['room'])} placeholder="Optional" /></View>
      </View>
      <Field label="Subject" value={d.subject} onChangeText={v => onChange({ subject: v }, ['subject'])} />
      <View style={{ gap: 6 }}>
        <T v="footnote" color={c.ink2} style={{ fontWeight: '600', marginLeft: 4 }}>Days</T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {DAYS.map(day => {
            const on = d.days.includes(day)
            return (
              <Press key={day} scale={0.88} hitSlop={{ top: 4, bottom: 4 }} accessibilityLabel={day} accessibilityState={{ selected: on }}
                onPress={() => onChange({ days: on ? d.days.filter(x => x !== day) : DAYS.filter(x => x === day || d.days.includes(x)) }, ['days'])}
                style={{ width: 38, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.jewel : c.fill }}>
                {on && <Liquid small />}
                <T v="footnote" color={on ? c.onGreen : c.ink2} maxFontSizeMultiplier={1.15} style={{ fontWeight: '700' }}>{day.slice(0, 2)}</T>
              </Press>
            )
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><PickerField label="Starts" mode="time" value={d.start} onChange={v => onChange({ start: v }, ['time'])} /></View>
        <View style={{ flex: 1 }}><PickerField label="Ends" mode="time" value={d.end} onChange={v => onChange({ end: v }, ['time'])} /></View>
      </View>
    </ReviewCard>
  )
}
