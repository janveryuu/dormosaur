import { syncAlarmNotifications } from '@/lib/notifications'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Alert, AppState } from 'react-native'
import { useApp } from './app'
import type { Change } from '../lib/live'
import { buildSnapshot, loadPrefs, syncWidgets } from '../widgets/sync'
type Life = {
  changes: Change[]
  /** Focus session end time (ms), 0 when none. */
  until: number
  sessions: number
}
const initial: Life = { changes: [], until: 0, sessions: 0 }
const Context = createContext<{
  life: Life
  update: (patch: Partial<Life>) => void
  ready: boolean
}>({
  life: initial,
  update: () => {},
  ready: false,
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
            if (raw) {
              const saved = JSON.parse(raw) as Partial<Life>
              set({ changes: saved.changes ?? [], until: saved.until ?? 0, sessions: saved.sessions ?? 0 })
            }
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
  // Keep home-screen widgets current: on every data change and whenever the app comes back.
  useEffect(() => {
    if (!ready || !loaded || loadFailed) return
    loadPrefs()
      .then((prefs) => syncWidgets(buildSnapshot(prefs, classes, life.changes, deadlines, !!session)))
      .catch(() => {})
  }, [ready, loaded, loadFailed, classes, life.changes, deadlines, session, epoch])
  return (
    <Context.Provider
      value={{
        life,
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
