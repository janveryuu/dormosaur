'use client'

import { useMotionValue, type MotionValue } from 'framer-motion'
import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * How far a tall section has been scrolled, 0 to 1. The section is measured only when the page changes size,
 * so scrolling itself never makes the browser lay the page out again.
 */
export function useProgress(ref: RefObject<HTMLElement | null>): MotionValue<number> {
  const progress = useMotionValue(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let top = 0, room = 1
    const read = () => progress.set(Math.min(1, Math.max(0, (window.scrollY - top) / room)))
    const measure = () => { top = el.getBoundingClientRect().top + window.scrollY; room = Math.max(1, el.offsetHeight - window.innerHeight); read() }
    const o = new ResizeObserver(measure)
    o.observe(document.body); o.observe(el)
    // Listens only while the section is on screen. Leaving it takes one last reading, so it rests at 0 or 1.
    const near = new IntersectionObserver(([e]) => {
      window.removeEventListener('scroll', read)
      if (e.isIntersecting) window.addEventListener('scroll', read, { passive: true })
      read()
    })
    near.observe(el)
    window.addEventListener('resize', measure)
    return () => { o.disconnect(); near.disconnect(); window.removeEventListener('scroll', read); window.removeEventListener('resize', measure) }
  }, [ref, progress])
  return progress
}

/** Whether an element is on screen. Anything that moves uses this to rest when nobody can see it. */
export function useSeen<T extends Element>(threshold = 0) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold })
    o.observe(el)
    return () => o.disconnect()
  }, [threshold])
  return [ref, seen] as const
}
