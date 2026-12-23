/**
 * Smash Your Sched: the whole game, minus the drawing.
 *
 * This file exists twice, byte for byte: lib/doomosaur/sim.ts (the server replays shots to
 * compute scores) and mobile/src/event/sim.ts (the phone plays them). tests/doomosaur.mjs
 * fails if they drift. It must stay deterministic across JS engines, so only + - * / and
 * Math.sqrt touch the physics: no sin, cos, random or clocks.
 *
 * Units: 610 wide, y grows downward, ground at y = 0 (so everything stands at negative y).
 */
export const RULES = 3
export const WORLD = { w: 610, sling: { x: 84, y: -92 }, r: 22, maxPull: 1080, shots: 3 }
const EDGE = 730, G = 900, DT = 1 / 60, ITER = 22, MAX_TICKS = 480

/** What a block is made of: 0 glass, 1 wood, 2 stone, 3 iron. */
export type Mat = 0 | 1 | 2 | 3
export type Kind = 'class' | 'beam' | 'pillar' | 'core' | 'bell' | 'wall' | 'gate'
export type Block = { kind: Kind; mat: Mat; x: number; y: number; w: number; h: number; label: string; color: number; points: number
  /** Which champion guards this class. */
  hero: number
  /** An energy shield that swallows the first blow. */
  ward?: boolean
  /** Gates slide from where they stand by (dx, dy) and back, once every `every` steps. */
  slide?: { dx: number; dy: number; every: number; from: number } }
/** Doom's powers. Each one works once a round: tap mid-flight, or it goes off on the first thing he hits. */
export const POWERS = ['blast', 'storm', 'rift', 'incursion'] as const
export type Shot = { vx: number; vy: number; tap: number; power: number }
export type Hit = { id: number; type: 'hit' | 'crack' | 'break' | 'boom' | 'bolt' | 'portal' | 'pull' | 'quake' | 'ward' | 'clang'; x: number; y: number; power: number }
export type ClassLike = { code: string; subject: string; days: string[]; start: string; end: string; color: number }

export type Body = {
  x: number; y: number; c: number; s: number; vx: number; vy: number; w: number
  hx: number; hy: number; im: number; ii: number; mu: number; hp: number; full: number; alive: boolean
  ward: boolean; safe: number
}
type Contact = { a: number; b: number; A: Body; B: Body; ax: number; ay: number; bx: number; by: number; px: number; py: number; nx: number; ny: number; d: number; pn: number; pt: number; mn: number; mt: number; bias: number; mu: number; an: number; bn: number; at: number; bt: number }
type Soon = { at: number; type: 'core' | 'bolt' | 'exit'; x: number; y: number; id: number }
export type Game = { level: Block[]; bodies: Body[]; ball: Body | null; contacts: Map<number, Contact>; tick: number; calm: number; shots: number; shotsUsed: number; flying: boolean; hits: Hit[]
  /** The power loaded in this shot, whether it has gone off, and the ones already spent. */
  power: number; tap: number; used: boolean; spent: number[]
  /** Things about to happen: a bolt landing, a core going up, Doom stepping out of a rift. */
  soon: Soon[]; pull: { x: number; y: number; until: number } | null; diving: boolean
  /** Masonry stands perfectly still until something touches it. */
  awake: boolean
  /** Keeps counting between shots, so gates never stop sliding. */
  time: number }

// ─── Levels ──────────────────────────────────────────────────────────────────

// Bays are 84 apart. In a room the pillars carry the floor above and the class just sits inside;
// in a stack the classes carry it themselves.
const COLS = [360, 444, 528], BAY = 84, CRATE = 66, POST = 12, SLAB = 12, ROOM = 75
/** Every size a block can be, so each has its own drawing. */
export const SIZES = { crate: [66], pillar: [18, 42, 75], beam: [84, 90, 96, 132, 180], wall: [90, 120, 150, 180, 210, 240], ledge: [96, 132, 180, 264], gate: [90, 120] }
export const HEROES = 12
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0) }

