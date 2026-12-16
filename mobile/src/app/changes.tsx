import * as ImagePicker from 'expo-image-picker'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams } from 'expo-router'
import {
  ArrowRight,
  CalendarClock,
  Camera,
  Clock3,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wifi,
  XCircle,
  type LucideIcon,
} from 'lucide-react-native'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { readAnnouncement, type Announcement } from '@/lib/api'
import { changeKind, dateKey, overlaps, resolveDay, type Change, type ChangeKind as Kind } from '@/lib/live'
import type { ClassEntry } from '@/lib/repo'
import { dayOf, formatTime, minutesOf } from '@/lib/time'
import { prepareImage } from '@/lib/upload'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'
import { Button, Field, NavHeader, Press, T, haptic } from '@/ui'
import { BottomSheet } from '@/ui/bottom-sheet'
import { notice } from '@/ui/notice'
import { PickerField } from '@/ui/picker-field'

const KINDS: { kind: Kind; label: string; icon: LucideIcon }[] = [
  { kind: 'cancel', label: 'Cancelled', icon: XCircle },
  { kind: 'move', label: 'New time', icon: CalendarClock },
  { kind: 'room', label: 'New room', icon: MapPin },
  { kind: 'online', label: 'Online', icon: Wifi },
]

const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
const pretty = (key: string) =>
  new Date(key + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

export default function Changes() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ id?: string; date?: string }>()
  const { classes } = useApp()
  const { life, update } = useLife()
  const today = new Date()
  const [day, setDay] = useState(params.date || dateKey(today))
  const [editing, setEditing] = useState<ClassEntry | null>(() => (params.id ? classes.find((e) => e.id === params.id) ?? null : null))
  const [scanning, setScanning] = useState(false)
  const [found, setFound] = useState<Announcement[]>([])
  const [prefill, setPrefill] = useState<Announcement | null>(null)

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i))
  const target = new Date(day + 'T12:00:00')
  const onDay = classes.filter((e) => e.days.includes(dayOf(target))).sort((a, b) => a.start.localeCompare(b.start))
  const upcoming = life.changes
    .filter((x) => (x.movedTo ?? x.date) >= dateKey(today) || x.date >= dateKey(today))
    .sort((a, b) => a.date.localeCompare(b.date))

  async function scan() {
    if (scanning) return
    const photo = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 })
    if (photo.canceled) return
    setScanning(true)
    try {
      const result = await readAnnouncement(await prepareImage(photo.assets[0]))
      setFound(result.changes)
      if (!result.changes.length) notice('No class changes found', 'Try a clearer screenshot of the announcement.')
      else haptic.success()
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      notice("Couldn't read that image", !msg || /network request failed|fetch/i.test(msg) ? 'Dormosaur’s server can’t be reached right now. Try again in a moment.' : msg)
    } finally {
      setScanning(false)
    }
  }

  function applyFound(a: Announcement) {
    const match = classes.find((e) => [e.code, e.subject].some((v) => v && a.course && v.toLowerCase().includes(a.course.toLowerCase())))
    if (/^\d{4}-\d{2}-\d{2}$/.test(a.date)) setDay(a.date)
    if (!match) return notice('Pick the class', `Dormo couldn't match “${a.course}”. Choose it from the list below.`)
    setPrefill(a)
    setEditing(match)
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader title="Class changes" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: insets.bottom + 40, gap: 24 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)}>
          <LinearGradient colors={[c.greenSoft, c.card]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius.xl, padding: 18, gap: 14 }, elevation(c, 1)]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <T v="title2">Got an announcement?</T>
                <T v="subhead" color={c.ink2}>Pick a screenshot. Dormo finds moved, cancelled and online classes for you.</T>
              </View>
              <Image source={require('@/assets/mascots/dormosaur-thinking.png')} style={{ width: 92, height: 92 }} contentFit="contain" accessible={false} />
            </View>
            <Button icon={Camera} title={scanning ? 'Reading announcement…' : 'Scan announcement'} loading={scanning} onPress={scan} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} color={c.ink3} />
              <T v="caption" color={c.ink3} style={{ flex: 1 }}>Crop out names and numbers first. You review every change before it’s saved.</T>
            </View>
          </LinearGradient>
        </Animated.View>

        {found.length > 0 && (
          <Animated.View entering={rise(0)} layout={layout} style={{ gap: 10 }}>
            <SectionTitle title="Found in your announcement" icon={Sparkles} />
            {found.map((a, i) => {
              const k: Kind = /cancel/i.test(a.action) ? 'cancel' : /online/i.test(a.action) ? 'online' : a.start ? 'move' : 'room'
              return (
                <Press key={i} onPress={() => applyFound(a)} scale={0.98} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: c.card }, elevation(c, 1)]}>
                  <KindIcon kind={k} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <T v="headline" numberOfLines={1}>{a.course || 'Class'}</T>
                    <T v="footnote" color={c.ink2} numberOfLines={2}>{[a.date && pretty(a.date), a.action, a.start && `${formatTime(a.start)}–${formatTime(a.end)}`, a.room].filter(Boolean).join(' · ')}</T>
                  </View>
                  <View style={{ paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: c.green, justifyContent: 'center' }}>
                    <T v="footnote" color={c.onGreen} style={{ fontWeight: '700' }}>Review</T>
                  </View>
                </Press>
              )
            })}
          </Animated.View>
        )}

        <Animated.View entering={rise(1)} style={{ gap: 12 }}>
          <SectionTitle title="Or choose a class" icon={CalendarClock} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
            {days.map((d) => {
              const key = dateKey(d)
              const on = key === day
              const n = classes.filter((e) => e.days.includes(dayOf(d))).length
              const changed = life.changes.some((x) => x.date === key)
              return (
                <Press key={key} onPress={() => { haptic.select(); setDay(key) }} scale={0.92} accessibilityState={{ selected: on }}
                  accessibilityLabel={`${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${n} classes`}
                  style={{ width: 56, paddingVertical: 10, borderRadius: radius.md, alignItems: 'center', gap: 4, backgroundColor: on ? c.green : c.card }}>
                  <T v="caption" color={on ? c.onGreen : c.ink3} style={{ fontWeight: '700', textTransform: 'uppercase' }}>{key === dateKey(today) ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })}</T>
                  <T v="title3" color={on ? c.onGreen : n ? c.ink : c.ink3} style={{ fontVariant: ['tabular-nums'] }}>{d.getDate()}</T>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: changed ? (on ? '#FFFFFF' : c.warn) : n ? (on ? 'rgba(255,255,255,0.6)' : c.fillStrong) : 'transparent' }} />
                </Press>
              )
            })}
          </ScrollView>
          {onDay.length ? (
            <View style={{ gap: 10 }}>
              {onDay.map((e) => (
                <ClassCard key={e.id} entry={e} change={life.changes.find((x) => x.id === e.id && x.date === day)} onPress={() => { setPrefill(null); setEditing(e) }} />
              ))}
            </View>
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 20, gap: 6 }}>
              <Image source={require('@/assets/images/sleeping-dino.png')} style={{ width: 96, height: 96 }} contentFit="contain" accessible={false} />
              <T v="headline">No classes on {pretty(day)}</T>
              <T v="footnote" color={c.ink2}>Pick another day above.</T>
            </View>
          )}
        </Animated.View>

        <Animated.View entering={rise(2)} style={{ gap: 12 }}>
          <SectionTitle title="Your changes" icon={RotateCcw} />
          {upcoming.length ? (
            upcoming.map((x) => {
              const original = classes.find((e) => e.id === x.id)
              return <ChangeCard key={x.id + x.date} change={x} original={original} onUndo={() => { haptic.tap(); update({ changes: life.changes.filter((y) => y !== x) }) }} />
            })
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.lg, backgroundColor: c.card }}>
              <CalendarClock size={20} color={c.ink3} />
              <T v="subhead" color={c.ink2} style={{ flex: 1 }}>No changes yet. Your schedule runs as usual.</T>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <Editor
        entry={editing}
        day={day}
        prefill={prefill}
        existing={editing ? life.changes.find((x) => x.id === editing.id && x.date === day) : undefined}
        onClose={() => { setEditing(null); setPrefill(null) }}
        onSave={(change) => {
          update({ changes: [...life.changes.filter((x) => !(x.id === change.id && x.date === change.date)), change] })
          setFound((f) => (prefill ? f.filter((a) => a !== prefill) : f))
          setEditing(null)
          setPrefill(null)
          haptic.success()
        }}
        onRestore={(x) => {
          update({ changes: life.changes.filter((y) => y !== x) })
          setEditing(null)
        }}
      />
    </View>
  )
}

