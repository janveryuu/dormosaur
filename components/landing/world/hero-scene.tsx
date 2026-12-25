'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { calm, Dormo } from './dormo'
import { clamp, follow, inOut, lerp, outBack, outCubic, ramp } from './math'
import { Phone, type Screen } from './phone'
import { clayMaterial, Daylight, NoLamp, panel, Pool, Rig, useStand, useTick, useLabel, Model, type Shot } from './stage'
import { blockGeometry } from './models'
import { MEETINGS } from './week'

const SCREENS = ['/day/11.webp', '/day/12.webp', '/day/1.webp', '/day/0.webp']
const SHOT: Shot = { at: [0, 98, 0], box: [402, 362], yaw: 0.34, pitch: 0.25, fov: 20 }
const LOOP = 13, PHONE_AT = new THREE.Vector3(112, 82, 88), BOARD = new THREE.Vector3(56, 128, -79), PAPER = new THREE.Vector3(48, 112, 12)

/** Where a class sits on the week board, in board coordinates. */
export const slot = (day: number, from: number, to: number) => ({ x: -86 + (day + 0.5) * 34.6, y: 86 - (((from + to) / 2 - 8) / 9) * 78, h: Math.round((to - from) * 8.6) })

/** Dormo feeds a paper timetable to his phone; the classes pop out and land on his week board. */
export function HeroScene() {
  const { cheer, eager } = useStand().view
  const mood = useRef(calm()), screen = useRef<Screen>({ index: 3, scan: -1 })
  const paper = useRef<THREE.Group>(null), phone = useRef<THREE.Group>(null), clockHand = useRef(0)
  const blocks = useRef<(THREE.Mesh | null)[]>([])
  const clock = useRef(-0.6), jump = useRef(0), cheered = useRef(cheer?.get() ?? 0)
  const made = useMemo(() => MEETINGS.map(m => { const s = slot(m.day, m.from, m.to); return { ...s, geo: blockGeometry(30, s.h, 5, m.block) } }), [])
  const v = useMemo(() => new THREE.Vector3(), [])

  useTick((_, dt) => {
    clock.current += dt
    if (clock.current > LOOP) clock.current = 0
    const t = clock.current, m = mood.current, s = screen.current

    // The paper rises from the desk, arcs over and slips into the screen.
    if (paper.current) {
      const go = inOut(ramp(t, 0.9, 2.1)), rise = outBack(ramp(t, 0, 0.8))
      paper.current.position.lerpVectors(PAPER, PHONE_AT, go)
      paper.current.position.y += Math.sin(go * Math.PI) * 44 + (1 - rise) * -40
      paper.current.position.z += Math.sin(go * Math.PI) * 26 + 6
      paper.current.rotation.set(lerp(-0.12, 0, go), lerp(0.3, 0.18, go), lerp(0.1, 0, go) + Math.sin(t * 3) * 0.03 * (1 - go))
      const k = rise * (1 - 0.9 * ramp(t, 1.75, 2.12))
      paper.current.visible = t > 0 && t < 2.12
      paper.current.scale.setScalar(Math.max(0.001, k))
    }
    if (phone.current) {
      const gulp = Math.sin(ramp(t, 2.05, 2.5) * Math.PI)
      phone.current.scale.set(0.92 + gulp * 0.05, 0.92 - gulp * 0.03, 0.92)
      phone.current.position.y = 80 + Math.sin(t * 1.1) * 1.4
    }
    s.index = t < 2.1 || t > 11.6 ? 3 : t < 3.6 ? 0 : t < 4.9 ? 1 : 2
    s.scan = t > 2.1 && t < 3.6 ? ((t - 2.1) / 0.75) % 1 : -1

    // Each class leaves the screen on its own arc and lands on its day.
    for (let i = 0; i < made.length; i++) {
      const b = blocks.current[i], p = made[i]
      if (!b) continue
      const at = 4.2 + i * 0.17, k = clamp((t - at) / 0.85), away = ramp(t, 12.1 + i * 0.03, 12.5 + i * 0.03), e = inOut(k)
      b.visible = k > 0 && away < 1
      v.set(BOARD.x + p.x, BOARD.y + p.y - p.h / 2, BOARD.z + 7)
      b.position.lerpVectors(PHONE_AT, v, e)
      b.position.y += Math.sin(e * Math.PI) * 46
      b.position.z += Math.sin(e * Math.PI) * 40 + (1 - e) * 6
      b.rotation.set((1 - e) * 2.4, (1 - e) * -1.8, (1 - e) * 1.2)
      const land = Math.sin(ramp(t, at + 0.78, at + 1.1) * Math.PI)
      b.scale.setScalar(Math.max(0.001, outCubic(ramp(k, 0, 0.3)) * (1 + land * 0.16) * (1 - away)))
    }

    m.wave = t < 1.4 || (t > 7 && t < 9.4) ? 1 : 0
    m.look = follow(m.look, t > 1 && t < 4.4 ? 0.5 : t > 4.4 && t < 6.8 ? 0.18 : 0, 4, dt)
    if (cheer && cheer.get() !== cheered.current) { cheered.current = cheer.get(); jump.current = 0.001 }
    if (t > 6.9 && t - dt <= 6.9) jump.current = 0.001
    if (eager?.get() && jump.current === 0) jump.current = 0.001
    if (jump.current > 0) jump.current = jump.current + dt / 0.85 >= 1 ? 0 : jump.current + dt / 0.85
    m.jump = jump.current
    clockHand.current = t
  })

  const mat = clayMaterial()
  return (
    <Rig shot={SHOT} drag={0.5} sway={0.06}>
      <Daylight /><NoLamp />
      <Pool size={[430, 280]} y={-13} opacity={0.34} />
      {/* Backgrounds are drawn last (renderOrder), so nothing is painted twice. */}
      <Model name="nook" cast={false} renderOrder={1} />
      <Sky at={[-104, 164, -88]} size={[80, 112]} />
      <Model name="desk" position={[-26, 0, -18]} />
      <Model name="board" position={[BOARD.x, BOARD.y, BOARD.z]} />
      <Dormo mood={mood} position={[-50, 56, -44]} height={30} />
      <Model name="lamp" position={[-120, 73, -22]} />
      <Model name="books" position={[42, 73, -34]} rotation-y={-0.2} />
      <Model name="mug" position={[-112, 73, 14]} rotation-y={2.4} />
      <Model name="backpack" position={[-118, 0, 58]} rotation-y={0.5} />
      <group ref={paper}><Paper /></group>
      <group ref={phone} position={[PHONE_AT.x, 80, PHONE_AT.z]} rotation={[-0.06, 0.2, 0]}><Phone screens={SCREENS} state={screen} /></group>
      {made.map((b, i) => <mesh key={i} ref={el => { blocks.current[i] = el }} geometry={b.geo} material={mat} castShadow receiveShadow />)}
    </Rig>
  )
}

