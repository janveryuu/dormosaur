import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/**
 * Reads the soft clay models written by scripts/landing-3d (format DSM1, see soft.py) and gives them their look:
 * colour, gloss and baked corner shading per point, and a soft rim of light.
 */

/** `prints` are thin patches with picture coordinates: a face, a cap badge, a name card. */
export type Model = { parts: THREE.BufferGeometry[]; prints: THREE.BufferGeometry[] }

const linear = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })

function decode(buf: ArrayBuffer): Model {
  const v = new DataView(buf), bytes = new Uint8Array(buf), signed = new Int8Array(buf)
  const parts = v.getUint16(4, true), prints = v.getUint16(6, true), scale = v.getFloat32(8, true)
  let at = 12
  const out: THREE.BufferGeometry[] = []
  for (let m = 0; m < parts + prints; m++) {
    const n = v.getUint32(at, true), corners = v.getUint32(at + 4, true) * 3
    at += 8
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3)
    for (let a = 0; a < 3; a++) for (let i = 0, sum = 0; i < n; i++, at += 2) { sum = ((sum + v.getInt16(at, true)) << 16) >> 16; pos[i * 3 + a] = sum * scale }
    for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) nor[i * 3 + a] = signed[at++]
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true))
    if (m < parts) {
      const col = new Uint16Array(n * 4)
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) col[i * 4 + k] = linear[bytes[at + n * k + i]] * 65535
        col[i * 4 + 3] = bytes[at + n * 3 + i] * 257
      }
      at += n * 4
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4, true))
    } else {
      const uv = new Float32Array(n * 2)
      for (let i = 0; i < n; i++) { uv[i * 2] = v.getUint16(at + i * 2, true) / 65535; uv[i * 2 + 1] = 1 - v.getUint16(at + (n + i) * 2, true) / 65535 }
      at += n * 4
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    }
    const idx = n > 65535 ? new Uint32Array(corners) : new Uint16Array(corners)
    for (let i = 0, sum = 0; i < corners; i++) { sum += bytes[at + i] | (bytes[at + corners + i] << 8) | (bytes[at + corners * 2 + i] << 16) | (bytes[at + corners * 3 + i] << 24); idx[i] = sum }
    at += corners * 4
    geo.setIndex(new THREE.BufferAttribute(idx, 1))
    geo.computeBoundingSphere()
    out.push(geo)
  }
  return { parts: out.slice(0, parts), prints: out.slice(parts) }
}

const models = new Map<string, Promise<Model>>()

/** One download and one decode per model, however many scenes use it. */
export function loadModel(name: string): Promise<Model> {
  const had = models.get(name)
  if (had) return had
  const made = fetch(`/landing/3d/${name}.bin`).then(r => {
    if (!r.ok || !r.body) throw new Error(`3D model ${name} did not load`)
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }).then(decode)
  models.set(name, made)
  made.catch(() => models.delete(name))
  return made
}

/** A box with soft edges, standing on z = 0. */
export function blockGeometry(w: number, h: number, d: number, color: string, gloss = 0.32) {
  const geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(3.4, d * 0.46, h * 0.46)).translate(0, 0, d / 2)
  const c = new THREE.Color(color), n = geo.attributes.position.count, col = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) { c.toArray(col, i * 4); col[i * 4 + 3] = gloss }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4))
  return geo
}

// Surfaces turned away from a light get nothing from it, and a lamp that is off gives nothing. The library works both
// out in full anyway, for every pixel. Skipping them looks the same and leaves the graphics card more time.
const FACING = 'dot( geometryNormal, directLight.direction ) > 0.0'
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin
  .replaceAll('directLight.visible && receiveShadow', `directLight.visible && receiveShadow && ${FACING}`)
  .replaceAll('RE_Direct( directLight,', `if ( directLight.color.r > 0.0 && ${FACING} ) RE_Direct( directLight,`)

const RIM = `
  float rim = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  totalEmissiveRadiance += diffuseColor.rgb * (rim * rim * rim * 0.22 + uGlow);`

/** Soft clay. The fourth colour value says how glossy each point is. */
export function clay({ glow = 0 }: { glow?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })
  const uGlow = { value: glow }
  m.userData.glow = uGlow
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = uGlow
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.24, vColor.a);')
      .replace('#include <emissivemap_fragment>', RIM)
  }
  m.customProgramCacheKey = () => 'dormo-clay'
  return m
}

/** Lit from inside: lamp bulbs, the shared hour. */
export const setGlow = (m: THREE.Material, v: number) => { (m.userData.glow as { value: number }).value = v }