function SectionTitle({ title, icon: Icon }: { title: string; icon: LucideIcon }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
      <Icon size={18} color={c.green} strokeWidth={2.4} />
      <T v="title3">{title}</T>
    </View>
  )
}

function KindIcon({ kind, size = 44 }: { kind: Kind; size?: number }) {
  const { c } = useTheme()
  const meta = KINDS.find((k) => k.kind === kind)!
  const tone = { cancel: [c.dangerSoft, c.danger], move: [c.warnSoft, c.warn], room: [c.greenSoft, c.green], online: ['#E9F0FB', '#2F64B8'] }[kind]
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: tone[0], alignItems: 'center', justifyContent: 'center' }}>
      <meta.icon size={size * 0.48} color={tone[1]} strokeWidth={2.3} />
    </View>
  )
}

function ClassCard({ entry: e, change, onPress }: { entry: ClassEntry; change?: Change; onPress: () => void }) {
  const { c, subject } = useTheme()
  const tone = subject(e.color)
  const online = /online/i.test(change?.room ?? e.room)
  const kind = change ? changeKind(change, e) : null
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={`${e.subject}, ${formatTime(e.start)} to ${formatTime(e.end)}. Change this class`}
      style={[{ flexDirection: 'row', borderRadius: radius.lg, backgroundColor: c.card, overflow: 'hidden' }, elevation(c, 1)]}>
      <View style={{ width: 6, backgroundColor: tone.bar }} />
      <View style={{ flex: 1, padding: 14, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="headline" numberOfLines={1} style={{ flex: 1, textDecorationLine: change?.cancel ? 'line-through' : 'none' }}>{e.subject}</T>
          {kind && <Badge kind={kind} />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Meta icon={Clock3} text={`${formatTime(e.start)} – ${formatTime(e.end)}`} />
          <Meta icon={online ? Wifi : MapPin} text={(online ? 'Online' : e.room) || 'No room'} />
          {e.code ? <T v="footnote" color={c.ink3}>{e.code}</T> : null}
        </View>
      </View>
      <View style={{ justifyContent: 'center', paddingRight: 14 }}>
        <ArrowRight size={18} color={c.ink3} />
      </View>
    </Press>
  )
}

function Meta({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' }}>
      <Icon size={13} color={c.ink2} />
      <T v="footnote" color={c.ink2} numberOfLines={1}>{text}</T>
    </View>
  )
}

function Badge({ kind }: { kind: Kind }) {
  const { c } = useTheme()
  const [bg, fg] = { cancel: [c.dangerSoft, c.danger], move: [c.warnSoft, '#9A6A00'], room: [c.greenSoft, c.greenInk], online: ['#E9F0FB', '#2F64B8'] }[kind]
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, backgroundColor: bg }}>
      <T v="caption" color={fg} style={{ fontWeight: '700' }}>{KINDS.find((k) => k.kind === kind)!.label}</T>
    </View>
  )
}

