import type { MotionValue } from 'framer-motion'

/**
 * The places on the page that show a 3D scene. This file is light: the 3D itself (engine.tsx) is a separate download
 * that starts behind the splash screen.
 */
export type SceneName = 'hero' | 'scan' | 'day' | 'circles' | 'review' | 'chat' | 'guide' | 'room'

export type View = {
  scene: SceneName
  /** The scene's place in the page. */
  frame: HTMLElement
  /** The picture surface in it. The engine draws every scene in one place and hands the result over. */
  canvas: HTMLCanvasElement
  /** A second surface on top, for scenes that stand still except for one part. */
  patch: HTMLCanvasElement | null
  width: number
  height: number
  /** On screen now, and close enough to be kept fresh. */
  on: boolean
  near: boolean
  built: boolean
  /** 0 to 1 as the visitor scrolls through the section, for scroll-told scenes. */
  progress?: MotionValue<number>
  /** Bumped when the visitor starts a download, so Dormo can celebrate. */
  cheer?: MotionValue<number>
  /** The visitor is pointing at a download button. */
  eager?: MotionValue<number>
  /** What the scene should show, for scenes with several acts. */
  act?: MotionValue<string>
}

/** `value` runs 0 to 1 while everything downloads and is built. */
export type Status = { phase: 'idle' | 'loading' | 'ready' | 'failed'; value: number; /** The splash screen has lifted. */ open: boolean }

let views: readonly View[] = []
let status: Status = { phase: 'idle', value: 0, open: false }
const listeners = new Set<() => void>()
const tell = () => listeners.forEach(f => f())

export const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
export const getViews = () => views
export const getStatus = () => status
const SERVER: Status = { phase: 'idle', value: 0, open: false }
export const getServerStatus = () => SERVER
export function setStatus(next: Partial<Status>) { status = { ...status, ...next }; tell() }
/** A view was built, resized or moved on or off the screen. */
export function touch() { views = [...views]; tell() }

export function addView(v: View) {
  views = [...views, v]
  tell()
  return () => { views = views.filter(x => x !== v); tell() }
}

let started = false
/** Loads the 3D. Safe to call more than once. */
export function startEngine() {
  if (started) return
  started = true
  setStatus({ phase: 'loading', value: 0.03 })
  import('./engine').then(m => m.run()).catch(e => { if (process.env.NODE_ENV !== 'production') console.warn('3D did not start:', e); setStatus({ phase: 'failed' }) })
}

let able: boolean | undefined
/** Whether this device can draw the 3D at all. Slow ones still can: the engine draws less for them. */
export function canDraw() {
  if (able !== undefined) return able
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  // Trying a second graphics context here would cost a third of a second. If the real one fails, the engine says so.
  return (able = !nav.connection?.saveData && (nav.deviceMemory ?? 8) >= 2 && 'DecompressionStream' in window && 'WebGL2RenderingContext' in window)
}
