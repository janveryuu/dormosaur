'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { calm, Dormo } from './dormo'
import { clamp, follow, hop, inOut, outBack, ramp } from './math'
import { Phone, type Screen } from './phone'
import { Clock, Daylight, Pool, Rig, useStand, useTick, useNarrow, Model, type Shot } from './stage'
import { setGlow, clay } from './models'

const SCREENS = ['/day/0.webp', '/day/2.webp', '/day/19.webp', '/day/8.webp']
const SHOT: Shot = { at: [0, 102, 0], box: [306, 240], yaw: 0, pitch: 0.1, fov: 22 }
const NARROW: Shot = { ...SHOT, box: [260, 250] }

/** One phone, four parts of a day. It turns once for each, and the things around it change. */
export function DayScene() {
  const { progress } = useStand().view
  const phone = useRef<THREE.Group>(null), screen = useRef<Screen>({ index: 0, scan: -1 }), mood = useRef(calm())
  const sets = useRef<(THREE.Group | null)[]>([]), show = useRef([1, 0, 0, 0]), spin = useRef(0), tilt = useRef(0)
  const lid = useRef<THREE.Group>(null), ring = useRef<THREE.Group>(null), ticks = useRef<(THREE.Group | null)[]>([]), steam = useRef<THREE.InstancedMesh>(null)
  const dusk = useRef(0), glow = useRef<THREE.PointLight>(null)
  const narrow = useNarrow(), left: [number, number, number] = narrow ? [24, 0, 34] : [0, 0, 0], right: [number, number, number] = narrow ? [-22, 0, 34] : [0, 0, 0], back: [number, number, number] = narrow ? [-22, 0, 0] : [0, 0, 0]
  const bulb = useMemo(() => clay({ glow: 0 }), [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])

  useTick((t, dt) => {
    const at = clamp(Math.floor((progress?.get() ?? 0) * 4), 0, 3)
    const goal = at * Math.PI * 2
    if (Math.abs(goal - spin.current) > Math.PI * 3) spin.current = goal - Math.sign(goal - spin.current) * Math.PI * 2
    spin.current = follow(spin.current, goal, 4.2, dt)
    // The screen changes while its back is to the visitor.
    screen.current.index = clamp(Math.round(spin.current / (Math.PI * 2)), 0, 3); screen.current.cut = true
    if (phone.current) {
      tilt.current = follow(tilt.current, [0.2, -0.2, 0.2, -0.16][at], 4, dt)
      phone.current.rotation.set(0.02 + Math.sin(t * 0.8) * 0.012, spin.current + tilt.current + Math.sin(t * 0.6) * 0.03, 0)
      phone.current.position.y = 106 + Math.sin(t * 1.1) * 2 + Math.abs(Math.sin((spin.current - goal) / 2)) * 10
    }
    for (let i = 0; i < 4; i++) {
      const on = i === at ? 1 : 0
      show.current[i] += Math.sign(on - show.current[i]) * Math.min(Math.abs(on - show.current[i]), dt / (on ? 0.75 : 0.3))
      const g = sets.current[i], k = show.current[i]
      if (!g) continue
      g.visible = k > 0.001
      g.children.forEach((c, n) => {
        const e = on ? outBack(ramp(k, n * 0.13, 0.55 + n * 0.13), 1.2) : inOut(k)
        c.scale.setScalar(Math.max(0.001, e)); c.position.y = (c.userData.y ?? 0) + (1 - e) * -22
      })
    }
    if (ring.current) { const go = t % 3.4 < 1.1 ? 1 : 0; ring.current.rotation.z = Math.sin(t * 48) * 0.05 * go; ring.current.position.y = Math.abs(Math.sin(t * 24)) * 1.6 * go }
    ticks.current.forEach((g, i) => { if (g) { const k = ramp(show.current[1] * 2.6 * 1 + 0, 0, 1) * ramp((t * 0.42) % 3.2, 0.3 + i * 0.4, 0.5 + i * 0.4); g.scale.setScalar(Math.max(0.001, outBack(k))) } })
    if (lid.current) lid.current.rotation.x = -0.62 * inOut(ramp(show.current[2], 0.6, 1)) - Math.abs(Math.sin(t * 9)) * 0.03
    if (steam.current) {
      for (let i = 0; i < 9; i++) { const a = (t * 0.28 + i / 9) % 1, s = 5.5 * hop(a) * ramp(show.current[2], 0.8, 1); m4.makeScale(s + 0.001, s + 0.001, s + 0.001); m4.setPosition(Math.sin(i * 2.3 + a * 4) * 10, 44 + a * 52, Math.cos(i * 1.9) * 8); steam.current.setMatrixAt(i, m4) }
      steam.current.instanceMatrix.needsUpdate = true
    }
    dusk.current = follow(dusk.current, at === 3 ? 1 : 0, 4, dt)
    if (glow.current) glow.current.intensity = 42000 * dusk.current * show.current[3]
    setGlow(bulb, 2.2 * show.current[3])
    mood.current.wave = at === 0 ? 1 : 0; mood.current.look = 0.35
  })

  return (
    <Rig shot={narrow ? NARROW : SHOT} sway={0.1} drag={0.6}>
      <Daylight from={[-170, 300, 280]} reach={230} dusk={dusk} />
      <pointLight ref={glow} position={[-78, 66, 14]} color="#FFC978" decay={2} intensity={0} />
      <Pool size={[300, 170]} y={-1} opacity={0.32} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[900, 700]} /><shadowMaterial opacity={0.14} /></mesh>
      <group ref={phone} position={[0, 106, 0]} scale={1.2}><Phone screens={SCREENS} state={screen} /></group>

      <group ref={el => { sets.current[0] = el }}>
        <group position={left}><Dormo mood={mood} position={[-98, 0, 6]} height={20} watch={0.6} /></group>
        <group position={right}><group ref={ring}><Clock at={[8, 40]} position={[90, 0, 30]} rotation-y={-0.35} /></group></group>
        <group position={back}><Model name="books" position={[92, 0, -52]} rotation-y={-0.3} scale={1.1} /></group>
      </group>
      <group ref={el => { sets.current[1] = el }}>
        <group position={right}><Planner ticks={ticks} /></group>
        <group position={left}><Model name="mug" position={[-88, 0, 36]} rotation-y={2.6} /></group>
        <group position={[-back[0], 0, 0]}><Model name="books" position={[-96, 0, -34]} rotation-y={0.35} scale={1.1} /></group>
        <group><Model name="backpack" position={[100, 0, -84]} rotation-y={-0.5} /></group>
      </group>
      <group ref={el => { sets.current[2] = el }}>
        <group position={left}>
          <group position={[-100, 0, 4]} rotation-y={0.4} scale={1.25}>
            <Model name="cooker" part={0} />
            <group ref={lid} position={[0, 38, -24]}><Model name="cooker" part={1} position={[0, -38, 24]} /></group>
            <instancedMesh ref={steam} args={[undefined, undefined, 9]} frustumCulled={false}><icosahedronGeometry args={[0.6, 3]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.6} /></instancedMesh>
          </group>
        </group>
        <group position={back}><Model name="plant" position={[106, 0, -44]} /></group>
        <group position={right}><Model name="mug" position={[84, 0, 30]} rotation-y={0.4} /></group>
      </group>
      <group ref={el => { sets.current[3] = el }}>
        <group position={left}><Model name="lamp" part={0} position={[-112, 0, 0]} scale={1.35} /><Model name="lamp" part={1} material={bulb} position={[-112, 0, 0]} scale={1.35} /></group>
        <group position={right}><Clock at={[8, 40]} position={[92, 0, 8]} rotation-y={-0.35} /></group>
        <group position={back}><Model name="books" position={[98, 0, -62]} rotation-y={-0.4} scale={1.1} /></group>
      </group>
    </Rig>
  )
}

function Planner({ ticks }: { ticks: React.RefObject<(THREE.Group | null)[]> }) {
  return (
    <group position={[98, 0, 14]} rotation-y={-0.4} scale={1.25}>
      <Model name="planner" part={0} />
      {[50, 33, 16].map((y, i) => <group key={i} position={[-16, y, 6]} ref={el => { ticks.current[i] = el }}><Model name="planner" part={i + 1} position={[16, -y, -6]} /></group>)}
    </group>
  )
}
