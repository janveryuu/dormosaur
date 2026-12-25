'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AskScene, BackupScene, GroceryScene, NightScene, OfflineScene, SyllabusScene } from './little-scenes'
import { useLandingMotion } from './motion'
import css from './scenes.module.css'
import { Reveal } from './shared'

type Item = { title: string; body: string; href: string; ground: string; scene: ReactNode; wide?: boolean }
const ITEMS: Item[] = [
  { title: 'Ask Dormo', body: 'Ask when you’re free, what’s due, or what to cook tonight.', href: '/docs/ask-dormo', ground: 'bg-[linear-gradient(160deg,#DDF3E4,#B9E3C9)]', scene: <AskScene />, wide: true },
  { title: 'Syllabus scan', body: 'Pull every exam and due date out of a syllabus or class post.', href: '/docs/tasks', ground: 'bg-[linear-gradient(160deg,#FFEDDC,#FFD3B4)]', scene: <SyllabusScene /> },
  { title: 'Meal plan and groceries', body: 'Pick your meals and get a list of what you still need.', href: '/docs/meal-plan', ground: 'bg-[linear-gradient(160deg,#FFF4CF,#FFE095)]', scene: <GroceryScene /> },
  { title: 'Works offline', body: 'Your timetable, tasks, and recipes open with no signal.', href: '/docs/troubleshooting', ground: 'bg-[linear-gradient(160deg,#E1EFFC,#B9D7F3)]', scene: <OfflineScene /> },
  { title: 'Backed up', body: 'Sign in on a new phone and your week comes back.', href: '/docs/account', ground: 'bg-[linear-gradient(160deg,#FCE8EC,#F5C6D1)]', scene: <BackupScene /> },
]

export function MoreFeatures() {
  return (
    <section className="relative z-10 -mt-10 rounded-t-[40px] bg-white px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1176px]">
        <Reveal><h2 className="max-w-[16ch] text-balance px-1 text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.04em]">Small things that save your week.</h2></Reveal>
        <ul className="mt-9 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {ITEMS.map(item => <Card key={item.title} {...item} />)}
          <NightCard />
        </ul>
      </div>
    </section>
  )
}

/** True while the card is on screen, so the drawings rest when nobody is looking. */
function useOnScreen() {
  const ref = useRef<HTMLLIElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.25 })
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, on] as const
}

const CARD = 'group relative flex flex-col overflow-hidden rounded-[30px] transition-transform duration-300 ease-out has-[a:hover]:-translate-y-1'
function Title({ href, title, body, className = '' }: { href: string; title: string; body: string; className?: string }) {
  return (
    <div className={`px-6 pb-6 pt-4 ${className}`}>
      <h3 className="text-[20px] font-bold tracking-[-0.02em]">
        <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-[30px] focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-[#0E7A4A]">
          {title.slice(0, title.lastIndexOf(' ') + 1)}<span className="whitespace-nowrap">{title.slice(title.lastIndexOf(' ') + 1)}<ArrowRight aria-hidden className="ml-1.5 inline-block size-[18px] align-[-3px] transition-transform duration-200 group-hover:translate-x-1" strokeWidth={2.4} /></span>
        </Link>
      </h3>
      <p className="mt-1 text-pretty text-[15.5px] leading-[1.45] opacity-85">{body}</p>
    </div>
  )
}

function Card({ title, body, href, ground, scene, wide }: Item) {
  const [ref, on] = useOnScreen(), { animate } = useLandingMotion()
  return (
    <li ref={ref} className={`${CARD} ${ground} text-[#0A1710] ${wide ? 'sm:col-span-2' : ''}`}>
      <div aria-hidden className={`${css.scene} ${animate ? (on ? css.play : '') : css.done} h-[236px] ${wide ? '' : 'px-4 pt-5'}`}>{scene}</div>
      <Title href={href} title={title} body={body} />
    </li>
  )
}

function NightCard() {
  const [ref, on] = useOnScreen(), { animate } = useLandingMotion()
  const [choice, setChoice] = useState<boolean | null>(null), [shown, setShown] = useState(false)
  // Falls asleep by itself once, then listens to the visitor.
  useEffect(() => {
    if (!on || shown) return
    const id = window.setTimeout(() => setShown(true), animate ? 1100 : 0)
    return () => window.clearTimeout(id)
  }, [on, shown, animate])
  const dark = choice ?? shown
  return (
    <li ref={ref} className={`${CARD} bg-[linear-gradient(160deg,#CFE6FB,#A8CFF2)] transition-colors duration-500 isolate sm:col-span-2 ${dark ? 'text-white' : 'text-[#0A1710]'}`}>
      <div aria-hidden className={`absolute inset-0 -z-10 bg-[linear-gradient(160deg,#0B1B33,#1F3F63)] transition-opacity duration-500 ${dark ? '' : 'opacity-0'}`}>
        <svg className="size-full">{Array.from({ length: 18 }, (_, i) => <circle key={i} cx={`${(i * 53) % 97}%`} cy={`${(i * 29) % 90}%`} r={i % 4 ? 1.3 : 2.1} fill="#fff" opacity={0.4 + (i % 3) * 0.25} />)}</svg>
      </div>
      <div aria-hidden className="relative -z-10 h-[262px] sm:absolute sm:inset-0 sm:h-auto"><NightScene dark={dark} /></div>
      <button type="button" role="switch" aria-checked={dark} aria-label="Preview dark mode" onClick={() => setChoice(!dark)}
        className={`absolute right-9 top-[34px] z-10 h-[44px] w-[80px] cursor-pointer rounded-full p-[5px] shadow-[inset_0_3px_8px_rgb(8_30_55/0.25)] outline-offset-4 transition-colors duration-500 focus-visible:outline-3 focus-visible:outline-white active:scale-[0.97] sm:left-6 sm:right-auto sm:top-8 sm:h-[62px] sm:w-[116px] sm:p-[7px] ${dark ? 'bg-[#35557F]' : 'bg-[#7DB8EC]'}`}>
        <span className={`relative block aspect-square h-full rounded-full shadow-[0_5px_12px_-3px_rgb(8_30_55/0.6)] transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)] ${dark ? 'translate-x-9 bg-[#FBF1CF] sm:translate-x-[54px]' : 'bg-[#FFD24A]'}`}>
          {[[24, 24, 26], [60, 52, 18], [32, 66, 12]].map(([l, t, s]) => <i key={l} className={`absolute rounded-full bg-[#E5D5A0] transition-opacity duration-500 ${dark ? '' : 'opacity-0'}`} style={{ left: `${l}%`, top: `${t}%`, width: `${s}%`, height: `${s}%` }} />)}
        </span>
      </button>
      <Title href="/docs/today" title="Dark mode" body="Easier on your eyes when you check tomorrow in bed." className="sm:mt-auto sm:max-w-[44%]" />
    </li>
  )
}
