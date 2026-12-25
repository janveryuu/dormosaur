'use client'

import { useFrame } from '@react-three/fiber'
import { createContext, use, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import * as THREE from 'three'
import { follow } from './math'
import { loadModel, clay } from './models'
import { subscribe, type View } from './views'

/** One scene in the engine: where it is shown, its own camera and its own world. */
export type Stand = {
  view: View; root: THREE.Scene | null; camera: THREE.PerspectiveCamera; frames: number; warm: boolean
  /** For scenes that mostly stand still: the part, in pixels from the bottom left, that can change on its own. */
  part?: (w: number, h: number) => Part | null
  /** Where the camera was when the whole scene was last drawn. */
  eye?: THREE.Vector3 | null
  size?: string
}
export type Part = [x: number, y: number, w: number, h: number]
export const ViewContext = createContext<Stand | null>(null)
export function useStand() {
  const s = useContext(ViewContext)
  if (!s) throw new Error('A scene needs the engine around it')
  return s
}

/** Runs every frame while the scene is on screen or close to it. */
export function useTick(run: (time: number, dt: number) => void, priority = 0) {
  const stand = useStand(), { view } = stand
  useFrame(({ clock }, dt) => { if (stand.warm || view.on || view.near) run(clock.elapsedTime, Math.min(dt, 0.05)) }, priority)
}

/** The scene's size on the page. */
const useSize = () => {
  const { view } = useStand()
  return useSyncExternalStore(subscribe, () => `${view.width}x${view.height}`).split('x').map(Number) as [number, number]
}

type Pointer = { x: number; y: number; turn: number; held: boolean }
const PointerContext = createContext<Pointer>({ x: 0, y: 0, turn: 0, held: false })
export const usePointer = () => useContext(PointerContext)

export const useModel = (name: string) => use(loadModel(name))

const textures = new Map<string, Promise<THREE.Texture>>()
export function loadTexture(src: string) {
  const had = textures.get(src)
  if (had) return had
  const made = new THREE.TextureLoader().loadAsync(src).then(t => {
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })
  textures.set(src, made)
  made.catch(() => textures.delete(src))
  return made
}

const shared = { block: null as THREE.MeshStandardMaterial | null }
/** Everything made of clay shares one material. */
export const clayMaterial = () => (shared.block ??= clay())

/** `cast` false saves drawing a model twice when its shadow would never be seen. */
export function Model({ name, part, material, cast = true, children, ...group }: { name: string; part?: number; material?: THREE.Material; cast?: boolean; children?: ReactNode } & React.ComponentProps<'group'>) {
  const { parts } = useModel(name)
  return (
    <group {...group}>
      {parts.map((g, i) => (part === undefined || part === i ? <mesh key={i} geometry={g} material={material ?? clayMaterial()} castShadow={cast} receiveShadow /> : null))}
      {children}
    </group>
  )
}

/** The alarm clock, set to a real time. */
export function Clock({ at, cast, ...group }: { at: [number, number]; cast?: boolean } & React.ComponentProps<'group'>) {
  const turn = [((at[0] % 12) + at[1] / 60) / 12, at[1] / 60]
  return (
    <group {...group}>
      <Model name="clock" part={0} cast={cast} />
      {turn.map((t, i) => <group key={i} position={[0, 30, 0]} rotation-z={-t * Math.PI * 2}><Model name="clock" part={i + 1} cast={false} position={[0, -30, 0]} /></group>)}
    </group>
  )
}

/** A tall, narrow frame, such as a phone held upright. Scenes gather their pieces in so nothing gets tiny. */
export const useNarrow = () => { const [w, h] = useSize(); return w < h * 0.95 }

/** The box a scene must keep in view, and where the camera sits. */
export type Shot = { at: [number, number, number]; box: [number, number]; yaw: number; pitch: number; fov?: number; cover?: boolean }

export function Rig({ shot, sway = 0.05, drag = 0, children }: { shot: Shot; sway?: number; drag?: number; children: ReactNode }) {
  const { camera, view } = useStand()
  const pointer = useMemo<Pointer>(() => ({ x: 0, y: 0, turn: 0, held: false }), [])
  const eye = useRef({ yaw: 0, pitch: 0 })

  useEffect(() => {
    const el = view.frame
    let from: { x: number; turn: number } | null = null
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        const r = el.getBoundingClientRect()
        pointer.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.6, 1.6)
        pointer.y = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.6, 1.6)
      }
      if (from) pointer.turn = THREE.MathUtils.clamp(from.turn + (e.clientX - from.x) * 0.006, -drag, drag)
    }
    const down = (e: PointerEvent) => { if (drag) { from = { x: e.clientX, turn: pointer.turn }; pointer.held = true; el.style.cursor = 'grabbing' } }
    const up = () => { from = null; pointer.held = false; if (drag) el.style.cursor = 'grab' }
    if (drag) { el.style.cursor = 'grab'; el.style.touchAction = 'pan-y' }
    window.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [view, drag, pointer])

  useTick((_, dt) => {
    if (!pointer.held) pointer.turn = follow(pointer.turn, 0, 1.6, dt)
    eye.current.yaw = follow(eye.current.yaw, pointer.x * sway + -pointer.turn, 5, dt)
    eye.current.pitch = follow(eye.current.pitch, pointer.y * sway * 0.5, 5, dt)
    const fov = shot.fov ?? 24, tan = Math.tan((fov * Math.PI) / 360), aspect = view.width / Math.max(1, view.height)
    const tall = shot.box[1] / 2 / tan, wide = shot.box[0] / 2 / (tan * aspect)
    const dist = shot.cover ? tall : Math.max(tall, wide)
    const yaw = shot.yaw + eye.current.yaw, pitch = shot.pitch + eye.current.pitch
    camera.position.set(shot.at[0] + Math.sin(yaw) * Math.cos(pitch) * dist, shot.at[1] + Math.sin(pitch) * dist, shot.at[2] + Math.cos(yaw) * Math.cos(pitch) * dist)
    camera.lookAt(shot.at[0], shot.at[1], shot.at[2])
    if (camera.fov !== fov || camera.near !== dist * 0.2) { camera.fov = fov; camera.near = dist * 0.2; camera.far = dist * 3; camera.updateProjectionMatrix() }
  }, -1)

  return <PointerContext value={pointer}>{children}</PointerContext>
}