function dice(text: string) {
  let seed = 2166136261
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16777619)
  return (n: number) => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((seed ^ (seed >>> 13)) >>> 0) % n }
}

/** What stands in a room: a class of some material, the same behind a shield, a power core, or nothing. */
export type Item = Mat | [Mat] | 'core' | null
/** Lays blocks. Every method takes the ground it builds on and returns the height it reached. */
export function mason() {
  const out: Block[] = []
  const add = (kind: Kind, mat: Mat, x: number, y: number, w: number, h: number, points: number, more?: Partial<Block>) => { out.push({ kind, mat, x, y, w, h, label: '', color: 0, points, hero: 0, ...more }) }
  const m = {
    out, add,
    item(x: number, base: number, it: Item) {
      if (it === null) return base
      if (it === 'core') { add('core', 3, x, base - 22.5, 40, 45, 150); return base - 45 }
      const shut = Array.isArray(it), mat = shut ? it[0] : it
      add('class', mat, x, base - CRATE / 2, CRATE, CRATE, 200 + mat * 100 + (shut ? 100 : 0), shut ? { ward: true } : undefined)
      return base - CRATE
    },
    /** A row of rooms, the first one centred on x. */
    hall(x: number, base: number, inside: Item[], post: Mat, slab: Mat) {
      const n = inside.length, x0 = x - BAY / 2, y = base - ROOM - SLAB / 2
      inside.forEach((it, j) => m.item(x + j * BAY, base, it))
      for (let j = 0; j <= n; j++) add('pillar', post, x0 + j * BAY, base - ROOM / 2, POST, ROOM, 30)
      for (let j = 0; j < n; j++) {
        const l = x0 + j * BAY - (j ? 0 : POST / 2), rr = x0 + (j + 1) * BAY + (j === n - 1 ? POST / 2 : 0)
        add('beam', slab, (l + rr) / 2, y, rr - l, SLAB, 20)
      }
      return base - ROOM - SLAB
    },
    /** Classes shoulder to shoulder with one floor across their heads. */
    row(x: number, base: number, mats: (Mat | [Mat])[], slab: Mat) {
      const n = mats.length, x0 = x - BAY / 2, y = base - CRATE - SLAB / 2
      mats.forEach((it, j) => m.item(x + j * BAY, base, it))
      if (n === 1) add('beam', slab, x, y, 84, SLAB, 20)
      else if (n === 2) add('beam', slab, x0 + BAY, y, 180, SLAB, 20)
      else { add('beam', slab, x0 + 60, y, 132, SLAB, 20); add('beam', slab, x0 + 192, y, 132, SLAB, 20) }
      return base - CRATE - SLAB
    },
    belfry(x: number, base: number, post: Mat) {
      add('pillar', post, x - 27, base - 21, POST, 42, 30); add('pillar', post, x + 27, base - 21, POST, 42, 30)
      add('beam', 1, x, base - 48, 84, SLAB, 20); add('bell', 3, x, base - 17, 34, 34, 500)
      return base - 54
    },
    teeth(x: number, base: number) { for (const side of [-1, 1]) add('pillar', 2, x + side * 27, base - 9, 18, 18, 10); return base - 18 },
    /** Doomsteel. Nothing breaks or moves it. */
    wall(x: number, base: number, h: number) { add('wall', 3, x, base - h / 2, 18, h, 0); return base - h },
    ledge(x: number, top: number, w: number) { add('wall', 3, x, top + 7.5, w, 15, 0); return top },
    gate(x: number, base: number, h: number, slide: NonNullable<Block['slide']>) { add('gate', 3, x, base - h / 2, 18, h, 0, { slide }); return base - h },
  }
  return m
}

type Piece = { label: string; color: number; mins: number }
const crateMat = (mins: number): Mat => mins <= 60 ? 0 : mins <= 100 ? 1 : 2
const worth = (mins: number) => 100 * Math.max(1, Math.round(mins / 30))
const SHAPES: Record<number, number[]> = { 5: [1, 2, 2], 6: [1, 2, 3], 7: [2, 2, 3], 8: [2, 3, 3], 9: [3, 3, 3], 10: [3, 3, 4], 11: [3, 4, 4] }

