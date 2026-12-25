'use client'

import { advance, createRoot, extend, useFrame } from '@react-three/fiber'
import { Component, memo, Suspense, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import * as THREE from 'three'
import { loadModel } from './models'
import { getStatus, getViews, setStatus, subscribe, touch, type SceneName, type View } from './views'
import { ChatScene } from './chat-scene'
import { CirclesScene } from './circles-scene'
import { DayScene } from './day-scene'
import { GuideScene } from './guide-scene'
import { HeroScene } from './hero-scene'
import { ReviewScene } from './review-scene'
import { RoomScene } from './room-scene'
import { ScanScene } from './scan-scene'
import { loadTexture, ViewContext, type Stand } from './stage'

/**
 * One 3D engine for the whole page. Every scene is downloaded, built and drawn once behind the splash screen and then
 * stays alive for the visit, so scrolling never meets a scene that is still loading. Only scenes on screen are drawn.
 */
const SCENES: Record<SceneName, () => ReactNode> = { hero: HeroScene, scan: ScanScene, day: DayScene, circles: CirclesScene, review: ReviewScene, chat: ChatScene, guide: GuideScene, room: RoomScene }
const MODELS = ['dormo', 'doom', 'nook', 'desk', 'board', 'lamp', 'books', 'mug', 'backpack', 'clock', 'cooker', 'planner', 'plant', 'room', 'rug', 'bed', 'shelf']
const PICTURES = ['/landing/3d/marks.webp', '/android-chrome-192x192.png', ...[0, 1, 2, 8, 11, 12, 19].map(i => `/day/${i}.webp`)]

/**
 * Pixels drawn per screen pixel. The first scene is timed behind the splash screen, and the page takes the sharpest
 * step this device can draw smoothly. The lowest step is still the screen's own sharpness, or close to it on phones.
 */
const STEPS = [2, 1.7, 1.4, 1.2, 1]
const MOST = 2_700_000, BUDGET = 5.5
const lowest = () => ((window.devicePixelRatio || 1) >= 1.4 ? 2 : 4)
let step = -1
const sharp = () => STEPS[step < 0 ? lowest() : step]

export async function run() {
  // Files first, all at once. The bar follows them.
  let done = 0
  const jobs = [...MODELS.map(m => loadModel(m)), ...PICTURES.map(p => loadTexture(p)), document.fonts.ready]
  jobs.forEach(j => void j.then(() => { done++; setStatus({ value: 0.06 + (done / jobs.length) * 0.54 }) }))
  await Promise.all(jobs)

  handing = hands()
  const canvas = handing ? new OffscreenCanvas(2, 2) : document.createElement('canvas')
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  // Reading back compile logs makes the page wait for the graphics card.
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
  gl.toneMapping = THREE.NeutralToneMapping
  gl.toneMappingExposure = 1.25
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  gl.setScissorTest(true)
  canvas.addEventListener('webglcontextlost', () => setStatus({ phase: 'failed' }))

  extend(THREE as unknown as Parameters<typeof extend>[0])
  const root = createRoot(canvas)
  await root.configure({ gl, size: { width: 2, height: 2, top: 0, left: 0 }, dpr: 1, frameloop: 'never', shadows: { type: THREE.PCFShadowMap } })
  gl.shadowMap.autoUpdate = false
  engine = gl
  // Every picture goes to the graphics card now. The first time a phone changes its screen is too late: unpacking one
  // takes longer than a frame.
  for (const p of PICTURES) { gl.initTexture(await loadTexture(p)); await new Promise(r => setTimeout(r)) }
  root.render(<Guard><Stage gl={gl} /></Guard>)
  requestAnimationFrame(tick)
}

/** The page falls back to pictures if anything in the 3D fails. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: Error) { if (process.env.NODE_ENV !== 'production') console.warn('3D stopped:', e); setStatus({ phase: 'failed' }) }
  render() { return this.state.failed ? null : this.props.children }
}

let time = 0, last = 0, owed = 0, turn = 0
let queue: View[] = []
/**
 * Runs with the display, but does not draw on every beat of a fast one. Scrolling is what has to be perfect: the
 * graphics card needs room between two scenes to move the page itself. Two scenes on screen take turns.
 */
function tick(now: number) {
  requestAnimationFrame(tick)
  const gap = now - last
  last = now
  const views = getViews(), on = views.filter(v => v.built && v.on)
  // Behind the splash screen everything is drawn once, by Build. Animating there would only slow the loading.
  if (!getStatus().open || !(on.length || views.some(v => v.built && v.near))) { owed = 0; gaps.length = 0; return }
  if (on.length) pace(gap); else gaps.length = 0
  owed += Math.min(gap, 100) / 1000
  if (++turn >= every) { turn = 0; time += Math.min(owed, 0.1); owed = 0; queue = on; advance(time) }
  for (const v of queue.splice(0, Math.ceil(on.length / every))) { const s = stands.get(v); if (s) draw(engine!, v, s, s.frames++ % 3 === 0) }
}

/** How many beats of the display each drawing gets, and the display's own beat in milliseconds. */
let every = 1, beat = 16.7
const gaps: number[] = []
/** Watches how evenly frames arrive. If the device falls behind: fewer drawings a second, then fewer pixels. */
function pace(gap: number) {
  gaps.push(gap)
  if (gaps.length < 48) return
  const sorted = gaps.splice(0).sort((a, b) => a - b), usual = sorted[33]
  if (sorted[6] > 3) beat = Math.min(beat, sorted[6])
  const least = Math.max(1, Math.ceil(14 / beat - 0.1))
  if (every < least) { every = least; return }
  if (usual < 24 && usual < beat * 1.5) return
  if (beat * (every + 1) < 20) every++
  else if (step < lowest()) step++
  else if (usual * (every + 1) < 40) every++
}

/** How large a scene is drawn. */
function pixels(v: View) {
  const k = Math.min(sharp(), Math.sqrt(MOST / Math.max(1, v.width * v.height)))
  return [Math.round(v.width * k), Math.round(v.height * k)] as const
}

let engine: THREE.WebGLRenderer | null = null

/** Times the first scene and settles on a step for the whole page. */
function settle(gl: THREE.WebGLRenderer, v: View, s: Stand) {
  if (step >= 0) return
  step = lowest()
  const g = gl.getContext(), one = new Uint8Array(4), wait = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one)
  draw(gl, v, s, true); wait()
  const began = performance.now()
  for (let i = 0; i < 4; i++) { draw(gl, v, s, i % 2 === 0); wait() }
  const cost = (performance.now() - began) / 4, base = STEPS[step] ** 2
  const best = STEPS.findIndex(k => (cost * k * k) / base < BUDGET)
  if (best >= 0) step = Math.min(best, step)
}

