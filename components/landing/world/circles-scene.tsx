'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { calm, Dormo } from './dormo'
import { follow, inOut, lerp, outBack, ramp, smooth } from './math'
import { clayMaterial, panel, Rig, useLabel, useNarrow, useStand, useTick, type Shot } from './stage'
import { blockGeometry, setGlow, clay } from './models'

const SHOT: Shot = { at: [0, 113, 0], box: [436, 262], yaw: 0, pitch: 0.1, fov: 22 }
/** On a phone the two friends stand under their own schedules and hold them up. */
const NARROW: Shot = { ...SHOT, at: [0, 164, 0], box: [262, 366] }, LIFT = 108
const W = 96, TOP = 212, HOUR = 24, y = (h: number) => TOP - (h - 8) * HOUR
type Slot = { code: string; from: number; to: number; color: string; ink: string }
const MAYA: Slot[] = [{ code: 'ENG 205', from: 9, to: 10.33, color: '#F391AB', ink: '#5E1730' }, { code: 'CS 150', from: 13, to: 14.67, color: '#F6B25E', ink: '#5E3104' }]
const DOOM: Slot[] = [{ code: 'BIO 101', from: 8, to: 9.5, color: '#7FA9F2', ink: '#12305F' }, { code: 'HIST 120', from: 10.5, to: 12, color: '#69C792', ink: '#0B4023' }, { code: 'ART 110', from: 14, to: 15.5, color: '#5FC4C6', ink: '#0C3F41' }]