/** Gives every class its name, colour and champion. The same subject always gets the same one. */
export function name(blocks: Block[], pieces: { label: string; color: number }[]): Block[] {
  const seen: string[] = []
  let i = 0
  for (const b of blocks) if (b.kind === 'class') {
    const p = pieces[i++ % pieces.length]
    if (!seen.includes(p.label)) seen.push(p.label)
    b.label = p.label; b.color = p.color; b.hero = seen.indexOf(p.label) % HEROES
  }
  return blocks
}

function build(pieces: Piece[], next: (n: number) => number): Block[] {
  const m = mason()
  // Power cores hide on the ground floor, and on the second floor of a big week.
  const slots: (Piece | null)[] = [...pieces]
  slots.splice(next(2) ? 1 : 2, 0, null)
  if (pieces.length >= 8) slots.splice(3 + next(3), 0, null)
  const heights = [...SHAPES[slots.length]]
  if (next(2)) { const t = heights[0]; heights[0] = heights[1]; heights[1] = t }
  const top = [0, 0, 0], laid: Piece[] = []
  let i = 0
  for (let r = 0; r < Math.max(...heights); r++) {
    const cols = [0, 1, 2].filter(k => heights[k] > r)
    const post = (r === 0 ? 1 + next(2) : next(2)) as Mat, slab = (r === 0 && post === 2 ? 2 : 1) as Mat
    for (let a = 0; a < cols.length;) {
      let b = a
      while (b + 1 < cols.length && cols[b + 1] === cols[b] + 1) b++
      const run = cols.slice(a, b + 1), here = run.map(() => slots[i++]), base = top[run[0]]
      a = b + 1
      const from = m.out.length
      const mats = here.map(p => p ? crateMat(p.mins) : 'core' as const)
      const room = here.includes(null) || r % 2 === 0 || run.length === 1
      const y = room ? m.hall(COLS[run[0]], base, mats, post, slab) : m.row(COLS[run[0]], base, mats as Mat[], slab)
      const mine = here.filter((p): p is Piece => !!p)
      m.out.slice(from).filter(x => x.kind === 'class').forEach((x, n) => { x.points = worth(mine[n].mins) })
      laid.push(...mine)
      run.forEach(k => { top[k] = y })
    }
  }
  // A bell tower on the highest bay, battlements on the rest.
  const peak = top.indexOf(Math.min(...top))
  m.belfry(COLS[peak], top[peak], next(2) as Mat)
  top.forEach((y, k) => { if (k !== peak) m.teeth(COLS[k], y) })
  return name(m.out, laid)
}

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
  return build(pieces, dice(pieces.map(p => p.label).join()))
}

const DREADED = ['7 AM PE', 'THESIS', 'GROUP WORK', 'FINALS', 'POP QUIZ', '3 HR LAB', 'DEFENSE', 'REPORTING', '8 AM LEC', 'MIDTERMS', 'NSTP', 'RESEARCH']
/** Same fortress for everyone on the same Manila day, so scores can be compared. */
export function siegeLevel(day: string): Block[] {
  const next = dice(day)
  const names = [...DREADED]
  const count = 6 + next(4)
  const pieces: Piece[] = []
  for (let i = 0; i < count; i++) pieces.push({ label: names.splice(next(names.length), 1)[0], color: 1 + next(5), mins: 60 + 30 * next(5) })
  pieces.sort((a, b) => b.mins - a.mins || (a.label < b.label ? -1 : 1))
  const level = build(pieces, next)
  // Some days the gate is walled, some days two classes are shielded.
  const guard = next(3)
  if (guard === 1) { const m = mason(); m.wall(COLS[0] - 84, 0, 90); level.push(...m.out) }
  if (guard === 2) level.filter(b => b.kind === 'class').slice(-2).forEach(b => { b.ward = true })
  return level
}

// ─── Physics (sequential impulses, after Box2D Lite) ─────────────────────────

