import type { Painter, Sheet } from './paint'

/** Where the camera looks: a point along the ground, and how close. 1 shows the whole field. */
export type Camera = { x: number; z: number }
export type Sky = {
  /** Shots spent, eased: each one brings the worlds closer and reddens the sky. Below zero they part. */
  near: number
  /** 0 to 1 while they collide. */
  bang: number
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

const GLOBES: { map: Sheet; shade: Sheet; d: number; spin: number; from: number[]; to: number[]; away: number[] }[] = [
  { map: 'doom', shade: 'doomShade', d: 44, spin: 34000, from: [0.38, -1.46], to: [0.46, -1.6], away: [0.34, -1.72] },
  { map: 'ember', shade: 'emberShade', d: 50, spin: 46000, from: [0.17, -1.22], to: [0.31, -1.41], away: [-0.3, -1.4] },
  { map: 'earth', shade: 'earthShade', d: 64, spin: 60000, from: [0.79, -1.17], to: [0.61, -1.36], away: [0.8, -1.2] },
]
const MOTES = [[0.08, 0.1, 5], [0.22, 0.55, 4], [0.33, 0.3, 6], [0.5, 0.8, 4], [0.61, 0.05, 5], [0.74, 0.45, 4], [0.86, 0.7, 6], [0.94, 0.25, 4]]
const FRAME = 240
/** One of the ten frames in a row of the effects sheet, centred. */
export const frame = (p: Painter, row: number, n: number, x: number, y: number, size: number, alpha?: number) =>
  p.image('fx', n * FRAME, row * FRAME, FRAME, FRAME, x - size / 2, y - size / 2, size, size, alpha)

/** Castle Doom under three Earths. `cam` moves far things less than near ones, which is what gives the field depth. */
export function drawSky(p: Painter, w: number, ground: number, t: number, sky: Sky, cam: { pan: number; zoom: number }, still: boolean) {
  const { near: n, bang } = sky
  const layer = (depth: number, draw: () => void) => {
    p.save()
    // Far things grow as the camera nears but never shrink, and slide no further than they have grown, so no edge ever shows.
    const grown = Math.max(0, cam.zoom - 1) * depth, slack = grown * w / 2
    p.move(w / 2 - clamp(cam.pan * depth, -slack, slack), ground); p.scale(1 + grown); p.move(-w / 2, -ground)
    draw()
    p.restore()
  }
  const red = clamp(n / 3, 0, 1), tall = Math.min(1, ground / (w * 1.72 || 1))
  layer(0.1, () => {
    // Wider than the screen, so panning never finds an edge.
    const h = Math.max(w * 2, ground + w * 0.35) * 1.12, wide = Math.max(w * 1.12, h / 2), high = wide * 2, x = (w - wide) / 2, y = ground + w * 0.35 - high
    if (red < 1) p.whole('sky', x, y, wide, high)
    p.whole('skyRed', x, y, wide, high, red)
  })
  layer(0.2, () => {
    const hole = w * 0.62, cx = 0.47 * w, cy = ground - 1.45 * w * tall
    frame(p, 4, Math.floor(t / 90) % 10, cx, cy, hole, clamp(n / 3 - 0.1, 0, 0.85))
    if (bang < 0.06) for (const g of GLOBES) {
      // 0 to 3 is the approach; past that the worlds press together, and below zero they part.
      const u = w / 187, d = g.d * u, pad = 8 * u, k = n < 0 ? -n : n / 3, to = n < 0 ? g.away : g.to
      const x = (g.from[0] + (to[0] - g.from[0]) * k) * w, y = ground + (g.from[1] + (to[1] - g.from[1]) * k) * w * tall
      p.save()
      p.move(x, y); p.scale(1 + Math.max(0, k) * (n < 0 ? -0.15 : 0.12))
      p.save()
      p.clipCircle(0, 0, d / 2)
      p.whole(g.map, -d / 2 - (still ? 0 : (t % g.spin) / g.spin) * d * 2, -d / 2, d * 3, d)
      p.restore()
      p.whole(g.shade, -d / 2 - pad, -d / 2 - pad, d + pad * 2, d + pad * 2)
      p.restore()
    }
    if (bang > 0 && bang < 1) frame(p, 5, Math.min(9, 4 + Math.floor(bang * 6)), cx, cy, w * 1.15)
  })
  layer(0.38, () => {
    // Short, wide screens let the castle sink behind the rampart so its spire always shows.
    const sink = clamp(w * 1.36 + 70 - ground, 0, w * 0.5), top = ground - w * 1.4 + sink + 6 // tucked under the rampart, so a shaking screen shows no gap
    p.whole('castle', 0, top, w, w * 1.4)
    p.whole('castleGlow', 0, top, w, w * 1.4, still ? 0.7 : 0.8 + 0.2 * Math.sin(t / 480))
  })
  if (!still) for (const [x, phase, size] of MOTES) {
    const k = (t / 9000 + phase) % 1
    p.rect(x * w + Math.sin(k * 9 + phase * 6) * 14 - cam.pan * 0.6, ground * (1 - k * 0.75), size, size, '#A9FF5E', k < 0.15 ? k / 0.15 : (1 - k) * 0.9)
  }
  if (!still && bang > 0) p.rect(0, 0, w, ground + 4, '#FFF3D6', Math.max(0, 0.9 - bang * 3))
}

/** The rampart he fights from, repeated as far as the camera can see. */
export function drawGround(p: Painter, w: number, h: number, ground: number, originX: number, unit: number) {
  const high = Math.max(h - ground + 3, 187 * unit), wide = high * 150 / 72
  for (let x = originX % wide - wide; x < w; x += wide) p.whole('ground', x, ground, wide + 0.5, high)
}
