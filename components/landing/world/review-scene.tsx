'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { calm, Dormo, type Mood } from './dormo'
import { Paper } from './hero-scene'
import { hop, inOut, outBack, ramp } from './math'
import { Phone, type Screen } from './phone'
import { clayMaterial, Clock, Model, NoLamp, Rig, useNarrow, useStand, useTick, type Shot } from './stage'

const SHOT: Shot = { at: [0, 64, 0], box: [224, 146], yaw: 0, pitch: 0.07, fov: 20 }
const SCREENS = ['/day/8.webp']
/** The review topics, in the order their props are built. */
const ACTS = ['all', 'scan', 'time', 'due', 'meals', 'lock'] as const

/** What Dormo does for each topic, over a loop of `t` seconds since it was picked. */
const PLAY: Record<(typeof ACTS)[number], (m: Mood, t: number) => void> = {
  all: (m, t) => { const b = t % 3.6; m.both = b < 2.5 ? 1 : 0; m.feel = b < 2.5 ? 'laugh' : 'glad'; m.jump = b < 0.85 ? b / 0.85 : b > 0.95 && b < 1.8 ? (b - 0.95) / 0.85 : 0 },
  scan: (m, t) => { const b = t % 4.4; m.look = -0.5; m.feel = b < 2.2 ? 'wow' : 'proud'; m.wave = 0; m.nod = b > 2.2 && b < 3.2 ? Math.sin((b - 2.2) * 12) * 0.7 : 0; m.jump = b > 3.3 && b < 4.1 ? (b - 3.3) / 0.8 : 0 },
  time: (m, t) => { const b = t % 3.4; m.look = b < 1.3 ? -0.45 : 0.1; m.feel = b < 0.9 ? 'wow' : 'glad'; m.lean = b > 1.2 ? Math.sin(t * 13) * 0.07 : 0; const s = (t * 3.1) % 1; m.jump = b > 1.2 ? 0.3 + s * 0.26 : 0; m.wave = b < 1.1 ? 1 : 0 },
  due: (m, t) => { const b = t % 4.6; m.look = b < 2.6 ? -0.45 : 0; m.feel = b < 2.5 ? 'proud' : 'laugh'; m.nod = b < 2.4 ? Math.max(0, Math.sin(b * 7.5)) : 0; m.both = b > 2.6 && b < 4.1 ? 1 : 0; m.jump = b > 2.65 && b < 3.5 ? (b - 2.65) / 0.85 : 0 },
  meals: (m, t) => { const b = t % 5; m.look = -0.35; m.feel = b < 3.2 ? 'soft' : 'laugh'; m.lean = Math.sin(t * 1.9) * 0.05; m.nod = b < 3.2 ? 0.35 + Math.sin(t * 3.8) * 0.3 : 0; m.wave = b > 3.3 ? 1 : 0 },
  lock: (m, t) => { const b = t % 4.2; m.look = b < 1.6 ? -0.45 : 0.05; m.feel = b < 1.6 ? 'glad' : 'wink'; m.wave = b > 1.6 && b < 3.5 ? 1 : 0; m.lean = b < 1.6 ? 0.05 : -0.02 },
}