function ChangeCard({ change: x, original, onUndo }: { change: Change; original?: ClassEntry; onUndo: () => void }) {
  const { c } = useTheme()
  const kind = changeKind(x, original)
  const detail =
    kind === 'cancel'
      ? `Cancelled on ${pretty(x.date)}`
      : kind === 'move'
        ? `${pretty(x.movedTo ?? x.date)} · ${formatTime(x.start ?? original?.start ?? '')} – ${formatTime(x.end ?? original?.end ?? '')}`
        : kind === 'online'
          ? `Online on ${pretty(x.date)}`
          : `${x.room} on ${pretty(x.date)}`
  return (
    <Animated.View layout={layout} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: c.card }, elevation(c, 1)]}>
      <KindIcon kind={kind} />
      <View style={{ flex: 1, gap: 1 }}>
        <T v="headline" numberOfLines={1}>{original?.subject ?? 'Class'}</T>
        <T v="footnote" color={c.ink2} numberOfLines={1}>{detail}</T>
      </View>
      <Press onPress={onUndo} accessibilityLabel={`Undo change to ${original?.subject ?? 'class'}`} hitSlop={6}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: c.fill }}>
        <RotateCcw size={14} color={c.ink} />
        <T v="footnote" style={{ fontWeight: '700' }}>Undo</T>
      </Press>
    </Animated.View>
  )
}

function Editor({ entry, day, prefill, existing, onClose, onSave, onRestore }: {
  entry: ClassEntry | null; day: string; prefill: Announcement | null; existing?: Change
  onClose: () => void; onSave: (c: Change) => void; onRestore: (c: Change) => void
}) {
  const { c } = useTheme()
  const { classes } = useApp()
  const { life } = useLife()
  // Re-key the form whenever a different class opens, so its fields start fresh.
  const key = entry ? entry.id + day + (prefill?.excerpt ?? '') : 'none'
  return (
    <BottomSheet open={!!entry} onClose={onClose} title={entry?.subject ?? ''} subtitle={entry ? `${pretty(day)} · ${formatTime(entry.start)} – ${formatTime(entry.end)}` : ''}>
      {entry && <EditorForm key={key} entry={entry} day={day} prefill={prefill} existing={existing} classes={classes} changes={life.changes} onSave={onSave} onRestore={onRestore} c={c} />}
    </BottomSheet>
  )
}

