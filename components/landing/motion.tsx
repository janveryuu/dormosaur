'use client'

import { useMotionValue, type MotionValue } from 'framer-motion'
import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'

type LandingMotion = {
  /** The visitor's switch, on until they turn it off. */
  on: boolean
  setOn: (v: boolean) => void
  /** The device itself asks for less motion. */
  reduce: boolean
  /** Whether anything should move: the switch and the system setting together. */
  animate: boolean
  /** Counts download taps. Dormo celebrates each one. */
  cheer: MotionValue<number>
  /** 1 while the visitor points at a download button. */
  eager: MotionValue<number>
}

const Context = createContext<LandingMotion | null>(null)

const CALM = '(prefers-reduced-motion: reduce)'
const watchCalm = (done: () => void) => {
  const q = window.matchMedia(CALM)
  q.addEventListener('change', done)
  return () => q.removeEventListener('change', done)
}
/** False on the server and while the page wakes up, so both draw the same thing first. */
const useCalm = () => useSyncExternalStore(watchCalm, () => window.matchMedia(CALM).matches, () => false)

export function LandingMotionProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(true)
  const reduce = useCalm()
  const cheer = useMotionValue(0), eager = useMotionValue(0)
  const value = useMemo(() => ({ on, setOn, reduce, animate: on && !reduce, cheer, eager }), [on, reduce, cheer, eager])
  return <Context value={value}>{children}</Context>
}

export function useLandingMotion() {
  const v = useContext(Context)
  if (!v) throw new Error('useLandingMotion needs LandingMotionProvider')
  return v
}
