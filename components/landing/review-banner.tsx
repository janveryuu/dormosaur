'use client'

import { AnimatePresence, motion, useMotionValue } from 'framer-motion'
import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { useLandingMotion } from './motion'
import css from './reviews.module.css'
import { SceneFrame, still } from './scene-frame'
import { useSeen } from './scroll'
import { ease } from './shared'

export type Act = 'all' | 'scan' | 'time' | 'due' | 'meals' | 'lock'
type Design = {
  bg: string
  ink: string
  mark: string
  /** Puts Dormo on the left. */
  flip?: boolean
  /** The surface the quote is written on, made from the topic itself. */
  card: string
  art: () => ReactNode
}

/** One design per topic. Each has its own ground, picture, quote card and side, and Dormo acts it out in 3D. */
const DESIGNS: Record<Act, Design> = {
  all: { bg: 'linear-gradient(115deg,#0A3A26 0%,#0E5638 55%,#12734A 100%)', ink: '#FFFFFF', mark: '#FFD24A', card: '', art: Party },
  scan: { bg: 'linear-gradient(115deg,#CFE0FF 0%,#DFE9FF 60%,#EEF4FF 100%)', ink: '#0E2244', mark: '#0B6A40', flip: true, card: 'bg-white rounded-[10px] px-7 py-8 sm:px-10 sm:py-9 shadow-[0_26px_44px_-30px_rgb(24_52_110/0.6)]', art: Scanner },
  time: { bg: 'linear-gradient(180deg,#FF9A62 0%,#FFBE78 52%,#FFE0A6 100%)', ink: '#41190A', mark: '#8E2A08', card: '', art: Morning },
  due: { bg: 'linear-gradient(115deg,#2E5BC4 0%,#3F72DE 100%)', ink: '#142A5C', mark: '#1F55C8', flip: true, card: 'bg-[#FFFDF6] rounded-[20px] pl-14 pr-7 py-8 sm:pl-[76px] sm:pr-9 sm:py-9 shadow-[0_26px_44px_-28px_rgb(8_24_74/0.8)]', art: Planner },
  meals: { bg: '#FFD24A', ink: '#432A00', mark: '#A83A12', card: 'bg-[#FFF9E6] rounded-[26px] px-7 py-8 sm:px-10 sm:py-9 shadow-[0_24px_40px_-28px_rgb(110_66_0/0.75)] outline-2 -outline-offset-[12px] outline-dashed outline-[#E9B93A]', art: Table },
  lock: { bg: 'linear-gradient(180deg,#081A30 0%,#133457 60%,#235480 100%)', ink: '#FFFFFF', mark: '#FFD98A', flip: true, card: 'bg-[#23456B]/90 rounded-[34px] px-7 py-8 sm:px-10 sm:py-9 ring-1 ring-white/20 shadow-[0_26px_50px_-26px_rgb(0_0_0/0.8)]', art: Night },
}
const ACTS = Object.keys(DESIGNS) as Act[]
const STILLS = ACTS.map(a => still(`review-${a}`, 1240, 860))

/**
 * The banner above the reviews. The 3D scene stays in place and changes its props, so Dormo never blinks out between
 * topics. The quote and the backdrop change around him.
 */