function EditorForm({ entry, day, prefill, existing, classes, changes, onSave, onRestore, c }: {
  entry: ClassEntry; day: string; prefill: Announcement | null; existing?: Change; classes: ClassEntry[]; changes: Change[]
  onSave: (c: Change) => void; onRestore: (c: Change) => void; c: ReturnType<typeof useTheme>['c']
}) {
  const initialKind: Kind = prefill
    ? /cancel/i.test(prefill.action) ? 'cancel' : /online/i.test(prefill.action) ? 'online' : prefill.start ? 'move' : 'room'
    : existing ? changeKind(existing, entry) : 'cancel'
  const [kind, setKind] = useState<Kind>(initialKind)
  const [date, setDate] = useState(existing?.movedTo ?? (prefill?.date || day))
  const [start, setStart] = useState(prefill?.start || existing?.start || entry.start)
  const [end, setEnd] = useState(prefill?.end || existing?.end || entry.end)
  const [room, setRoom] = useState(prefill?.room || (existing?.room !== entry.room ? existing?.room : '') || '')

  function save() {
    if (kind === 'cancel') return onSave({ id: entry.id, date: day, cancel: true })
    if (kind === 'online') return onSave({ id: entry.id, date: day, start: entry.start, end: entry.end, room: 'Online' })
    if (kind === 'room') {
      if (!room.trim()) return notice('Add the new room', 'For example “RM 305” or “Gym”.')
      return onSave({ id: entry.id, date: day, start: entry.start, end: entry.end, room: room.trim().slice(0, 60) })
    }
    if (minutesOf(start) >= minutesOf(end)) return notice('Check the times', 'The class has to end after it starts.')
    const target = new Date(date + 'T12:00:00')
    if (dateKey(target) !== date) return notice('Pick a valid date')
    if (date !== day && entry.days.includes(dayOf(target))) return notice('That day already has this class', 'Pick a day without a regular meeting of this class.')
    const clash = resolveDay(classes, dayOf(target), date, changes).find(
      (e) => e.id !== entry.id && overlaps(minutesOf(start), minutesOf(end), minutesOf(e.start), minutesOf(e.end)),
    )
    if (clash) return notice('Time clash', `This overlaps ${clash.subject} (${formatTime(clash.start)} – ${formatTime(clash.end)}).`)
    onSave({ id: entry.id, date: day, movedTo: date !== day ? date : undefined, start, end, room: room.trim() || entry.room })
  }

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {KINDS.map((k) => {
          const on = k.kind === kind
          return (
            <Press key={k.kind} onPress={() => { haptic.select(); setKind(k.kind) }} scale={0.95} accessibilityState={{ selected: on }}
              style={{ width: '47.5%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: c.card, borderWidth: 2, borderColor: on ? c.green : 'transparent' }}>
              <KindIcon kind={k.kind} size={34} />
              <T v="subhead" style={{ fontWeight: '700' }}>{k.label}</T>
            </Press>
          )
        })}
      </View>

      {kind === 'move' && (
        <View style={{ gap: 12 }}>
          <PickerField label="Date" mode="date" value={date} onChange={setDate} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><PickerField label="Starts" mode="time" value={start} onChange={setStart} /></View>
            <View style={{ flex: 1 }}><PickerField label="Ends" mode="time" value={end} onChange={setEnd} /></View>
          </View>
          <Field label="Room (optional)" value={room} onChangeText={setRoom} placeholder={entry.room || 'Same room'} maxLength={60} />
        </View>
      )}
      {kind === 'room' && <Field label="New room" value={room} onChangeText={setRoom} placeholder="e.g. RM 305" maxLength={60} autoFocus />}
      {kind === 'cancel' && <Note text="No class alert for this day. Everything else stays the same." />}
      {kind === 'online' && <Note text="Same time, marked online for this day only." />}
      {kind === 'move' && <Note text="Only this one meeting moves. Your weekly schedule stays the same." />}

      <Button title={kind === 'cancel' ? 'Mark as cancelled' : 'Save change'} onPress={save} />
      {existing && <Button kind="ghost" icon={RotateCcw} title="Restore original" onPress={() => onRestore(existing)} />}
    </View>
  )
}

function Note({ text }: { text: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4 }}>
      <Sparkles size={14} color={c.green} style={{ marginTop: 2 }} />
      <T v="footnote" color={c.ink2} style={{ flex: 1 }}>{text}</T>
    </View>
  )
}
