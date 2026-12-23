/**
 * Smash Your Sched: the whole game, minus the drawing.
 *
 * This file exists twice, byte for byte: lib/doomosaur/sim.ts (the server replays shots to
 * compute scores) and mobile/src/event/sim.ts (the phone plays them). tests/doomosaur.mjs
 * fails if they drift. It must stay deterministic across JS engines, so only + - * / and
 * Math.sqrt touch the physics: no sin, cos, random or clocks.
 *
 * Units: 480 wide, y grows downward, ground at y = 0 (so everything stands at negative y).
 */
export const RULES = 1
export const WORLD = { w: 480, sling: { x: 78, y: -92 }, r: 22, maxPull: 1080, shots: 3 }
const G = 900, DT = 1 / 60, ITER = 10, MAX_TICKS = 420

export type Kind = 'class' | 'plank' | 'bell'
export type Block = { kind: Kind; x: number; y: number; w: number; h: number; label: string; color: number; points: number }
export type Shot = { vx: number; vy: number; slam: number }
export type Hit = { id: number; type: 'hit' | 'crack' | 'break'; x: number; y: number; power: number }
export type ClassLike = { code: string; subject: string; days: string[]; start: string; end: string; color: number }

type Body = {
  x: number; y: number; c: number; s: number; vx: number; vy: number; w: number
  hx: number; hy: number; im: number; ii: number; mu: number; hp: number; full: number; alive: boolean
}
type Contact = { a: number; b: number; f: number; px: number; py: number; nx: number; ny: number; d: number; pn: number; pt: number; mn: number; mt: number; bias: number }
export type Game = { level: Block[]; bodies: Body[]; ball: Body | null; contacts: Map<number, Contact>; tick: number; calm: number; slam: number; shotsUsed: number; flying: boolean; hits: Hit[] }

// ─── Levels ──────────────────────────────────────────────────────────────────

const COLS = [236, 326, 416], CW = 72
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0) }

type Piece = { label: string; color: number; mins: number }
function build(pieces: Piece[], heights: number[]): Block[] {
  const out: Block[] = []
  const rows = Math.max(...heights)
  let i = 0
  const top = [0, 0, 0]
  for (let r = 0; r < rows; r++) {
    // Every floor is level, so its planks always have something flat to rest on.
    const cols = [0, 1, 2].filter(k => heights[k] > r)
    const row = cols.map(() => pieces[i++])
    const tall = Math.max(...row.map(p => 34 + Math.round(Math.min(240, Math.max(30, p.mins)) / 6)))
    cols.forEach((k, j) => {
      const p = row[j]
      out.push({ kind: 'class', x: COLS[k], y: top[k] - tall / 2, w: CW, h: tall, label: p.label, color: p.color, points: 100 * Math.max(1, Math.round(p.mins / 30)) })
      top[k] -= tall
    })
    for (let j = 0; j + 1 < cols.length; j++) {
      const a = cols[j], b = cols[j + 1]
      if (b - a !== 1) continue
      // Planks meet halfway over each tower; the outer ends sit flush.
      const left = COLS[a] - (j === 0 ? CW / 2 : 0) + (j === 0 ? 0 : 1), right = COLS[b] + (j + 2 === cols.length ? CW / 2 : -1)
      out.push({ kind: 'plank', x: (left + right) / 2, y: top[a] - 6, w: right - left, h: 12, label: '', color: 0, points: 20 })
    }
    const joined = new Set<number>()
    for (let j = 0; j + 1 < cols.length; j++) if (cols[j + 1] - cols[j] === 1) { joined.add(cols[j]); joined.add(cols[j + 1]) }
    joined.forEach(k => { top[k] -= 12 })
  }
  const peak = top.indexOf(Math.min(...top))
  out.push({ kind: 'bell', x: COLS[peak], y: top[peak] - 17, w: 34, h: 34, label: '', color: 0, points: 500 })
  return out
}
const SHAPES: Record<number, number[]> = { 4: [1, 1, 2], 5: [1, 2, 2], 6: [1, 2, 3], 7: [2, 2, 3], 8: [2, 3, 3], 9: [3, 3, 3] }

