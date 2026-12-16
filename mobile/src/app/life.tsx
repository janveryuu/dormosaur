import { notice } from '@/ui/notice'
import { Circles } from '@/ui/circles'
import * as ImagePicker from 'expo-image-picker'
import { prepareImage } from '@/lib/upload'
import { readAnnouncement, type Announcement } from '@/lib/api'
import { useState, useEffect } from 'react'
import { ScrollView, TextInput, View, Share } from 'react-native'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/design/theme'
import { T, Press, NavHeader, Button } from '@/ui'
import { useLife } from '@/state/life'
import { useApp } from '@/state/app'
import { dateKey, money, allowance, resolveDay, overlaps } from '@/lib/live'
import { dayOf, minutesOf } from '@/lib/time'
import { uid } from '@/lib/repo'
import { supabase } from '@/lib/supabase'
const poses = [
  require('@/assets/images/student-dormosaur.png'),
  require('@/assets/images/chef-dormosaur.png'),
  require('@/assets/mascots/dormo-jumping.png'),
]
const titles: Record<string, string> = {
  tools: 'Tools',
  break: 'Plan your break',
  change: 'Class changes',
  study: 'Study together',
  budget: 'Baon',
  dormo: 'My Dormo',
  room: 'My room',
  circle: 'Circles',
}
export default function Life() {
  const { mode = 'tools', id, date } = useLocalSearchParams<{ mode: string; id: string; date: string }>()
  const { life, update, ready, status, sync } = useLife(),
    { classes, deadlines, session } = useApp(),
    { c } = useTheme(),
    insets = useSafeAreaInsets()
  const [previousRoom, remember] = useState<number[] | null>(null)
  const [now, tick] = useState(Date.now),
    [move, setMove] = useState(''),
    [day, setDay] = useState(date || dateKey(new Date())),
    [selected, pick] = useState(id),
    [room, setRoom] = useState(''),
    [start, setStart] = useState(''),
    [end, setEnd] = useState(''),
    [editing, editEntry] = useState(''),
    [amount, setAmount] = useState(''),
    [label, setLabel] = useState(''),
    [code, setCode] = useState(''),
    [busy, wait] = useState(false)
  useEffect(() => {
    if (mode !== 'study') return
    const timer = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [mode])
  const target = new Date(day + 'T12:00:00'),
    valid = dateKey(target) === day,
    options = valid ? classes.filter((e) => e.days.includes(dayOf(target))) : [],
    cls = options.find((e) => e.id === selected)
  const open = (key: string) => router.push({ pathname: '/life', params: { mode: key } })
  const row = (name: string, action: () => void, detail?: string, key?: string) => (
    <Press
      key={key ?? name}
      onPress={action}
      style={{
        minHeight: 54,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderColor: c.line,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <T v="headline">{name}</T>
        {detail && (
          <T v="subhead" color={c.ink2}>
            {detail}
          </T>
        )}
      </View>
      <T color={c.green}>›</T>
    </Press>
  )
  const field = (name: string, value: string, set: (s: string) => void) => (
    <View style={{ gap: 6 }}>
      <T v="subhead">{name}</T>
      <TextInput
        accessibilityLabel={name}
        value={value}
        onChangeText={set}
        maxLength={80}
        style={{
          backgroundColor: c.card,
          color: c.ink,
          fontSize: 17,
          padding: 14,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: c.line,
        }}
      />
    </View>
  )
  const clock = /^([01]\d|2[0-3]):[0-5]\d$/
  const save = (cancel: boolean) => {
    if (!cls) return
    const destination = new Date((move || day) + 'T12:00:00')
    if (
      !cancel &&
      move &&
      (dateKey(destination) !== move || (move !== day && cls.days.includes(dayOf(destination))))
    )
      return notice('Choose a valid date without another occurrence of this class.')
    const a = start || cls.start,
      b = end || cls.end
    if (
      !cancel &&
      (!clock.test(a) ||
        !clock.test(b) ||
        a >= b ||
        resolveDay(classes, dayOf(destination), move || day, life.changes).some(
          (e) =>
            e.id !== cls.id && overlaps(minutesOf(a), minutesOf(b), minutesOf(e.start), minutesOf(e.end)),
        ))
    )
      return notice('Check times', 'Use 24-hour times without overlapping classes.')
    notice(
      cancel ? 'Cancel this occurrence?' : 'Change this occurrence?',
      day +
        ' · ' +
        cls.subject +
        (cancel ? '' : '\n' + (move || day) + ' · ' + a + ' – ' + b + ' · ' + (room || cls.room)) +
        '\nClass alerts refresh on this device. Verify your next reminder.',
      [
        { text: 'Back' },
        {
          text: 'Confirm',
          onPress: () => {
            update({
              changes: [
                ...life.changes.filter((x) => x.id !== cls.id || x.date !== day),
                {
                  id: cls.id,
                  date: day,
                  movedTo: cancel ? undefined : move || undefined,
                  cancel,
                  start: a,
                  end: b,
                  room: room.trim() || cls.room,
                },
              ],
            })
            router.back()
          },
        },
      ],
    )
  }
  const today = new Date(now),
    first = new Date(now),
    last = new Date(now)
  if (life.monthly) {
    first.setDate(1)
    last.setMonth(last.getMonth() + 1, 0)
  } else {
    first.setDate(first.getDate() - ((first.getDay() + 6) % 7))
    last.setTime(first.getTime())
    last.setDate(first.getDate() + 6)
  }
  const records = life.entries.filter((e) => e.date >= dateKey(first) && e.date <= dateKey(last)),
    balance = records.reduce((n, e) => n + e.value, 0)
  function add(sign: number) {
    const value = money(amount)
    if (!value) return notice('Enter a positive peso amount with up to two decimals')
    update({
      entries: [
        {
          id: editing || uid(),
          date: life.entries.find((e) => e.id === editing)?.date || dateKey(today),
          label: label.trim() || (sign > 0 ? 'Allowance' : 'Expense'),
          value: value * sign,
        },
        ...life.entries.filter((e) => e.id !== editing),
      ],
    })
    editEntry('')
    setAmount('')
    setLabel('')
  }
  const left = Math.max(0, Math.ceil((life.until - now) / 1000)),
    score = Math.max(life.earned, life.sessions + deadlines.filter((d) => d.completed).length)
  const [drafts, setDrafts] = useState<Announcement[]>([])
  async function scan() {
    if (busy) return
    wait(true)
    try {
      const photo = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true })
      if (photo.canceled) return
      const result = await readAnnouncement(await prepareImage(photo.assets[0]))
      setDrafts(result.changes)
      if (!result.changes.length) notice('No class changes found', 'Try the deadline scanner for tasks.')
    } catch (e) {
      notice('Scan unavailable', String(e))
    } finally {
      wait(false)
    }
  }
  async function invite(join: boolean) {
    if (!session) return notice('Sign in to share a session')
    wait(true)
    try {
      const { data, error } = await supabase.rpc('study_invite', { token: join ? code.trim() : null })
      if (error || !data) throw Error('Check your code or try again once Circles is available.')
      const until = Date.parse(data.ends)
      update({ until })
      tick(Date.now())
      if (!join)
        await Share.share({ message: 'Study with me in Dormosaur. Open Circles and enter ' + data.code })
      else open('study')
    } catch (e) {
      notice('Session unavailable', String(e))
    } finally {
      wait(false)
    }
  }
  return (
    <View style={{ flex: 1, backgroundColor: c.grouped, paddingTop: insets.top }}>
      <NavHeader title={titles[mode]} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 48 + insets.bottom }}
      >
        {!ready ? (
          <T>Loading…</T>
        ) : (
          <>
            {mode === 'tools' && (
              <>
                {session && (
                  <>
                    <T v="subhead">{status}</T>
                    {row('Save to cloud', () => sync(), 'Back up changes, Baon, timers and room')}
                    {row('Restore cloud copy', () =>
                      notice('Replace local tools data?', 'Unsaved device changes will be lost.', [
                        { text: 'Cancel' },
                        { text: 'Restore', onPress: () => sync(true) },
                      ]),
                    )}
                  </>
                )}
                {['change', 'circle', 'study', 'budget', 'dormo', 'room'].map((k) =>
                  row(titles[k], () => open(k)),
                )}
                {row('Copilot', () => router.push('/copilot'))}
                {row('Widgets', () => router.push('/widgets'))}
                {row(
                  'Travel time',
                  () => update({ travel: (life.travel + 5) % 65 }),
                  life.travel + ' min · Tap to add 5 min, resets after 60',
                )}
              </>
            )}
            {mode === 'break' && (
              <>
                {row('Study', () => open('study'))}
                {row('Invite a friend', () => open('circle'))}
                {row('Take a break', () => router.back())}
                {row('View next class', () => open('change'))}
              </>
            )}
            {mode === 'change' && (
              <>
                <T color={c.ink2}>
                  Crop private details before uploading to the AI scanner. Verify the course and date before
                  confirming.
                </T>
                <Button title={busy ? 'Reading…' : 'Scan class changes'} disabled={busy} onPress={scan} />
                {drafts.map((d, i) => (
                  <View key={i}>
                    {row(
                      d.course + ' · ' + d.action + ' · ' + (d.date || 'Choose date'),
                      () => {
                        setDay(d.date)
                        setMove('')
                        pick('')
                        setStart(d.start)
                        setEnd(d.end)
                        setRoom(d.action === 'online' ? 'Online' : d.room)
                      },
                      d.excerpt,
                    )}
                  </View>
                ))}
                {row(
                  'Scan an announcement for deadlines',
                  () => router.push('/import-tasks'),
                  'Review extracted tasks before saving. Use the syllabus scan allowance.',
                )}
                <T v="title3">One day only</T>
                <T color={c.ink2}>
                  Reopen within 35 days to renew changed class alerts. Check the new date before saving.
                </T>
                {field('Date · YYYY-MM-DD', day, setDay)}
                {!valid ? (
                  <T>Enter a valid date</T>
                ) : !options.length ? (
                  <T>No classes scheduled</T>
                ) : (
                  options.map((e) =>
                    row(
                      (selected === e.id ? '✓ ' : '') + e.subject,
                      () => {
                        pick(e.id)
                      },
                      e.start + ' – ' + e.end + ' · ' + e.room,
                      e.id,
                    ),
                  )
                )}
                {cls && (
                  <>
                    {field('Move to another day · YYYY-MM-DD', move, setMove)}
                    {field('Room or online · blank keeps original', room, setRoom)}
                    {field('Start · HH:MM', start, setStart)}
                    {field('End · HH:MM', end, setEnd)}
                    <Button title="Review change" onPress={() => save(false)} />
                    {row('Cancel this class for the day', () => save(true))}
                    {row('Edit every week', () =>
                      router.push({ pathname: '/class', params: { id: cls.id } }),
                    )}
                  </>
                )}
                {life.changes.map((x) =>
                  row(
                    x.date +
                      ' · ' +
                      (classes.find((e) => e.id === x.id)?.subject || 'Class') +
                      ' · ' +
                      (x.cancel ? 'Cancelled' : (x.movedTo || '') + ' ' + x.start + ' ' + x.room),
                    () => update({ changes: life.changes.filter((y) => y !== x) }),
                    'Tap to restore original',
                    x.id + x.date,
                  ),
                )}
              </>
            )}
            {mode === 'budget' && (
              <>
                <T v="subhead">
                  {dateKey(first)} – {dateKey(last)} · Device ledger
                </T>
                <T v="largeTitle">₱{(balance / 100).toFixed(2)}</T>
                <T>
                  {balance < 0
                    ? 'Over budget'
                    : '₱' +
                      (allowance(balance, Math.round((+last - +today) / 86400000) + 1) / 100).toFixed(2) +
                      ' per day remaining'}
                </T>
                {row(life.monthly ? 'Monthly · Switch to weekly' : 'Weekly · Switch to monthly', () =>
                  update({ monthly: !life.monthly }),
                )}
                {editing &&
                  row('Cancel edit', () => {
                    editEntry('')
                    setAmount('')
                    setLabel('')
                  })}
                {field('Amount in pesos', amount, setAmount)}
                {field('Description', label, setLabel)}
                <Button title="Log expense" onPress={() => add(-1)} />
                {row('Add allowance or refund', () => add(1))}
                {records.map((e) => (
                  <View key={e.id}>
                    {row(
                      e.label + ' · ₱' + (e.value / 100).toFixed(2),
                      () =>
                        notice('Manage entry', e.label, [
                          {
                            text: 'Edit',
                            onPress: () => {
                              editEntry(e.id)
                              setAmount(String(Math.abs(e.value) / 100))
                              setLabel(e.label)
                            },
                          },
                          { text: 'Keep' },
                          {
                            text: 'Remove',
                            onPress: () => update({ entries: life.entries.filter((x) => x.id !== e.id) }),
                          },
                        ]),
                      e.date + ' · Edit or remove',
                    )}
                  </View>
                ))}
              </>
            )}
            {mode === 'circle' && (
              <>
                <Circles />
                <T v="title2">A shared 25 minutes</T>
                <T>
                  Anyone with the code can join the same timer until it ends. Your schedule stays private.
                </T>
                <Button title="Start and share code" disabled={busy} onPress={() => invite(false)} />
                {field('Invitation code', code, setCode)}
                <Button title="Join session" disabled={busy || !code.trim()} onPress={() => invite(true)} />
                {row('My timer', () => open('study'))}
              </>
            )}
            {mode === 'study' && (
              <>
                <Image source={poses[life.pose]} style={{ height: 160 }} contentFit="contain" />
                <T center v="largeTitle" style={{ fontVariant: ['tabular-nums'] }}>
                  {life.until ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '25:00'}
                </T>
                {life.until ? (
                  left ? (
                    <Button title="Leave session" onPress={() => update({ until: 0 })} />
                  ) : (
                    <Button
                      title="Finish session"
                      onPress={() => update({ until: 0, sessions: life.sessions + 1 })}
                    />
                  )
                ) : (
                  <>
                    {[10, 25, 50].map((m) =>
                      row(m + ' minutes solo', () => {
                        tick(Date.now())
                        update({ until: Date.now() + m * 60000 })
                      }),
                    )}
                    {row('Study with friends', () => open('circle'))}
                  </>
                )}
                <T center>{life.sessions} sessions finished</T>
              </>
            )}
            {(mode === 'room' || mode === 'dormo') && (
              <>
                <View
                  style={{
                    borderRadius: 18,
                    overflow: 'hidden',
                    backgroundColor: ['#D7EBDA', '#F5DFCB', '#CADDF2'][life.room[0]],
                  }}
                >
                  <View
                    style={{
                      alignSelf: 'center',
                      marginTop: 18,
                      width: 100,
                      height: 52,
                      borderWidth: 5,
                      borderColor: '#836345',
                      backgroundColor: ['#FFF4DC', '#6E99B6', '#EBB277'][life.room[1]],
                    }}
                  />
                  <View style={{ height: 190, justifyContent: 'flex-end' }}>
                    <View
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: 18,
                        width: 66,
                        borderBottomWidth: 6,
                        borderColor: '#865E40',
                        flexDirection: 'row',
                        alignItems: 'flex-end',
                        gap: 3,
                        paddingLeft: 6,
                      }}
                    >
                      {['#27675A', '#C65438', '#C59437', '#345A7F'].map((v, i) => (
                        <View
                          key={v}
                          style={{ width: 10, height: 24 + (i % 3) * 6, backgroundColor: v, borderRadius: 2 }}
                        />
                      ))}
                    </View>
                    <View
                      style={{
                        position: 'absolute',
                        right: 16,
                        bottom: 0,
                        width: 56,
                        height: 83,
                        backgroundColor: '#A8744A',
                        borderTopWidth: 6,
                        borderColor: '#704131',
                        justifyContent: 'space-evenly',
                        alignItems: 'center',
                      }}
                    >
                      {[1, 2, 3].map((n) => (
                        <View
                          key={n}
                          style={{
                            height: 17,
                            width: 46,
                            backgroundColor: '#D6A172',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <View style={{ width: 14, height: 3, backgroundColor: '#704131' }} />
                        </View>
                      ))}
                    </View>
                    <Image
                      source={poses[life.pose]}
                      style={{ height: 156, alignSelf: 'center', width: '57%' }}
                      contentFit="contain"
                    />
                  </View>
                  <View
                    style={{ height: 42, backgroundColor: ['#9B754D', '#826353', '#436E5B'][life.room[2]] }}
                  />
                </View>
                {mode === 'room' ? (
                  <>
                    {previousRoom &&
                      row('Undo last finish', () => {
                        update({ room: previousRoom })
                        remember(null)
                      })}
                    {['Wall', 'Framed print', 'Floor'].map((name, i) =>
                      row(
                        name,
                        () => {
                          remember(life.room)
                          update({ room: life.room.map((v, j) => (i === j ? (v + 1) % 3 : v)) })
                        },
                        'Tap to change finish',
                      ),
                    )}
                  </>
                ) : (
                  <>
                    <T>{score} completed tasks and sessions</T>
                    {['Student', 'Chef', 'Jumping'].map((name, i) =>
                      row(
                        name,
                        () => {
                          if (score >= i) update({ pose: i })
                        },
                        life.pose === i
                          ? 'Equipped'
                          : score >= i
                            ? 'Equip'
                            : 'Requires ' + i + ' completions',
                      ),
                    )}
                    {row('Decorate room', () => open('room'))}
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  )
}
