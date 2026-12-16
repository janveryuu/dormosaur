import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Alert } from 'react-native'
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
  hidden: false,
}
const Context = createContext<{ life: Life; update: (patch: Partial<Life>) => void; ready: boolean }>({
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
