'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clamp, follow, inOut, lerp, outBack, ramp, smooth } from './math'
import { clayMaterial, Clock, Daylight, NoLamp, panel, Pool, Rig, useStand, useTick, useLabel, type Shot } from './stage'
import { blockGeometry } from './models'
import { DAYS, WEEK } from './week'

const SHOT: Shot = { at: [6, -24, 0], box: [350, 356], yaw: 0, pitch: 0.04, fov: 22 }
const PAPER = { w: 190, h: 246 }, ROW_H = 30, rowY = (i: number) => 60 - i * (ROW_H + 6)
const GRID = { w: 280, h: 262, top: 104, head: 26 }, COL = GRID.w / 5
const hourY = (h: number) => GRID.top - GRID.head - ((h - 8) / 9) * (GRID.h - GRID.head - 14)

const TICK = panel(30, 4.4, 2.2)

/** Scroll-told: the camera frames a paper schedule, each row lifts off, splits into its days and locks into the week. */
export function ScanScene() {
  const { progress } = useStand().view
  const paper = useRef<THREE.Group>(null), grid = useRef<THREE.Group>(null), beam = useRef<THREE.Mesh>(null), frame = useRef<THREE.Group>(null), alarm = useRef<THREE.Group>(null)
  const rows = useRef<(THREE.Group | null)[]>([]), blocks = useRef<(THREE.Group | null)[]>([])
  const seen = useRef(0)
  const meets = useMemo(() => WEEK.flatMap((k, row) => k.days.map((day, nth) => ({ k, row, day, nth, of: k.days.length }))), [])

  useTick((time, dt) => {
    const goal = progress?.get() ?? 1
    seen.current = Math.abs(goal - seen.current) > 0.5 ? goal : follow(seen.current, goal, 9, dt)
    const p = seen.current, t = time
    const swap = smooth(ramp(p, 0.42, 0.62))

    if (paper.current) {
      const g = paper.current, gone = smooth(ramp(p, 0.55, 0.78))
      g.rotation.set(lerp(-0.2, 0, smooth(ramp(p, 0, 0.16))) - gone * 0.5, lerp(0.34, 0, smooth(ramp(p, 0, 0.2))), lerp(-0.07, 0, ramp(p, 0, 0.18)) + Math.sin(t * 0.9) * 0.008)
      g.position.set(0, lerp(0, 60, gone), -swap * 60 - gone * 220)
      g.scale.setScalar(Math.max(0.001, 1 - gone))
      g.visible = gone < 0.98
    }
    if (frame.current) {
      const on = ramp(p, 0.03, 0.12) * (1 - ramp(p, 0.4, 0.48)), k = lerp(1.16, 1, outBack(ramp(p, 0.03, 0.14)))
      frame.current.scale.set(k, k, 1); frame.current.visible = on > 0.01
      frame.current.children.forEach(c => { ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = on })
    }
    if (beam.current) {
      const s = ramp(p, 0.14, 0.38)
      beam.current.position.y = lerp(110, -118, s); beam.current.visible = s > 0 && s < 1
    }
    for (let i = 0; i < WEEK.length; i++) {
      const r = rows.current[i]
      if (!r) continue
      const lift = outBack(ramp(p, 0.17 + i * 0.04, 0.27 + i * 0.04)), leave = ramp(p, 0.46 + i * 0.03, 0.52 + i * 0.03)
      r.position.set(0, rowY(i), 1 + lift * (16 + (4 - i) * 2))
      r.scale.set(1 - leave * 0.2, Math.max(0.001, 1 - leave), 1)
      r.visible = lift > 0.01 && leave < 1
    }
    if (grid.current) {
      const g = smooth(ramp(p, 0.44, 0.62))
      grid.current.position.set(0, lerp(-300, 0, g), lerp(-60, -8, g)); grid.current.rotation.x = lerp(-0.9, 0, g); grid.current.visible = g > 0.01
    }
    meets.forEach((m, i) => {
      const b = blocks.current[i]
      if (!b) return
      const at = 0.48 + m.row * 0.034 + m.nth * 0.022, k = clamp((p - at) / 0.2), e = inOut(k)
      const x = -GRID.w / 2 + (m.day + 0.5) * COL, y = (hourY(m.k.from) + hourY(m.k.to)) / 2, x0 = lerp(-62, 62, m.of === 1 ? 0.5 : m.nth / (m.of - 1))
      b.visible = k > 0
      b.position.set(lerp(x0, x, e), lerp(rowY(m.row), y, e) + Math.sin(e * Math.PI) * 26, lerp(22, 0, e) + Math.sin(e * Math.PI) * 62)
      b.rotation.set(Math.sin(e * Math.PI) * 0.5, Math.sin(e * Math.PI) * -0.7 * (m.nth % 2 ? -1 : 1), 0)
      b.scale.setScalar(outBack(clamp(k * 3)))
    })
    if (alarm.current) {
      const a = ramp(p, 0.84, 0.95), ring = p > 0.93 ? Math.sin(t * 46) * 0.055 * (Math.sin(t * 2.4) > 0.1 ? 1 : 0) : 0
      alarm.current.scale.setScalar(Math.max(0.001, outBack(a) * 0.95)); alarm.current.visible = a > 0
      alarm.current.rotation.set(0.05, -0.3, -0.08 + ring)
    }
  })

  return (
    <Rig shot={SHOT} sway={0.09}>
      <Daylight from={[-160, 240, 330]} reach={230} sun={2.2} sky={2.4} tone="#FFFAF0" /><NoLamp />
      <Pool size={[300, 90]} y={-176} opacity={0.17} color="#33507F" />
      <group ref={paper}><Sheet />{[0, 1, 2, 3, 4].map(i => <group key={i} ref={el => { rows.current[i] = el }}><Row i={i} /></group>)}
        <mesh ref={beam} position-z={36}><planeGeometry args={[PAPER.w + 26, 3]} /><meshBasicMaterial color="#1FBF6B" transparent opacity={0.95} toneMapped={false} /></mesh>
      </group>
      <group ref={frame}>{[[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([x, y], i) => [
        <mesh key={i + 'a'} position={[x * 104, y * 134, 44]} geometry={TICK}><meshBasicMaterial color="#0E7A4A" transparent toneMapped={false} /></mesh>,
        <mesh key={i + 'b'} position={[x * 117, y * 121, 44]} rotation-z={Math.PI / 2} geometry={TICK}><meshBasicMaterial color="#0E7A4A" transparent toneMapped={false} /></mesh>,
      ])}</group>
      <group ref={grid}><Tray /></group>
      {meets.map((m, i) => <group key={i} ref={el => { blocks.current[i] = el }}><Block k={m.k} /></group>)}
      <group ref={alarm} position={[138, -176, 40]}><Clock at={[8, 15]} /></group>
    </Rig>
  )
}

/** Labels ignore the lights, so small type stays readable. */
function Face({ map, w, h, z, r = 3, clear = false }: { map: THREE.Texture; w: number; h: number; z: number; r?: number; clear?: boolean }) {
  return <mesh position-z={z} geometry={useMemo(() => panel(w, h, r), [w, h, r])}><meshBasicMaterial map={map} transparent={clear} toneMapped={false} /></mesh>
}

function Sheet() {
  const map = useLabel('sheet', 760, 984, (g, font) => {
    g.fillStyle = '#FFFEFA'; g.fillRect(0, 0, 760, 984); g.fillStyle = '#26362C'; g.font = `700 46px ${font}`; g.fillText('Class schedule', 52, 92)
    g.fillStyle = '#5E6D63'; g.font = `500 27px ${font}`; g.fillText('Maya Santos, 2nd semester', 52, 138); g.fillStyle = '#26362C'; g.fillRect(52, 172, 656, 3)
    WEEK.forEach((k, i) => {
      const y = 984 / 2 - rowY(i) * 4; g.fillStyle = '#26362C'; g.font = `700 31px ${font}`; g.fillText(k.code, 60, y - 6); g.fillStyle = '#56645B'; g.font = `500 24px ${font}`; g.fillText(k.when, 60, y + 30)
      g.textAlign = 'right'; g.fillText(k.room, 700, y - 6); g.textAlign = 'left'; g.fillStyle = '#D9DDD4'; g.fillRect(52, y + 72, 656, 2)
    })
    g.fillStyle = '#8B968E'; g.font = `500 23px ${font}`; g.fillText('5 classes, 12 meetings a week', 52, 936)
  })
  return <><mesh castShadow receiveShadow position-z={-3} geometry={useMemo(() => blockGeometry(PAPER.w + 1, PAPER.h + 1, 3, '#F4EFE1', 0.05), [])} material={clayMaterial()} /><Face map={map} w={PAPER.w} h={PAPER.h} r={5} z={0.1} /></>
}

function Row({ i }: { i: number }) {
  const k = WEEK[i], w = PAPER.w - 4
  const map = useLabel('row' + i, 744, 120, (g, font) => {
    g.fillStyle = k.ink; g.font = `700 33px ${font}`; g.fillText(k.code, 30, 52); g.font = `500 25px ${font}`; g.fillText(k.when, 30, 90)
    g.textAlign = 'right'; g.fillText(k.room, 690, 52); g.strokeStyle = k.ink; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(660, 84); g.lineTo(670, 94); g.lineTo(689, 72); g.stroke()
  })
  const geo = useMemo(() => blockGeometry(w, ROW_H, 7, k.soft), [w, k.soft])
  return <><mesh geometry={geo} material={clayMaterial()} position-z={-7} castShadow /><Face map={map} w={w} h={ROW_H} z={0.15} clear /></>
}

function Tray() {
  const map = useLabel('tray', 1120, 1048, (g, font) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 1120, 1048); g.textAlign = 'center'; g.font = `700 32px ${font}`
    DAYS.forEach((d, i) => { g.fillStyle = '#26362C'; g.fillText(d, (i + 0.5) * 224, 66); if (i) { g.fillStyle = '#E3EAE2'; g.fillRect(i * 224 - 1, 24, 2, 1000) } })
    for (let h = 8; h <= 17; h++) { g.fillStyle = h % 3 === 2 ? '#DDE6DC' : '#EFF3EE'; g.fillRect(16, (GRID.top - hourY(h)) * 4, 1088, 2) }
  })
  return (
    <group position={[0, GRID.top - GRID.h / 2, 0]}>
      <mesh castShadow receiveShadow position-z={-10} geometry={useMemo(() => blockGeometry(GRID.w + 14, GRID.h + 14, 9, '#2F7A59', 0.4), [])} material={clayMaterial()} />
      <Face map={map} w={GRID.w} h={GRID.h} r={7} z={-0.8} />
      <mesh receiveShadow position-z={-0.6}><planeGeometry args={[GRID.w, GRID.h]} /><shadowMaterial opacity={0.16} /></mesh>
    </group>
  )
}

function Block({ k }: { k: (typeof WEEK)[number] }) {
  const w = COL - 5, h = Math.round(Math.abs(hourY(k.from) - hourY(k.to))) - 2
  const map = useLabel('block' + k.code, 204, h * 4, (g, font) => { g.fillStyle = k.ink; g.font = `700 32px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.code, 102, h * 2 + 2) })
  const geo = useMemo(() => blockGeometry(w, h, 9, k.block), [w, h, k.block])
  return <group position-z={-6}><mesh geometry={geo} material={clayMaterial()} castShadow receiveShadow /><Face map={map} w={w} h={h} z={9.2} clear /></group>
}