const HP: Record<Kind, number[]> = { class: [90, 160, 250, 0], beam: [40, 84, 160, 0], pillar: [36, 80, 160, 0], core: [0, 0, 0, 26], bell: [0, 0, 0, 30], wall: [1, 1, 1, 1], gate: [1, 1, 1, 1] }
const DENSITY = [0.7, 0.75, 1.2, 0.9]

function box(x: number, y: number, w: number, h: number, m: number, hp: number): Body {
  return { x, y, c: 1, s: 0, vx: 0, vy: 0, w: 0, hx: w / 2, hy: h / 2, im: m ? 1 / m : 0, ii: m ? 12 / (m * (w * w + h * h)) : 0, mu: 0.6, hp, full: hp, alive: true, ward: false, safe: 0 }
}
export function newGame(level: Block[], shots = WORLD.shots): Game {
  // A hair narrower than drawn, so neighbours never rub.
  const bodies = level.map(b => ({ ...box(b.x, b.y, b.w - 1, b.h, b.kind === 'wall' || b.kind === 'gate' ? 0 : b.w * b.h / 1000 * DENSITY[b.mat], HP[b.kind][b.mat]), ward: !!b.ward }))
  return { level, bodies, ball: null, contacts: new Map(), tick: 0, calm: 0, shots, shotsUsed: 0, flying: false, hits: [], power: 0, tap: -1, used: true, spent: [], soon: [], pull: null, diving: false, awake: false, time: 0 }
}

/** Aims every gate at where it should be one step from now. */
function drive(g: Game) {
  g.time += 1
  g.level.forEach((b, i) => {
    if (!b.slide) return
    const p = ((g.time + b.slide.from) % b.slide.every) / b.slide.every, u = p < 0.5 ? p * 2 : 2 - p * 2
    g.bodies[i].vx = (b.x + b.slide.dx * u - g.bodies[i].x) / DT; g.bodies[i].vy = (b.y + b.slide.dy * u - g.bodies[i].y) / DT
  })
}
const slideOn = (g: Game) => { for (let i = 0; i < g.level.length; i++) if (g.level[i].slide) { const b = g.bodies[i]; b.x += b.vx * DT; b.y += b.vy * DT } }
/** Between shots only the gates move. */
export function idle(g: Game) { if (!g.flying && g.level.some(b => b.slide)) { drive(g); slideOn(g) } }

const GROUND = box(240, 200, 4000, 400, 0, 1)
const BALL = 98, FLOOR = 99
const get = (g: Game, i: number) => i === FLOOR ? GROUND : i === BALL ? g.ball! : g.bodies[i]