/**
 * The graphics card needs a separate program for every number of lights, and each one takes a moment to prepare. Every
 * scene therefore has the same set: sky, sun and one lamp. Scenes without a lamp use this one, switched off.
 */
export const NoLamp = () => <pointLight intensity={0} />

/** Sun with soft shadows, sky fill, and a little bounce from below. */
export function Daylight({ from = [-150, 290, 320], reach = 260, sun = 2.9, sky = 2.3, tone = '#FFF6E6', soft = 5, dusk }: { from?: [number, number, number]; reach?: number; sun?: number; sky?: number; tone?: string; soft?: number; dusk?: React.RefObject<number> }) {
  const [width] = useSize(), map = width < 600 ? 1024 : 2048
  const top = useRef<THREE.HemisphereLight>(null), key = useRef<THREE.DirectionalLight>(null)
  useTick(() => {
    const k = 1 - (dusk?.current ?? 0)
    if (top.current) top.current.intensity = sky * (0.42 + 0.58 * k)
    if (key.current) key.current.intensity = sun * (0.3 + 0.7 * k)
  })
  return (
    <>
      <hemisphereLight ref={top} args={['#FFFFFF', '#E9DCC2', sky]} />
      <directionalLight ref={key} position={from} intensity={sun} color={tone} castShadow shadow-mapSize={[map, map]} shadow-radius={soft} shadow-bias={-0.0006} shadow-normalBias={1.4}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 1400]} />
      </directionalLight>
    </>
  )
}

/** The part of the picture that a box in the scene covers. */
export function covered(camera: THREE.Camera, from: [number, number, number], to: [number, number, number], w: number, h: number): Part {
  let l = 1, r = -1, b = 1, t = -1
  camera.updateMatrixWorld()
  for (let i = 0; i < 8; i++) {
    CORNER.set(i & 1 ? from[0] : to[0], i & 2 ? from[1] : to[1], i & 4 ? from[2] : to[2]).project(camera)
    l = Math.min(l, CORNER.x); r = Math.max(r, CORNER.x); b = Math.min(b, CORNER.y); t = Math.max(t, CORNER.y)
  }
  const x = (v: number) => Math.round(THREE.MathUtils.clamp(v * 0.5 + 0.5, 0, 1) * w), y = (v: number) => Math.round(THREE.MathUtils.clamp(v * 0.5 + 0.5, 0, 1) * h)
  return [x(l), y(b), x(r) - x(l), y(t) - y(b)]
}
const CORNER = new THREE.Vector3()

/** Catches shadows on the floor. They fade out before the edge of the picture, so none is ever cut off. */
export function Ground({ reach, at = [0, 0], opacity }: { reach: [number, number]; at?: [number, number]; opacity: number }) {
  const mat = useMemo(() => {
    const m = new THREE.ShadowMaterial({ opacity })
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = uv * 2.0 - 1.0;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('gl_FragColor = vec4( color, opacity *', 'gl_FragColor = vec4( color, opacity * smoothstep( 1.0, 0.62, length( vFloor ) ) *')
    }
    m.customProgramCacheKey = () => 'dormo-ground'
    return m
  }, [opacity])
  return <mesh rotation-x={-Math.PI / 2} position={[at[0], 0, at[1]]} material={mat} receiveShadow><planeGeometry args={[reach[0] * 2, reach[1] * 2]} /></mesh>
}

/** A soft dark pool under a floating slab. */
export function Pool({ size, y, opacity = 0.3, color = '#0F3323', at = [0, 0] }: { size: [number, number]; y: number; opacity?: number; color?: string; at?: [number, number] }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128
    const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, '#fff'); r.addColorStop(0.45, '#8c8c8c'); r.addColorStop(0.75, '#2b2b2b'); r.addColorStop(1, '#000')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <mesh rotation-x={-Math.PI / 2} position={[at[0], y, at[1]]} renderOrder={-1}>
      <planeGeometry args={size} />
      <meshBasicMaterial alphaMap={map} color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** Flat rounded panel with 0 to 1 texture coordinates. */
export function panel(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(rounded(w, h, r), 14), p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5 }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

export function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

/** Draws text to a texture in the site's own typeface. */
export function useLabel(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, font: string) => void) {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-geist').trim() || 'system-ui'
    draw(c.getContext('2d')!, `${font}, system-ui, sans-serif`)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key names everything drawn
  }, [key, w, h])
}
