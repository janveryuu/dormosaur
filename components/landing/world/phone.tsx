'use client'

import { use, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { follow } from './math'
import { loadTexture, panel, rounded, useTick } from './stage'

const W = 76, H = 163, D = 7.6, R = 12, RIM = 2.4

const BLANK = new THREE.DataTexture(new Uint8Array([242, 250, 245, 255]), 1, 1)
BLANK.colorSpace = THREE.SRGBColorSpace
BLANK.needsUpdate = true

function screenMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { a: { value: BLANK as THREE.Texture }, b: { value: BLANK as THREE.Texture }, mixed: { value: 1 }, scan: { value: -1 }, sheen: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D a, b; uniform float mixed, scan, sheen; varying vec2 vUv;
      void main() {
        float k = smoothstep(0.0, 1.0, mixed);
        vec2 from = vUv + vec2(k * 0.22, 0.0), to = vUv - vec2(1.0 - k, 0.0);
        vec3 c = to.x < 0.0 ? texture2D(a, from).rgb * (1.0 - 0.35 * k) : texture2D(b, to).rgb;
        float d = vUv.y - (1.0 - scan);
        c += vec3(0.10, 0.75, 0.36) * step(0.0, scan) * (exp(-abs(d) * 95.0) * 0.9 + step(0.0, d) * exp(-d * 9.0) * 0.22);
        c += smoothstep(0.10, 0.0, abs(vUv.x + vUv.y * 0.55 - sheen)) * 0.10;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

/** What the phone shows. `scan` runs 0 to 1 down the screen, or -1 for off. `cut` swaps without the slide. */
export type Screen = { index: number; scan: number; cut?: boolean }

/** A real phone. Its screens are captures of the Dormosaur app with a made-up student. */
export function Phone({ screens, state, ...group }: { screens: string[]; state: React.RefObject<Screen> } & React.ComponentProps<'group'>) {
  const maps = use(useMemo(() => Promise.all(screens.map(s => loadTexture(s))), [screens]))
  const badge = use(useMemo(() => loadTexture('/android-chrome-192x192.png'), []))
  const shown = useRef(-1)
  const parts = useMemo(() => {
    const body = new THREE.ExtrudeGeometry(rounded(W - 1.6, H - 1.6, R - 0.8), { depth: D - 1.6, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -(D - 1.6) / 2)
    return {
      body, glass: panel(W - 1.2, H - 1.2, R - 0.6), screen: panel(W - RIM * 2, H - RIM * 2, R - RIM), badge: panel(22, 22, 5),
      frame: new THREE.MeshStandardMaterial({ color: '#1D3A2D', roughness: 0.34, metalness: 0.55 }),
      black: new THREE.MeshStandardMaterial({ color: '#060B08', roughness: 0.25 }),
      lens: new THREE.MeshStandardMaterial({ color: '#0B1410', roughness: 0.15, metalness: 0.4 }),
      display: screenMaterial(),
    }
  }, [])

  useTick((time, dt) => {
    const u = parts.display.uniforms, s = state.current
    if (shown.current !== s.index) {
      u.a.value = shown.current < 0 || s.cut ? maps[s.index] : maps[shown.current]
      u.b.value = maps[s.index]
      u.mixed.value = shown.current < 0 || s.cut ? 1 : 0
      shown.current = s.index
    }
    u.mixed.value = Math.min(1, follow(u.mixed.value, 1.06, 7, dt)) // aims past the end so the slide finishes
    u.scan.value = s.scan
    u.sheen.value = ((time * 0.22) % 2.6) - 0.4
  })

  return (
    <group {...group}>
      <mesh geometry={parts.body} material={parts.frame} castShadow />
      <mesh geometry={parts.glass} material={parts.black} position-z={D / 2 + 0.06} />
      <mesh geometry={parts.screen} material={parts.display} position-z={D / 2 + 0.14} />
      <mesh position={[W / 2 + 0.3, 28, 0]} material={parts.frame}><boxGeometry args={[1, 18, 2.6]} /></mesh>
      <mesh position={[W / 2 + 0.3, 4, 0]} material={parts.frame}><boxGeometry args={[1, 10, 2.6]} /></mesh>
      <group rotation-y={Math.PI} position-z={-D / 2 - 0.1}>
        {[0, 1].map(i => (
          <mesh key={i} position={[-W / 2 + 17, H / 2 - 18 - i * 19, 0.8]} rotation-x={Math.PI / 2} material={parts.lens}><cylinderGeometry args={[7, 7.6, 2.4, 28]} /></mesh>
        ))}
        <mesh geometry={parts.badge}><meshBasicMaterial map={badge} toneMapped={false} /></mesh>
      </group>
    </group>
  )
}
export const PHONE = { W, H, D }