/** The banner above the reviews. Each topic has its own props, and Dormo acts it out. */
export function ReviewScene() {
  const { act } = useStand().view
  const mood = useRef(calm()), now = useRef<number>(0), since = useRef(0), show = useRef(ACTS.map((_, i) => (i ? 0 : 1)))
  const sets = useRef<(THREE.Group | null)[]>([]), screen = useRef<Screen>({ index: 0, scan: -1 })
  const beam = useRef<THREE.Mesh>(null), ring = useRef<THREE.Group>(null), lid = useRef<THREE.Group>(null), steam = useRef<THREE.InstancedMesh>(null), phone = useRef<THREE.Group>(null), ticks = useRef<(THREE.Group | null)[]>([]), stars = useRef<(THREE.Group | null)[]>([])
  const m4 = useMemo(() => new THREE.Matrix4(), []), star = useMemo(() => starGeometry(), []), heart = useMemo(() => heartGeometry(), [])
  const narrow = useNarrow()

  useTick((time, dt) => {
    const at = Math.max(0, ACTS.indexOf((act?.get() ?? 'all') as (typeof ACTS)[number]))
    if (at !== now.current) { now.current = at; since.current = 0 }
    const t = (since.current += dt), m = mood.current
    Object.assign(m, CALM); PLAY[ACTS[at]](m, t)
    for (let i = 0; i < ACTS.length; i++) {
      const on = i === at ? 1 : 0, g = sets.current[i]
      show.current[i] += Math.sign(on - show.current[i]) * Math.min(Math.abs(on - show.current[i]), dt / (on ? 0.7 : 0.22))
      if (!g) continue
      const k = show.current[i]; g.visible = k > 0.001
      g.children.forEach((c, n) => c.scale.setScalar(Math.max(0.001, on ? outBack(ramp(k, n * 0.1, 0.6 + n * 0.08), 1.6) : inOut(k))))
    }
    if (now.current === 0) stars.current.forEach((g, i) => { if (g) { g.position.y = 74 + STARS[i][1] + Math.sin(time * 1.6 + i * 1.9) * 5; g.rotation.set(Math.sin(time + i) * 0.25, Math.sin(time * 0.9 + i * 2) * 0.7, Math.sin(time * 1.2 + i) * 0.2) } })
    if (beam.current) { const b = (t % 4.4) / 2; beam.current.visible = b < 1; beam.current.position.y = 30 - b * 62 }
    if (ring.current) { const go = t % 3.4 < 1.2 ? 1 : 0; ring.current.rotation.z = Math.sin(time * 48) * 0.07 * go; ring.current.position.y = Math.abs(Math.sin(time * 24)) * 2.4 * go }
    ticks.current.forEach((g, i) => { if (g) { const b = t % 4.6; g.scale.setScalar(Math.max(0.001, outBack(ramp(b, 0.5 + i * 0.7, 0.75 + i * 0.7)) * (1 - ramp(b, 4.3, 4.6)))) } })
    if (lid.current) lid.current.rotation.x = -0.55 * inOut(ramp(show.current[4], 0.6, 1)) - Math.abs(Math.sin(time * 9)) * 0.03
    if (steam.current && now.current === 4) {
      for (let i = 0; i < 10; i++) { const a = (time * 0.3 + i / 10) % 1, s = 6.5 * hop(a) + 0.001; m4.makeScale(s, s, s); m4.setPosition(Math.sin(i * 2.3 + a * 4) * 11, 44 + a * 62, Math.cos(i * 1.9) * 8); steam.current.setMatrixAt(i, m4) }
      steam.current.instanceMatrix.needsUpdate = true
    }
    if (phone.current) { phone.current.rotation.y = 0.32 + Math.sin(time * 0.9) * 0.1; phone.current.position.y = 60 + Math.sin(time * 1.3) * 2.4 }
  })

  const mat = clayMaterial(), x = narrow ? -48 : -65
  return (
    <Rig shot={SHOT} sway={0.1}>
      <hemisphereLight args={['#FFFFFF', '#C9DCC9', 2.3]} />
      <directionalLight position={[-150, 250, 300]} intensity={2.6} color="#FFF6E6" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={1.2}><orthographicCamera attach="shadow-camera" args={[-130, 130, 120, -120, 1, 900]} /></directionalLight>
      <NoLamp />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[700, 500]} /><shadowMaterial opacity={0.24} /></mesh>
      <Dormo mood={mood} position={[narrow ? 26 : 34, 0, 0]} height={13} />

      <group ref={el => { sets.current[0] = el }}>
        {STARS.map(([sx, , z, s, color, kind], i) => <group key={i} position={[sx, 74, z]} ref={el => { stars.current[i] = el }}><mesh geometry={kind ? heart : star} scale={s} castShadow><meshStandardMaterial color={color} roughness={0.42} /></mesh></group>)}
      </group>
      <group ref={el => { sets.current[1] = el }}>
        <group position={[x, 56, 14]} rotation={[-0.05, 0.42, 0.05]}><group scale={1.32}><Paper /><mesh ref={beam} position-z={6}><planeGeometry args={[60, 2]} /><meshBasicMaterial color="#1FBF6B" toneMapped={false} /></mesh></group></group>
      </group>
      <group ref={el => { sets.current[2] = el }}>
        <group position={[x, 0, 10]}><group ref={ring}><Clock at={[7, 0]} rotation-y={0.35} scale={1.35} /></group></group>
        <group position={[x + 26, 0, -46]}><Model name="backpack" rotation-y={0.4} scale={0.95} /></group>
      </group>
      <group ref={el => { sets.current[3] = el }}>
        <group position={[x, 0, 14]}><group rotation-y={0.4} scale={1.42}><Model name="planner" part={0} />{[50, 33, 16].map((y, i) => <group key={i} position={[-16, y, 6]} ref={el => { ticks.current[i] = el }}><Model name="planner" part={i + 1} position={[16, -y, -6]} /></group>)}</group></group>
        <group position={[x - 34, 0, -30]}><Model name="books" rotation-y={0.3} scale={1.1} /></group>
      </group>
      <group ref={el => { sets.current[4] = el }}>
        <group position={[x + 5, 0, 12]}>
          <group rotation-y={0.42} scale={1.3}>
            <Model name="cooker" part={0} />
            <group ref={lid} position={[0, 38, -24]}><Model name="cooker" part={1} position={[0, -38, 24]} /></group>
            <instancedMesh ref={steam} args={[undefined, undefined, 10]} frustumCulled={false}><icosahedronGeometry args={[0.6, 3]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.72} /></instancedMesh>
          </group>
        </group>
        <group position={[x + 46, 0, 34]}><Model name="mug" rotation-y={0.5} scale={0.9} /></group>
      </group>
      <group ref={el => { sets.current[5] = el }}>
        <group position={[x, 0, 6]}><group ref={phone} scale={0.74}><Phone screens={SCREENS} state={screen} /></group></group>
        <group position={[x + 48, 0, -44]}><Model name="plant" scale={0.8} material={mat} /></group>
      </group>
    </Rig>
  )
}

