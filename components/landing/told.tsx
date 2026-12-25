'use client'

import { useMotionValueEvent } from 'framer-motion'
import { useCallback, useRef, useState } from 'react'
import { useProgress } from './scroll'

/** A section that stays on screen while the visitor scrolls through its steps. `at` is where each step begins, 0 to 1. */
export function useTold(at: readonly number[]) {
  const ref = useRef<HTMLElement>(null)
  const progress = useProgress(ref)
  const [step, setStep] = useState(0)
  useMotionValueEvent(progress, 'change', v => setStep(Math.max(0, at.findLastIndex(a => v >= a))))
  const go = useCallback((i: number) => {
    const el = ref.current
    if (!el) return
    const room = el.offsetHeight - window.innerHeight, to = i + 1 < at.length ? at[i + 1] : 1
    const top = el.getBoundingClientRect().top + window.scrollY + room * (at[i] + (to - at[i]) * 0.5)
    window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [at])
  return { ref, progress, step, go }
}

export type Part = { name: string; title: string; body: string }

/** The step list. Every step stays readable; the current one opens. Tapping one scrolls to it. */
export function Parts({ parts, step, go, label, dark = false }: { parts: readonly Part[]; step: number; go: (i: number) => void; label: string; dark?: boolean }) {
  return (
    <ol aria-label={label} className="grid grid-cols-1">
      {parts.map((p, i) => {
        const on = i === step
        return (
          <li key={p.name} className={`max-lg:col-start-1 max-lg:row-start-1 max-lg:transition-opacity max-lg:duration-300 ${on ? '' : 'max-lg:pointer-events-none max-lg:opacity-0'}`}>
            <button type="button" onClick={() => go(i)} aria-current={on ? 'step' : undefined} tabIndex={on ? 0 : undefined}
              className={`group block w-full cursor-pointer rounded-2xl py-2 text-left outline-offset-4 focus-visible:outline-3 focus-visible:outline-[#398962] max-lg:text-center lg:py-3 ${on ? '' : dark ? 'text-white/75 hover:text-white' : 'text-[#0A1710]/70 hover:text-[#0A1710]'}`}>
              <span className={`block text-[22px] font-bold leading-[1.15] tracking-[-0.025em] transition-colors sm:text-[26px]`}>{p.title}</span>
              <span className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${on ? 'grid-rows-[1fr] opacity-100' : 'max-lg:grid-rows-[1fr] lg:grid-rows-[0fr] lg:opacity-0'}`}>
                <span className="overflow-hidden">
                  <span className={`block max-w-[42ch] text-pretty pt-1.5 text-[15.5px] leading-[1.55] max-lg:mx-auto sm:text-[17px] ${dark ? 'text-white/80' : 'text-[#2D4538]'}`}>{p.body}</span>
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** Small dots under the steps on phones, where only one step shows at a time. */
export function StepDots({ count, step }: { count: number; step: number }) {
  return (
    <div aria-hidden className="mt-3 flex justify-center gap-1.5 lg:hidden">
      {Array.from({ length: count }, (_, i) => <span key={i} className={`h-1.5 rounded-full bg-current transition-all duration-300 ${i === step ? 'w-6 opacity-90' : 'w-1.5 opacity-25'}`} />)}
    </div>
  )
}
