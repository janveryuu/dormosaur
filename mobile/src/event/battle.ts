import type { Painter } from './paint'
import { drawGround, drawSky, frame } from './scenery'
import { WORLD, fire, idle, newGame, score, step, type Block, type Body, type Game, type Shot } from './sim'
import type { Sound } from './sound'
import { CELL } from './sprites'

/**
 * One round, from the first look at the fortress to the last falling brick. It owns the physics, the
 * camera and every particle, and draws them all on one canvas; React only hears about the score.
 */
export type Listener = {
  points: (points: number) => void
  /** A power went off. */
  power: (i: number) => void
  /** The dust has settled after a shot. */
  settled: (over: boolean) => void
  /** The ending has played out. */
  ended: () => void
  sound: (name: Sound, volume?: number) => void
  buzz: (kind: 'tap' | 'warn' | 'select') => void
}
type Chip = { x: number; y: number; vx: number; vy: number; size: number; cell: number; rot: number; spin: number }
type Effect = { row: number; x: number; y: number; size: number; life: number; age: number }
type Popup = { x: number; y: number; text: string; big: boolean; age: number }
type Plate = { lines: string[]; size: number; w: number; h: number; bar: string; trim: string }

const PX = 1.5, S = 4, BAND = 66, TICK = 1 / 60
const BLACK = '#050C09', DARK = '#0E1C15'
const TINT = ['#7CFF6B', '#FFFFFF', '#FF5A3C'], TRIM = ['#BFF3F0', '#8A5328', '#D5DED8', '#D5DED8']
const FORT = 452
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const cellOf = (b: Block) => b.kind === 'pillar' ? `p${b.mat}${b.h}` : b.kind === 'beam' ? `b${b.mat}${b.w}` : b.kind === 'core' ? 'k' : b.kind === 'gate' ? `sg${b.h}` : b.w > b.h ? `sl${b.w}` : `sw${b.h}`

const quiet = () => {}
const SILENT: Listener = { points: quiet, power: quiet, settled: quiet, ended: quiet, sound: quiet, buzz: quiet }

export class Battle {
  game: Game
  shots: Shot[] = []
  boast = ''
  /** Where the finger has pulled him, -1 to 1, while it is down. */
  held = false
  aim = { x: 0, y: 0 }
  power = 0
  private hear: Listener = SILENT
  private was: Float64Array
  private acc = 0
  private last = 0
  private time = 0
  private chips: Chip[] = []
  private fx: Effect[] = []
  private bolts: { x: number; y: number; age: number; look: number }[] = []
  private popups: Popup[] = []
  private trail: number[] = []
  private stage: number[]
  private plates: (Plate | null)[] | null = null
  private shake = 0
  private flash = 0
  private tint = 0
  private kick = 0
  private stop = 0
  private slow = 0
  private seq = 0
  private from = { x: 0, y: 0 }
  private near = 0
  private bang = 0
  private ending: 'won' | 'lost' | null = null
  private since = 0
  private told = false
  private flying = false
  private struck = 0
  private loadedAt = 0
  private intro: number
  private cam = { x: FORT, z: 1.62 }
  private readonly busiest: number

  constructor(readonly level: Block[], shots: number, private bar: (color: number) => string, private still: boolean) {
    this.game = newGame(level, shots)
    this.was = new Float64Array((level.length + 1) * 4)
    this.stage = level.map(() => 0)
    this.remember()
    this.busiest = Math.max(0, ...level.map(b => b.kind === 'class' ? b.points : 0))
    this.intro = still ? 0 : 1.9
    if (still) this.cam = { x: WORLD.w / 2, z: 1 }
  }

  /** Nothing needs a full-speed redraw: only the sky is alive. */
  calm = () => !this.flying && !this.held && !this.chips.length && !this.fx.length && !this.popups.length && !this.flash && this.intro <= 0 && !this.ending
    && Math.abs(this.cam.z - 1) < 0.002 && this.time - this.loadedAt > 0.4 && !this.level.some(b => b.slide)