/** The student's own week. Every class gets a tower; a light week is filled with its repeat meetings. */
export function scheduleLevel(classes: ClassLike[]): Block[] {
  const all: Piece[] = []
  const deepest = Math.max(0, ...classes.map(c => c.days.length))
  for (let n = 0; n < Math.max(1, deepest); n++)
    for (const c of classes) if (n < Math.max(1, c.days.length)) all.push({ label: (c.code || c.subject).trim() || 'Class', color: c.color, mins: Math.max(30, minutes(c.end) - minutes(c.start)) })
  const unique = Math.min(9, classes.length)
  let pieces = all.slice(0, Math.max(unique, Math.min(6, all.length)))
  while (pieces.length < 4) pieces = pieces.concat(pieces.length ? pieces.slice(0, 4 - pieces.length) : [{ label: 'FREE DAY', color: 2, mins: 60 }])
  // Longest at the bottom: labs hold the fortress up.
  pieces = pieces.map((p, i) => ({ p, i })).sort((a, b) => b.p.mins - a.p.mins || a.i - b.i).map(x => x.p)
  return build(pieces, SHAPES[pieces.length])
}

const DREADED = ['7 AM PE', 'THESIS', 'GROUP WORK', 'FINALS', 'POP QUIZ', '3 HR LAB', 'DEFENSE', 'REPORTING', '8 AM LEC', 'MIDTERMS', 'NSTP', 'RESEARCH']
/** Same fortress for everyone on the same Manila day, so scores can be compared. */
export function siegeLevel(day: string): Block[] {
  let seed = 2166136261
  for (let i = 0; i < day.length; i++) seed = Math.imul(seed ^ day.charCodeAt(i), 16777619)
  const next = (n: number) => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((seed ^ (seed >>> 13)) >>> 0) % n }
  const names = [...DREADED]
  const count = 6 + next(4)
  const pieces: Piece[] = []
  for (let i = 0; i < count; i++) pieces.push({ label: names.splice(next(names.length), 1)[0], color: 1 + next(5), mins: 60 + 30 * next(5) })
  pieces.sort((a, b) => b.mins - a.mins || (a.label < b.label ? -1 : 1))
  const h = [...SHAPES[count]]
  if (next(2)) { const t = h[0]; h[0] = h[1]; h[1] = t }
  return build(pieces, h)
}

// ─── Physics (sequential impulses, after Box2D Lite) ─────────────────────────

const HP: Record<Kind, number> = { class: 100, plank: 45, bell: 30 }
const DENSITY: Record<Kind, number> = { class: 1, plank: 0.7, bell: 0.8 }

function box(x: number, y: number, w: number, h: number, m: number, hp: number): Body {
  return { x, y, c: 1, s: 0, vx: 0, vy: 0, w: 0, hx: w / 2, hy: h / 2, im: m ? 1 / m : 0, ii: m ? 12 / (m * (w * w + h * h)) : 0, mu: 0.6, hp, full: hp, alive: true }
}
export function newGame(level: Block[]): Game {
  const bodies = level.map(b => box(b.x, b.y, b.w, b.h, b.w * b.h / 1000 * DENSITY[b.kind], HP[b.kind]))
  return { level, bodies, ball: null, contacts: new Map(), tick: 0, calm: 0, slam: -1, shotsUsed: 0, flying: false, hits: [] }
}

const GROUND = box(240, 200, 4000, 400, 0, 1)
const BALL = 98, FLOOR = 99
const get = (g: Game, i: number) => i === FLOOR ? GROUND : i === BALL ? g.ball! : g.bodies[i]

function touch(g: Game, next: Map<number, Contact>, a: number, b: number, f: number, px: number, py: number, nx: number, ny: number, d: number) {
  const key = (a * 100 + b) * 16 + f
  const old = g.contacts.get(key)
  next.set(key, { a, b, f, px, py, nx, ny, d, pn: old ? old.pn : 0, pt: old ? old.pt : 0, mn: 0, mt: 0, bias: 0 })
}

