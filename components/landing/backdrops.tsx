'use client'

import { motion, useTransform, type MotionValue } from 'framer-motion'
import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'
import css from './backdrops.module.css'
import { useLandingMotion } from './motion'
import { useSeen } from './scroll'

/**
 * The places behind each section: Dormo's campus, modelled and photographed by scripts/landing-3d/campus.py.
 * They are plain pictures with a few things drifting over them, so they cost almost nothing on any phone.
 */
function Backdrop({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const { animate } = useLandingMotion()
  const [ref, seen] = useSeen<HTMLDivElement>()
  return <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${seen && animate ? '' : css.still} ${className}`} style={style}>{children}</div>
}

/** A wide landscape standing on the bottom edge. It never gets narrower than `min`, so phones see its middle. */
function Land({ name, w, h, min = 1040, preload = false, className = '', style }: { name: string; w: number; h: number; min?: number; preload?: boolean; className?: string; style?: CSSProperties }) {
  return <Image src={`/landing/bg/${name}.webp`} alt="" width={w} height={h} sizes={`max(100vw, ${min}px)`} preload={preload} className={`absolute bottom-0 left-1/2 h-auto max-w-none -translate-x-1/2 ${className}`} style={{ width: `max(100%, ${min}px)`, ...style }} />
}

const PUFF = [[470, 167], [472, 178], [444, 184]] as const
function Puff({ kind, className, time, far, style }: { kind: 0 | 1 | 2; className: string; time: number; far: number; style?: CSSProperties }) {
  const [w, h] = PUFF[kind]
  return <div className={`absolute ${className}`} style={style}><div className={css.drift} style={{ '--time': `${time}s`, '--far': `${far}px` } as CSSProperties}><Image src={`/landing/bg/puff-${kind}.webp`} alt="" width={w} height={h} sizes="260px" className="h-auto w-full" /></div></div>
}

export function HeroBackdrop() {
  return (
    <Backdrop className="bg-[linear-gradient(180deg,#BFE3F4_0%,#D6EDF0_38%,#DDEFE8_68%,#DDEFE2_100%)]">
      <div className="absolute -right-[12vw] -top-[22vw] size-[62vw] rounded-full bg-[radial-gradient(closest-side,#FFF6D8_0%,rgb(255_246_216/0.55)_35%,rgb(255_246_216/0)_100%)] max-lg:size-[120vw]" />
      <Puff kind={0} time={46} far={34} className="left-[3%] top-[11%] w-[190px] opacity-90 max-sm:-left-[14%] max-sm:top-[9%] max-sm:w-[130px]" />
      <Puff kind={2} time={62} far={46} className="left-[39%] top-[9%] w-[150px] opacity-80 max-sm:left-[74%] max-sm:top-[7%] max-sm:w-[120px]" />
      <Puff kind={1} time={54} far={40} className="right-[2%] top-[8%] w-[230px] max-lg:hidden" />
      <Puff kind={1} time={70} far={56} className="left-[25%] top-[23%] w-[92px] opacity-60 max-lg:hidden" />
      <Land name="hero" w={2400} h={800} min={1120} preload className="-bottom-[5.5vw] max-lg:-bottom-6 max-lg:left-[62%]" />
      {/* A little mist, so the small print stays easy to read over the trees. */}
      <div className="absolute bottom-[10%] left-[-4%] h-[34%] w-[46%] bg-[radial-gradient(closest-side,rgb(224_240_232/0.94)_30%,rgb(224_240_232/0))] max-lg:hidden" />
    </Backdrop>
  )
}

// Morning, noon, sunset, night.
const SKIES = [
  'linear-gradient(180deg,#A9DBF3 0%,#CBE9F1 40%,#DDEFE8 72%)',
  'linear-gradient(180deg,#FFE08A 0%,#FFEBB4 38%,#FFF3CF 72%)',
  'linear-gradient(180deg,#F59E8B 0%,#FBBE9E 38%,#FFD9BE 72%)',
  'linear-gradient(180deg,#081A30 0%,#122E4D 45%,#1D3C5E 78%)',
]
// Where the sun stands, in percent of the section. The last one is the moon's turn.
const SUN = [[17, 40], [47, 21], [51, 40], [58, 92]] as const, MOON = [[4, 96], [10, 80], [20, 50], [46, 22]] as const
// On phones and tablets the words are on top, so they keep to the sky beside the phone.
const SUN_LOW = [[16, 41], [84, 42], [85, 45], [90, 92]] as const, MOON_LOW = [[4, 96], [8, 80], [12, 62], [83, 43]] as const

export function DayBackdrop({ step }: { step: number }) {
  return (
    <Backdrop>
      {SKIES.map((bg, i) => <div key={bg} className="absolute inset-0 transition-opacity duration-[900ms]" style={{ background: bg, opacity: i === step ? 1 : 0 }} />)}
      <div className={`${css.twinkle} absolute inset-0`}><Stars show={step === 3} /></div>
      <Orb at={SUN[step]} low={SUN_LOW[step]} className="bg-[radial-gradient(circle,#FFF9E3_0%,#FFF1B8_27%,rgb(255_236_170/0.5)_30%,rgb(255_236_170/0)_70%)]" show={step < 3} />
      <Orb at={MOON[step]} low={MOON_LOW[step]} className="bg-[radial-gradient(circle,#FFF8DE_0%,#F6EBC4_21%,rgb(200_220_255/0.32)_23%,rgb(200_220_255/0)_66%)]" show={step === 3} />
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: step === 3 ? 0.13 : step === 2 ? 0.72 : 0.95 }}>
        <Puff kind={1} time={58} far={44} className="left-[4%] top-[15%] w-[210px] max-sm:-left-[16%] max-sm:top-[36%] max-sm:w-[130px]" />
        <Puff kind={0} time={72} far={52} className="left-[53%] top-[10%] w-[170px] max-lg:left-[72%] max-lg:top-[29%] max-sm:left-[78%] max-sm:top-[39%] max-sm:w-[110px]" />
        <Puff kind={2} time={64} far={40} className="right-[3%] top-[24%] w-[130px] opacity-80 max-lg:hidden" />
      </div>
      {SKIES.map((_, i) => <div key={i} className="absolute inset-0 transition-opacity duration-[900ms]" style={{ opacity: i === step ? 1 : 0 }}><Land name={`day-${i}`} w={2400} h={960} min={1180} className="lg:left-[46%] lg:-bottom-[3vw] lg:!w-[110%]" /></div>)}
      {/* Keeps the words calm where they cross the hills. */}
      <div className="absolute inset-y-0 right-0 w-[48%] transition-colors duration-700 max-lg:hidden [mask-image:linear-gradient(to_right,transparent,black_30%),linear-gradient(to_bottom,black_70%,transparent_92%)] [mask-composite:intersect]" style={{ backgroundColor: ['rgb(221 239 232 / .62)', 'rgb(255 243 207 / .62)', 'rgb(255 217 190 / .62)', 'rgb(20 45 72 / .6)'][step] }} />
    </Backdrop>
  )
}

function Orb({ at, low, className, show }: { at: readonly [number, number]; low: readonly [number, number]; className: string; show: boolean }) {
  return <div className="absolute inset-0 transition-transform duration-[1100ms] ease-[cubic-bezier(0.45,0,0.2,1)] [transform:translate3d(var(--lx),var(--ly),0)] lg:[transform:translate3d(var(--x),var(--y),0)]" style={{ '--x': `${at[0]}%`, '--y': `${at[1]}%`, '--lx': `${low[0]}%`, '--ly': `${low[1]}%` } as CSSProperties}><div className={`size-[min(24vw,300px)] min-h-[170px] min-w-[170px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-700 ${show ? '' : 'opacity-0'} ${className}`} /></div>
}

const STARS = Array.from({ length: 46 }, (_, i) => [(i * 61.8) % 100, (i * 37.7) % 58, i % 6 ? 1.3 : 2.2] as const)
function Stars({ show, className = '' }: { show: boolean; className?: string }) {
  return <svg className={`absolute inset-0 size-full transition-opacity duration-700 ${show ? '' : 'opacity-0'} ${className}`}>{STARS.map(([x, y, r], i) => <circle key={i} cx={`${x.toFixed(1)}%`} cy={`${y.toFixed(1)}%`} r={r} fill="#fff" opacity={0.35 + (i % 4) * 0.2} />)}</svg>
}

// Classes on their way to the week: left %, top %, width, height, colour, tilt.
const TILES = [
  [42, 17, 104, 52, '#7FA9F2', -9], [94, 20, 92, 66, '#69C792', 8], [37, 63, 80, 42, '#F6B25E', 7], [96, 57, 108, 50, '#F391AB', -7],
  [3, 14, 86, 46, '#5FC4C6', 10], [24, 86, 96, 48, '#F391AB', -6], [57, 9, 70, 38, '#F6B25E', 5], [6, 78, 74, 56, '#7FA9F2', -8],
] as const

export function ScanBackdrop({ progress }: { progress: MotionValue<number> }) {
  const near = useTransform(progress, [0, 1], [110, -150]), far = useTransform(progress, [0, 1], [50, -70]), bank = useTransform(progress, [0, 1], [46, 0])
  return (
    <Backdrop className="bg-[linear-gradient(180deg,#C6D9FB_0%,#DBE6FD_36%,#EDF2FF_74%)]">
      <div className="absolute left-[68%] top-[46%] size-[min(92vw,1080px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#FFFFFF_0%,rgb(255_255_255/0.7)_40%,rgb(255_255_255/0)_100%)] max-lg:left-1/2 max-lg:top-[64%]" />
      <Puff kind={2} time={60} far={44} className="left-[30%] top-[10%] w-[170px] max-lg:left-[74%] max-lg:top-[39%] max-sm:w-[110px]" />
      <Puff kind={0} time={74} far={36} className="right-[2%] top-[33%] w-[150px] opacity-90 max-lg:hidden" />
      {[TILES.slice(0, 4), TILES.slice(4)].map((set, k) => (
        <motion.div key={k} className={`absolute inset-0 ${k ? 'opacity-45' : 'opacity-80'} max-lg:opacity-40`} style={{ y: k ? far : near }}>
          {set.map(([x, y, w, h, c, tilt], i) => (
            <div key={i} className={`${css.float} absolute rounded-[13px] max-lg:scale-75 ${y < 30 ? 'max-lg:hidden' : ''}`} style={{ left: `${x}%`, top: `${y}%`, width: w, height: h, marginLeft: -w / 2, background: `linear-gradient(160deg, color-mix(in srgb, ${c} 62%, #fff), color-mix(in srgb, ${c} 88%, #fff))`, boxShadow: `inset 0 1.5px 0 rgb(255 255 255 / .75), 0 18px 26px -18px color-mix(in srgb, ${c} 70%, #1b2c55)`, '--tilt': `${tilt}deg`, '--time': `${7 + i * 1.6}s`, '--wait': `${-i * 2}s` } as CSSProperties}>
              <span className="absolute left-3 top-3 h-[7px] w-[46%] rounded-full bg-white/80" /><span className="absolute left-3 top-[27px] h-[5px] w-[30%] rounded-full bg-white/60" />
            </div>
          ))}
        </motion.div>
      ))}
      <motion.div className="absolute inset-0" style={{ y: bank }}><Land name="clouds" w={2400} h={620} min={1240} className="lg:-bottom-[2vw]" /></motion.div>
    </Backdrop>
  )
}

