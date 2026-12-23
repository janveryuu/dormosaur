/**
 * The few drawing calls the battle needs. Phones answer them with Skia (surface.tsx), browsers with a
 * plain 2D canvas (surface.web.tsx), so every pixel is decided once, in scenery.ts and battle.ts.
 */
export const SHEETS = {
  blocks: require('@/assets/event/blocks.png'),
  fx: require('@/assets/event/fx.png'),
  bolts: require('@/assets/event/bolts.png'),
  ball: require('@/assets/event/ball.png'),
  bell: require('@/assets/event/bell.png'),
  slingBack: require('@/assets/event/sling-back.png'),
  slingFront: require('@/assets/event/sling-front.png'),
  ground: require('@/assets/event/ground.png'),
  sky: require('@/assets/event/sky.png'),
  skyRed: require('@/assets/event/sky-red.png'),
  castle: require('@/assets/event/castle.png'),
  castleGlow: require('@/assets/event/castle-glow.png'),
  earth: require('@/assets/event/globe-earth.png'),
  earthShade: require('@/assets/event/globe-earth-shade.png'),
  ember: require('@/assets/event/globe-ember.png'),
  emberShade: require('@/assets/event/globe-ember-shade.png'),
  doom: require('@/assets/event/globe-doom.png'),
  doomShade: require('@/assets/event/globe-doom-shade.png'),
} as const
export type Sheet = keyof typeof SHEETS

export interface Painter {
  save(): void
  restore(): void
  move(x: number, y: number): void
  turn(radians: number): void
  scale(by: number): void
  clipCircle(x: number, y: number, r: number): void
  /** A piece of a sheet, in the sheet's own pixels, drawn into a rectangle. */
  image(sheet: Sheet, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number, alpha?: number): void
  whole(sheet: Sheet, x: number, y: number, w: number, h: number, alpha?: number): void
  rect(x: number, y: number, w: number, h: number, color: string, alpha?: number): void
  line(x0: number, y0: number, x1: number, y1: number, width: number, color: string): void
  /** Heavy text centred on x, sitting on the baseline y. */
  text(text: string, x: number, y: number, size: number, color: string, outline?: string, alpha?: number): void
  measure(text: string, size: number): number
}
export type SurfaceProps = {
  /** Called once per screen refresh, or 30 times a second while `calm()` says nothing is happening. */
  draw: (p: Painter, w: number, h: number, now: number) => void
  calm: () => boolean
  /** Stops drawing entirely, for when another screen is on top. */
  paused?: boolean
}