function ballBox(g: Game, next: Map<number, Contact>, i: number) {
  const p = g.ball!, b = get(g, i)
  const dx = p.x - b.x, dy = p.y - b.y
  const lx = dx * b.c + dy * b.s, ly = -dx * b.s + dy * b.c
  let qx = lx < -b.hx ? -b.hx : lx > b.hx ? b.hx : lx, qy = ly < -b.hy ? -b.hy : ly > b.hy ? b.hy : ly
  let nx = lx - qx, ny = ly - qy, dist = Math.sqrt(nx * nx + ny * ny)
  if (dist > WORLD.r) return
  if (dist < 1e-6) { // centre is inside: push out along the shallow side
    const ex = b.hx - Math.abs(lx), ey = b.hy - Math.abs(ly)
    if (ex < ey) { nx = lx < 0 ? -1 : 1; ny = 0; qx = nx * b.hx; dist = -ex } else { nx = 0; ny = ly < 0 ? -1 : 1; qy = ny * b.hy; dist = -ey }
  } else { nx /= dist; ny /= dist }
  touch(g, next, i, BALL, 0, b.x + qx * b.c - qy * b.s, b.y + qx * b.s + qy * b.c, nx * b.c - ny * b.s, nx * b.s + ny * b.c, dist - WORLD.r)
}

function boxBox(g: Game, next: Map<number, Contact>, ia: number, ib: number) {
  const A = get(g, ia), B = get(g, ib)
  const dx = B.x - A.x, dy = B.y - A.y
  const c = A.c * B.c + A.s * B.s, s = A.c * B.s - A.s * B.c // B relative to A
  const ac = Math.abs(c), as = Math.abs(s)
  const ax = dx * A.c + dy * A.s, ay = -dx * A.s + dy * A.c
  const bx = dx * B.c + dy * B.s, by = -dx * B.s + dy * B.c
  const s0 = Math.abs(ax) - A.hx - (B.hx * ac + B.hy * as), s1 = Math.abs(ay) - A.hy - (B.hx * as + B.hy * ac)
  if (s0 > 0 || s1 > 0) return
  const s2 = Math.abs(bx) - B.hx - (A.hx * ac + A.hy * as), s3 = Math.abs(by) - B.hy - (A.hx * as + A.hy * ac)
  if (s2 > 0 || s3 > 0) return
  let face = 0, best = s0
  if (s1 > 0.95 * best + 0.01 * A.hy) { face = 1; best = s1 }
  if (s2 > 0.95 * best + 0.01 * B.hx) { face = 2; best = s2 }
  if (s3 > 0.95 * best + 0.01 * B.hy) { face = 3; best = s3 }
  const R = face < 2 ? A : B, I = face < 2 ? B : A
  const flip = face < 2 ? 1 : -1
  const ex = dx * flip, ey = dy * flip // from R to I
  // reference normal, pointing at I
  let nx = face % 2 ? -R.s : R.c, ny = face % 2 ? R.c : R.s
  if (nx * ex + ny * ey < 0) { nx = -nx; ny = -ny }
  const rn = face % 2 ? R.hy : R.hx, rt = face % 2 ? R.hx : R.hy
  const tx = -ny, ty = nx
  // incident edge on I: the face most opposed to the normal
  const lx = nx * I.c + ny * I.s, ly = -nx * I.s + ny * I.c
  let p0x, p0y, p1x, p1y
  if (Math.abs(lx) > Math.abs(ly)) { const q = lx > 0 ? -I.hx : I.hx; p0x = q; p0y = -I.hy; p1x = q; p1y = I.hy }
  else { const q = ly > 0 ? -I.hy : I.hy; p0x = -I.hx; p0y = q; p1x = I.hx; p1y = q }
  const wx = (x: number, y: number) => I.x + x * I.c - y * I.s - R.x, wy = (x: number, y: number) => I.y + x * I.s + y * I.c - R.y
  let ux = wx(p0x, p0y), uy = wy(p0x, p0y), vx = wx(p1x, p1y), vy = wy(p1x, p1y)
  for (const side of [1, -1]) {
    const d0 = side * (ux * tx + uy * ty) - rt, d1 = side * (vx * tx + vy * ty) - rt
    if (d0 > 0 && d1 > 0) return
    if (d0 * d1 < 0) {
      const t = d0 / (d0 - d1), mx = ux + (vx - ux) * t, my = uy + (vy - uy) * t
      if (d0 > 0) { ux = mx; uy = my } else { vx = mx; vy = my }
    }
  }
  for (let k = 0; k < 2; k++) {
    const x = k ? vx : ux, y = k ? vy : uy
    const d = x * nx + y * ny - rn
    if (d <= 0) touch(g, next, ia, ib, face * 2 + k, x + R.x - nx * d, y + R.y - ny * d, nx * flip, ny * flip, d)
  }
}

