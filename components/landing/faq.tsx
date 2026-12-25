'use client'

import { useMotionValue } from 'framer-motion'
import { ArrowRight, ArrowUp, Check, Plus } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState, type CSSProperties } from 'react'
import { useLandingMotion } from './motion'
import type { Feel } from './world/dormo'
import { SceneFrame, still } from './scene-frame'
import css from './scenes.module.css'
import { Reveal } from './shared'

/** How Dormo feels about each answer, for the live scene. */
const FEEL: Record<Pose, Feel> = { wave: 'glad', cheer: 'laugh', think: 'think', wink: 'wink', show: 'proud', shrug: 'unsure', calm: 'soft' }
const STILLS = [still('chat', 1200, 1056)]
type Pose = 'wave' | 'cheer' | 'think' | 'wink' | 'show' | 'shrug' | 'calm'
/** `lead` is the short answer. `more` is the rest of it. */
type Item = { q: string; pose: Pose; lead: string; more?: string; plans?: boolean; doc?: { href: string; label: string } }

const FAQS: Item[] = [
  { q: 'Can I import my class schedule from a photo?', pose: 'wave', lead: 'Yes. Use a photo of your registration form, a portal screenshot, a PDF up to 3 MB, or pasted text.', more: 'Dormosaur pulls out class times and rooms and flags details to double check. Review the results before saving. Dormosaur skips duplicate classes and sets alarms for the classes you confirm.', doc: { href: '/docs/import', label: 'Read the import guide' } },
  { q: 'Is Dormosaur free?', pose: 'show', lead: 'Dormosaur is free to download and has no ads.', plans: true },
  { q: 'Why is it an APK and not on the Play Store?', pose: 'think', lead: 'While we prepare store listings, you can download the signed APK directly from Dormosaur.', more: 'It works on Android 8 or later. Install updates over your existing app to keep your data.', doc: { href: '/docs/install', label: 'Read the install guide' } },
  { q: 'Does it work offline?', pose: 'cheer', lead: 'Yes. You can check your saved timetable, tasks, and recipes offline. Scheduled class alarms still ring.', more: 'Connect to the internet to sign in, run AI scans, use Ask Dormo, or sync changes.' },
  { q: 'Will it remind me before class?', pose: 'wink', lead: 'Yes. Dormosaur sets an alarm for each class you add.', more: 'On the free plan, it rings 15 minutes before class. With Pro, you can also choose 30 or 60 minutes. You can turn off an alarm for a single class and keep the class in your schedule.', doc: { href: '/docs/alarms', label: 'Read the class alarms guide' } },
  { q: 'Does it have home screen widgets?', pose: 'shrug', lead: 'You can preview upcoming live widgets in the app.', more: 'For now, save your schedule as a wallpaper in List or Timetable view, with or without room numbers. You can also share your schedule as an image or text.', doc: { href: '/docs/wallpaper-widgets', label: 'See wallpaper and widgets' } },
  { q: 'Is my data private?', pose: 'calm', lead: 'Dormosaur never sells student timetables or shares them with advertisers or data brokers.', more: 'Your account backs up your classes, alarms, tasks, and meal plans so you can recover them after reinstalling or switching phones. We process scan files to read your classes or due dates.', doc: { href: '/docs/privacy', label: 'Read privacy and data details' } },
  { q: 'Can I use it on iPhone or a computer?', pose: 'cheer', lead: 'Yes. Open app.dormosaur.xyz in Safari, Chrome, or any browser and sign in.', more: 'On iPhone, tap Share, then Add to Home Screen, so it opens full screen and can send class alarms (iOS 16.4 or later). Home screen widgets and schedule wallpapers need the Android app. Your account syncs, so you can switch between phone and browser anytime.' },
]
const FREE = ['Your schedule, tasks, and all 200 recipes', 'Class alarms 15 minutes before class', 'A meal plan for the next 3 days', '3 AI schedule scans, 3 syllabus scans, and 15 Ask Dormo messages a day']
const PRO = ['Unlimited scans', '100 Ask Dormo messages a day', 'Alarms 30 or 60 minutes before class', 'Weekly meal planning with grocery list export', 'Extra wallpaper themes without a watermark']

