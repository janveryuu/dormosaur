import * as ImagePicker from 'expo-image-picker'
import { Image } from 'expo-image'
import { useLocalSearchParams } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { readAnnouncement, type Announcement } from '@/lib/api'
import { changeKind, dateKey, overlaps, resolveDay, type Change, type ChangeKind as Kind } from '@/lib/live'
import type { ClassEntry } from '@/lib/repo'
import { dayOf, formatRange, formatTime, minutesOf } from '@/lib/time'
import { prepareImage } from '@/lib/upload'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'
import { Button, Field, NavHeader, Press, T, haptic } from '@/ui'
import { useNow } from '@/ui/blocks'
import { BottomSheet } from '@/ui/bottom-sheet'
import { PlaceCard } from '@/ui/place'
import { Choice } from '@/ui/choice'
import { DORMO } from '@/ui/dormo'
import { ChevronRight } from '@/ui/icons'
import { CancelIcon, ClockGlyph, OnlineIcon, PinGlyph, RoomIcon, ScanGlyph, TimeIcon, type TabIcon } from '@/ui/icons/dormo-icons'
import { notice } from '@/ui/notice'
import { PickerField } from '@/ui/picker-field'

const KINDS: { kind: Kind; label: string; Icon: (p: { size?: number }) => ReactNode }[] = [
  { kind: 'cancel', label: 'Cancelled', Icon: CancelIcon },
  { kind: 'move', label: 'New time', Icon: TimeIcon },
  { kind: 'room', label: 'New room', Icon: RoomIcon },
  { kind: 'online', label: 'Online', Icon: OnlineIcon },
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
  const today = useNow(60000)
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
          <PlaceCard place="board" art={DORMO.thinking} footer={
            <View style={{ padding: 18, gap: 12 }}>
              <Button icon={ScanGlyph} title="Scan the announcement" loading={scanning} onPress={scan} />
              <T v="footnote" color={c.ink2} center>Crop out names first. You check every change.</T>
            </View>
          }>
            {({ ink, soft }) => (
              <>
                <T v="title2" color={ink} maxFontSizeMultiplier={1.15}>{scanning ? 'Reading it now' : 'Class moved or cancelled?'}</T>
                <T v="subhead" color={soft} maxFontSizeMultiplier={1.2} style={{ marginTop: 5, fontWeight: '600' }}>Dormo reads the screenshot.</T>
              </>
            )}
          </PlaceCard>
        </Animated.View>

        {found.length > 0 && (
          <Animated.View entering={rise(0)} layout={layout} style={{ gap: 10 }}>
            <SectionTitle title="Dormo found" />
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
          <SectionTitle title="Change it yourself" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 6 }}>
            {days.map((d) => {
              const key = dateKey(d)
              const on = key === day
              const n = classes.filter((e) => e.days.includes(dayOf(d))).length
              const changed = life.changes.some((x) => x.date === key)
              return (
                <Press key={key} onPress={() => { haptic.select(); setDay(key) }} scale={0.92} haptics={false} accessibilityState={{ selected: on }}
                  accessibilityLabel={`${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${n} ${n === 1 ? 'class' : 'classes'}${changed ? ', changed' : ''}`}
                  style={[{ width: 58, paddingVertical: 11, borderRadius: radius.lg, alignItems: 'center', gap: 3, backgroundColor: on ? c.green : c.card, borderWidth: c.scheme === 'dark' && !on ? 1 : 0, borderColor: c.line }, !on && elevation(c, 1)]}>
                  <T v="caption" color={on ? c.onGreen : c.ink2} maxFontSizeMultiplier={1.15} style={{ fontWeight: '600' }}>{key === dateKey(today) ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })}</T>
                  <T v="title3" color={on ? c.onGreen : n ? c.ink : c.ink3} maxFontSizeMultiplier={1.15} style={{ fontVariant: ['tabular-nums'] }}>{d.getDate()}</T>
                  <View style={{ width: 14, height: 4, borderRadius: 2, backgroundColor: changed ? c.warn : 'transparent' }} />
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
              <Image source={require('@/assets/images/sleeping-dino.webp')} style={{ width: 96, height: 96 }} contentFit="contain" accessible={false} />
              <T v="headline">No classes on {pretty(day)}</T>
              <T v="footnote" color={c.ink2}>Pick another day above.</T>
            </View>
          )}
        </Animated.View>

        <Animated.View entering={rise(2)} style={{ gap: 12 }}>
          <SectionTitle title="Your changes" />
          {upcoming.length ? (
            upcoming.map((x) => {
              const original = classes.find((e) => e.id === x.id)
              return <ChangeCard key={x.id + x.date} change={x} original={original} onUndo={() => { haptic.tap(); update({ changes: life.changes.filter((y) => y !== x) }) }} />
            })
          ) : (
            <T v="subhead" color={c.ink2} style={{ paddingHorizontal: 4 }}>None yet. Your week runs as usual.</T>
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

function SectionTitle({ title }: { title: string }) {
  return <T v="title3" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>{title}</T>
}

function KindIcon({ kind, size = 38 }: { kind: Kind; size?: number }) {
  const { Icon } = KINDS.find((k) => k.kind === kind)!
  return <Icon size={size} />
}

function ClassCard({ entry: e, change, onPress }: { entry: ClassEntry; change?: Change; onPress: () => void }) {
  const { c, subject } = useTheme()
  const tone = subject(e.color)
  const online = /online/i.test(change?.room ?? e.room)
  const kind = change ? changeKind(change, e) : null
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={`${e.subject}, ${formatTime(e.start)} to ${formatTime(e.end)}${kind ? `, ${KINDS.find((k) => k.kind === kind)!.label}` : ''}. Change this class`}
      style={[{ flexDirection: 'row', borderRadius: radius.lg, backgroundColor: c.card, overflow: 'hidden', borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
      <View style={{ width: 6, backgroundColor: tone.bar }} />
      <View style={{ flex: 1, padding: 16, gap: 8 }}>
        <T v="headline" numberOfLines={1} style={{ textDecorationLine: change?.cancel ? 'line-through' : 'none' }}>{e.subject}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 14, rowGap: 4, flexWrap: 'wrap' }}>
          <Meta icon={ClockGlyph} text={formatRange(e.start, e.end)} />
          <Meta icon={PinGlyph} text={(online ? 'Online' : e.room) || 'No room'} />
        </View>
      </View>
      <View style={{ justifyContent: 'center', paddingRight: 16 }}>
        {kind ? <KindIcon kind={kind} size={34} /> : <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />}
      </View>
    </Press>
  )
}

function Meta({ icon: Icon, text }: { icon: TabIcon; text: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' }}>
      <Icon size={16} color={c.ink2} />
      <T v="footnote" color={c.ink2} numberOfLines={1}>{text}</T>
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
        ? `${pretty(x.movedTo ?? x.date)}, ${formatRange(x.start ?? original?.start ?? '', x.end ?? original?.end ?? '')}`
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
        style={{ paddingHorizontal: 15, height: 36, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: c.fill }}>
        <T v="subhead" style={{ fontWeight: '700' }}>Undo</T>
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
    <BottomSheet open={!!entry} onClose={onClose} title={entry?.subject ?? ''} subtitle={entry ? `${pretty(day)}, ${formatRange(entry.start, entry.end)}` : ''}>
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
      {[KINDS.slice(0, 2), KINDS.slice(2)].map((row) => (
        <View key={row[0].kind} style={{ flexDirection: 'row', gap: 10 }}>
          {row.map((k) => <Choice key={k.kind} icon={<k.Icon size={34} />} title={k.label} on={k.kind === kind} onPress={() => setKind(k.kind)} />)}
        </View>
      ))}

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
      {kind === 'room' && <Field label="New room" value={room} onChangeText={setRoom} placeholder="e.g. RM 305" maxLength={60} autoFocus returnKeyType="done" onSubmitEditing={save} />}
      {kind === 'cancel' && <Note text="No alarm for this day. The rest of your week stays the same." />}
      {kind === 'online' && <Note text="Same time, marked online for this day only." />}
      {kind === 'move' && <Note text="Only this one class moves. Your week stays the same." />}

      <Button title={kind === 'cancel' ? 'Mark as cancelled' : 'Save change'} onPress={save} />
      {existing && <Button kind="ghost" title="Undo this change" onPress={() => onRestore(existing)} />}
    </View>
  )
}

function Note({ text }: { text: string }) {
  const { c } = useTheme()
  return <T v="subhead" color={c.ink2} style={{ paddingHorizontal: 4 }}>{text}</T>
}
