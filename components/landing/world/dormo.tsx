'use client'

import { use, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DOOM_FACE, DORMO_FACE, FACE_GLSL, packFace, restingFace, type Face, type FaceLook } from './face-shader'
import { follow, hop, inOut, lerp, ramp } from './math'
import { clayMaterial, loadTexture, usePointer, useModel, useTick } from './stage'

// Where the head, arms and tail are joined on. Same numbers as scripts/landing-3d/dormo.py.
type At = [number, number, number]
const NECK: At = [0, 42, 0], RAISED: At = [-21, 37, 3], RESTING: At = [18, 36, 3], TAIL: At = [8, 14, -12], CAPE: At = [0, 44, -10], MASK: At = [0, 62, 30]
const back = (p: At): At => [-p[0], -p[1], -p[2]]

/** What he feels. Each one is a face and a tilt of the head; he eases from one to the next. */
export type Feel = 'glad' | 'laugh' | 'think' | 'unsure' | 'wink' | 'wow' | 'soft' | 'proud'
type Feeling = Partial<Face> & { tilt?: number; dip?: number }
const FEELS: Record<Feel, Feeling> = {
  glad: {},
  laugh: { lidL: 1, lidR: 1, joy: 1, open: 1.06, blush: 1.15, browL: 0.5, browR: 0.5, dip: -0.05 },
  think: { lookX: 0.7, lookY: 0.75, open: 0, wide: 0.55, smile: 0.5, browL: 0.8, browR: 0.1, tilt: -0.12, dip: -0.05 },
  unsure: { lookX: 0.5, open: 0.1, wide: 0.7, smile: 0.35, browTilt: -0.35, tilt: 0.13 },
  wink: { lidR: 1, joy: 1, smirk: 0.5, open: 0.8, browL: 0.6, tilt: 0.09 },
  wow: { pupil: 0.84, open: 1.15, wide: 0.76, browL: 1, browR: 1, dip: -0.04 },
  soft: { lidL: 1, lidR: 1, joy: 0.75, open: 0.16, wide: 0.8, blush: 1.15, dip: 0.05 },
  proud: { squint: 0.75, open: 0.45, smirk: 0.5, wide: 1.05, browL: 0.3, browR: 0.3, dip: -0.05 },
}
const DOOM_FEELS: Partial<Record<Feel, Feeling>> = {
  glad: { cross: 1, squint: 0.35, smirk: 0.8, open: 0.62, browTilt: 1, blush: 0.8, wide: 1.05 },
  soft: { cross: 0.2, browTilt: 0.15, open: 0.72, blush: 1.15 },
  laugh: { lidL: 1, lidR: 1, joy: 1, open: 1.05, browTilt: 0.6, blush: 1.1, dip: -0.05 },
}

/** What he is doing. Scenes write to it; he eases toward it. `jump` runs 0 to 1 for one hop, `mask` 1 is down. */
export type Mood = { wave: number; both: number; jump: number; lean: number; look: number; nod: number; talk: number; mask: number; feel: Feel }
export const calm = (): Mood => ({ wave: 0, both: 0, jump: 0, lean: 0, look: 0, nod: 0, talk: 0, mask: 0, feel: 'glad' })

