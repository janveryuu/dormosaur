import { notice } from '@/ui/notice'
import { useNow } from '@/ui/blocks'

import { useState, useEffect } from 'react'
import { Share, TextInput, View } from 'react-native'
import { useApp } from '@/state/app'
import { useLife } from '@/state/life'
import { supabase } from '@/lib/supabase'
import { dateKey, freeSlots, commonSlots, resolveDay } from '@/lib/live'
import { dayOf, minutesOf } from '@/lib/time'
import { Button, T } from '@/ui'
import { useTheme } from '@/design/theme'
type Friend = { id: string; name: string; slots: number[] | null; room: number[] | null }
type Plan = { slot: number; sender: string; recipient: string; activity: string; accepted: boolean | null }
type Snapshot = { friends: Friend[]; plans: Plan[] }
const format = (n: number) =>
  new Date(n).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })
export function Circles() {
  const { profile, classes, session, loadFailed } = useApp(),
    { life } = useLife(),
    { c } = useTheme()
  const [data, set] = useState<Snapshot>({ friends: [], plans: [] }),
    [code, input] = useState(''),
    [message, notify] = useState(''),
    [busy, wait] = useState(false)
  const me = session?.user.id
  const now = useNow().getTime(),
    busyTimes: [number, number][] = []
  for (let i = 0; i < 2; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + i)
    d.setHours(0, 0, 0, 0)
    const base = d.getTime()
    busyTimes.push([base, base + 8 * 3600000], [base + 20 * 3600000, base + 86400000])
    for (const e of resolveDay(classes, dayOf(d), dateKey(d), life.changes))
      busyTimes.push([base + (minutesOf(e.start) - life.travel) * 60000, base + minutesOf(e.end) * 60000])
  }
  for (const p of data.plans) if (p.accepted) busyTimes.push([p.slot, p.slot + 1800000])
  const slots = loadFailed ? [] : freeSlots(busyTimes, now, now + 86400000)
  async function run(op: string, args: Record<string, unknown> = {}) {
    if (!me || busy) return
    wait(true)
    try {
      const { data: result, error } = await supabase.rpc('campus', { op, args })
      if (error) throw error
      if (op === 'code') {
        await Share.share({
          message: 'Connect in Dormosaur Circles within 15 minutes. One-use code: ' + result,
        })
        return
      }
      set(result)
      input('')
      notify(
        op === 'publish'
          ? args.slots === slots
            ? 'Shared for two hours'
            : 'Sharing stopped'
          : op === 'list'
            ? ''
            : 'Updated',
      )
    } catch (e) {
      notify(
        (e as Error).message?.includes('Slot unavailable')
          ? 'Refresh availability before sending.'
          : 'Unable to update. Check connection, invitation and server setup.',
      )
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (!me) return
    let active = true
    const refresh = () =>
      supabase.rpc('campus', { op: 'list', args: {} }).then(({ data, error }) => {
        if (active) set(error ? { friends: [], plans: [] } : data)
      })
    refresh()
    const timer = setInterval(refresh, 30000)
    return () => {
      clearInterval(timer)
      active = false
    }
  }, [me])
  const name = profile?.name?.split(' ')[0] || 'Student'
  const button = (title: string, op: string, args: Record<string, unknown> = {}) => (
    <Button size="md" disabled={busy} title={title} onPress={() => run(op, args)} />
  )
  if (!me) return <T>Sign in to connect.</T>
  const shared = commonSlots([slots, ...data.friends.map((x) => x.slots ?? [])])
  return (
    <View style={{ gap: 12 }}>
      <T v="title2">Find a common break</T>
      <T color={c.ink2}>
        A code connects one friend to your first name and anything you share. Only send it privately.
      </T>
      {button('Share one-use code', 'code', { name })}
      {button('Revoke code', 'revoke')}
      <TextInput
        accessibilityLabel="Friend code"
        placeholder="Friend code"
        placeholderTextColor={c.ink2}
        style={{ color: c.ink, padding: 14, backgroundColor: c.card, borderRadius: 12 }}
        value={code}
        onChangeText={input}
      />
      {button('Connect', 'connect', { name, code: code.trim() })}
      <T>
        {slots.length} open half hours in the next day, 8 AM to 8 PM. Sharing includes all connected friends.
      </T>
      {button('Share availability for 2 hours', 'publish', { slots })}
      {button('Go invisible', 'publish', { slots: [] })}
      {button('Share saved room finishes', 'decor', { show: 'yes' })}
      {button('Hide room', 'decor', { show: 'no' })}
      {button('Refresh', 'list')}
      {!!message && <T accessibilityLiveRegion="polite">{message}</T>}
      {data.friends.length > 1 && (
        <T>Everyone · {shared.slice(0, 4).map(format).join(', ') || 'No confirmed overlap'}</T>
      )}
      {data.friends.map((f) => (
        <View key={f.id} style={{ gap: 10, paddingVertical: 12, borderTopWidth: 1, borderColor: c.line }}>
          <T v="title3">{f.name}</T>
          {f.room?.length === 3 && (
            <View accessibilityLabel="Shared room palette" style={{ flexDirection: 'row' }}>
              {f.room.map((x, i) => (
                <View
                  key={i}
                  style={{
                    height: 38,
                    flex: 1,
                    backgroundColor: [
                      ['#D7EBDA', '#F5DFCB', '#CADDF2'],
                      ['#FFF4DC', '#6E99B6', '#EBB277'],
                      ['#9B754D', '#826353', '#436E5B'],
                    ][i][x],
                  }}
                />
              ))}
            </View>
          )}
          {!commonSlots([slots, f.slots ?? []]).length && <T>No shared time yet</T>}
          {commonSlots([slots, f.slots ?? []])
            .slice(0, 4)
            .map((slot) => (
              <Button
                key={slot}
                size="md"
                title={'Invite · ' + format(slot)}
                onPress={() =>
                  notice(
                    'Choose a plan',
                    format(slot),
                    [
                      ...['Lunch', 'Study', 'Hang out'].map((activity) => ({
                        text: activity,
                        onPress: () => run('invite', { peer: f.id, slot, activity }),
                      })),
                    ],
                    { cancelable: true },
                  )
                }
              />
            ))}
          <Button
            size="md"
            title="Manage connection"
            onPress={() =>
              notice(f.name, 'Stop sharing and remove plans?', [
                { text: 'Cancel' },
                { text: 'Remove', onPress: () => run('remove', { peer: f.id }) },
                { text: 'Block', onPress: () => run('block', { peer: f.id }) },
              ])
            }
          />
        </View>
      ))}
      {data.plans.map((p) => (
        <View key={p.sender + p.recipient + p.slot} style={{ gap: 8 }}>
          <T>
            {data.friends.find((f) => f.id === (p.sender === me ? p.recipient : p.sender))?.name} ·{' '}
            {p.activity} · {format(p.slot)} ·{' '}
            {p.accepted === null ? 'Pending' : p.accepted ? 'Accepted' : 'Declined'}
          </T>
          {p.recipient === me && p.accepted === null && (
            <>
              {button('Accept', 'accept', { peer: p.sender, slot: p.slot })}
              {button('Decline', 'decline', { peer: p.sender, slot: p.slot })}
            </>
          )}
        </View>
      ))}
    </View>
  )
}
