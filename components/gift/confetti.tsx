'use client'

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { OCCASIONS, type OccasionId } from '@/lib/gifts/occasions'

export type ConfettiHandle = { burst: (at?: { x: number; y: number }, amount?: number) => void }
type Bit = { x: number; y: number; vx: number; vy: number; r: number; spin: number; a: number; tilt: number; color: string; life: number; shape: Shape; drift: boolean }
type Shape = 'snow' | 'strip' | 'heart' | 'petal' | 'star'

const SHAPES: Record<OccasionId, { burst: Shape[]; drift: Shape | null }> = {
  christmas: { burst: ['snow', 'star', 'strip'], drift: 'snow' },
  newyear: { burst: ['star', 'strip'], drift: null },
  valentines: { burst: ['heart', 'petal'], drift: 'petal' },
  birthday: { burst: ['strip', 'strip', 'star'], drift: null },
  graduation: { burst: ['strip', 'star'], drift: null },
  justbecause: { burst: ['petal', 'petal', 'star'], drift: 'petal' },
}

function draw(c: CanvasRenderingContext2D, b: Bit) {
  c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.globalAlpha = Math.min(1, b.life); c.fillStyle = b.color
  if (b.shape !== 'snow') c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(b.tilt)))
  c.beginPath()
  const r = b.r
  if (b.shape === 'snow') c.arc(0, 0, r * 0.6, 0, 7)
  else if (b.shape === 'strip') c.rect(-r, -r * 0.45, r * 2, r * 0.9)
  else if (b.shape === 'petal') c.ellipse(0, 0, r * 1.15, r * 0.62, 0, 0, 7)
  else if (b.shape === 'star') for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.5 : r * 1.15, t = (i * Math.PI) / 5; c.lineTo(Math.cos(t) * q, Math.sin(t) * q) }
  else { c.moveTo(0, r); c.bezierCurveTo(-r * 1.7, -r * 0.2, -r * 0.8, -r * 1.3, 0, -r * 0.4); c.bezierCurveTo(r * 0.8, -r * 1.3, r * 1.7, -r * 0.2, 0, r) }
  c.fill(); c.restore()
}

/** One canvas for falling snow or petals and for bursts. Sleeps when nothing is moving; off for reduced motion. */
export function Confetti({ occasion, drifting, className, ref }: { occasion: OccasionId; drifting: boolean; className: string; ref: Ref<ConfettiHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const bits = useRef<Bit[]>([])
  const wake = useRef<() => void>(() => {})
  const drift = useRef(drifting)

  useImperativeHandle(ref, () => ({
    burst(at, amount = 70) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const { confetti } = OCCASIONS[occasion], shapes = SHAPES[occasion].burst
      const x = at?.x ?? innerWidth / 2, y = at?.y ?? innerHeight * 0.4
      for (let i = 0; i < amount && bits.current.length < 260; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = 260 + Math.random() * 560
        bits.current.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 5 + Math.random() * 6, spin: (Math.random() - 0.5) * 9, a: Math.random() * 7, tilt: Math.random() * 7, color: confetti[i % confetti.length], life: 1.5 + Math.random() * 0.8, shape: shapes[i % shapes.length], drift: false })
      }
      wake.current()
    },
  }), [occasion])

  useEffect(() => { drift.current = drifting; wake.current() }, [drifting])

  useEffect(() => {
    const el = canvas.current, c = el?.getContext('2d')
    if (!el || !c || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0, last = 0, w = 0, h = 0
    const fit = () => { const d = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; el.width = w * d; el.height = h * d; c.setTransform(d, 0, 0, d, 0, 0) }
    const kind = SHAPES[occasion].drift, colors = OCCASIONS[occasion].confetti
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016); last = now
      if (drift.current && kind && bits.current.length < 34 && Math.random() < dt * 5) {
        bits.current.push({ x: Math.random() * w, y: -12, vx: 0, vy: 34 + Math.random() * 44, r: 4 + Math.random() * 5, spin: (Math.random() - 0.5) * 1.6, a: Math.random() * 7, tilt: Math.random() * 7, color: kind === 'snow' ? '#fff' : colors[Math.floor(Math.random() * colors.length)], life: 99, shape: kind, drift: true })
      }
      c.clearRect(0, 0, w, h)
      bits.current = bits.current.filter(b => {
        if (b.drift) b.vx = Math.sin(now / 1400 + b.tilt) * 16
        else { b.vy += 620 * dt; b.vx *= 1 - 1.5 * dt; b.vy *= 1 - 1.5 * dt; b.life -= dt; b.tilt += dt * 7 }
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt
        draw(c, b)
        return b.life > 0 && b.y < h + 20
      })
      frame = bits.current.length || (drift.current && kind) ? requestAnimationFrame(tick) : 0
    }
    wake.current = () => { if (!frame && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick) } }
    const seen = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else wake.current() }
    fit(); wake.current()
    addEventListener('resize', fit); document.addEventListener('visibilitychange', seen)
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; removeEventListener('resize', fit); document.removeEventListener('visibilitychange', seen) }
  }, [occasion])

  return <canvas ref={canvas} className={className} aria-hidden="true" />
}