/** His drawn face on ordinary lit material, so it sits in the same light as the rest of him. */
function faceMaterial(look: FaceLook) {
  const m = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  m.defines = { ...m.defines, USE_UV: '' }
  const uniforms = { uFace: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uIris: { value: look.iris.map(c => new THREE.Color(c)) }, uKind: { value: new THREE.Vector2(look.brow, look.fangs) } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FACE_GLSL}`)
      .replace('#include <map_fragment>', 'diffuseColor = drawFace(vec2(-34. + 68. * vUv.x, 42. + 42. * vUv.y));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.14;')
  }
  m.customProgramCacheKey = () => 'dormo-face'
  return { material: m, uniforms }
}

/**
 * Dormo, or Dr. Doomosaur: eyes that blink, wander and follow the pointer, a mouth and brows that move, two arms that
 * wave and a tail that wags.
 */
export function Dormo({ mood, who = 'dormo', height = 46, watch = 1, ...group }: { mood: React.RefObject<Mood>; who?: 'dormo' | 'doom'; height?: number; watch?: number } & React.ComponentProps<'group'>) {
  const doom = who === 'doom'
  const { parts, prints } = useModel(who)
  const [body, head, raised, tail, resting, cape, mask, glow] = parts, face = prints[0], badge = doom ? null : prints[1], card = prints[doom ? 1 : 2]
  const sheet = use(loadTexture('/landing/3d/marks.webp'))
  const all = useRef<THREE.Group>(null), headRef = useRef<THREE.Group>(null), tailRef = useRef<THREE.Group>(null), capeRef = useRef<THREE.Group>(null), maskRef = useRef<THREE.Group>(null), glowRef = useRef<THREE.Mesh>(null)
  const arms = useRef<{ up: THREE.Group | null; down: THREE.Group | null }[]>([{ up: null, down: null }, { up: null, down: null }])
  const pointer = usePointer()
  const looks = useMemo(() => {
    const print = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: sheet })
    return { print, eyes: faceMaterial(doom ? DOOM_FACE : DORMO_FACE), lit: new THREE.MeshBasicMaterial({ color: '#8CFF9B', toneMapped: false }) }
  }, [sheet, doom])
  const s = useRef({ face: restingFace(), wag: 0, lift: [0, 0], mask: 1, blinkAt: 1.4, blinks: 0, gazeAt: 0, gazeX: 0, gazeY: 0, px: 0, py: 0, moved: -9 })

  useTick((time, dt) => {
    const t = time + (doom ? 1.7 : 0), m = mood.current, c = s.current
    if (!all.current || !headRef.current || !tailRef.current) return
    const j = m.jump, up = hop(ramp(j, 0.16, 0.8))
    const crouch = Math.sin(Math.PI * ramp(j, 0, 0.18)) * 0.12 + Math.sin(Math.PI * ramp(j, 0.78, 1)) * 0.1
    const breathe = Math.sin(t * 2.1) * 0.009
    all.current.position.y = up * height
    all.current.scale.set(1 + crouch * 0.6 - up * 0.03 - breathe * 0.5, 1 - crouch + up * 0.05 + breathe, 1 + crouch * 0.6 - up * 0.03)
    all.current.rotation.z = follow(all.current.rotation.z, m.lean, 6, dt)

    // Eyes go first, the head follows. With nobody pointing, they wander on their own.
    if (Math.abs(pointer.x - c.px) + Math.abs(pointer.y - c.py) > 0.01) { c.px = pointer.x; c.py = pointer.y; c.moved = t }
    if (t > c.gazeAt) { const far = Math.random(); c.gazeAt = t + 0.9 + Math.random() * 2.4; c.gazeX = far < 0.4 ? 0 : (Math.random() - 0.5) * 1.5; c.gazeY = far < 0.4 ? 0 : (Math.random() - 0.5) * 0.8 }
    const led = t - c.moved < 4 ? watch : 0, feel = (doom && DOOM_FEELS[m.feel]) || FEELS[m.feel]
    const gx = lerp(c.gazeX, pointer.x * 0.9, led), gy = lerp(c.gazeY, -pointer.y * 0.8, led)

    const h = headRef.current.rotation, bob = Math.sin(t * 8.5) * 0.04 * m.talk
    h.y = follow(h.y, pointer.x * 0.3 * led + m.look + (led ? 0 : c.gazeX * 0.1), 5, dt)
    h.x = follow(h.x, pointer.y * 0.13 * led - up * 0.12 + (feel.dip ?? 0) + m.nod * 0.16 + bob, 7, dt)
    h.z = follow(h.z, (feel.tilt ?? 0) + Math.sin(t * 1.3) * 0.025, 5, dt)

    // Blinks come at uneven times, now and then two in a row.
    if (t > c.blinkAt + 0.2) { c.blinks = c.blinks ? 0 : Math.random() < 0.22 ? 1 : 0; c.blinkAt = c.blinks ? t + 0.05 : t + 1.6 + Math.random() * 3.2 }
    const b = ramp(t, c.blinkAt, c.blinkAt + 0.07) * (1 - ramp(t, c.blinkAt + 0.1, c.blinkAt + 0.19))
    const f = c.face, rest = { ...REST, ...feel }, k = 1 - Math.exp(-13 * dt), laugh = up > 0.2 && !feel.lidL
    for (const key of KEYS) f[key] += ((laugh && LAUGH[key] !== undefined ? LAUGH[key]! : rest[key]) - f[key]) * k
    const eye = 1 - Math.exp(-22 * dt)
    f.lookX += (Math.max(-1, Math.min(1, rest.lookX + gx + m.look * 0.5)) - f.lookX) * eye
    f.lookY += (Math.max(-1, Math.min(1, rest.lookY + gy)) - f.lookY) * eye
    const talking = m.talk * (0.2 + 0.62 * Math.abs(Math.sin(t * 10.5) * Math.sin(t * 3.7 + 1))), chew = Math.sin(t * 2.1) * 0.03
    const shown = { ...f, lidL: Math.max(f.lidL, b), lidR: Math.max(f.lidR, b), open: Math.max(0, lerp(f.open + chew * f.open, talking + 0.08, m.talk)), browL: f.browL + b * -0.25, browR: f.browR + b * -0.25 }
    packFace(shown, PACK)
    looks.eyes.uniforms.uFace.value.forEach((v, i) => v.set(PACK[i * 4], PACK[i * 4 + 1], PACK[i * 4 + 2], PACK[i * 4 + 3]))

    // Arms: 0 is his right (left on screen), 1 his left. Each swaps from resting to raised halfway up.
    for (let i = 0; i < 2; i++) {
      const goal = Math.max(i ? 0 : m.wave, m.both, up > 0 ? 1 : 0), a = arms.current[i]
      c.lift[i] += Math.sign(goal - c.lift[i]) * Math.min(Math.abs(goal - c.lift[i]), dt * 3.4)
      const l = inOut(c.lift[i]), high = l > 0.5, swing = Math.sin(t * 8.5 + i * (m.both ? 0 : 1.4)) * l
      if (a.up) { const lo = (1 - l) * 2; a.up.visible = high; a.up.rotation.set(0.6 * lo + swing * 0.13, 0, 0.85 * lo + 0.03 + Math.cos(t * 8.5) * 0.11 * l) }
      if (a.down) { const hi = l * 2, idle = Math.sin(t * 2.1 + i * 0.8) * 0.045; a.down.visible = !high; a.down.rotation.set(-0.85 * hi + idle, 0, 0.45 * hi + idle * 0.4) }
    }
    const w = Math.max(c.lift[0], up)
    c.wag += dt * (3 + 6 * w)
    tailRef.current.rotation.set(0, Math.sin(c.wag) * (0.1 + 0.09 * w), Math.sin(c.wag * 0.5) * 0.035)

    if (capeRef.current) capeRef.current.rotation.set(0.04 + Math.sin(t * 1.7) * 0.03 + up * 0.22, 0, Math.sin(t * 1.1) * 0.025)
    if (maskRef.current) {
      c.mask += Math.sign(m.mask - c.mask) * Math.min(Math.abs(m.mask - c.mask), dt * 1.9)
      const u = inOut(1 - c.mask)
      maskRef.current.position.set(0, MASK[1] + 37.5 * u, MASK[2] + 7 * u + 15 * Math.sin(Math.PI * u))
      maskRef.current.rotation.x = -0.5 * u
      maskRef.current.scale.setScalar(1 - 0.12 * u)
      if (glowRef.current) { glowRef.current.visible = u < 0.25; looks.lit.color.setRGB(0.34, 1, 0.42).multiplyScalar((1 - u * 4) * (0.92 + Math.sin(t * 5) * 0.12)) }
    }
  })

  const mat = clayMaterial()
  return (
    <group {...group}>
      <group ref={all}>
        <mesh geometry={body} material={mat} castShadow receiveShadow />
        <mesh geometry={card} material={looks.print} receiveShadow />
        <group ref={headRef} position={NECK}>
          <group position={back(NECK)}>
            <mesh geometry={head} material={mat} castShadow receiveShadow />
            <mesh geometry={face} material={looks.eyes.material} receiveShadow />
            {badge && <mesh geometry={badge} material={looks.print} />}
            {mask && <group ref={maskRef} position={MASK}><group position={back(MASK)}><mesh geometry={mask} material={mat} castShadow receiveShadow /><mesh ref={glowRef} geometry={glow} material={looks.lit} /></group></group>}
          </group>
        </group>
        {[0, 1].map(i => (
          <group key={i}>
            <group scale-x={i ? -1 : 1}><group ref={el => { arms.current[i].up = el }} position={RAISED} visible={false}><mesh geometry={raised} material={mat} position={back(RAISED)} castShadow receiveShadow /></group></group>
            <group scale-x={i ? 1 : -1}><group ref={el => { arms.current[i].down = el }} position={RESTING}><mesh geometry={resting} material={mat} position={back(RESTING)} castShadow receiveShadow /></group></group>
          </group>
        ))}
        <group ref={tailRef} position={TAIL}><mesh geometry={tail} material={mat} position={back(TAIL)} castShadow receiveShadow /></group>
        {cape && <group ref={capeRef} position={CAPE}><mesh geometry={cape} material={mat} position={back(CAPE)} castShadow receiveShadow /></group>}
      </group>
    </group>
  )
}

const REST = restingFace(), LAUGH = FEELS.laugh as Partial<Face>, PACK: number[] = []
const KEYS = (Object.keys(REST) as (keyof Face)[]).filter(k => k !== 'lookX' && k !== 'lookY')
