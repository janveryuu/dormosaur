'use client'

import { advance, createRoot, extend, useFrame } from '@react-three/fiber'
import { Component, memo, Suspense, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import * as THREE from 'three'
import { loadModel } from './models'
import { getStatus, getViews, setStatus, subscribe, touch, type SceneName, type View } from './views'
import { ChatScene } from './chat-scene'
import { CirclesScene } from './circles-scene'
import { DayScene } from './day-scene'
import { HeroScene } from './hero-scene'
import { ReviewScene } from './review-scene'
import { RoomScene } from './room-scene'
import { ScanScene } from './scan-scene'
import { loadTexture, ViewContext, type Stand } from './stage'

/**
 * One 3D engine for the whole page. Every scene is downloaded, built and drawn once behind the splash screen and then
 * stays alive for the visit, so scrolling never meets a scene that is still loading. Only scenes on screen are drawn.
 */
const SCENES: Record<SceneName, () => ReactNode> = { hero: HeroScene, scan: ScanScene, day: DayScene, circles: CirclesScene, review: ReviewScene, chat: ChatScene, room: RoomScene }
const MODELS = ['dormo', 'doom', 'nook', 'desk', 'board', 'lamp', 'books', 'mug', 'backpack', 'clock', 'cooker', 'planner', 'plant', 'room', 'rug', 'bed', 'shelf']
const PICTURES = ['/landing/3d/marks.webp', '/android-chrome-192x192.png', ...[0, 1, 2, 8, 11, 12, 19].map(i => `/day/${i}.webp`)]

/**
 * Pixels drawn per screen pixel. The first scene is timed behind the splash screen, and the page takes the sharpest
 * step this device can draw smoothly. The lowest step is still the screen's own sharpness, or close to it on phones.
 */
const STEPS = [2, 1.7, 1.4, 1.2, 1]
const MOST = 2_700_000, BUDGET = 7
const lowest = () => ((window.devicePixelRatio || 1) >= 1.4 ? 2 : 4)
let step = -1, half = false
const sharp = () => STEPS[step < 0 ? lowest() : step]

export async function run() {
  // Files first, all at once. The bar follows them.
  let done = 0
  const jobs = [...MODELS.map(m => loadModel(m)), ...PICTURES.map(p => loadTexture(p)), document.fonts.ready]
  jobs.forEach(j => void j.then(() => { done++; setStatus({ value: 0.06 + (done / jobs.length) * 0.54 }) }))
  await Promise.all(jobs)

  const canvas = document.createElement('canvas')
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

let time = 0, last = 0, slow = 0, counted = 0
/** Runs only while a scene is on screen or close to it. */
function tick(now: number) {
  requestAnimationFrame(tick)
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  const live = getViews().some(v => v.built && (v.on || v.near))
  // Behind the splash screen everything is drawn once, by Build. Animating there would only slow the loading.
  if (!live || !getStatus().open) { slow = counted = 0; return }
  // Keeps the motion smooth: first fewer pixels, then every other frame.
  if (getViews().some(v => v.on)) {
    counted++
    if (counted > 20) slow = slow ? slow * 0.95 + dt * 0.05 : dt
    if (counted > 60 && counted % 40 === 0 && slow > 0.0245) {
      if (step < lowest()) step++
      else if (slow > 0.036) half = true
      counted = 5; slow = 0
    }
  }
  time += dt
  if (half && Math.round(now / 16.6) % 2) return
  advance(time)
}

/** How large a scene is drawn. */
function pixels(v: View) {
  const k = Math.min(sharp(), Math.sqrt(MOST / Math.max(1, v.width * v.height)))
  return [Math.round(v.width * k), Math.round(v.height * k)] as const
}

let sized = 0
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

/** Copies the finished drawing into the page. */
function draw(gl: THREE.WebGLRenderer, v: View, s: Stand, shadows: boolean) {
  if (!s.root || !v.width || !v.height) return
  const [w, h] = pixels(v), big = gl.domElement
  // The buffer has room for the largest scene and no more: resizing stalls the graphics card, and so do spare pixels.
  if (sized !== sharp() || big.width < w || big.height < h) { const all = getViews().map(pixels); gl.setSize(Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1])), false); sized = sharp() }
  if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h }
  if (s.camera.aspect !== w / h) { s.camera.aspect = w / h; s.camera.updateProjectionMatrix() }
  gl.setViewport(0, 0, w, h)
  gl.setScissor(0, 0, w, h)
  if (shadows) gl.shadowMap.needsUpdate = true
  gl.render(s.root, s.camera)
  const g = v.canvas.getContext('2d')!
  g.globalCompositeOperation = 'copy'
  g.imageSmoothingEnabled = false
  g.drawImage(big, 0, big.height - h, w, h, 0, 0, w, h)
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
  useFrame(() => {
    for (const v of getViews()) {
      const s = stands.get(v)
      if (!getStatus().open || !s || !v.built || !(v.on || v.near)) continue
      s.frames++
      if (v.on || s.frames % 10 === 0) draw(gl, v, s, s.frames % (step > 3 ? 3 : 2) === 0)
    }
  }, 1)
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