const CALM = calm()
/** x, y, z, size, colour, and 1 for a heart. */
const STARS: [number, number, number, number, string, 0 | 1][] = [[-82, 14, 4, 1.25, '#FFD24A', 0], [-50, 40, -26, 0.9, '#F391AB', 1], [-44, -26, 34, 0.8, '#FFFFFF', 0], [-84, -34, 16, 0.95, '#69C792', 1], [88, 36, -24, 0.8, '#7FA9F2', 0]]

const puff = (s: THREE.Shape) => new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 2.4, bevelThickness: 2.6, bevelSegments: 5, curveSegments: 16 }).translate(0, 0, -1.5)
function starGeometry() {
  const s = new THREE.Shape(), p = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6.6 : 12.5; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r) })
  // Corners are cut and curved, like the rest of the toys.
  p.forEach((q, i) => { const a = p[(i + 9) % 10], b = p[(i + 1) % 10], k = i % 2 ? 0.2 : 0.3, u = q.clone().lerp(a, k), v = q.clone().lerp(b, k); if (i) s.lineTo(u.x, u.y); else s.moveTo(u.x, u.y); s.quadraticCurveTo(q.x, q.y, v.x, v.y) })
  s.closePath()
  return puff(s)
}
function heartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, -11); s.bezierCurveTo(-16, 0, -13, 11, -6, 11); s.bezierCurveTo(-2.5, 11, 0, 8.4, 0, 6); s.bezierCurveTo(0, 8.4, 2.5, 11, 6, 11); s.bezierCurveTo(13, 11, 16, 0, 0, -11)
  return puff(s)
}