/** What is outside the window. */
export function Sky({ at, size, night = false }: { at: [number, number, number]; size: [number, number]; night?: boolean }) {
  const map = useLabel('sky' + night, 384, 480, g => {
    const r = g.createLinearGradient(0, 0, 0, 480), dot = (x: number, y: number, s: number) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill() }
    const hill = (y: number, d: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 480); g.lineTo(0, y); g.bezierCurveTo(120, y - d, 230, y + d, 384, y - d * 0.4); g.lineTo(384, 480); g.fill() }
    if (night) { r.addColorStop(0, '#0B1B33'); r.addColorStop(1, '#35597E') } else { r.addColorStop(0, '#83C8F2'); r.addColorStop(0.8, '#E9F7FF') }
    g.fillStyle = r; g.fillRect(0, 0, 384, 480)
    if (night) {
      g.fillStyle = '#FFFFFF'; for (let i = 0; i < 34; i++) { g.globalAlpha = 0.4 + (i % 4) * 0.2; dot((i * 141) % 380, (i * 93) % 320, i % 5 ? 1.4 : 2.6) }
      g.globalAlpha = 1; g.fillStyle = '#FFF2C4'; dot(270, 110, 40); g.fillStyle = '#13294A'; dot(252, 98, 36)
      hill(390, 26, '#1D3E57'); hill(430, 18, '#132F45')
      g.fillStyle = '#FFD879'; for (let i = 0; i < 16; i++) dot((i * 47) % 370 + 8, 420 + ((i * 23) % 50), 2.6)
    } else {
      g.fillStyle = '#FFFFFF'; for (const [x, y, k] of [[90, 120, 1], [270, 210, 0.8]]) for (const [dx, dy, s] of [[0, 0, 30], [32, 6, 24], [-30, 8, 22], [8, 14, 26]]) dot(x + dx * k, y + dy * k, s * k)
      hill(380, 34, '#A5DBB4'); hill(424, -22, '#6DBE8D')
    }
  })
  return <mesh position={at}><planeGeometry args={size} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
}

export function Paper() {
  const map = useLabel('hero-paper', 256, 330, (g, font) => {
    const bar = (x: number, y: number, w: number, h: number) => { g.beginPath(); g.roundRect(x, y, w, h, h * 0.32); g.fill() }
    g.fillStyle = '#FFFEFA'; g.fillRect(0, 0, 256, 330); g.fillStyle = '#26362C'; g.font = `700 21px ${font}`; g.fillText('Class schedule', 20, 40)
    MEETINGS.slice(0, 7).forEach((m, i) => { const y = 66 + i * 36; g.fillStyle = m.soft; bar(18, y, 220, 28); g.fillStyle = m.ink; g.font = `600 15px ${font}`; g.fillText(m.code, 28, y + 19); g.fillStyle = '#8D9A91'; bar(130, y + 11, 92, 6) })
  })
  const [slab, face] = useMemo(() => [blockGeometry(52, 67, 1.6, '#F6F1E4', 0.05), panel(52, 67, 2.4)], [])
  return <><mesh geometry={slab} material={clayMaterial()} castShadow /><mesh geometry={face} position-z={1.8}><meshStandardMaterial map={map} roughness={0.9} emissive="#FFFFFF" emissiveMap={map} emissiveIntensity={0.16} /></mesh></>
}
