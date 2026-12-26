/**
 * The splash that turns the intro into the page: goo bursts out of the egg until it covers the screen, then a hole
 * opens in it with the page behind. Drawn on one canvas, in the same rim, ink and green as the wordmark.
 */
const TAU = Math.PI * 2
const GROW = 430, PART = 600

const noise = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1
/** A splat, as points of [angle, distance] with 1 the longest reach: fat-tipped fingers of uneven width and length around a middle of `core`. */
const splat = (seed: number, fingers: number, core: number) => {
  const wide = Array.from({ length: fingers }, (_, i) => 0.55 + noise(seed + i * 3.7)), all = wide.reduce((a, b) => a + b)
  let from = 0
  return wide.flatMap((w, i) => {
    const s = (w / all) * TAU, a = from + s / 2, tip = i % 3 === 1 ? 1 : core + (1 - core) * (0.3 + noise(seed + i * 9.1) * 0.6), neck = core + (tip - core) * 0.45
    from += s
    return [[a - s * 0.5, core], [a - s * 0.2, core * 1.02], [a - s * 0.17, neck], [a - s * 0.25, tip * 0.96], [a, tip * 1.04], [a + s * 0.25, tip * 0.96], [a + s * 0.17, neck], [a + s * 0.2, core * 1.02]] as const
  })
}
type Splat = ReturnType<typeof splat>
const CORE = 0.6, OUT = splat(3.1, 13, CORE), HOLE = splat(8.4, 11, CORE), HEART = splat(5.7, 9, CORE)
/** Loose drops flying ahead of the goo: direction, reach, size. */
const LOOSE = Array.from({ length: 16 }, (_, i) => { const n = noise(i * 6 + 5); return [(i / 16) * TAU + n * 0.3, 0.55 + n * 0.6, 0.014 + ((n * 7) % 1) * 0.024] as const })

/** Gets the canvas ready. Done a moment early, because making a screen-sized surface can cost a frame or two. */
export function readyGoo(canvas: HTMLCanvasElement) {
  // Soft shapes in motion do not need every pixel of a dense screen.
  const scale = Math.min(window.devicePixelRatio || 1, 1.5)
  canvas.width = Math.round(window.innerWidth * scale); canvas.height = Math.round(window.innerHeight * scale)
  canvas.getContext('2d')?.clearRect(0, 0, 1, 1)
}

/** Bursts from (x, y) on the screen. `onCovered`: nothing behind the goo shows any more. Returns a way to stop. */
export function burst(canvas: HTMLCanvasElement, x: number, y: number, onCovered: () => void, onDone: () => void) {
  const ctx = canvas.getContext('2d'), w = canvas.clientWidth, h = canvas.clientHeight
  if (!ctx || !w || !h) { onCovered(); onDone(); return () => {} }
  const scale = canvas.width / w, far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)), rim = Math.max(9, Math.min(w, h) * 0.02)
  const paint = ctx.createLinearGradient(0, 0, 0, h)
  paint.addColorStop(0, '#91E6A0'); paint.addColorStop(0.5, '#4AC485'); paint.addColorStop(1, '#20A777')

  const blob = (shape: Splat, r: number, turn: number) => {
    const at = (i: number) => { const [a, reach] = shape[i % shape.length], d = r * reach; return [x + Math.cos(a + turn) * d, y + Math.sin(a + turn) * d] as const }
    ctx.beginPath()
    for (let i = 0; i <= shape.length; i++) {
      const [ax, ay] = at(i), [bx, by] = at(i + 1)
      if (i) ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2)
      else ctx.moveTo((ax + bx) / 2, (ay + by) / 2)
    }
    ctx.closePath()
  }
  /** The pale rim and the ink line, all the way around the current shape. */
  const line = (color: string, width: number) => { ctx.strokeStyle = color; ctx.lineWidth = width * 2; ctx.stroke() }
  const drops = (t: number, fill: string | CanvasGradient, grow: number) => {
    ctx.fillStyle = fill
    for (const [a, reach, size] of LOOSE) {
      const d = far * reach * (1 - (1 - t) ** 3), r = far * size * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.6
      if (!(r > 0.5)) continue
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + t * t * far * 0.12, r + grow, 0, TAU); ctx.fill()
    }
  }

  let frame = 0, start = 0, covered = false
  const draw = (now: number) => {
    start ||= now
    const t = now - start
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.lineJoin = 'round'
    ctx.clearRect(0, 0, w, h)
    if (t < GROW) {
      const p = t / GROW, r = (far / CORE) * (0.07 + 0.93 * p ** 1.5)
      // Layer by layer, so drops and goo melt into one outline.
      drops(p, '#FFFCEF', rim * 1.1); blob(OUT, r, 0.2); line('#FFFCEF', rim * 1.8)
      drops(p, '#104E3F', rim * 0.6); blob(OUT, r, 0.2); line('#104E3F', rim)
      drops(p, paint, 0); blob(OUT, r, 0.2); ctx.fillStyle = paint; ctx.fill()
      // A lighter heart, so the goo looks thick.
      blob(HEART, r * 0.6, 0.9); ctx.fillStyle = 'rgb(198 234 98 / 0.5)'; ctx.fill()
    } else {
      if (!covered) { covered = true; onCovered() }
      const p = Math.min(1, Math.max(0, (t - GROW) / PART)), r = (far / CORE) * p ** 1.8
      ctx.fillStyle = paint; ctx.fillRect(0, 0, w, h)
      blob(HEART, far * (1 + p * 0.7), 0.9); ctx.fillStyle = 'rgb(198 234 98 / 0.5)'; ctx.fill()
      if (p > 0) {
        blob(HOLE, r, 0.45); line('#104E3F', rim * 1.8); line('#FFFCEF', rim * 0.8)
        // Cut out in a solid colour: a see-through one would leave a tint over the page.
        ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fill()
        ctx.globalCompositeOperation = 'source-over'
      }
      if (p === 1) { onDone(); return }
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}