function push(b: Body, rx: number, ry: number, jx: number, jy: number) {
  b.vx += b.im * jx; b.vy += b.im * jy; b.w += b.ii * (rx * jy - ry * jx)
}

/** Pull back and let go. Values are whole numbers so a replay can never round differently. */
export function fire(g: Game, shot: Shot) {
  if (g.flying || g.shotsUsed >= WORLD.shots) return false
  g.ball = { ...box(WORLD.sling.x, WORLD.sling.y, WORLD.r * 2, WORLD.r * 2, 12, 1), vx: shot.vx, vy: shot.vy, mu: 0.45 }
  g.flying = true; g.tick = 0; g.calm = 0; g.slam = shot.slam; g.shotsUsed += 1
  return true
}

/** One 1/60 s step. Read g.hits afterwards for sparks, sound and shake. */
export function step(g: Game) {
  g.hits = []
  if (!g.flying) return
  const ball = g.ball
  g.tick += 1
  if (ball && g.tick === g.slam) { ball.vx = ball.vx * 0.25; ball.vy = 1150 }

  const live: number[] = []
  for (let i = 0; i < g.bodies.length; i++) if (g.bodies[i].alive) { live.push(i); g.bodies[i].vy += G * DT }
  if (ball) ball.vy += G * DT

  const next = new Map<number, Contact>()
  for (let i = 0; i < live.length; i++) {
    const a = g.bodies[live[i]], ra = a.hx + a.hy
    for (let j = i + 1; j < live.length; j++) {
      const b = g.bodies[live[j]], r = ra + b.hx + b.hy
      if (Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r) boxBox(g, next, live[i], live[j])
    }
    if (a.y + ra > 0) boxBox(g, next, live[i], FLOOR)
    if (ball) ballBox(g, next, live[i])
  }
  if (ball) ballBox(g, next, FLOOR)
  g.contacts = next

  const list = [...next.values()]
  for (const k of list) {
    const A = get(g, k.a), B = get(g, k.b)
    const ax = k.px - A.x, ay = k.py - A.y, bx = k.px - B.x, by = k.py - B.y
    const an = ax * k.ny - ay * k.nx, bn = bx * k.ny - by * k.nx
    const at = ax * k.nx + ay * k.ny, bt = bx * k.nx + by * k.ny // tangent is (-ny, nx)
    k.mn = 1 / (A.im + B.im + an * an * A.ii + bn * bn * B.ii)
    k.mt = 1 / (A.im + B.im + at * at * A.ii + bt * bt * B.ii)
    k.bias = -0.2 / DT * Math.min(0, k.d + 0.4)
    const jx = k.nx * k.pn - k.ny * k.pt, jy = k.ny * k.pn + k.nx * k.pt
    push(A, ax, ay, -jx, -jy); push(B, bx, by, jx, jy)
  }
  for (let it = 0; it < ITER; it++) for (const k of list) {
    const A = get(g, k.a), B = get(g, k.b)
    const ax = k.px - A.x, ay = k.py - A.y, bx = k.px - B.x, by = k.py - B.y
    let vx = B.vx - B.w * by - A.vx + A.w * ay, vy = B.vy + B.w * bx - A.vy - A.w * ax
    const p0 = k.pn
    k.pn = Math.max(0, p0 + k.mn * (k.bias - (vx * k.nx + vy * k.ny)))
    let j = k.pn - p0
    push(A, ax, ay, -k.nx * j, -k.ny * j); push(B, bx, by, k.nx * j, k.ny * j)
    vx = B.vx - B.w * by - A.vx + A.w * ay; vy = B.vy + B.w * bx - A.vy - A.w * ax
    const max = Math.sqrt(A.mu * B.mu) * k.pn, t0 = k.pt
    k.pt = Math.max(-max, Math.min(max, t0 - k.mt * (vy * k.nx - vx * k.ny)))
    j = k.pt - t0
    push(A, ax, ay, k.ny * j, -k.nx * j); push(B, bx, by, -k.ny * j, k.nx * j)
  }

  // Damage: only blows well above what a resting stack carries.
  for (const k of list) for (const id of [k.a, k.b]) {
    if (id >= BALL) continue
    const b = g.bodies[id], byBall = k.b === BALL
    const over = k.pn - (byBall ? 200 : 450)
    if (!b.alive || over <= 0) continue
    const was = b.hp
    b.hp -= over * (byBall ? 0.25 : 0.3)
    const type = b.hp <= 0 ? 'break' : was > b.full * 0.6 && b.hp <= b.full * 0.6 ? 'crack' : 'hit'
    g.hits.push({ id, type, x: k.px, y: k.py, power: over })
    if (b.hp <= 0) b.alive = false
  }

  let fastest = 0
  const move = (b: Body) => {
    b.x += b.vx * DT; b.y += b.vy * DT
    const a = b.w * DT, c = b.c - b.s * a, s = b.s + b.c * a, n = Math.sqrt(c * c + s * s)
    b.c = c / n; b.s = s / n
    fastest = Math.max(fastest, Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.w) * 20)
  }
  for (const i of live) {
    const b = g.bodies[i]
    if (!b.alive) continue
    move(b)
    // Knocked clean off the field counts.
    if (b.x > 560 || b.x < -60) { b.alive = false; g.hits.push({ id: i, type: 'break', x: b.x, y: b.y, power: 0 }) }
  }
  if (ball) {
    move(ball)
    if (ball.y > -WORLD.r - 2) { ball.vx *= 0.97; ball.w *= 0.95 }
    if (ball.x > 560 || ball.x < -60) g.ball = null
  }
  g.calm = fastest < 14 ? g.calm + 1 : 0
  if (g.calm >= 24 || g.tick >= MAX_TICKS) {
    g.flying = false; g.ball = null; g.contacts = new Map()
    for (const b of g.bodies) { b.vx = 0; b.vy = 0; b.w = 0 }
  }
}

