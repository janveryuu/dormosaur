'use client'

import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { calm, Dormo } from './dormo'
import { Sky, slot } from './hero-scene'
import { clamp } from './math'
import { clayMaterial, Clock, covered, Rig, useStand, useTick, Model, type Shot } from './stage'
import { blockGeometry, setGlow, clay } from './models'
import { MEETINGS } from './week'

const SHOT: Shot = { at: [0, 106, 0], box: [600, 262], yaw: 0, pitch: 0.12, fov: 22, cover: true }
const BULBS = Array.from({ length: 43 }, (_, i) => { const u = i / 42, s = (u * 6) % 1; return [-546 + u * 1092, 246 - Math.sin(s * Math.PI) * 20, -112] as const })
const COLORS = ['#7FA9F2', '#69C792', '#F391AB', '#F6B25E', '#5FC4C6', '#FFD24A']
const BITS = 70

/** Lights out soon. Dormo is ready for tomorrow, and jumps when somebody taps Download. */
export function RoomScene() {
  const stand = useStand(), { cheer, eager } = stand.view
  const mood = useRef(calm()), jump = useRef(0), seen = useRef(cheer?.get() ?? 0), bits = useRef<THREE.InstancedMesh>(null), popped = useRef(-1)
  const bulb = useMemo(() => clay({ glow: 1.6 }), [])
  const week = useMemo(() => MEETINGS.map(m => { const s = slot(m.day, m.from, m.to); return { ...s, geo: blockGeometry(30, s.h, 5, m.block) } }), [])
  const bit = useMemo(() => new RoundedBoxGeometry(1, 1, 0.36, 2, 0.16), [])
  const string = useRef<THREE.InstancedMesh>(null)
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() }), [])

  // Nothing but Dormo and his shadow moves here, unless the visitor looks around or the confetti is flying.
  useEffect(() => { stand.part = (w, h) => (popped.current >= 0 ? null : covered(stand.camera, [-84, -4, -125], [136, 204, 112], w, h)) }, [stand])

  useTick((t, dt) => {
    setGlow(bulb, 1.6)
    if (cheer && cheer.get() !== seen.current) { seen.current = cheer.get(); jump.current = 0.001; popped.current = 0 }
    if (jump.current === 0 && (eager?.get() || t % 5.2 < dt)) jump.current = 0.001
    if (jump.current > 0) jump.current = jump.current + dt / 0.9 >= 1 ? 0 : jump.current + dt / 0.9
    mood.current.jump = jump.current; mood.current.wave = eager?.get() || popped.current >= 0 ? 1 : t % 7 < 2 ? 1 : 0

    if (string.current) {
      BULBS.forEach((b, i) => { const s = 6 + Math.sin(t * 2 + i * 1.7) * 0.6; tmp.m.makeScale(s, s, s); tmp.m.setPosition(b[0], b[1], b[2]); string.current!.setMatrixAt(i, tmp.m); string.current!.setColorAt(i, tmp.c.set(i % 3 ? '#FFE2A0' : '#FFC65A')) })
      string.current.instanceMatrix.needsUpdate = true
    }
    if (bits.current) {
      if (popped.current >= 0) popped.current = popped.current + dt > 2.6 ? -1 : popped.current + dt
      const a = popped.current; bits.current.visible = a >= 0
      if (a >= 0) {
        for (let i = 0; i < BITS; i++) {
          const an = i * 2.399, r = 70 + ((i * 37) % 90), up = 210 + ((i * 53) % 130)
          tmp.p.set(Math.cos(an) * r * a * 1.5, Math.max(4, 90 + up * a - 230 * a * a), 30 + Math.sin(an) * r * a); tmp.q.setFromEuler(tmp.e.set(a * 6 + i, a * 5, i))
          const s = 8 * clamp(a * 9) * (1 - clamp((a - 2) / 0.6)); tmp.m.compose(tmp.p, tmp.q, tmp.s.setScalar(s + 0.001)); bits.current.setMatrixAt(i, tmp.m); bits.current.setColorAt(i, tmp.c.set(COLORS[i % COLORS.length]))
        }
        bits.current.instanceMatrix.needsUpdate = true; if (bits.current.instanceColor) bits.current.instanceColor.needsUpdate = true
      }
    }
  })

  return (
    <Rig shot={SHOT} sway={0.07}>
      <hemisphereLight args={['#A9C6F2', '#7A6048', 1.55]} />
      <directionalLight position={[-160, 300, 330]} intensity={1.75} color="#FFE3B8" castShadow shadow-mapSize={[1536, 1536]} shadow-radius={6} shadow-bias={-0.0006} shadow-normalBias={1.6}><orthographicCamera attach="shadow-camera" args={[-560, 560, 300, -300, 1, 1400]} /></directionalLight>
      <pointLight position={[182, 118, -40]} intensity={34000} decay={2} color="#FFB95E" />
      <Model name="room" cast={false} renderOrder={1} />
      <Sky at={[0, 168, -128]} size={[124, 96]} night />
      <Model name="rug" cast={false} position={[0, 0, 34]} />
      <Model name="bed" position={[-206, 0, -52]} />
      <Model name="desk" position={[196, 0, -66]} />
      <Model name="lamp" part={0} position={[212, 73, -76]} scale={[-1, 1, 1]} />
      <Model name="lamp" part={1} material={bulb} position={[212, 73, -76]} scale={[-1, 1, 1]} />
      <Model name="books" position={[256, 73, -74]} rotation-y={-0.2} />
      <Clock at={[9, 30]} position={[138, 73, -48]} rotation-y={-0.2} scale={0.72} />
      <Model name="shelf" position={[-190, 142, -119]} />
      <Model name="board" cast={false} position={[390, 96, -119]} />
      {week.map((b, i) => <mesh key={i} geometry={b.geo} material={clayMaterial()} position={[390 + b.x, 96 + b.y - b.h / 2, -112]} castShadow />)}
      <Model name="plant" position={[-392, 0, -70]} scale={1.3} />
      <Model name="shelf" position={[-450, 128, -119]} />
      <Model name="planner" position={[330, 0, 4]} rotation-y={-0.3} />
      <Model name="plant" cast={false} position={[82, 0, -88]} scale={1.1} />
      <Model name="backpack" position={[106, 0, -14]} rotation-y={-0.4} />
      <Model name="cooker" position={[214, 0, 38]} rotation-y={-0.4} />
      <instancedMesh ref={string} args={[undefined, undefined, BULBS.length]} frustumCulled={false}><icosahedronGeometry args={[0.6, 2]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>
      <instancedMesh ref={bits} args={[undefined, undefined, BITS]} frustumCulled={false} visible={false}><primitive object={bit} attach="geometry" /><meshStandardMaterial roughness={0.7} /></instancedMesh>
      <Dormo mood={mood} position={[0, 3, 34]} height={44} />
    </Rig>
  )
}
