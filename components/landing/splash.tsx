'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { canDraw, getStatus, getViews, setStatus } from './world/views'
import css from './splash.module.css'

/** Longest wait, in milliseconds of the tab being looked at. After this the page opens with whatever is ready. */
const LIMIT = 11_000, LEAST = 700
const SCROLL_KEYS = new Set([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'])
const EGG = 'M80 6C122 6 152 62 152 112C152 160 120 188 80 188S8 160 8 112C8 62 38 6 80 6Z'
const CRACK = 'M4 104L22 92L36 112L53 90L70 113L87 91L103 112L121 90L137 108L156 94'

/**
 * Covers the page while the 3D scenes and pictures are made ready, so nothing pops in while scrolling. The bar shows
 * real progress. The page is already in the HTML underneath.
 */
export function Splash() {
  const root = useRef<HTMLDivElement>(null), number = useRef<HTMLSpanElement>(null)
  const [phase, setPhase] = useState<'wait' | 'hatch' | 'leave' | 'fade' | 'gone'>('wait')

  useEffect(() => {
    const el = root.current, page = document.getElementById('landing-page')
    if (!el || !page) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, live = !calm && canDraw()
    const timers: number[] = []
    let shown = 0, spent = 0, last = performance.now(), builtAt = 0, frame = 0

    setStatus({ open: false })
    el.dataset.live = ''
    page.inert = true
    // Pictures further down would normally wait for scrolling. They load now instead, behind the egg.
    const pictures = [...page.querySelectorAll('img')]
    for (const p of pictures) p.loading = 'eager'

    const stop = (e: Event) => { if (!(e instanceof KeyboardEvent) || SCROLL_KEYS.has(e.key)) e.preventDefault() }
    const free = () => { for (const n of ['wheel', 'touchmove', 'keydown']) window.removeEventListener(n, stop); page.inert = false }
    for (const n of ['wheel', 'touchmove', 'keydown']) window.addEventListener(n, stop, { passive: false })

    const open = () => {
      setStatus({ open: true })
      free()
      if (calm) { setPhase('fade'); timers.push(window.setTimeout(() => setPhase('gone'), 240)); return }
      setPhase('hatch')
      timers.push(window.setTimeout(() => setPhase('leave'), 640), window.setTimeout(() => setPhase('gone'), 1280))
    }
    const tick = (now: number) => {
      spent += Math.min(now - last, 100); last = now
      const s = getStatus(), views = getViews(), draws = live && s.phase !== 'failed'
      const built = !draws || (s.phase === 'ready' && views.length > 0 && views.every(v => v.built))
      const loaded = pictures.length ? pictures.filter(p => p.complete).length / pictures.length : 1
      if (built && !builtAt) builtAt = spent
      const ready = built && (loaded === 1 || spent - builtAt > 2500)
      const goal = ready ? 1 : draws ? s.value * 0.86 + loaded * 0.1 : loaded * 0.94
      shown = Math.max(shown, shown + (goal - shown) * (ready ? 0.2 : 0.1))
      if (ready && shown > 0.985) shown = 1
      el.style.setProperty('--p', shown.toFixed(4))
      if (number.current) number.current.textContent = `${Math.round(shown * 100)}%`
      if ((shown === 1 && spent > LEAST) || spent > LIMIT) open()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); timers.forEach(t => window.clearTimeout(t)); free() }
  }, [])

  if (phase === 'gone') return null
  return (
    <div ref={root} role="status" aria-label="Loading Dormosaur" className={`${css.splash} ${phase === 'hatch' || phase === 'leave' ? css.hatch : ''} ${phase === 'leave' ? css.leave : phase === 'fade' ? css.fade : ''} fixed inset-0 z-[100] grid place-items-center overflow-hidden`}>
      <div aria-hidden className="absolute left-1/2 top-[44%] size-[min(120vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#FFF8DC,rgb(255_248_220/0))]" />
      <div aria-hidden className="absolute left-1/2 top-[44%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
        <div className={`${css.egg} relative w-[132px] sm:w-[156px]`}>
          <svg viewBox="0 0 160 196" className="relative block w-full overflow-visible">
            <defs>
              <linearGradient id="egg-shell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFDF3" /><stop offset=".55" stopColor="#FBF1D3" /><stop offset="1" stopColor="#EBD9A9" /></linearGradient>
              <clipPath id="egg-top"><path d={`${CRACK}V-20H4Z`} /></clipPath>
              <clipPath id="egg-low"><path d={`${CRACK}V210H4Z`} /></clipPath>
            </defs>
            <ellipse className={css.shadow} cx="80" cy="188" rx="58" ry="8" fill="#0B3D28" opacity=".16" />
            <g className={css.top} clipPath="url(#egg-top)"><Shell /></g>
          </svg>
          <div className={`${css.dormo} ${css.over}`}><Image src="/landing/pose/peek.webp" alt="" width={1440} height={995} sizes="260px" loading="eager" className="block h-auto w-full" /></div>
          <svg viewBox="0 0 160 196" className="absolute inset-0 w-full overflow-visible">
            <g clipPath="url(#egg-low)"><Shell /></g>
            <path className={css.crack} d={CRACK} pathLength={1} fill="none" stroke="#6E5A2A" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" clipPath="url(#egg-all)" />
            <clipPath id="egg-all"><path d={EGG} /></clipPath>
          </svg>
          <div className={`${css.dormo} ${css.over} ${css.paws}`}><Image src="/landing/pose/paws.webp" alt="" width={1440} height={995} sizes="260px" loading="eager" className="block h-auto w-full" /></div>
        </div>
        <div className={`${css.below} mt-7 flex w-[190px] flex-col items-center`}>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B6A40]/15"><div className={`${css.bar} h-full rounded-full bg-[#0B6A40]`} /></div>
          <p className="mt-3 flex w-full justify-between text-[14.5px] font-semibold text-[#1D3528]">Waking up Dormo<span ref={number} className="tabular-nums">0%</span></p>
        </div>
      </div>
    </div>
  )
}

const SPOTS = [[44, 52, 11], [96, 38, 8], [122, 74, 12], [70, 78, 7], [28, 118, 9], [66, 142, 13], [112, 138, 10], [136, 122, 6], [92, 168, 7], [40, 160, 6]]
const Shell = () => (
  <>
    <path d={EGG} fill="url(#egg-shell)" />
    {SPOTS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.86} fill="#34B173" opacity=".8" />)}
    <ellipse cx="50" cy="54" rx="13" ry="24" fill="#fff" opacity=".6" transform="rotate(24 50 54)" />
  </>
)
