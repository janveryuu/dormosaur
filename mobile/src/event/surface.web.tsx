import { Asset } from 'expo-asset'
import { useEffect, useRef } from 'react'
import { SHEETS, type Painter, type Sheet, type SurfaceProps } from './paint'

type Art = Record<Sheet, ImageBitmap | HTMLImageElement>
let art: Promise<Art> | null = null
async function load(source: number) {
  const img = new window.Image()
  img.src = Asset.fromModule(source).uri
  await img.decode()
  // A bitmap is already unpacked, so the first big explosion doesn't stutter.
  return typeof createImageBitmap === 'function' ? createImageBitmap(img).catch(() => img) : img
}
/** Loads the drawings ahead of time. Safe to call as often as you like. */
export function readyArt() {
  art ??= Promise.all((Object.keys(SHEETS) as Sheet[]).map(async k => [k, await load(SHEETS[k] as number)] as const)).then(all => Object.fromEntries(all) as Art)
  art.catch(() => { art = null })
  return art
}

const FONT = 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
function painter(c: CanvasRenderingContext2D, art: Art): Painter {
  const alpha = (a: number | undefined, draw: () => void) => { if (a === undefined || a >= 1) draw(); else if (a > 0) { c.globalAlpha = a; draw(); c.globalAlpha = 1 } }
  return {
    save: () => c.save(), restore: () => c.restore(), move: (x, y) => c.translate(x, y), turn: r => c.rotate(r), scale: s => c.scale(s, s),
    clipCircle: (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip() },
    image: (s, sx, sy, sw, sh, x, y, w, h, a) => alpha(a, () => c.drawImage(art[s], sx, sy, sw, sh, x, y, w, h)),
    whole: (s, x, y, w, h, a) => alpha(a, () => c.drawImage(art[s], x, y, w, h)),
    rect: (x, y, w, h, color, a) => alpha(a, () => { c.fillStyle = color; c.fillRect(x, y, w, h) }),
    line: (x0, y0, x1, y1, width, color) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke() },
    text: (t, x, y, size, color, outline, a) => alpha(a, () => {
      c.font = `900 ${size}${FONT}`; c.textAlign = 'center'
      if (outline) { c.strokeStyle = outline; c.lineWidth = size * 0.26; c.lineJoin = 'round'; c.strokeText(t, x, y) }
      c.fillStyle = color; c.fillText(t, x, y)
    }),
    measure: (t, size) => { c.font = `900 ${size}${FONT}`; return c.measureText(t).width },
  }
}

export function Surface({ draw, calm, paused }: SurfaceProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const now = useRef({ draw, calm })
  useEffect(() => { now.current = { draw, calm } })
  useEffect(() => {
    const el = ref.current, c = el?.getContext('2d', { alpha: false })
    if (!el || !c || paused) return
    let raf = 0, last = 0, w = 0, h = 0, live = true
    const fit = () => {
      const box = el.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1)
      w = box.width; h = box.height
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      last = 0
    }
    const watch = new ResizeObserver(fit)
    readyArt().then(all => {
      if (!live) return
      const p = painter(c, all)
      fit(); watch.observe(el)
      const loop = (t: number) => {
        raf = requestAnimationFrame(loop)
        if (!w || (t - last < 30 && now.current.calm())) return
        last = t
        c.setTransform(el.width / w, 0, 0, el.height / h, 0, 0)
        now.current.draw(p, w, h, t)
      }
      raf = requestAnimationFrame(loop)
    }).catch(() => {})
    return () => { live = false; cancelAnimationFrame(raf); watch.disconnect() }
  }, [paused])
  return <canvas ref={ref} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#071614', pointerEvents: 'none' }} />
}
