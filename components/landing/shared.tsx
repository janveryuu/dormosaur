'use client'

import { motion } from 'framer-motion'
import { useSyncExternalStore, type ReactNode } from 'react'
import { getStatus, subscribe } from './world/views'

export const ease = [0.22, 1, 0.36, 1] as const
export const spring = { type: 'spring', stiffness: 260, damping: 28, mass: 0.9 } as const

export function Reveal({ children, delay = 0, y = 20, className = '' }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  // The splash screen shows the browser the whole page once. Only what a visitor sees counts as seen.
  const open = useSyncExternalStore(subscribe, () => getStatus().open, () => false)
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.92, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: open, amount: 'some', margin: open ? '0px' : '1px' }}
      transition={{ duration: 0.65, ease, delay }}
    >
      {children}
    </motion.div>
  )
}