/** Questions as a chat with Dormo. Tapping one sends it, and his answer opens underneath. */
export function Faq() {
  const { animate } = useLandingMotion()
  const [open, setOpen] = useState([0]), [asked, setAsked] = useState(false)
  const act = useMotionValue('glad/0'), count = useRef(0)
  // Like any chat, earlier answers stay, so the page never jumps under the visitor's thumb.
  const ask = (i: number) => { if (!open.includes(i)) act.set(`${FEEL[FAQS[i].pose]}/${++count.current}`); setOpen(o => o.includes(i) ? o.filter(x => x !== i) : [...o, i]); setAsked(true) }
  return (
    <section id="faq" className="scroll-mt-24 bg-[#E3F0F7] px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-[1176px] gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        <Reveal className="px-1">
          <div className="lg:sticky lg:top-28">
            <div className="max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:items-center">
              <div>
                <h2 className="max-w-[10ch] text-balance text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.04em]">Before you download</h2>
                <p className="mt-4 max-w-[30ch] text-pretty text-[16.5px] leading-[1.5] text-[#31444F]">Tap a question and Dormo will answer it.</p>
                <Link href="/docs" className="group mt-3 inline-flex min-h-11 items-center gap-1.5 text-[15.5px] font-semibold text-[#0B6A40] underline-offset-4 hover:underline">Browse all help guides<ArrowRight aria-hidden className="size-[17px] transition-transform group-hover:translate-x-1" strokeWidth={2.4} /></Link>
              </div>
              <div className="relative -mr-3 w-[clamp(150px,42vw,300px)] lg:mr-0 lg:mt-3 lg:w-[min(100%,470px)]">
                <span aria-hidden className="absolute inset-x-[4%] bottom-0 h-[24%] rounded-[50%] bg-[#BFE0CC]" />
                <SceneFrame scene="chat" stills={STILLS} act={act} sizes="470px" label="Dormo, listening to your question." className="aspect-[150/132] w-full" />
              </div>
            </div>
          </div>
        </Reveal>

        <ul className="flex flex-col gap-2.5">
          {FAQS.map((item, i) => {
            const on = open.includes(i), typed = on && asked && animate
            return (
              <li key={item.q} className="flex flex-col">
                <button type="button" aria-expanded={on} aria-controls={`answer-${i}`} onClick={() => ask(i)}
                  className={`group flex min-h-14 max-w-full cursor-pointer items-center gap-3 self-end rounded-[26px] py-2.5 pl-5 pr-2.5 text-left text-[16.5px] font-semibold leading-snug tracking-[-0.01em] outline-offset-2 transition-[background-color,color,border-radius,transform] duration-200 focus-visible:outline-3 focus-visible:outline-[#0E7A4A] active:scale-[0.985] sm:text-[17.5px] ${on ? 'rounded-br-[8px] bg-[#0B6A40] text-white' : 'bg-white text-[#0A1710] hover:bg-[#FFF3CF]'}`}>
                  {item.q}
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-200 ${on ? 'bg-white/[0.16]' : 'bg-[#FFD24A] text-[#3D2B00]'}`}>{on ? <Plus aria-hidden className="size-[18px] rotate-45" strokeWidth={2.6} /> : <ArrowUp aria-hidden className="size-[18px]" strokeWidth={2.6} />}</span>
                </button>
                <div id={`answer-${i}`} inert={!on} className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className={`min-h-0 overflow-hidden transition-[visibility] duration-300 ${on ? '' : 'invisible'}`}>
                    <div className="flex items-start gap-2.5 pb-3 pt-2.5">
                      <span aria-hidden className="relative size-11 shrink-0 overflow-hidden rounded-full bg-[#FFD24A] max-sm:size-9 lg:hidden"><Image src={`/landing/pose/${item.pose}.webp`} alt="" width={1440} height={1312} sizes="90px" className="absolute left-1/2 top-[-11px] h-auto w-[86px] max-w-none -translate-x-1/2 max-sm:top-[-9px] max-sm:w-[70px]" /></span>
                      <div className="relative min-w-0 max-w-[600px]">
                        {typed && <span aria-hidden className={`${css.typing} absolute left-0 top-0 flex h-12 items-center gap-1.5 rounded-[22px] rounded-tl-[8px] bg-white px-5`}>{[0, 0.18, 0.36].map(d => <i key={d} className={`${css.dot} size-2 rounded-full bg-[#0B6A40]`} style={{ '--at': `${d}s` } as CSSProperties} />)}</span>}
                        <div className={`rounded-[26px] rounded-tl-[8px] bg-white p-5 text-[#22343D] sm:p-6 ${typed ? css.reply : ''}`}><Answer item={item} /></div>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function Answer({ item }: { item: Item }) {
  return (
    <>
      <p className="text-pretty text-[17.5px] font-semibold leading-[1.45] tracking-[-0.01em] text-[#0A1710]">{item.lead}</p>
      {item.more && <p className="mt-2.5 text-pretty text-[16px] leading-[1.62]">{item.more}</p>}
      {item.plans && (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Plan name="Free plan" list={FREE} className="bg-[#EAF5EE]" tick="bg-[#34C77B] text-[#052414]" />
            <Plan name="Dormosaur Pro" list={PRO} className="bg-[#FFF3CF]" tick="bg-[#FFD24A] text-[#3D2B00]" />
          </div>
          <p className="mt-4 text-pretty text-[16px] leading-[1.6]">You can try Pro free for 7 days. Plans do not renew automatically. Pay with GCash, Maya, MariBank, or GoTyme.</p>
        </>
      )}
      {item.doc && <Link href={item.doc.href} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[15.5px] font-semibold text-[#0B6A40] underline-offset-4 hover:underline">{item.doc.label}<ArrowRight aria-hidden className="size-4" strokeWidth={2.4} /></Link>}
    </>
  )
}

function Plan({ name, list, className, tick }: { name: string; list: string[]; className: string; tick: string }) {
  return (
    <div className={`rounded-[20px] p-4 ${className}`}>
      <h3 className="text-[16.5px] font-bold text-[#0A1710]">{name}</h3>
      <ul className="mt-2.5 space-y-2 text-[15px] leading-[1.4]">{list.map(t => <li key={t} className="flex gap-2.5"><span className={`mt-px grid size-5 shrink-0 place-items-center rounded-full ${tick}`}><Check aria-hidden className="size-3" strokeWidth={3.4} /></span>{t}</li>)}</ul>
    </div>
  )
}