/** The part of a scene that can have changed since it was last drawn in full, or null for all of it. */
function partOf(s: Stand, w: number, h: number) {
  const part = s.view.patch && s.part ? s.part(w, h) : null
  if (part && s.eye && s.eye.distanceToSquared(s.camera.position) < 0.0025) return part
  s.eye = part ? (s.eye ?? new THREE.Vector3()).copy(s.camera.position) : null
  return null
}

/**
 * Whether finished drawings can be handed to the page as they are. Copying them costs more than half a small scene.
 * Only Chrome and its relatives do this without a hidden copy of their own.
 */
const hands = () => 'OffscreenCanvas' in window && /Chrom(e|ium)\//.test(navigator.userAgent)
let handing = false
/** The size of the engine's own surface. */
let W = 0, H = 0

/** Puts the top left corner of the drawing on the page. Handed over whole, the rest of it is empty. */
function show(gl: THREE.WebGLRenderer, el: HTMLCanvasElement, w: number, h: number) {
  const from = gl.domElement as HTMLCanvasElement | OffscreenCanvas
  if (handing) { el.getContext('bitmaprenderer')!.transferFromImageBitmap((from as OffscreenCanvas).transferToImageBitmap()); return }
  if (el.width !== w || el.height !== h) { el.width = w; el.height = h }
  const g = el.getContext('2d')!
  g.globalCompositeOperation = 'copy'
  g.imageSmoothingEnabled = false
  g.drawImage(from, 0, 0, w, h, 0, 0, w, h)
}
/** Shows a surface at the scene's size on the page. It is often larger than the scene, which hides the rest. */
function fit(el: HTMLCanvasElement, k: number, x = 0, y = 0) {
  const to = [(handing ? W : el.width) / k, (handing ? H : el.height) / k, x / k, y / k].map(n => `${n.toFixed(3)}px`), had = el.style
  if (had.width !== to[0]) had.width = to[0]
  if (had.height !== to[1]) had.height = to[1]
  if (had.left !== to[2]) had.left = to[2]
  if (had.top !== to[3]) had.top = to[3]
}