  launch(x: number, y: number) {
    this.held = false
    const shot = { vx: Math.round(-x * WORLD.maxPull), vy: Math.round(-y * WORLD.maxPull), tap: -1, power: this.power }
    if (this.flying || this.ending || !fire(this.game, shot)) return false
    this.shots.push(shot)
    this.from = { x: x * BAND, y: y * BAND }
    this.remember()
    this.flying = true
    this.struck = 0
    this.intro = 0
    this.acc = 0
    this.trail = []
    this.hear.sound('launch'); this.hear.buzz('tap')
    return true
  }
  /** Sets off the loaded power mid-flight. */
  unleash() {
    const g = this.game
    if (!g.flying || g.used || g.tap >= 0 || g.tick < 4 || !g.ball) return
    g.tap = g.tick + 1
    this.shots[this.shots.length - 1].tap = g.tap
    this.hear.buzz('select')
  }
  listen(to: Listener) { this.hear = to }
  skipIntro() { this.intro = 0 }
  pull(x: number, y: number) { this.held = true; this.aim = { x, y } }
  letGo() { this.held = false; return this.aim }
  load(power: number) { this.power = power }

  // ─── Every frame ───────────────────────────────────────────────────────────

  private remember() {
    const w = this.was, bodies = this.game.bodies
    for (let i = 0; i <= bodies.length; i++) {
      const b: Body | null = i < bodies.length ? bodies[i] : this.game.ball
      if (b) { w[i * 4] = b.x; w[i * 4 + 1] = b.y; w[i * 4 + 2] = b.c; w[i * 4 + 3] = b.s } else w[i * 4] = NaN
    }
  }

  private advance(now: number) {
    // A dropped frame should slow the world for a moment, never fling it forward.
    const dt = Math.min(0.05, Math.max(0, (now - (this.last || now)) / 1000))
    this.last = now
    this.time += dt
    if (this.intro > 0) this.intro -= dt
    // The last class falls in slow motion.
    this.acc += dt * (this.slow > 0 ? 0.35 : 1)
    while (this.acc >= TICK) { this.acc -= TICK; this.tick() }
    this.look(dt)
  }

  private tick() {
    const g = this.game
    this.remember()
    if (this.slow > 0) this.slow--
    // A big hit holds the world still for a few frames, which is most of what makes it feel big.
    if (this.stop > 0) this.stop--
    else {
      if (g.flying) { step(g); this.show(); if (g.tick % 3 === 0 && g.ball && !this.struck) this.trail.push(g.ball.x, g.ball.y) } else idle(g)
      const p = g.ball
      if (p && !this.still && g.tick % 2 === 0) this.chip({ x: p.x + (Math.random() - 0.5) * 16, y: p.y + (Math.random() - 0.5) * 16, vx: -p.vx * 0.05, vy: -40, size: g.diving ? 15 : 10, cell: 12 + Math.floor(Math.random() * 4), rot: 0, spin: 0.1 })
      for (const c of this.chips) {
        const ember = c.cell >= 12
        c.vy += ember ? 4 : 15; c.x += c.vx / 60; c.y += c.vy / 60; c.rot += c.spin
        if (ember) { c.size -= 0.3; c.vx *= 0.97 }
        else if (c.y > -c.size * 0.4) { c.y = -c.size * 0.4; c.vx *= 0.8; c.vy *= -0.3; c.spin *= 0.6; c.size -= 0.3 }
      }
      this.chips = this.chips.filter(c => c.size > 1.5)
    }
    for (const e of this.fx) e.age += this.stop > 0 ? 0.4 : 1
    this.fx = this.fx.filter(e => e.age < e.life)
    for (const b of this.bolts) b.age += 1
    this.bolts = this.bolts.filter(b => b.age < 16)
    for (const q of this.popups) q.age += 1
    this.popups = this.popups.filter(q => q.age < 54)
    this.shake *= 0.89; this.kick *= 0.93; this.flash *= 0.86
    if (this.flash < 0.02) this.flash = 0
    if (this.flying && !g.flying && !this.chips.length && !this.fx.length) this.settle()
    if (this.ending) {
      this.since += 1
      if (this.ending === 'lost' && this.since > 38) {
        if (this.bang === 0) this.hear.sound('blast', 0.8)
        this.bang = Math.min(1, this.bang + 1 / (this.still ? 18 : 90))
      }
      if (!this.told && this.since > (this.ending === 'won' ? 54 : 114)) { this.told = true; this.hear.ended() }
    }
  }

