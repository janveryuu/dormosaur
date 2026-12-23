import type { Game } from './sim'

/**
 * Everything that moves is packed into one array per frame, so the screen updates once however much is happening.
 * blocks [x, y, angle, standing] · ball [x, y, angle, visible] · shake, flash, tint, zoom · chips · effects · bolts
 */
export const CHIPS = 40, FXS = 9, BOLTS = 3
export type Chip = { x: number; y: number; vx: number; vy: number; size: number; cell: number; rot: number; spin: number }
/** A strip of the effects sheet playing somewhere. A negative age means it has not started. */
export type Effect = { row: number; x: number; y: number; size: number; life: number; age: number }
export type Bolted = { x: number; y: number; age: number; look: number }
export const chipAt = (at: number, i: number) => { 'worklet'; return at + 8 + i * 5 }
export const fxAt = (at: number, i: number) => { 'worklet'; return at + 8 + CHIPS * 5 + i * 5 }
export const boltAt = (at: number, i: number) => { 'worklet'; return at + 8 + CHIPS * 5 + FXS * 5 + i * 4 }

export function pack(g: Game, chips: Chip[], fx: Effect[], bolts: Bolted[], shake: number, flash: number, tint: number, zoom: number): number[] {
  const f: number[] = []
  for (const b of g.bodies) f.push(b.x, b.y, Math.atan2(b.s, b.c), b.alive ? 1 : 0)
  const p = g.ball
  f.push(p?.x ?? 0, p?.y ?? 0, p ? Math.atan2(p.s, p.c) : 0, p ? 1 : g.flying ? -1 : 0, shake, flash, tint, zoom)
  for (let i = 0; i < CHIPS; i++) { const c = chips[i]; f.push(c?.x ?? 0, c?.y ?? 0, c?.size ?? 0, c?.cell ?? 0, c?.rot ?? 0) }
  for (let i = 0; i < FXS; i++) { const e = fx[i]; f.push(e?.x ?? 0, e?.y ?? 0, e && e.age >= 0 ? e.size : 0, e?.row ?? 0, e && e.age >= 0 ? Math.min(9, Math.floor(e.age / e.life * 10)) : 0) }
  for (let i = 0; i < BOLTS; i++) { const b = bolts[i]; f.push(b?.x ?? 0, b?.y ?? 0, b ? ((b.age >> 1) % 3 === 2 ? 0.35 : 1 - b.age / 20) : 0, b ? (b.look + (b.age >> 2)) % 4 : 0) }
  return f
}