/** Draws a scene and puts it on the page. */
function draw(gl: THREE.WebGLRenderer, v: View, s: Stand, shadows: boolean) {
  if (!s.root || !v.width || !v.height) return
  const [w, h] = pixels(v), k = w / v.width
  // Resizing stalls the graphics card, so there is room for every scene at once. Full-width ones only count on screen.
  const all = getViews().filter(x => x === v || !x.patch || x.on).map(pixels), a = Math.max(...all.map(p => p[0])), b = Math.max(...all.map(p => p[1]))
  if (W !== a || H !== b) { W = a; H = b; gl.setSize(W, H, false) }
  if (s.camera.aspect !== w / h) { s.camera.aspect = w / h; s.camera.updateProjectionMatrix() }
  if (s.size !== `${w}x${h}`) { s.size = `${w}x${h}`; s.eye = null }
  const part = partOf(s, w, h), [x, y, pw, ph] = part ?? [0, 0, w, h]
  gl.setViewport(-x, H - ph - y, w, h)
  gl.setScissor(0, H - ph, pw, ph)
  if (shadows) gl.shadowMap.needsUpdate = true
  gl.render(s.root, s.camera)
  const el = part ? v.patch! : v.canvas
  show(gl, el, pw, ph)
  if (part) fit(el, k, x, h - y - ph); else fit(el, k)
  if (v.patch) { const hide = part ? '' : 'hidden'; if (v.patch.style.visibility !== hide) v.patch.style.visibility = hide }
}

const stands = new Map<View, Stand>()
function standFor(v: View) {
  let s = stands.get(v)
  if (!s) { s = { view: v, root: null, camera: new THREE.PerspectiveCamera(24, 1, 1, 4000), frames: 0, warm: false }; stands.set(v, s) }
  return s
}

function Stage({ gl }: { gl: THREE.WebGLRenderer }) {
  const views = useSyncExternalStore(subscribe, getViews)
  // Built one at a time, so the splash keeps moving.
  const next = views.find(v => !v.built)
  // Having this tells the library that drawing is taken care of. See tick.
  useFrame(() => {}, 1)
  useEffect(() => {
    for (const v of stands.keys()) if (!views.includes(v)) stands.delete(v)
    if (views.length && views.every(v => v.built)) setStatusReady()
  }, [views])
  return views.filter(v => v.built || v === next).map(v => <Place key={v.scene} gl={gl} view={v} />)
}

let told = false
function setStatusReady() { if (!told) { told = true; setStatus({ phase: 'ready', value: 1 }) } }

const Place = memo(function Place({ gl, view }: { gl: THREE.WebGLRenderer; view: View }) {
  const stand = useMemo(() => standFor(view), [view]), Scene = SCENES[view.scene]
  return (
    <ViewContext value={stand}>
      <scene ref={el => { stand.root = el }}>
        <Suspense fallback={null}><Scene /><Build gl={gl} stand={stand} /></Suspense>
      </scene>
    </ViewContext>
  )
})

/** Compiles the scene's shaders, uploads its pictures and draws it once, all before anyone sees it. */
function Build({ gl, stand }: { gl: THREE.WebGLRenderer; stand: Stand }) {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return
    ran.current = true
    const { view, root, camera } = stand
    if (!root) return
    const maps = new Set<THREE.Texture>()
    root.traverse(o => {
      const m = (o as THREE.Mesh).material as (THREE.MeshStandardMaterial & Partial<THREE.ShaderMaterial>) | undefined
      if (m?.map) maps.add(m.map)
      for (const u of Object.values(m?.uniforms ?? {})) if (u.value instanceof THREE.Texture) maps.add(u.value)
    })
    // Parts that are hidden at first are switched on for the warm-up, so nothing is left to prepare later.
    const hidden: THREE.Object3D[] = []
    root.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true } })
    void gl.compileAsync(root, camera).catch(() => {}).then(async () => {
      for (const m of maps) { gl.initTexture(m); await new Promise(r => setTimeout(r)) }
      stand.frames = 0
      stand.warm = true
      advance((time += 0.016))
      draw(gl, view, stand, true)
      hidden.forEach(o => { o.visible = false })
      advance((time += 0.016))
      settle(gl, view, stand)
      draw(gl, view, stand, true)
      stand.warm = false
      view.built = true
      const all = getViews()
      setStatus({ value: 0.6 + (all.filter(v => v.built).length / all.length) * 0.36 })
      touch()
    })
  }, [gl, stand])
  return null
}