const FLIES = Array.from({ length: 16 }, (_, i) => ({ x: (i * 38.2 + 4) % 100, y: 42 + ((i * 23.6) % 48), time: 8 + (i % 5) * 1.7, wait: -i * 1.3, s: i % 3 ? 4 : 6 }))

export function CirclesBackdrop({ progress }: { progress: MotionValue<number> }) {
  const left = useTransform(progress, [0.12, 0.6], ['-64%', '-31%']), right = useTransform(progress, [0.12, 0.6], ['64%', '31%'])
  const lit = useTransform(progress, [0.5, 0.72], [0, 1]), size = useTransform(progress, [0.5, 0.75], [0.8, 1])
  const ring = 'absolute left-1/2 top-[59%] size-[min(74vw,580px)] -ml-[calc(min(74vw,580px)/2)] -mt-[calc(min(74vw,580px)/2)] rounded-full border'
  return (
    <Backdrop className="bg-[linear-gradient(180deg,#071A14_0%,#0D2A20_46%,#12382A_80%)]">
      <div className={`${css.twinkle} absolute inset-0`}><Stars show /></div>
      <Land name="garden" w={2400} h={1100} min={1160} className="sm:max-lg:!w-[1840px]" />
      <motion.div className={`${ring} border-[#7DE0C4]/40 bg-[radial-gradient(closest-side,rgb(110_220_190/0.02)_45%,rgb(110_220_190/0.2)_100%)]`} style={{ x: left }} />
      <motion.div className={`${ring} border-[#FFB596]/40 bg-[radial-gradient(closest-side,rgb(255_170_140/0.02)_45%,rgb(255_170_140/0.2)_100%)]`} style={{ x: right }} />
      <motion.div className="absolute left-1/2 top-[56%] h-[min(80vw,640px)] w-[min(60vw,480px)] rounded-full bg-[radial-gradient(closest-side,rgb(255_214_110/0.5),rgb(255_214_110/0)_100%)]" style={{ x: '-50%', y: '-50%', opacity: lit, scale: size }} />
      {FLIES.map((f, i) => (
        <div key={i} className={`${css.fly} absolute ${i % 2 ? 'max-lg:hidden' : ''}`} style={{ left: `${f.x.toFixed(1)}%`, top: `${f.y.toFixed(1)}%`, '--time': `${f.time}s`, '--wait': `${f.wait}s` } as CSSProperties}>
          <div className={`${css.blink} rounded-full bg-[#FFF3B0]`} style={{ width: f.s, height: f.s, boxShadow: '0 0 12px 4px rgb(255 224 120 / .55)', '--blink': `${2.6 + (i % 4) * 0.9}s`, '--wait': `${f.wait}s` } as CSSProperties} />
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(to_top,rgb(6_22_16/0.88),rgb(6_22_16/0.55)_45%,transparent)]" />
    </Backdrop>
  )
}

/** Noon on campus, behind the install steps. */
export function InstallBackdrop() {
  return (
    <Backdrop className="bg-[linear-gradient(180deg,#FFD968_0%,#FFE79E_40%,#FFF3CF_74%)]">
      <div className="absolute left-[78%] top-[4%] size-[min(120vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#FFFDF0_0%,rgb(255_250_224/0.6)_38%,rgb(255_250_224/0)_100%)]" />
      <Puff kind={1} time={58} far={36} className="right-[4%] top-[9%] w-[210px] max-sm:-right-[12%] max-sm:w-[140px]" />
      <Puff kind={2} time={70} far={44} className="left-[40%] top-[14%] w-[150px] opacity-90 max-lg:left-[2%] max-sm:hidden" />
      <Land name="day-1" w={2400} h={960} min={1180} className="max-lg:left-[30%] lg:-bottom-8 lg:left-[57%] lg:!w-[118%]" />
    </Backdrop>
  )
}
