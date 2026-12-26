'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { canDraw, getStatus, getViews, setStatus } from './world/views'
import { LETTER_COUNT, STEPS, SplashDefs, Splashes, Trail, Word } from './splash-art'
import { burst, readyGoo } from './splash-goo'
import css from './splash.module.css'

/** Longest wait, in milliseconds of the tab being looked at. After this the page opens with whatever is ready. */
const LIMIT = 10_000
/**
 * The intro is a show the first time and a blink after that. `pace`: quickest run from 0 to 100%. In milliseconds:
 * `gap` between two letters, `rest` from the last letter's drop to it standing still, `peek` for Dormo to look out.
 */
const FIRST = { pace: 2500, gap: 110, rest: 640, peek: 720 }, AGAIN = { pace: 700, gap: 45, rest: 480, peek: 420 }
const SEEN = 'dormosaur-intro'
/** When each letter lets go, by progress. The word fills from left to right. */
const CUES = [0.03, 0.15, 0.25, 0.35, 0.49, 0.59, 0.68, 0.79]
/** Milliseconds from the start of the page to the egg touching the nest. */
const EGG_LANDS = 580
const SCROLL_KEYS = new Set([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'])
const EGG = 'M80 6C122 6 152 62 152 112C152 160 120 188 80 188S8 160 8 112C8 62 38 6 80 6Z'
const CRACK = 'M4 104L22 92L36 112L45 95L60 113L80 91L103 112L121 90L137 108L156 94'

/**
 * Covers the page while the 3D scenes and pictures are made ready, so nothing pops in while scrolling. An egg drops
 * into the nest, then real progress shakes the letters of the name out of the sky one by one. At 100% the egg hatches
 * and its splash washes over the screen to leave the page. The page is already in the HTML underneath.
 */
export function Splash() {
  const root = useRef<HTMLDivElement>(null), goo = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<'wait' | 'hatch' | 'leave' | 'fade' | 'gone'>('wait')

  useEffect(() => {
    const el = root.current, page = document.getElementById('landing-page')
    if (!el || !page) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, live = !calm && canDraw()
    const timers: number[] = []
    let again = false
    try { again = sessionStorage.getItem(SEEN) === '1' } catch { /* Storage can be blocked. The full intro plays. */ }
    const { pace, gap, rest, peek } = again ? AGAIN : FIRST
    let shown = 0, spent = 0, last = performance.now(), builtAt = 0, frame = 0, toured = !live, touring = false, done = false
    let letters = 0, dropped = 0, steps = 0, percent = -1, stopGoo = () => {}

    const egg = el.querySelector<HTMLElement>('[data-egg]')!, walker = el.querySelector('[data-walker]')!, number = el.querySelector('[data-number]')!, says = el.querySelector('[data-says]')!
    const moved = el.querySelectorAll<HTMLElement>('[data-p]'), prints = el.querySelectorAll<HTMLElement>('[data-step]')
    const digits = [0, 1, 2].map(n => el.querySelectorAll(`[data-digit="${n}"]`))
    const letter = Array.from({ length: LETTER_COUNT }, (_, i) => el.querySelectorAll<HTMLElement>(`[data-letter="${i}"]`))
    /** The egg falls by itself, before any of this runs. */
    const eggLanded = () => { const fall = egg.getAnimations()[0]; return !fall || Number(fall.currentTime) >= EGG_LANDS }
    const show = () => {
      for (const m of moved) m.style.setProperty('--p', shown.toFixed(4))
      const now = Math.floor(shown * 100 + 1e-6)
      if (now !== percent) {
        percent = now
        const text = String(now).padStart(3, ' ')
        digits.forEach((uses, n) => { for (const u of uses) { u.setAttribute('visibility', text[n] === ' ' ? 'hidden' : 'visible'); if (text[n] !== ' ') u.setAttribute('href', `#sw-n${text[n]}`) } })
        // Keeps the number in the middle as it gains digits.
        number.setAttribute('transform', `translate(${now > 99 ? 0 : now > 9 ? -23 : -47} 0)`)
        if (now % 10 === 0) el.setAttribute('aria-valuenow', String(now))
        const line = now > 99 ? 'It’s hatching!' : now >= 80 ? 'Almost hatched' : now >= 3 ? 'Catching the letters' : 'Warming up the egg'
        if (says.textContent !== line) says.textContent = line
      }
      while (steps < STEPS && shown >= (steps + 0.5) / STEPS) {
        prints[steps++].dataset.in = ''
        if (!calm) walker.animate([{ transform: 'none', easing: 'ease-out' }, { transform: `translateY(-13%) rotate(${steps % 2 ? 5 : -5}deg)`, offset: 0.45, easing: 'ease-in' }, { transform: 'none' }], 230)
      }
    }

    setStatus({ open: false })
    el.dataset.live = ''
    page.inert = true
    // Pictures further down would normally wait for scrolling. They load now instead, behind the egg.
    const pictures = [...page.querySelectorAll('img')]
    for (const p of pictures) p.loading = 'eager'

    const stop = (e: Event) => { if (!(e instanceof KeyboardEvent) || SCROLL_KEYS.has(e.key)) e.preventDefault() }
    const free = () => { for (const n of ['wheel', 'touchmove', 'keydown']) window.removeEventListener(n, stop); page.inert = false }
    for (const n of ['wheel', 'touchmove', 'keydown']) window.addEventListener(n, stop, { passive: false })

    // The first time a browser paints a new kind of shadow or gradient it stops for a moment to prepare. So every part
    // of the page passes by once behind the egg, and scrolling later has nothing left to prepare.
    const tour = async () => {
      touring = true
      let home = window.scrollY, at = home
      const go = async (y: number, beats: number) => {
        // Moved by the browser, returning someone to where they were.
        if (Math.abs(window.scrollY - at) > 2) home = window.scrollY
        window.scrollTo({ top: y, behavior: 'instant' })
        at = window.scrollY
        for (let i = 0; i < beats && !done; i++) await new Promise(requestAnimationFrame)
      }
      for (let y = 0; y < document.documentElement.scrollHeight && !done; y += window.innerHeight * 1.7) await go(y, 3)
      await go(home, 1)
      toured = true
    }
    const open = () => {
      done = true
      setStatus({ open: true })
      try { sessionStorage.setItem(SEEN, '1') } catch { /* Nothing to remember it with. */ }
      free()
      if (calm) { setPhase('fade'); timers.push(window.setTimeout(() => setPhase('gone'), 240)); return }
      setPhase('hatch')
      readyGoo(goo.current!)
      timers.push(window.setTimeout(() => {
        setPhase('leave')
        const box = egg.getBoundingClientRect()
        stopGoo = burst(goo.current!, box.left + box.width / 2, box.top + box.height * 0.4, () => { el.dataset.bare = '' }, () => setPhase('gone'))
      }, peek))
    }
    const tick = (now: number) => {
      const passed = Math.min(now - last, 100)
      spent += passed; last = now
      const s = getStatus(), views = getViews(), draws = live && s.phase !== 'failed'
      const built = !draws || (s.phase === 'ready' && views.length > 0 && views.every(v => v.built))
      const loaded = pictures.length ? pictures.filter(p => p.complete).length / pictures.length : 1
      if (built && !builtAt) builtAt = spent
      if (!touring && !toured && (loaded === 1 || built)) void tour()
      const ready = spent > LIMIT || (built && toured && (loaded === 1 || spent - builtAt > 2500))
      const goal = ready ? 1 : draws ? s.value * 0.86 + loaded * 0.1 : loaded * 0.94
      if (calm || eggLanded()) shown += Math.max(0, Math.min((goal - shown) * (ready ? 0.2 : 0.1), calm ? 1 : passed / pace))
      if (ready && shown > 0.985) shown = 1
      show()
      if (letters < LETTER_COUNT && shown >= CUES[letters] && now - dropped >= gap) {
        for (const part of letter[letters++]) part.dataset.in = ''
        dropped = now
      }
      if (shown === 1 && (calm || (letters === LETTER_COUNT && now - dropped > rest))) open()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { done = true; cancelAnimationFrame(frame); stopGoo(); timers.forEach(t => window.clearTimeout(t)); free() }
  }, [])

  if (phase === 'gone') return null
  const hatching = phase === 'hatch' || phase === 'leave'
  return (
    <div ref={root} role="progressbar" aria-label="Loading Dormosaur" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} className={`${css.splash} ${hatching ? css.hatch : ''} ${phase === 'leave' ? css.leave : phase === 'fade' ? css.fade : ''} fixed inset-0 z-[100] overflow-hidden`}>
      <SplashDefs />
      {CLOUDS.map(([n, left, top, width, time]) => (
        <div key={left} aria-hidden className={css.cloud} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, animationDuration: `${time}s` }}>
          <Image src={`/landing/bg/puff-${n}.webp`} alt="" width={470} height={167} sizes="20vw" loading="eager" className="block h-auto w-full" />
        </div>
      ))}
      <div aria-hidden className={css.world}>
        <div data-p className={css.sun} />
        <Image src="/landing/bg/dawn.webp" alt="" width={2400} height={1800} sizes="max(100vw, 150vh)" preload className="absolute inset-0 size-full" />
        <div className={css.haze} />
        <div className={css.nest}><Splashes list="twigs" className={css.twig} /></div>
        <div data-egg className={css.fall}>
          <div className={css.egg}>
            <svg viewBox="0 0 160 196" className="relative block w-full overflow-visible">
              <defs>
                <linearGradient id="egg-shell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFDF3" /><stop offset=".55" stopColor="#FBF1D3" /><stop offset="1" stopColor="#EBD9A9" /></linearGradient>
                <clipPath id="egg-top"><path d={`${CRACK}H170V-20H-10V104Z`} /></clipPath>
                <clipPath id="egg-low"><path d={`${CRACK}H170V210H-10V104Z`} /></clipPath>
                <path id="egg-rays" d="M42 -10l-9 -16M80 -21v-21M118 -10l9 -16" />
              </defs>
              <g className={css.rays} fill="none" strokeLinecap="round">
                <use href="#egg-rays" stroke="#FFFCEF" strokeWidth="24" />
                <use href="#egg-rays" stroke="#104E3F" strokeWidth="13" />
                <use href="#egg-rays" stroke="#FFBD46" strokeWidth="6" />
              </g>
              <ellipse className={css.shadow} cx="80" cy="188" rx="58" ry="8" fill="#6B3E12" opacity=".34" />
              {hatching && <g className={css.top} clipPath="url(#egg-top)"><Shell /></g>}
            </svg>
            <div className={`${css.dormo} ${css.over}`}><Image src="/landing/pose/peek.webp" alt="" width={1440} height={995} sizes="260px" loading="eager" className="block h-auto w-full" /></div>
            <svg viewBox="0 0 160 196" className="absolute inset-0 w-full overflow-visible">
              <g clipPath={hatching ? 'url(#egg-low)' : undefined}><Shell /></g>
              <path data-p className={css.crack} d={CRACK} pathLength={1} fill="none" stroke="#6E5A2A" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" clipPath="url(#egg-all)" />
              <clipPath id="egg-all"><path d={EGG} /></clipPath>
            </svg>
            <div className={`${css.dormo} ${css.over} ${css.paws}`}><Image src="/landing/pose/paws.webp" alt="" width={1440} height={995} sizes="260px" loading="eager" className="block h-auto w-full" /></div>
          </div>
        </div>
        <Image src="/landing/bg/dawn-rim.webp" alt="" width={557} height={115} sizes="30vw" loading="eager" className={css.rim} />
        <Word />
        {MOTES.map(([left, top, size, wait]) => <i key={left} className={css.mote} style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${-wait}s` }} />)}
      </div>
      <Trail />
      <canvas ref={goo} aria-hidden className="absolute inset-0 size-full" />
    </div>
  )
}

/** Picture, left, top, width (all in %) and seconds for one slow sway. */
const CLOUDS = [[0, 6, 4, 13, 19], [1, 70, 2, 15, 23], [2, 38, 7, 9, 27]]
/** Bits of light over the grass: left and top in %, size in px, seconds into its loop. */
const MOTES = [[31, 52, 6, 0], [37, 60, 4, 2.4], [42, 47, 5, 4.1], [56, 45, 6, 1.2], [61, 58, 4, 3.3], [66, 50, 5, 5.2], [47, 66, 5, 3], [53, 63, 4, .6]]
const SPOTS = [[44, 52, 11], [96, 38, 8], [122, 74, 12], [70, 78, 7], [28, 118, 9], [66, 142, 13], [112, 138, 10], [136, 122, 6], [92, 168, 7], [40, 160, 6]]
const Shell = () => (
  <>
    <path d={EGG} fill="none" stroke="#FFFCEF" strokeWidth="24" />
    <path d={EGG} fill="url(#egg-shell)" stroke="#104E3F" strokeWidth="11" paintOrder="stroke" />
    {SPOTS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.86} fill="#34B173" opacity=".8" />)}
    <ellipse cx="50" cy="54" rx="13" ry="24" fill="#fff" opacity=".6" transform="rotate(24 50 54)" />
  </>
)