  private settle() {
    const g = this.game, over = score(g).cleared || g.shotsUsed >= g.shots
    this.flying = false
    this.loadedAt = this.time
    if (over) this.ending = score(g).cleared ? 'won' : 'lost'
    this.hear.settled(over)
  }

  /** Eases the camera and the sky. */
  private look(dt: number) {
    const g = this.game, ease = (rate: number) => 1 - Math.exp(-dt * rate)
    const goal = this.ending === 'won' ? -1 : this.ending === 'lost' ? 3.7 : g.shotsUsed * 0.95
    this.near = this.still ? goal : lerp(this.near, goal, ease(this.ending === 'lost' ? 5 : 2.2))
    if (this.still) return
    let x = WORLD.w / 2, z = 1, rate = 3.2
    if (this.intro > 0) return
    if (this.held) { z = 1 - 0.08 * Math.min(1, Math.sqrt(this.aim.x ** 2 + this.aim.y ** 2)); rate = 7 }
    else if (this.flying && this.struck) { x = 420; z = 1.24; rate = 2.6 }
    else if (this.flying && g.ball && g.ball.y < -560) { z = Math.max(0.62, -560 / g.ball.y); rate = 6 }
    else if (this.ending) { x = 330; z = 1.06 }
    this.cam.x = lerp(this.cam.x, x, ease(rate)); this.cam.z = lerp(this.cam.z, z, ease(rate))
  }

  // ─── What the physics reports, as light, noise and rubble ─────────────────