/** Maya and Dr. Doomosaur slide their Thursdays together. The hour they both have free lights up, and off comes his mask. */
export function CirclesScene() {
  const { progress } = useStand().view
  const left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null), free = useRef<THREE.Group>(null), light = useRef<THREE.PointLight>(null)
  const maya = useRef(calm()), doom = useRef(calm()), seen = useRef(0), beat = useRef(0)
  const narrow = useNarrow(), lift = narrow ? LIFT : 0, apart = narrow ? 66 : 88
  const mayaAt = useRef<THREE.Group>(null), doomAt = useRef<THREE.Group>(null)
  const glow = useMemo(() => clay({ glow: 0 }), [])
  const slab = useMemo(() => blockGeometry(W * 2 + 14, HOUR - 2, 16, '#FFD24A'), [])
  const label = useLabel('free', 824, 88, (g, font) => { g.fillStyle = '#3B2A00'; g.font = `700 42px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('12:00 PM, both free', 412, 46) })

  useTick((time, dt) => {
    const goal = progress?.get() ?? 1
    seen.current = follow(seen.current, goal, 7, dt)
    const p = seen.current, meet = inOut(ramp(p, 0.12, 0.6)), lit = ramp(p, 0.58, 0.72)
    if (left.current && right.current) {
      left.current.position.x = lerp(-apart, -W / 2 - 1, meet); right.current.position.x = lerp(apart, W / 2 + 1, meet)
      left.current.rotation.y = lerp(0.5, 0, meet); right.current.rotation.y = lerp(-0.5, 0, meet)
    }
    if (mayaAt.current && doomAt.current) { const x = narrow ? lerp(apart, W / 2 + 2, meet) : 158; mayaAt.current.position.x = -x; doomAt.current.position.x = x }
    if (free.current) { free.current.visible = lit > 0; free.current.scale.set(Math.max(0.001, outBack(lit, 1.1)), 1, 1) }
    setGlow(glow, lit * 0.75)
    if (light.current) light.current.intensity = smooth(lit) * 22000
    beat.current = lit >= 1 ? beat.current + dt : 0
    const b = beat.current % 3.6
    const m = maya.current, d = doom.current, met = lit > 0.5
    m.jump = b > 0.5 && b < 1.35 ? (b - 0.5) / 0.85 : 0; d.jump = b > 0.72 && b < 1.57 ? (b - 0.72) / 0.85 : 0
    m.wave = met ? 1 : 0; d.wave = met && beat.current > 0.4 ? 1 : 0
    m.look = 0.42; d.look = -0.42
    m.feel = met ? 'laugh' : meet > 0.05 ? 'wow' : 'glad'
    // He arrives as a villain. The moment they find a free hour the mask goes up, and he is only a friend after all.
    d.mask = lit > 0.35 ? 0 : 1
    d.feel = !met ? 'glad' : beat.current % 7.2 < 4.4 ? 'laugh' : 'soft'
    d.lean = met ? 0 : Math.sin(time * 1.5) * 0.03
  })

  return (
    <Rig shot={narrow ? NARROW : SHOT} sway={0.12}>
      <hemisphereLight args={['#E4FFF0', '#3B6A52', 2.1]} />
      <directionalLight position={[-140, 260, 300]} intensity={2.6} color="#FFFFFF" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={1.4}><orthographicCamera attach="shadow-camera" args={[-240, 240, 240, -240, 1, 1200]} /></directionalLight>
      <pointLight ref={light} position={[0, y(12.5) + lift, 70]} color="#FFE3A0" decay={2} intensity={0} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[900, 700]} /><shadowMaterial opacity={0.38} /></mesh>
      <group ref={left} position-y={lift}><Day name="Maya" slots={MAYA} /></group>
      <group ref={right} position-y={lift}><Day name="Doomosaur" slots={DOOM} /></group>
      <group ref={free} position={[0, y(12.5) + lift, 1]}><mesh geometry={slab} material={glow} /><mesh position-z={16.3}><planeGeometry args={[W * 2 + 10, 21]} /><meshBasicMaterial map={label} transparent toneMapped={false} /></mesh></group>
      <group ref={mayaAt}><Dormo mood={maya} position={[0, 0, narrow ? 6 : 34]} rotation-y={0.12} height={34} watch={0.4} scale={0.86} /></group>
      <group ref={doomAt}><Dormo who="doom" mood={doom} position={[0, 0, narrow ? 6 : 34]} rotation-y={-0.12} height={34} watch={0.4} scale={0.86} /></group>
    </Rig>
  )
}

function Day({ name, slots }: { name: string; slots: Slot[] }) {
  const map = useLabel('day' + name, 384, 832, (g, font) => {
    g.fillStyle = '#214C39'; g.fillRect(0, 0, 384, 832); g.fillStyle = '#EAF6EC'; g.font = `700 32px ${font}`; g.textAlign = 'center'; g.fillText(name, 192, 38)
    for (let h = 8; h <= 16; h++) { g.fillStyle = '#35664F'; g.fillRect(12, 56 + (h - 8) * 96, 360, 2) }
  })
  const [plate, sheet] = useMemo(() => [blockGeometry(W + 8, 214, 8, '#2F7A59', 0.35), panel(W, 208, 5)], [])
  return (
    <group>
      <mesh position={[0, y(16) + 104 - 2, -8]} castShadow receiveShadow geometry={plate} material={clayMaterial()} />
      <mesh position={[0, y(16) + 104 - 2 + 1, 0.2]} receiveShadow geometry={sheet}><meshStandardMaterial map={map} roughness={0.9} emissive="#FFFFFF" emissiveMap={map} emissiveIntensity={0.25} /></mesh>
      {slots.map(s => <SlotBlock key={s.code} s={s} />)}
    </group>
  )
}

function SlotBlock({ s }: { s: Slot }) {
  const h = Math.round((s.to - s.from) * HOUR) - 2, geo = useMemo(() => blockGeometry(W - 6, h, 9, s.color), [h, s.color])
  const map = useLabel('slot' + s.code, 360, h * 4, (g, font) => { g.fillStyle = s.ink; g.font = `700 36px ${font}`; g.textBaseline = 'middle'; g.fillText(s.code, 26, h * 2 + 2) })
  return <group position={[0, y((s.from + s.to) / 2), 0.4]}><mesh geometry={geo} material={clayMaterial()} castShadow receiveShadow /><mesh position-z={9.3}><planeGeometry args={[W - 6, h]} /><meshBasicMaterial map={map} transparent toneMapped={false} /></mesh></group>
}
