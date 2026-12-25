/** Photographs Dormo's drawn face for Blender, from the same code the page draws it with, and prints his cap badge and name card.
 *  node scripts/landing-3d/face.mjs <folder for the faces>  -> <folder>/<expression>.png and public/landing/3d/marks.webp */
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
import { DOOM_FACE, DORMO_FACE, FACE_GLSL, packFace, restingFace } from '../../components/landing/world/face-shader.ts'

const OUT = path.join(import.meta.dirname, '../../public/landing/3d'), W = 768, H = 474, INK = '#17332E'
const faces = process.argv[2]

/** Every expression the still pictures use: what differs from a resting face. */
const FACES = {
  open: {}, shut: { lidL: 1, lidR: 1, open: 0.12 }, happy: { lidL: 1, lidR: 1, joy: 1, open: 1.08, blush: 1.15, browL: 0.5, browR: 0.5 }, wink: { lidR: 1, joy: 1, smirk: 0.5, browL: 0.6 },
  think: { lookX: 0.75, lookY: 0.75, open: 0, wide: 0.55, smile: 0.5, browL: 0.8, browR: 0.1 }, unsure: { lookX: -0.5, open: 0.1, wide: 0.7, smile: 0.35, browTilt: -0.35 }, half: { lidL: 0.55, lidR: 0.55, open: 0.5 },
  soft: { squint: 0.7, open: 0.32, lookY: -0.2 }, wow: { pupil: 0.8, open: 1.2, wide: 0.72, browL: 1, browR: 1 }, left: { lookX: -1, open: 0.55 },
}
const DOOMS = { doom: { cross: 1, squint: 0.35, smirk: 0.8, open: 0.62, browTilt: 1, blush: 0.75, wide: 1.05 }, 'doom-laugh': { cross: 0.9, squint: 0.8, open: 1.15, browTilt: 0.9, blush: 0.75, wide: 1.1 }, 'doom-soft': { cross: 0.25, browTilt: 0.2, open: 0.7, blush: 1.1, lookX: -0.7 }, 'doom-shut': { lidL: 1, lidR: 1, joy: 1, browTilt: 0.5, open: 1, blush: 1 } }

/** The cap badge: a slab D whose back is a dinosaur's spikes. */
export const BADGE = 'M0 0H52C60 0 66 2 71 5L88 -10L85 11L118 2L98 22L140 32L98 42L118 63L85 54L88 76L70 61C65 64 59 65 52 65H0V50H9V15H0ZM30 15V50H46C54 50 58 43 58 32.500C58 22 54 15 46 15Z'
const badge = `<g transform="translate(${W / 2 - 196} ${H / 2 - 92}) scale(2.8)"><path d="${BADGE}" fill="#0E4A2B" fill-rule="evenodd"/></g>`
const card = `<rect width="410" height="${H}" fill="#fff"/><rect width="410" height="78" fill="#2C7A4E"/><circle cx="205" cy="232" r="112" fill="#CFEFE2"/><ellipse cx="205" cy="256" rx="86" ry="70" fill="#62B6A4"/><path d="M118 226a87 87 0 0 1 174 0q-87 -34 -174 0z" fill="#FBF1DE" stroke="#D9C6A3" stroke-width="6"/><circle cx="176" cy="254" r="12" fill="${INK}"/><circle cx="234" cy="254" r="12" fill="${INK}"/><path d="M184 278q21 26 42 0z" fill="#D9535B"/><rect x="90" y="372" width="230" height="22" rx="11" fill="#26433A"/><rect x="130" y="414" width="150" height="16" rx="8" fill="#B9CCC2"/>`

mkdirSync(OUT, { recursive: true })
const at = (i, s) => `<svg x="${i * W}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`
const o = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H}">${at(0, badge)}${at(1, card)}</svg>`), { density: 72 }).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(path.join(OUT, 'marks.webp'))
console.log('marks', o.width, o.height, Math.round(o.size / 1024) + 'KB')

if (faces) {
  mkdirSync(faces, { recursive: true })
  const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  const jobs = [[FACES, DORMO_FACE], [DOOMS, DOOM_FACE]].flatMap(([set, look]) => Object.entries(set).map(([name, f]) => ({ name, face: packFace({ ...restingFace(), ...f }), iris: look.iris.flatMap(lin), kind: [look.brow, look.fangs] })))
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage()
    const shots = await page.evaluate((glsl, jobs) => {
      const c = Object.assign(document.createElement('canvas'), { width: 2720, height: 1680 }), gl = c.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true }), prog = gl.createProgram()
      const add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s) }
      add(gl.VERTEX_SHADER, 'out vec2 uvs; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uvs = q; gl_Position = vec4(q * 2. - 1., 0., 1.); }')
      add(gl.FRAGMENT_SHADER, `in vec2 uvs; out vec4 o; ${glsl} void main(){ vec4 c = drawFace(vec2(-34. + 68. * uvs.x, 42. + 42. * uvs.y)); o = vec4(mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)), c.a); }`)
      gl.linkProgram(prog); gl.useProgram(prog); const u = n => gl.getUniformLocation(prog, n)
      return jobs.map(j => { gl.uniform4fv(u('uFace'), j.face); gl.uniform3fv(u('uIris'), j.iris); gl.uniform2fv(u('uKind'), j.kind); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return [j.name, c.toDataURL('image/png')] })
    }, FACE_GLSL, jobs)
    for (const [name, url] of shots) await sharp(Buffer.from(url.split(',')[1], 'base64')).toFile(path.join(faces, name + '.png'))
    console.log(shots.length, 'expressions')
  } finally { await browser.close() }
}