  private chip(c: Chip) { this.chips.unshift(c); if (this.chips.length > 56) this.chips.length = 56 }
  private burst(row: number, x: number, y: number, size: number, life: number, wait = 0) { this.fx.push({ row, x, y, size, life, age: -wait }); if (this.fx.length > 14) this.fx.shift() }
  private jolt(shake: number, flash: number, tint: number, stop: number, kick: number) {
    this.shake = Math.max(this.shake, shake); this.stop = Math.max(this.stop, this.still ? 0 : stop); this.kick = Math.max(this.kick, kick)
    if (flash >= this.flash) { this.flash = this.still ? flash * 0.3 : flash; this.tint = tint }
  }
  private spray(mat: number, x: number, y: number, w: number, h: number, count: number, speed: number) {
    for (let n = 0; n < (this.still ? 2 : count); n++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.75)
      this.chip({ x: x + (Math.random() - 0.5) * w, y: y + (Math.random() - 0.5) * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.5, size: mat === 3 ? 7 + Math.random() * 6 : 8 + Math.random() * 11, cell: mat * 4 + Math.floor(Math.random() * 4), rot: Math.random() * 6, spin: (Math.random() - 0.5) * 0.5 })
    }
  }

  private show() {
    const g = this.game, { sound, buzz, power } = this.hear
    for (const h of g.hits) {
      if (!this.struck && h.type !== 'clang' && (h.id >= 0 || h.type === 'quake' || h.type === 'pull' || h.type === 'boom')) this.struck = g.tick
      switch (h.type) {
        case 'boom':
          if (h.power === 3) { this.jolt(3, 0.85, 1, 10, 1); this.burst(2, h.x, h.y, 560, 34); this.burst(2, h.x, h.y, 380, 26, 5); this.spray(3, h.x, h.y, 60, 60, 20, 620) }
          else {
            const big = h.power === 2
            if (big) power(0)
            this.jolt(big ? 2.2 : 1.4, big ? 0.6 : 0.35, 0, big ? 7 : 3, big ? 0.7 : 0.3)
            this.burst(0, h.x, h.y, big ? 330 : 240, big ? 38 : 32); this.burst(2, h.x, h.y, big ? 400 : 270, big ? 26 : 22)
            this.spray(3, h.x, h.y, 30, 30, big ? 14 : 8, 460)
            sound('blast', big ? 1 : 0.7)
          }
          buzz('warn'); break
        case 'bolt':
          this.bolts.push({ x: h.x, y: h.y, age: 0, look: this.seq++ % 4 })
          this.jolt(1.7, this.bolts.length > 1 ? 0.12 : 0.4, 1, 4, 0.4); this.burst(0, h.x, h.y, 190, 26); this.burst(2, h.x, h.y, 230, 20); this.spray(3, h.x, h.y, 20, 20, 6, 380)
          sound('thunder'); buzz('warn'); break
        case 'pull':
          if (h.power) { power(3); this.burst(4, h.x, h.y, 340, 54); this.burst(5, h.x, h.y, 440, 46, 31); sound('incursion'); this.jolt(0.6, 0.25, 2, 4, 0.5) }
          else { power(1); this.burst(4, h.x, h.y, 130, 30); this.burst(2, h.x, h.y, 220, 22); this.jolt(0.4, 0.2, 0, 3, 0.2) }
          break
        case 'portal': {
          if (h.power) { this.jolt(0.5, 0.2, 0, 0, 0.3); this.burst(2, h.x, h.y, 200, 18); break }
          power(2); sound('portal'); this.burst(3, h.x, h.y, 180, 30); this.jolt(0.4, 0.25, 0, 5, 0.2)
          const out = g.soon.find(e => e.type === 'exit')
          if (out) this.burst(3, out.x, out.y, 230, 46)
          break
        }
        case 'quake':
          this.jolt(2.4, 0.5, 0, 7, 0.8); this.burst(2, h.x, h.y, 420, 26); this.burst(0, h.x, h.y, 220, 28); this.burst(1, h.x - 50, h.y, 130, 30); this.burst(1, h.x + 50, h.y, 130, 30); this.spray(3, h.x, h.y, 40, 10, 8, 420)
          sound('blast'); buzz('warn'); break
        case 'ward':
          this.burst(2, h.x, h.y, 200, 20); this.spray(3, h.x, h.y, 60, 60, 9, 330); this.jolt(0.7, 0.2, 0, 3, 0.2); sound('shatter', 0.9); buzz('tap')
          if (!this.popups.some(q => q.text[0] === 'S')) this.popups.push({ x: h.x, y: h.y, text: 'Shield down', big: false, age: 0 })
          break
        case 'clang':
          this.spray(2, h.x, h.y, 6, 6, 3, 240); this.jolt(0.5, 0, 0, 1, 0); sound('clang', Math.min(0.8, h.power / 1400)); break
        case 'hit': case 'crack':
          if (h.power !== 600) sound('thud', Math.min(0.7, h.power / 1500))
          if (h.type === 'crack') this.spray(this.level[h.id].mat, h.x, h.y, 8, 8, 2, 180)
          break
        case 'break': this.fell(h.id, h.x, h.y)
      }
      if (h.id >= 0) { const b = g.bodies[h.id]; this.stage[h.id] = b.hp > b.full * 0.6 ? 0 : b.hp > b.full * 0.3 ? 1 : 2 }
    }
  }

  private fell(id: number, x: number, y: number) {
    const b = this.level[id], main = b.kind === 'class', g = this.game
    if (b.kind === 'bell') this.hear.sound('bell'); else if (b.kind !== 'core') this.hear.sound(b.mat === 0 ? 'glass' : b.mat === 1 ? 'wood' : 'stone', main ? 1 : 0.55)
    if (main) { this.hear.buzz('tap'); this.jolt(0.9, 0, 0, 2, 0.1); this.burst(1, x, y, 120, 26) }
    this.spray(b.mat, x, y, b.w * 0.8, b.h * 0.8, main ? 9 : 4, main ? 300 : 210)
    if (main || b.kind === 'bell' || b.kind === 'core') { this.popups.push({ x, y, text: `+${b.points}`, big: b.points >= 400, age: 0 }); if (this.popups.length > 9) this.popups.shift() }
    if (main && b.points === this.busiest && !this.boast) this.boast = `I destroyed ${b.label} in ${g.shotsUsed} ${g.shotsUsed === 1 ? 'shot' : 'shots'}.`
    const now = score(g)
    this.hear.points(now.points)
    if (main && now.cleared) { this.slow = this.still ? 0 : 70; this.jolt(2, 0.7, 1, 12, 1) }
  }

  // ─── Drawing ───────────────────────────────────────────────────────────────

  /** Moves the round on to `now` and draws it. `floor` is how far the ground sits above the bottom edge, `head` what the score covers. */
  draw(p: Painter, w: number, h: number, now: number, floor: number, head: number) {
    this.advance(now)
    const ground = h - floor, k0 = Math.min(w / WORLD.w, Math.max(0.42, (ground - head) / 470))
    const z = this.cam.z * (1 + this.kick * 0.045), k = k0 * z
    // Never let the camera drift so far that the fortress leaves the screen.
    const jx = this.still ? 0 : this.shake * 5 * Math.sin(now * 0.09), ox = w / 2 - this.cam.x * k + jx, oy = ground + jx * 0.6
    drawSky(p, w, ground, now, { near: this.near, bang: this.bang }, { pan: (this.cam.x - WORLD.w / 2) * k0, zoom: z }, this.still)
    drawGround(p, w, h, oy, ox, k)
    const f = Math.min(1, this.acc / TICK)
    p.save()
    p.move(ox, oy); p.scale(k)
    this.field(p, f, now)
    p.restore()
    if (this.flash) p.rect(0, 0, w, h, TINT[this.tint], this.flash)
  }

  private cell(p: Painter, name: string, x: number, y: number, alpha?: number, by = PX) {
    const c = CELL[name], w = c[2] * by, h = c[3] * by
    p.image('blocks', c[0] * S, c[1] * S, c[2] * S, c[3] * S, x - w / 2, y - h / 2, w, h, alpha)
  }

  /** Runs `draw` with the origin at body i, wherever it is between the last two physics steps. */
  private at(p: Painter, i: number, b: Body, f: number, draw: () => void) {
    const w = this.was, o = i * 4, fresh = isNaN(w[o])
    const x = fresh ? b.x : lerp(w[o], b.x, f), y = fresh ? b.y : lerp(w[o + 1], b.y, f)
    const c = fresh ? b.c : lerp(w[o + 2], b.c, f), s = fresh ? b.s : lerp(w[o + 3], b.s, f)
    p.save()
    p.move(x, y)
    if (s > 0.001 || s < -0.001 || c < 0) p.turn(Math.atan2(s, c))
    draw()
    p.restore()
  }

  private field(p: Painter, f: number, now: number) {
    const g = this.game, { level } = this, scared = this.held || this.flying
    const waiting = !this.flying && !this.ending && g.shotsUsed < g.shots
    // Rails show where each gate will be.
    for (const b of level) if (b.slide) {
      const y0 = b.y + (b.slide.dy < 0 ? b.slide.dy : 0) - b.h / 2, y1 = b.y + (b.slide.dy > 0 ? b.slide.dy : 0) + b.h / 2
      p.rect(b.x - 3, y0, 6, y1 - y0, BLACK, 0.7); p.rect(b.x - 1, y0, 2, y1 - y0, '#7D9187', 0.8)
      for (const y of [y0, y1]) p.rect(b.x - 8, y - 2.5, 16, 5, '#7D9187')
    }
    // Where the last shot went, to aim the next one by.
    if (!this.struck || waiting) for (let i = 0; i < this.trail.length; i += 2) { const d = i % 4 ? 3 : 5; p.rect(this.trail[i] - d / 2, this.trail[i + 1] - d / 2, d, d, '#D9FF8A', waiting ? 0.32 : 0.6) }

    p.whole('slingBack', WORLD.sling.x - 35, -110, 69, 110)
    this.band(p, 103, -91)
    this.blocks(p, f, now, scared)
    if (waiting) this.dots(p)
    this.hero(p, f, waiting)
    this.band(p, 65, -91)
    p.whole('slingFront', WORLD.sling.x - 35, -110, 69, 110)

    for (const c of this.chips) {
      const r = CELL[`r${c.cell >> 2}${c.cell % 4}`], s = c.size / 14 * 18
      p.save(); p.move(c.x + c.vx / 60 * f, c.y + c.vy / 60 * f); p.turn(c.rot)
      p.image('blocks', r[0] * S, r[1] * S, r[2] * S, r[3] * S, -s / 2, -s / 2, s, s)
      p.restore()
    }
    for (const e of this.fx) if (e.age >= 0) frame(p, e.row, Math.min(9, Math.floor(e.age / e.life * 10)), e.x, e.y, e.size)
    for (const b of this.bolts) {
      const n = (b.look + (b.age >> 2)) % 4
      p.image('bolts', n * 144, 0, 144, 600, b.x - 91, b.y - 760, 182, 760, (b.age >> 1) % 3 === 2 ? 0.35 : 1 - b.age / 20)
    }
    for (const q of this.popups) {
      const a = q.age, size = q.big ? 34 : q.text[0] === '+' ? 26 : 18, pop = a < 10 ? 0.4 + 0.6 * (1 + 2.4 * (a / 10 - 1) ** 3 + 1.4 * (a / 10 - 1) ** 2) : 1
      p.text(q.text, Math.max(40, q.x), q.y - 8 - Math.min(26, a * 1.6), size * pop, q.big ? '#FBE08A' : '#FFFFFF', BLACK, a > 34 ? 1 - (a - 34) / 20 : 1)
    }
  }

  private blocks(p: Painter, f: number, now: number, scared: boolean) {
    const g = this.game, { level } = this
    const plates = this.plates ??= level.map(b => b.kind === 'class' ? this.plate(p, b) : null)
    const third = Math.floor(now / 1300) % 3, blink = !this.still && now % 1300 < 130
    for (let i = 0; i < level.length; i++) {
      const b = level[i], body = g.bodies[i]
      if (!body.alive || b.kind === 'class') continue
      this.at(p, i, body, f, () => {
        if (b.kind === 'bell') p.whole('bell', -17, -17, 34, 34)
        else if (b.kind === 'core') this.cell(p, `k${this.stage[i] || (Math.floor(now / 420) % 2)}`, 0, 0)
        else this.cell(p, cellOf(b) + (b.kind === 'wall' || b.kind === 'gate' ? '' : this.stage[i]), 0, 0)
      })
    }
    // Heroes last, so a wide name plate is never hidden behind a pillar.
    for (let i = 0; i < level.length; i++) {
      const b = level[i], body = g.bodies[i], plate = plates[i]
      if (!body.alive || !plate) continue
      this.at(p, i, body, f, () => {
        const worn = this.stage[i]
        this.cell(p, `h${b.hero}m${worn ? 3 : scared ? 2 : blink && i % 3 === third ? 1 : 0}`, 0, 0)
        if (worn) this.cell(p, `x${worn}`, 0, 0)
        if (body.ward) this.cell(p, `w${Math.floor(now / 160 + i) % 3}`, 0, 0, 1, 1.42)
        const y = 36 - plate.h
        p.rect(-plate.w / 2 - 3, y - 3, plate.w + 6, plate.h + 6, BLACK)
        p.rect(-plate.w / 2 - 1.5, y - 1.5, plate.w + 3, plate.h + 3, plate.trim)
        p.rect(-plate.w / 2, y, plate.w, plate.h, plate.bar)
        plate.lines.forEach((t, n) => p.text(t, 0, y + plate.h / 2 + plate.size * (0.36 + n - (plate.lines.length - 1) / 2), plate.size, DARK))
      })
    }
  }

  /** Fits a class name on its plate at the largest size that works: one line, two lines, then an ellipsis. */
  private plate(p: Painter, b: Block): Plate {
    const wide = 74, words = b.label.toUpperCase().split(/\s+/), full = words.join(' '), fit = (t: string) => wide / (p.measure(t, 10) / 10 || 1)
    let lines = [full], size = Math.min(16, fit(full))
    if (words.length > 1 && size < 14.5) for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')], s = Math.min(13, ...pair.map(fit))
      if (s > size) { size = s; lines = pair }
    }
    if (size < 9) { size = 9; lines = lines.map(t => { let u = t; while (u.length > 3 && fit(u) < 9) u = u.slice(0, -2).trimEnd() + '…'; return u }) }
    const w = Math.max(56, Math.min(wide + 4, Math.max(...lines.map(t => p.measure(t, size))) + 8))
    return { lines, size, w, h: lines.length * size * 0.98 + 5, bar: this.bar(b.color), trim: TRIM[b.mat] }
  }

  private spot() { return this.held ? { x: WORLD.sling.x + this.aim.x * BAND, y: WORLD.sling.y + this.aim.y * BAND } : WORLD.sling }

  private hero(p: Painter, f: number, waiting: boolean) {
    const g = this.game, size = WORLD.r * 2.3
    if (g.ball) {
      // The physics starts at the fork; ease the picture there from where the finger let go.
      const ease = g.used ? 0 : Math.max(0, 1 - (g.tick - 1 + f) / 5)
      this.at(p, this.level.length, g.ball, f, () => p.whole('ball', this.from.x * ease - size / 2, this.from.y * ease - size / 2, size, size))
    } else if (waiting) {
      const { x, y } = this.spot(), t = this.still ? 1 : Math.min(1, (this.time - this.loadedAt) / 0.32), s = size * (1 + 1.7 * (t - 1) ** 3 + 0.7 * (t - 1) ** 2)
      p.whole('ball', x - s / 2, y - s / 2, s, s)
    }
  }
  /** A cord of green energy from one prong to wherever he is. */
  private band(p: Painter, x: number, y: number) {
    const s = this.spot(), tx = this.held ? s.x - 10 : s.x, ty = this.held ? s.y : s.y + 6
    p.line(x, y, tx, ty, 10, BLACK); p.line(x, y, tx, ty, 7, '#1B9A4C'); p.line(x, y, tx, ty, 2.4, '#D9FF8A')
  }
  private dots(p: Painter) {
    const { x, y } = this.aim, pull = Math.sqrt(x * x + y * y)
    if (!this.held || pull <= 0.2) return
    for (let i = 0; i < 9; i++) {
      const t = (i + 1) * 0.055, d = 10 - i * 0.6, X = WORLD.sling.x - x * WORLD.maxPull * t, Y = WORLD.sling.y - y * WORLD.maxPull * t + 450 * t * t
      p.rect(X - d / 2 - 2, Y - d / 2 - 2, d + 4, d + 4, BLACK, 1 - i * 0.09); p.rect(X - d / 2, Y - d / 2, d, d, '#D9FF8A', 1 - i * 0.09)
    }
  }
}
