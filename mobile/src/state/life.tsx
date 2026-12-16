import { supabase } from '@/lib/supabase'
import { syncAlarmNotifications } from '@/lib/notifications'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Alert, AppState } from 'react-native'
import { useApp } from './app'
import type { Change } from '../lib/live'
type Life = {
  changes: Change[]
  travel: number
  entries: { id: string; date: string; label: string; value: number }[]
  monthly: boolean
  until: number
  sessions: number
  pose: number
  room: number[]
  earned: number
  hidden: boolean
}
const initial: Life = {
  changes: [],
  travel: 0,
  entries: [],
  monthly: false,
  until: 0,
  sessions: 0,
  pose: 0,
  room: [0, 0, 0],
  earned: 0,
  hidden: false,
}
const Context = createContext<{
  life: Life
  update: (patch: Partial<Life>) => void
  ready: boolean
  status: string
  sync: (pull?: boolean) => Promise<void>
}>({
  life: initial,
  update: () => {},
  ready: false,
  status: '',
  sync: async () => {},
})
export const useLife = () => useContext(Context)
export function LifeProvider({ children }: { children: ReactNode }) {
  const { session, demo } = useApp()
  const owner = demo ? 'demo' : session?.user.id
  return (
    <Store key={owner} storage={owner ? 'life-v1:' + owner : ''}>
      {children}
    </Store>
  )
}
function Store({ storage, children }: { storage: string; children: ReactNode }) {
  const { session, classes, alarms, deadlines, ready: loaded, loadFailed } = useApp()
  const [status, report] = useState('Device only')
  const [epoch, refresh] = useState(0)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh((v) => v + 1)
    })
    return () => sub.remove()
  }, [])
  const [life, set] = useState(initial),
    [ready, mark] = useState(false)
  useEffect(() => {
    let active = true
    if (storage)
      AsyncStorage.getItem(storage)
        .then((raw) => {
          if (active) {
            if (raw) set({ ...initial, ...JSON.parse(raw) })
            mark(true)
          }
        })
        .catch(() => Alert.alert('Could not read saved plans', 'Reopen the app to retry.'))
    return () => {
      active = false
    }
  }, [storage])
  useEffect(() => {
    if (ready)
      AsyncStorage.setItem(storage, JSON.stringify(life)).catch(() =>
        Alert.alert('Changes could not be saved on this device'),
      )
  }, [ready, storage, life])

  useEffect(() => {
    if (!ready || !loaded || loadFailed || !session) return
    syncAlarmNotifications(alarms, classes, life.changes).catch(() =>
      Alert.alert('Check reminders', 'Some class alerts could not be scheduled. Reopen the app to retry.'),
    )
  }, [ready, loaded, loadFailed, session, alarms, classes, life.changes, epoch])
  const earned = life.sessions + deadlines.filter((d) => d.completed).length
  useEffect(() => {
    if (ready && earned > life.earned) {
      const handle = setTimeout(() => set((old) => ({ ...old, earned })), 0)
      return () => clearTimeout(handle)
    }
  }, [ready, earned, life.earned])
  async function sync(pull = false) {
    if (!session || !ready || status === 'Syncing…') return
    report('Syncing…')
    try {
      const key = storage + ':revision'
      const revision = Number((await AsyncStorage.getItem(key)) || 0)
      const { data, error } = await supabase.rpc('campus', {
        op: pull ? 'load' : 'save',
        args: pull ? {} : { state: life, revision },
      })
      if (error) throw error
      if (pull) {
        if (!data.revision) {
          report('No cloud copy')
          return
        }
        set({ ...initial, ...data.state })
      }
      await AsyncStorage.setItem(key, String(pull ? data.revision : data))
      report(pull ? 'Cloud copy restored' : 'Snapshot saved')
    } catch (e) {
      report(
        (e as Error).message?.includes('Version conflict')
          ? 'Newer cloud copy · Review before restoring'
          : 'Cloud unavailable · Device only',
      )
    }
  }
  return (
    <Context.Provider
      value={{
        life,
        status,
        sync,
        ready,
        update: (patch) => {
          if (ready) set((old) => ({ ...old, ...patch }))
        },
      }}
    >
      {children}
    </Context.Provider>
  )
}