// ─── Score ───────────────────────────────────────────────────────────────────

export function score(g: Game) {
  let points = 0, smashed = 0, classes = 0
  g.level.forEach((b, i) => {
    const down = !g.bodies[i].alive
    if (down) points += b.points
    if (b.kind === 'class') { classes += 1; if (down) smashed += 1 }
  })
  const cleared = smashed === classes
  if (cleared) points += 1000 * (WORLD.shots - g.shotsUsed)
  const percent = Math.round(smashed / classes * 100)
  return { points, smashed, classes, percent, cleared, masks: cleared ? 3 : percent >= 60 ? 2 : percent >= 25 ? 1 : 0 }
}

/** Anything a phone sends is checked here before it is allowed near the physics. */
export function validShots(raw: unknown): raw is Shot[] {
  return Array.isArray(raw) && raw.length >= 1 && raw.length <= WORLD.shots && raw.every(s => {
    if (!s || typeof s !== 'object') return false
    const { vx, vy, slam } = s as Shot
    return Number.isInteger(vx) && Number.isInteger(vy) && Number.isInteger(slam)
      && vx * vx + vy * vy <= (WORLD.maxPull + 2) * (WORLD.maxPull + 2) && slam >= -1 && slam <= MAX_TICKS
  })
}
export function replay(level: Block[], shots: Shot[]) {
  const g = newGame(level)
  for (const s of shots) {
    if (score(g).cleared || !fire(g, s)) break
    while (g.flying) step(g)
  }
  return score(g)
}