export function ReviewBanner({ topic, lang, children, by }: { topic: Act; lang?: string; by: ReactNode; children: (mark: string) => ReactNode }) {
  const { animate } = useLandingMotion()
  const act = useMotionValue<string>(topic), [ref, seen] = useSeen<HTMLElement>()
  const d = DESIGNS[topic], plain = !d.card
  useEffect(() => { act.set(topic) }, [act, topic])
  return (
    <figure ref={ref} lang={lang} className="relative isolate mt-6 grid overflow-hidden rounded-[32px] lg:h-[430px] lg:grid-cols-2" style={{ color: d.ink }}>
      {ACTS.map(a => { const Art = DESIGNS[a].art; return <div key={a} aria-hidden data-on={a === topic} className={`${css.back} ${seen && animate ? '' : css.rest} absolute inset-0 -z-10 overflow-hidden`} style={{ background: DESIGNS[a].bg }}><Art /></div> })}
      <div className={`flex min-h-[312px] items-center p-5 pb-0 sm:min-h-[280px] sm:p-9 sm:pb-0 lg:row-start-1 lg:min-h-0 lg:p-10 ${d.flip ? 'lg:col-start-2 lg:pl-2' : 'lg:col-start-1 lg:pr-2'}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={topic} className={`relative w-full ${d.card} ${plain ? 'px-2 sm:px-3' : ''} ${topic === 'all' ? 'pt-[84px] lg:pt-10' : ''}`} initial={{ opacity: 0, y: 16, rotate: plain ? 0 : -1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} transition={{ duration: 0.42, ease, delay: 0.08 }}>
            {topic === 'due' && <Rings />}
            {topic === 'scan' && <Corners />}
            <blockquote className={`text-pretty font-semibold tracking-[-0.022em] ${plain ? 'text-[clamp(1.5rem,2.5vw,2.15rem)] leading-[1.24]' : 'text-[clamp(1.3rem,1.95vw,1.68rem)] leading-[1.34]'}`}><p className={topic === 'due' ? 'bg-[repeating-linear-gradient(180deg,transparent_0_calc(1lh-1.5px),rgb(63_114_222/0.2)_calc(1lh-1.5px)_1lh)]' : ''}>{children(d.mark)}</p></blockquote>
            <figcaption className="mt-5 flex items-center gap-3.5">{by}</figcaption>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className={`${css.stage} relative h-[262px] sm:h-[330px] lg:absolute lg:inset-y-0 lg:left-1/2 lg:h-auto lg:w-1/2 ${d.flip ? 'lg:-translate-x-full' : ''}`}>
        <SceneFrame scene="review" stills={STILLS} step={ACTS.indexOf(topic)} act={act} sizes="(min-width: 1024px) 600px, 100vw" label="Dormo acting out what this review is about." className="absolute inset-0 size-full" />
      </div>
    </figure>
  )
}

const Art = ({ children, fit = 'xMidYMid slice' }: { children: ReactNode; fit?: string }) => <svg viewBox="0 0 1200 430" preserveAspectRatio={fit} className="absolute inset-0 size-full">{children}</svg>
const at = (wait: number, more: Record<string, string> = {}) => ({ '--wait': `${wait}s`, ...more }) as CSSProperties
const FLAGS = ['#FFD24A', '#F391AB', '#7FA9F2', '#FFFFFF', '#69C792', '#F6B25E']

/** Everything: a party with bunting and confetti. */
function Party() {
  return (
    <Art fit="xMidYMin slice">
      <circle cx="900" cy="300" r="330" fill="#1C9A63" opacity=".42" /><circle cx="900" cy="300" r="225" fill="#2DB878" opacity=".4" />
      <path d="M-20 6Q300 74 600 26T1220 10" fill="none" stroke="#fff" strokeWidth="3" opacity=".7" />
      {Array.from({ length: 17 }, (_, i) => { const x = 18 + i * 72, y = x < 600 ? 10 + 50 * Math.sin((x / 600) * Math.PI) * 0.86 + x * 0.027 : 26 - (x - 600) * 0.012; return <g key={i} transform={`translate(${x} ${y})`}><path className={css.swing} style={at(-i * 0.37)} d="M-19 0H19L4 34Q0 40 -4 34Z" fill={FLAGS[i % 6]} /></g> })}
      <g className="max-lg:opacity-40">{Array.from({ length: 22 }, (_, i) => <g key={i} transform={`translate(${590 + ((i * 197) % 610)} 0)`}><rect className={css.fall} style={at(-i * 0.83, { '--time': `${6 + (i % 5)}s`, '--spin': `${i % 2 ? 400 : -340}deg` })} width={i % 3 ? 9 : 13} height={i % 3 ? 15 : 13} rx={i % 3 ? 3 : 6.5} fill={FLAGS[(i * 5) % 6]} opacity=".9" /></g>)}</g>
    </Art>
  )
}

/** Scanning: graph paper seen through the camera, with a beam going over it. */
function Scanner() {
  return (
    <Art>
      <defs><pattern id="rb-grid" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0V34" fill="none" stroke="#7FA5F0" strokeWidth="1.2" opacity=".38" /></pattern><linearGradient id="rb-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1FBF6B" stopOpacity="0" /><stop offset="1" stopColor="#1FBF6B" stopOpacity=".34" /></linearGradient></defs>
      <rect width="1200" height="430" fill="url(#rb-grid)" />
      <g className={css.sweep}><rect y="-96" width="1200" height="96" fill="url(#rb-beam)" /><rect y="-3" width="1200" height="4" fill="#1FBF6B" /></g>
    </Art>
  )
}

/** On time: a clock as big as the morning. */
function Morning() {
  return (
    <Art>
      <g className={css.rays} style={{ transformOrigin: '900px 300px' }}>{Array.from({ length: 18 }, (_, i) => <path key={i} d="M900 300L862 -460H938Z" fill="#FFF3CF" opacity=".26" transform={`rotate(${i * 20} 900 300)`} />)}</g>
      <circle cx="900" cy="300" r="262" fill="#FFF6DF" opacity=".62" /><circle cx="900" cy="300" r="262" fill="none" stroke="#fff" strokeWidth="12" opacity=".85" />
      {Array.from({ length: 60 }, (_, i) => <path key={i} d={i % 5 ? 'M900 52V62' : 'M900 52V78'} stroke="#C25A26" strokeWidth={i % 5 ? 3 : 7} strokeLinecap="round" opacity=".55" transform={`rotate(${i * 6} 900 300)`} />)}
      <g className={css.hand} style={{ transformOrigin: '900px 300px', '--time': '72s' } as CSSProperties}><path d="M900 300V158" stroke="#C25A26" strokeWidth="13" strokeLinecap="round" opacity=".6" /></g>
      <g className={css.hand} style={{ transformOrigin: '900px 300px', '--time': '9s' } as CSSProperties}><path d="M900 300V92" stroke="#C25A26" strokeWidth="8" strokeLinecap="round" opacity=".6" /></g>
      <path d="M0 430V398Q180 356 400 392T860 388T1200 376V430Z" fill="#F0814A" opacity=".5" /><path d="M0 430V414Q260 384 560 412T1200 402V430Z" fill="#D9622F" opacity=".45" />
    </Art>
  )
}

/** Deadlines: a month of boxes being ticked off. */
function Planner() {
  return (
    <Art>
      {Array.from({ length: 40 }, (_, i) => { const x = 26 + (i % 10) * 116, y = 22 + Math.floor(i / 10) * 100, on = (i * 7) % 5 < 2; return (
        <g key={i}><rect x={x} y={y} width="104" height="88" rx="16" fill="#fff" opacity={on ? 0.2 : 0.1} /><rect x={x + 14} y={y + 14} width="26" height="8" rx="4" fill="#fff" opacity=".36" />
          {on && <path className={css.done} style={at((i % 10) * 0.16 + Math.floor(i / 10) * 0.3)} d={`M${x + 34} ${y + 50}l14 14 26 -30`} fill="none" stroke="#FFD24A" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}</g>
      ) })}
    </Art>
  )
}

/** Dorm meals: a checked tablecloth and something warm. */
function Table() {
  return (
    <Art fit="xMidYMax slice">
      <defs><pattern id="rb-cloth" width="68" height="68" patternUnits="userSpaceOnUse"><rect width="68" height="68" fill="#FFF7E2" /><rect width="34" height="68" fill="#E8613C" opacity=".5" /><rect width="68" height="34" fill="#E8613C" opacity=".5" /></pattern></defs>
      <circle cx="880" cy="250" r="250" fill="#FFE38E" /><circle cx="880" cy="250" r="176" fill="#FFEEB8" />
      {[[640, 0], [735, -1.3], [1010, -2.6], [1105, -0.7]].map(([x, w]) => <path key={x} className={css.steam} style={at(w)} d={`M${x} 330c-34 -44 34 -78 0 -122s34 -78 0 -122`} fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" />)}
      <g transform="translate(0 352)"><rect width="1200" height="90" fill="url(#rb-cloth)" /><path d="M0 0H1200V7H0Z" fill="#C94722" opacity=".45" /></g>
    </Art>
  )
}

const STARS = Array.from({ length: 44 }, (_, i) => [(i * 271) % 1200, (i * 113) % 300, 1.5 + (i % 3)] as const)
/** Lock screen: night, with a glow from the phone. */
function Night() {
  return (
    <Art fit="xMidYMax slice">
      {STARS.map(([x, y, r], i) => <circle key={i} className={css.star} style={at(-i * 0.31)} cx={x} cy={y} r={r} fill="#fff" />)}
      <g className="max-lg:hidden"><circle cx="566" cy="74" r="40" fill="#FFF2C4" /><circle cx="549" cy="63" r="35" fill="#0D2440" /></g>
      {[0, -1.07, -2.14].map(w => <circle key={w} className={css.ping} style={at(w)} cx="222" cy="240" r="210" fill="none" stroke="#8FC4FF" strokeWidth="5" />)}
      <path d="M0 430V372Q170 318 340 360T720 346T1200 330V430Z" fill="#0F2C49" /><path d="M0 430V404Q240 366 520 398T1200 380V430Z" fill="#0A2036" />
      {Array.from({ length: 15 }, (_, i) => <rect key={i} className={css.star} style={at(-i * 0.5)} x={40 + i * 80} y={392 + (i % 3) * 9} width="7" height="9" rx="2" fill="#FFD98A" />)}
    </Art>
  )
}

const Rings = () => <span aria-hidden className="absolute bottom-7 left-4 top-7 flex flex-col justify-between sm:left-6">{Array.from({ length: 6 }, (_, i) => <i key={i} className="block size-5 rounded-full bg-[#2E5BC4] shadow-[inset_0_2px_3px_rgb(6_20_66/0.6)]" />)}</span>
const Corners = () => <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute -inset-2 size-[calc(100%+16px)] overflow-visible">{['M0 12V0H7', 'M93 0H100V12', 'M100 88V100H93', 'M7 100H0V88'].map(d => <path key={d} d={d} fill="none" stroke="#1FBF6B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}</svg>
