'use client'

import { useRef } from 'react'
import { calm, Dormo } from './dormo'
import { Ground, NoLamp, Rig, useStand, useTick, type Shot } from './stage'

const SHOT: Shot = { at: [0, 61, 0], box: [150, 150], yaw: 0, pitch: 0.07, fov: 20 }

/**
 * Dormo beside the phone in the install section. `act` is what he is explaining: `point` at the screen, `check` it
 * together, or `cheer` because it is done. He also jumps when somebody taps Download.
 */
export function GuideScene() {
  const { act, cheer } = useStand().view
  const mood = useRef(calm()), told = useRef(''), since = useRef(0), seen = useRef(cheer?.get() ?? 0), party = useRef(9)
  useTick((_, dt) => {
    const now = act?.get() ?? 'point', m = mood.current
    if (now !== told.current) { told.current = now; since.current = 0 }
    if (cheer && cheer.get() !== seen.current) { seen.current = cheer.get(); party.current = 0 }
    const t = (since.current += dt), joy = (party.current += dt)
    m.both = m.wave = m.jump = m.talk = m.nod = m.lean = 0
    if (joy < 3.4) { m.look = 0; m.feel = 'laugh'; m.both = 1; m.jump = joy < 2.7 ? (joy / 0.9) % 1 : 0; return }
    const kind = now.split('/')[0]
    if (kind === 'cheer') {
      const b = t % 5.2
      m.look = b < 3 ? -0.12 : -0.4; m.feel = b < 3 ? 'laugh' : 'proud'; m.both = b < 2.9 ? 1 : 0
      m.jump = b > 0.15 && b < 1.05 ? (b - 0.15) / 0.9 : b > 1.15 && b < 2.05 ? (b - 1.15) / 0.9 : 0
      m.nod = b > 3.5 && b < 4.5 ? Math.max(0, Math.sin((b - 3.5) * 9)) : 0
    } else if (kind === 'check') {
      const b = t % 7
      m.look = b < 4.6 ? -0.5 : 0; m.feel = b < 1.5 ? 'think' : b < 4.6 ? 'glad' : 'wink'
      m.nod = b > 1.6 && b < 3.4 ? Math.max(0, Math.sin((b - 1.6) * 8)) * 0.9 : 0; m.wave = b > 4.6 && b < 6.3 ? 1 : 0; m.lean = b < 1.5 ? 0.05 : 0
    } else {
      const b = t % 6.4
      m.look = b < 1.2 || (b > 3.1 && b < 4.4) ? 0 : -0.5; m.feel = b > 4.4 && b < 5.6 ? 'proud' : 'glad'; m.wave = b < 4.2 ? 1 : 0; m.lean = b < 4.2 ? 0.045 : 0
      m.talk = b > 0.4 && b < 3 ? 1 : 0; m.jump = b > 4.5 && b < 5.35 ? (b - 4.5) / 0.85 : 0
    }
  })
  return (
    <Rig shot={SHOT} sway={0.12}>
      <hemisphereLight args={['#FFFFFF', '#F1DFA6', 2.35]} />
      <directionalLight position={[-150, 250, 300]} intensity={2.6} color="#FFF3D6" castShadow shadow-mapSize={[1536, 1536]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={1.2}><orthographicCamera attach="shadow-camera" args={[-95, 95, 95, -95, 1, 900]} /></directionalLight>
      <NoLamp />
      <Ground reach={[70, 66]} opacity={0.3} />
      <Dormo mood={mood} rotation-y={-0.12} height={20} />
    </Rig>
  )
}
