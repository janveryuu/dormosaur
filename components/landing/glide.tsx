'use client'

import { useEffect } from 'react'
import { useLandingMotion } from './motion'

/** How quickly the page catches up with the wheel. Lower is softer. */
const PULL = 9.5
/** A mouse wheel turns in whole notches. Anything finer comes from a touchpad, which is smooth already. */
const notched = (e: WheelEvent) => e.deltaMode === 1 || (Math.abs((e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 1) % 120 === 0 && Math.abs(e.deltaY) >= 40)

/** Whether something under the pointer wants to scroll by itself, such as an open list. */
function scrolls(from: EventTarget | null, down: boolean) {
  for (let el = from instanceof Element ? from : null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue
    const flow = getComputedStyle(el).overflowY
    if ((flow === 'auto' || flow === 'scroll') && (down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true
  }
  return false
}

/**
 * Turns the steps of a mouse wheel into one long glide. Fingers, touchpads, the keyboard and the scroll bar keep the
 * browser's own scrolling, and so does anyone who asked for less motion.
 */
export function Glide() {
  const { animate } = useLandingMotion()
  useEffect(() => {
    if (!animate || !window.matchMedia('(pointer: fine)').matches) return
    let frame = 0, last = 0, at = 0, goal = 0
    const halt = () => { cancelAnimationFrame(frame); frame = 0 }
    const end = () => document.documentElement.scrollHeight - window.innerHeight
    const move = (now: number) => {
      // Something else moved the page, such as a link or the scroll bar. It wins.
      if (Math.abs(window.scrollY - at) > 3) return halt()
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      at += (goal - at) * (1 - Math.exp(-PULL * dt))
      const there = Math.abs(goal - at) < 0.4
      if (there) at = goal
      window.scrollTo({ top: at, behavior: 'instant' })
      if (there) { frame = 0; return }
      frame = requestAnimationFrame(move)
    }
    const wheel = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      const by = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1)
      if (!notched(e)) return halt()
      if (scrolls(e.target, by > 0)) return
      e.preventDefault()
      if (!frame) { at = goal = window.scrollY; last = performance.now(); frame = requestAnimationFrame(move) }
      // Turning back answers at once instead of finishing the old glide first.
      if ((goal - at) * by < 0) goal = at
      goal = Math.min(end(), Math.max(0, goal + by))
    }
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('pointerdown', halt)
    window.addEventListener('keydown', halt)
    return () => { halt(); window.removeEventListener('wheel', wheel); window.removeEventListener('pointerdown', halt); window.removeEventListener('keydown', halt) }
  }, [animate])
  return null
}