function touch(g: Game, next: Map<number, Contact>, a: number, b: number, f: number, px: number, py: number, nx: number, ny: number, d: number) {
  const key = (a * 100 + b) * 16 + f
  const old = g.contacts.get(key)
  const A = get(g, a), B = get(g, b)
  next.set(key, { a, b, A, B, ax: px - A.x, ay: py - A.y, bx: px - B.x, by: py - B.y, px, py, nx, ny, d, pn: old ? old.pn : 0, pt: old ? old.pt : 0, mn: 0, mt: 0, bias: 0, mu: 0, an: 0, bn: 0, at: 0, bt: 0 })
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

// ─── Damage and powers ───────────────────────────────────────────────────────

function hurt(g: Game, id: number, amount: number, x: number, y: number, power: number) {
  const b = g.bodies[id]
  if (!b.alive || !b.im || amount <= 0 || g.tick < b.safe) return
  if (b.ward) { b.ward = false; b.safe = g.tick + 12; g.hits.push({ id, type: 'ward', x: b.x, y: b.y, power }); return }
  const was = b.hp
  b.hp -= amount
  g.hits.push({ id, type: b.hp <= 0 ? 'break' : was > b.full * 0.6 && b.hp <= b.full * 0.6 ? 'crack' : 'hit', x, y, power })
  if (b.hp > 0) return
  b.alive = false
  if (g.level[id].kind === 'core') g.soon.push({ at: g.tick + 7, type: 'core', x: b.x, y: b.y, id })
}

/** Throws everything within reach outward and a little up, hardest at the centre. */
function blast(g: Game, x: number, y: number, reach: number, force: number, damage: number) {
  g.awake = true
  for (let i = 0; i < g.bodies.length; i++) {
    const b = g.bodies[i]
    if (!b.alive || !b.im) continue
    const dx = x - b.x, dy = y - b.y
    const lx = dx * b.c + dy * b.s, ly = -dx * b.s + dy * b.c
    const ox = Math.max(0, Math.abs(lx) - b.hx), oy = Math.max(0, Math.abs(ly) - b.hy)
    const near = 1 - Math.sqrt(ox * ox + oy * oy) / reach
    if (near <= 0) continue
    const ux = b.x - x, uy = b.y - y - 24, n = Math.sqrt(ux * ux + uy * uy) + 1, v = force * near * 1.6 / (0.8 + 0.4 / b.im)
    b.vx += ux / n * v; b.vy += uy / n * v; b.w += ux / n * near * 5
    hurt(g, i, damage * near, b.x, b.y, 600)
  }
}
const say = (g: Game, type: Hit['type'], x: number, y: number, power: number) => { g.hits.push({ id: -1, type, x, y, power }) }

/** How far Storm and Rift reach to either side of him: he has to get to the fortress first. */
const REACH = 170

function unleash(g: Game) {
  const p = g.ball!
  g.used = true
  if (g.power === 0) {
    say(g, 'boom', p.x, p.y, 2)
    blast(g, p.x, p.y, 105, 280, 70)
    p.vx *= 0.2; p.vy = -260
  } else if (g.power === 1) {
    // The three highest classes still standing near him.
    const marks = g.level.map((b, i) => i).filter(i => g.level[i].kind === 'class' && g.bodies[i].alive && Math.abs(g.bodies[i].x - p.x) <= REACH)
    marks.sort((a, b) => g.bodies[a].y - g.bodies[b].y || a - b)
    marks.slice(0, 3).forEach((id, n) => { g.soon.push({ at: g.tick + 8 + n * 9, type: 'bolt', x: g.bodies[id].x, y: g.bodies[id].y, id }) })
    say(g, 'pull', p.x, p.y, 0)
  } else if (g.power === 2) {
    // Out above the highest block near him.
    let x = p.x, y = -120
    g.bodies.forEach((b, i) => { if (b.alive && b.im && Math.abs(b.x - p.x) <= REACH && g.level[i].kind !== 'pillar' && b.y < y) { x = b.x; y = b.y } })
    say(g, 'portal', p.x, p.y, 0)
    g.soon.push({ at: g.tick + 16, type: 'exit', x, y: y - 190, id: -1 })
    g.ball = null
  } else {
    const x = p.x, y = Math.min(p.y, -50)
    say(g, 'pull', x, y, 1)
    g.pull = { x, y, until: g.tick + 50 }
    g.awake = true
    g.ball = null
  }
}

function events(g: Game) {
  const due = g.soon.filter(e => e.at <= g.tick)
  if (due.length) g.soon = g.soon.filter(e => e.at > g.tick)
  for (const e of due) {
    if (e.type === 'core') { say(g, 'boom', e.x, e.y, 1); blast(g, e.x, e.y, 88, 221, 56) }
    else if (e.type === 'bolt') {
      const b = g.bodies[e.id], x = b.alive ? b.x : e.x, y = b.alive ? b.y : e.y
      say(g, 'bolt', x, y, 1); blast(g, x, y, 48, 130, 86)
    } else {
      say(g, 'portal', e.x, e.y, 1)
      g.ball = { ...box(e.x, e.y, WORLD.r * 2, WORLD.r * 2, 16, 1), vy: 1150, mu: 0.45 }
      g.diving = true
    }
  }
  const p = g.pull
  if (!p) return
  if (g.tick >= p.until) { g.pull = null; say(g, 'boom', p.x, p.y, 3); blast(g, p.x, p.y, 155, 500, 105); return }
  for (const b of g.bodies) if (b.alive && b.im) {
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.sqrt(dx * dx + dy * dy)
    if (d > 190) continue
    const a = 2900 * (1 - d / 190) * DT / (d + 12)
    b.vx += dx * a; b.vy += dy * a - G * DT * 0.5
  }
}

/** Pull back and let go. Values are whole numbers so a replay can never round differently. */
export function fire(g: Game, shot: Shot) {
  if (g.flying || g.shotsUsed >= g.shots || g.spent.includes(shot.power)) return false
  g.ball = { ...box(WORLD.sling.x, WORLD.sling.y, WORLD.r * 2, WORLD.r * 2, 12, 1), vx: shot.vx, vy: shot.vy, mu: 0.45 }
  g.flying = true; g.tick = 0; g.calm = 0; g.shotsUsed += 1
  g.power = shot.power; g.tap = shot.tap; g.used = false; g.spent.push(shot.power); g.soon = []; g.pull = null; g.diving = false; g.awake = false
  for (const b of g.bodies) b.safe = 0
  return true
}

/** One 1/60 s step. Read g.hits afterwards for sparks, sound and shake. */
export function step(g: Game) {
  g.hits = []
  if (!g.flying) return
  g.tick += 1
  drive(g)
  if (g.ball && !g.used && g.tick === g.tap) unleash(g)
  events(g)
  const ball = g.ball

  const live: number[] = []
  for (let i = 0; i < g.bodies.length; i++) if (g.bodies[i].alive) { live.push(i); if (g.awake && g.bodies[i].im) g.bodies[i].vy += G * DT }
  if (ball) ball.vy += G * DT

  const next = new Map<number, Contact>()
  for (let i = 0; i < live.length; i++) {
    const a = g.bodies[live[i]], ra = a.hx + a.hy
    if (g.awake) for (let j = i + 1; j < live.length; j++) {
      const b = g.bodies[live[j]], r = ra + b.hx + b.hy
      if (!a.im && !b.im) continue
      if (Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r) boxBox(g, next, live[i], live[j])
    }
    if (g.awake && a.im && a.y + ra > 0) boxBox(g, next, live[i], FLOOR)
    if (ball) ballBox(g, next, live[i])
  }
  if (ball) ballBox(g, next, FLOOR)
  if (!g.awake && [...next.values()].some(k => k.A.im > 0)) g.awake = true
  g.contacts = next

  const list = [...next.values()]
  for (const k of list) {
    const { A, B, ax, ay, bx, by } = k
    const an = ax * k.ny - ay * k.nx, bn = bx * k.ny - by * k.nx
    const at = ax * k.nx + ay * k.ny, bt = bx * k.nx + by * k.ny // tangent is (-ny, nx)
    k.mn = 1 / (A.im + B.im + an * an * A.ii + bn * bn * B.ii)
    k.mt = 1 / (A.im + B.im + at * at * A.ii + bt * bt * B.ii)
    k.bias = -0.2 / DT * Math.min(0, k.d + 0.4)
    k.mu = Math.sqrt(A.mu * B.mu)
    k.an = an; k.bn = bn; k.at = at; k.bt = bt
    const jx = k.nx * k.pn - k.ny * k.pt, jy = k.ny * k.pn + k.nx * k.pt
    push(A, ax, ay, -jx, -jy); push(B, bx, by, jx, jy)
  }
  // The hot loop: written flat, because it runs thousands of times a step.
  for (let it = 0; it < ITER; it++) for (let i = 0; i < list.length; i++) {
    const k = list[i], A = k.A, B = k.B, nx = k.nx, ny = k.ny, an = k.an, bn = k.bn, at = k.at, bt = k.bt, ia = A.im, ib = B.im
    const p0 = k.pn, p1 = p0 + k.mn * (k.bias - (nx * (B.vx - A.vx) + ny * (B.vy - A.vy) + bn * B.w - an * A.w))
    const pn = p1 > 0 ? p1 : 0
    let j = pn - p0, jx = nx * j, jy = ny * j
    k.pn = pn
    A.vx -= ia * jx; A.vy -= ia * jy; A.w -= A.ii * an * j
    B.vx += ib * jx; B.vy += ib * jy; B.w += B.ii * bn * j
    const max = k.mu * pn, t0 = k.pt, t1 = t0 - k.mt * (nx * (B.vy - A.vy) - ny * (B.vx - A.vx) + bt * B.w - at * A.w)
    const pt = t1 > max ? max : t1 < -max ? -max : t1
    j = pt - t0; jx = -ny * j; jy = nx * j
    k.pt = pt
    A.vx -= ia * jx; A.vy -= ia * jy; A.w -= A.ii * at * j
    B.vx += ib * jx; B.vy += ib * jy; B.w += B.ii * bt * j
  }

  // Damage: only blows well above what a resting stack carries.
  for (const k of list) for (const id of [k.a, k.b]) {
    if (id >= BALL) continue
    const b = g.bodies[id], byBall = k.b === BALL
    const over = k.pn - (byBall ? 200 : 700)
    if (!b.alive || over <= 0) continue
    if (!b.im) { if (byBall) g.hits.push({ id, type: 'clang', x: k.px, y: k.py, power: over }); continue }
    hurt(g, id, over * (byBall ? 0.25 : 0.3), k.px, k.py, over)
  }

  // The first thing he touches sets off whatever he is carrying.
  if (ball && (!g.used || g.diving) && list.some(k => k.b === BALL)) {
    if (!g.used) unleash(g)
    else { g.diving = false; say(g, 'quake', ball.x, ball.y + WORLD.r, 1); blast(g, ball.x, ball.y + WORLD.r, 84, 214, 43) }
  }

  slideOn(g)
  let fastest = 0
  const move = (b: Body) => {
    b.x += b.vx * DT; b.y += b.vy * DT
    const a = b.w * DT, c = b.c - b.s * a, s = b.s + b.c * a, n = Math.sqrt(c * c + s * s)
    b.c = c / n; b.s = s / n
    fastest = Math.max(fastest, Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.w) * 20)
  }
  if (g.awake) for (const i of live) {
    const b = g.bodies[i]
    if (!b.alive || !b.im) continue
    move(b)
    // Knocked clean off the field counts.
    if (b.x > EDGE || b.x < -80) { b.alive = false; g.hits.push({ id: i, type: 'break', x: b.x, y: b.y, power: 0 }) }
  }
  if (ball && g.ball) {
    move(ball)
    if (ball.y > -WORLD.r - 2) { ball.vx *= 0.97; ball.w *= 0.95 }
    if (ball.x > EDGE || ball.x < -80) g.ball = null
  }
  g.calm = fastest < 14 && !g.soon.length && !g.pull ? g.calm + 1 : 0
  if (g.calm >= 24 || g.tick >= MAX_TICKS) {
    g.flying = false; g.ball = null; g.soon = []; g.pull = null; g.contacts = new Map()
    for (const b of g.bodies) if (b.im) { b.vx = 0; b.vy = 0; b.w = 0 }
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
  if (cleared) points += 1000 * (g.shots - g.shotsUsed)
  const percent = Math.round(smashed / classes * 100)
  return { points, smashed, classes, percent, cleared, masks: cleared ? 3 : percent >= 60 ? 2 : percent >= 25 ? 1 : 0 }
}

/** Anything a phone sends is checked here before it is allowed near the physics. */
export function validShots(raw: unknown): raw is Shot[] {
  return Array.isArray(raw) && raw.length >= 1 && raw.length <= WORLD.shots && raw.every(s => {
    if (!s || typeof s !== 'object') return false
    const { vx, vy, tap, power } = s as Shot
    return Number.isInteger(vx) && Number.isInteger(vy) && Number.isInteger(tap) && Number.isInteger(power)
      && vx * vx + vy * vy <= (WORLD.maxPull + 2) * (WORLD.maxPull + 2) && tap >= -1 && tap <= MAX_TICKS && power >= 0 && power < POWERS.length
  }) && new Set(raw.map(s => (s as Shot).power)).size === raw.length
}
export function replay(level: Block[], shots: Shot[]) {
  const g = newGame(level)
  for (const s of shots) {
    if (score(g).cleared || !fire(g, s)) break
    while (g.flying) step(g)
  }
  return score(g)
}
