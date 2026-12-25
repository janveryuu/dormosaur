'use client'

import { useRef } from 'react'
import { calm, Dormo, type Feel, type Mood } from './dormo'
import { NoLamp, Rig, useStand, useTick, type Shot } from './stage'

const SHOT: Shot = { at: [0, 60, 0], box: [150, 132], yaw: 0, pitch: 0.06, fov: 20 }
/** How Dormo answers: `act` is the feeling, a slash, and a count that changes with every question. */
const DO: Partial<Record<Feel, Partial<Mood>>> = { laugh: { both: 1 }, wink: { wave: 1 }, unsure: { lean: 0.03 }, glad: { wave: 1 } }

/** Dormo beside the questions. He looks up, thinks, talks while the answer appears, then waits for the next one. */
export function ChatScene() {
  const { act } = useStand().view
  const mood = useRef(calm()), told = useRef(''), since = useRef(9)
  useTick((_, dt) => {
    const now = act?.get() ?? 'glad/0', m = mood.current, feel = now.split('/')[0] as Feel
    if (now !== told.current) { since.current = told.current ? 0 : 9; told.current = now }
    const t = (since.current += dt), does = DO[feel] ?? {}
    m.talk = t > 0.75 && t < 3.1 ? Math.min(1, m.talk + dt * 7) : Math.max(0, m.talk - dt * 7)
    m.feel = t < 0.7 ? 'think' : t < 3.1 ? (feel === 'unsure' ? 'unsure' : 'glad') : t < 7 ? feel : 'glad'
    m.look = t < 7 ? 0.24 : 0.1
    const act_ = t > 2.6 && t < 5.2
    m.both = act_ ? does.both ?? 0 : 0; m.wave = act_ ? does.wave ?? 0 : t > 9 && (t % 9) < 1.8 ? 1 : 0
    m.lean = act_ ? does.lean ?? 0 : 0
    m.jump = does.both && t > 2.7 && t < 3.55 ? (t - 2.7) / 0.85 : 0
  })
  return (
    <Rig shot={SHOT} sway={0.12}>
      <hemisphereLight args={['#FFFFFF', '#D5E6EE', 2.35]} />
      <directionalLight position={[-150, 250, 300]} intensity={2.5} color="#FFF6E6" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={1.2}><orthographicCamera attach="shadow-camera" args={[-95, 95, 95, -95, 1, 900]} /></directionalLight>
      <NoLamp />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[500, 400]} /><shadowMaterial opacity={0.2} /></mesh>
      <Dormo mood={mood} height={10} />
    </Rig>
  )
}
