'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { AlarmClock, ArrowDown, CalendarCheck, CookingPot, ScanLine, Smartphone, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { ReviewBanner } from './review-banner'
import { ease, Reveal } from './shared'

/**
 * Testimonials gathered from Dormosaur users.
 * Only add a quote here once the person has written or approved it.
 */
type Topic = 'scan' | 'time' | 'due' | 'meals' | 'lock'
/** `key` is the part of the quote to mark, copied exactly. */
type Quote = { name: string; role?: string; lang?: string; quote: string; key: string; topic?: Topic }

const QUOTES: Quote[] = [
  { name: 'Patrick Mercado', topic: 'scan', key: 'Took a photo of my registration form and my whole week was there.', quote: 'I thought I’d have to type in every subject. Took a photo of my registration form and my whole week was there. Thanks for making that part easy.' },
  { name: 'Jelo Belen', role: 'Working student, Italy', lang: 'tl', key: 'ni introduce ko din si Dormosaur dito sa mga ka work ko sa italy', quote: 'solid yung app mo man ahh ni introduce ko din si Dormosaur dito sa mga ka work ko sa italy na working student! soliddd' },
  { name: 'Vince Pineda', topic: 'time', key: 'that 30-minute reminder is clutch.', quote: 'Bro, that 30-minute reminder is clutch. For my 7:30 class, it’s basically my cue to put my shoes on and leave.' },
  { name: 'Kaye Villareal', topic: 'meals', key: 'thank you for the meals I can actually make in it.', quote: 'All I have in my dorm is a rice cooker, so thank you for the meals I can actually make in it. I was getting tired of instant noodles.' },
  { name: 'Denise Chua', topic: 'lock', key: 'now it takes like two seconds to check.', quote: 'Putting my schedule on my lock screen was such a good idea. I still forget my Tuesday room number, but now it takes like two seconds to check.' },
  { name: 'Josh Macapagal', topic: 'due', key: 'Seeing the dates together helped me figure out what to start first.', quote: 'Thanks for making this, man. I had a lab report and two assignments due in the same week. Seeing the dates together helped me figure out what to start first.' },
  { name: 'Benzel Delmo', topic: 'scan', lang: 'tl', key: 'buo na agad yung schedule ko for the whole week', quote: 'Angas ng gawa mo sa Dormosaur, bro. Pinicturan ko lang yung reg form ko, buo na agad yung schedule ko for the whole week, may alarm pa bago bawat klase.' },
  { name: 'Abby Manalo', topic: 'meals', key: 'the meal ideas save me from staring into the fridge', quote: 'Thank youuu for making Dormosaur. I can finally keep track of my classes, and the meal ideas save me from staring into the fridge wondering what to cook.' },
  { name: 'Shindarry Lopez', topic: 'time', lang: 'tl', key: 'Isang tingin lang alam ko na yung next class ko', quote: 'Palooo Dormosaur! Super helpful talaga. Isang tingin lang alam ko na yung next class ko, yung room, at kung anong deadline yung hahabulin ko this week.' },
  { name: 'Rachel Soriano', topic: 'lock', key: 'Now it’s my wallpaper.', quote: 'My schedule used to be a screenshot buried somewhere in my camera roll. Now it’s my wallpaper. Honestly, that alone was worth setting up.' },
  { name: 'Adrian Dizon', topic: 'due', key: 'I’m terrible at remembering when it’s due.', quote: 'I’m good at remembering that I have an assignment. I’m terrible at remembering when it’s due. Having the deadlines in Dormosaur helps a lot.' },
  { name: 'Lance David', topic: 'time', key: 'I check it almost every day.', quote: 'I use Dormosaur to check if I’ve got enough time for lunch between classes. It’s a small thing, but I check it almost every day.' },
  { name: 'Camille Ong', topic: 'meals', key: 'the meal ideas are what I keep coming back for.', quote: 'I got Dormosaur for my class schedule, but the meal ideas are what I keep coming back for. Especially on nights when I’m tired and can’t decide what to eat.' },
  { name: 'Trish Valdez', topic: 'due', key: 'makes me smile every time.', quote: 'The little Dormo cheer when I check off a task makes me smile every time. Especially when it’s the assignment I’ve been putting off all week.' },
  { name: 'Nicole Evangelista', topic: 'meals', key: 'I love that it does both.', quote: 'I opened Dormosaur to see what time my next class was and ended up finding something to cook for dinner. I love that it does both.' },
  { name: 'Anton Salazar', topic: 'time', key: 'I can check what class is next while I’m walking out of the dorm', quote: 'I like how straightforward it is. I can check what class is next while I’m walking out of the dorm and get on with my morning.' },
  { name: 'Kyle Santiago', topic: 'due', key: 'exactly what I needed this semester.', quote: 'Honestly, thanks for building this. Having my class schedule and deadlines together is exactly what I needed this semester.' },
  { name: 'Jamie Aquino', topic: 'time', key: 'makes my mornings a little less chaotic.', quote: 'Dormosaur makes my mornings a little less chaotic. I check when I need to leave for class, and if I’m already thinking about dinner, I can find an idea there too.' },
]

type Look = { label: string; icon: LucideIcon; mark: string; egg: string; spot: string; ink: string }
const LOOKS: Record<Topic, Look> = {
  scan: { label: 'Scanning', icon: ScanLine, mark: '#CDEFD9', egg: '#BFE8CF', spot: '#7CC79B', ink: '#0B5E39' },
  time: { label: 'On time', icon: AlarmClock, mark: '#FFDCCB', egg: '#FFD2BD', spot: '#F39B77', ink: '#97401C' },
  due: { label: 'Deadlines', icon: CalendarCheck, mark: '#D6E4FF', egg: '#CADCFD', spot: '#86AAEE', ink: '#234C99' },
  meals: { label: 'Dorm meals', icon: CookingPot, mark: '#FFEBAE', egg: '#FFE59A', spot: '#EDBB3C', ink: '#7A5300' },
  lock: { label: 'Lock screen', icon: Smartphone, mark: '#FBD7E1', egg: '#F9CBD8', spot: '#E88BA6', ink: '#8E2B4B' },
}
const PLAIN: Pick<Look, 'mark' | 'egg' | 'spot' | 'ink'> = { mark: '#D3EFEF', egg: '#C3E8E8', spot: '#77C2C4', ink: '#14595B' }
const TOPICS = Object.keys(LOOKS) as Topic[]
const FIRST = 6

export function Testimonials() {
  const [topic, setTopic] = useState<Topic | 'all'>('all'), [open, setOpen] = useState(false)
  const list = topic === 'all' ? QUOTES : QUOTES.filter(q => q.topic === topic)
  // Everything opens with a review that is about the whole app, so each topic keeps a banner quote of its own.
  const lead = topic === 'all' ? QUOTES.find(q => !q.topic) ?? list[0] : list[0], rest = list.filter(q => q !== lead)
  const shown = topic === 'all' && !open ? rest.slice(0, FIRST) : rest
  const pick = (t: Topic | 'all') => { setTopic(t); setOpen(false) }
  return (
    <section id="reviews" className="scroll-mt-24 bg-[#EEF6EE] px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1176px]">
        <Reveal className="grid items-end gap-6 px-1 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="max-w-[14ch] text-balance text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.04em]">What students say about Dormosaur</h2>
            <p className="mt-4 text-[16.5px] text-[#35463C]">In their own words, from Manila to Italy.</p>
          </div>
        </Reveal>
        <div role="group" aria-label="Show reviews about" className="-mx-4 mt-7 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          <Chip on={topic === 'all'} onClick={() => pick('all')} count={QUOTES.length}>Everything</Chip>
          {TOPICS.map(t => <Chip key={t} on={topic === t} onClick={() => pick(t)} icon={LOOKS[t].icon} count={QUOTES.filter(q => q.topic === t).length}>{LOOKS[t].label}</Chip>)}
        </div>
        <p className="sr-only" role="status">{topic === 'all' ? `All ${QUOTES.length} reviews` : `${list.length} reviews about ${LOOKS[topic].label.toLowerCase()}`}</p>

        <ReviewBanner topic={topic} lang={lead.lang ?? 'en'} by={<><Egg name={lead.name} look={lead.topic ? LOOKS[lead.topic] : PLAIN} size={54} /><span className="leading-tight"><span className="block text-[17px] font-semibold">{lead.name}</span>{lead.role && <span className="text-[14.5px] opacity-85">{lead.role}</span>}</span></>}>
          {mark => <LeadWords q={lead} mark={mark} />}
        </ReviewBanner>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={topic} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.24, ease }} className="mt-4">
            <ul className={`gap-4 sm:columns-2 ${rest.length > 3 || topic === 'all' ? 'lg:columns-3' : rest.length === 1 ? 'sm:columns-1' : ''}`}>
              {shown.map((q, i) => (
                <motion.li key={q.name} className="mb-4 break-inside-avoid" initial={i >= FIRST ? { opacity: 0, y: 16 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease, delay: Math.max(0, i - FIRST) * 0.035 }}><Card q={q} /></motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>

        {topic === 'all' && !open && (
          <div className="mt-4 text-center">
            <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-[#0A1710] px-6 text-[15.5px] font-semibold text-white outline-offset-4 transition-[background-color,transform] duration-200 hover:bg-[#1D3528] focus-visible:outline-3 focus-visible:outline-[#0E7A4A] active:scale-[0.97]">
              Read all {QUOTES.length} reviews<ArrowDown aria-hidden className="size-[18px]" strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function Chip({ on, onClick, icon: Icon, count, children }: { on: boolean; onClick: () => void; icon?: LucideIcon; count: number; children: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] font-semibold outline-offset-2 transition-[background-color,color,transform] duration-200 focus-visible:outline-3 focus-visible:outline-[#0E7A4A] active:scale-[0.96] ${on ? 'bg-[#0B6A40] text-white' : 'bg-white text-[#1D3528] hover:bg-[#DDEFE2]'}`}>
      {Icon && <Icon aria-hidden className="size-[17px]" strokeWidth={2.3} />}{children}<span className={`text-[13px] font-medium tabular-nums ${on ? 'text-white/80' : 'text-[#56675D]'}`}>{count}</span>
    </button>
  )
}

/** The quote with its key part marked. Every word is the student's own. */
function Words({ q, mark }: { q: Quote; mark: string }) {
  const from = q.quote.indexOf(q.key)
  if (from < 0) return <>{q.quote}</>
  return <>{q.quote.slice(0, from)}<mark className="box-decoration-clone rounded-[6px] px-[3px] py-[1px] text-inherit" style={{ background: mark }}>{q.key}</mark>{q.quote.slice(from + q.key.length)}</>
}

function LeadWords({ q, mark }: { q: Quote; mark: string }) {
  const from = q.quote.indexOf(q.key)
  return <>{q.quote.slice(0, from)}<span style={{ color: mark }}>{q.key}</span>{q.quote.slice(from + q.key.length)}</>
}

function Card({ q }: { q: Quote }) {
  const look = q.topic ? LOOKS[q.topic] : PLAIN
  return (
    <figure lang={q.lang ?? 'en'} className="rounded-[26px] bg-white p-6 shadow-[0_18px_36px_-30px_rgb(10_42_25/0.55)]">
      <blockquote className="text-pretty text-[17px] leading-[1.55] tracking-[-0.008em] text-[#13241A]"><p><Words q={q} mark={look.mark} /></p></blockquote>
      <figcaption className="mt-5 flex items-center gap-3"><Egg name={q.name} look={look} /><span className="leading-tight"><span className="block text-[15px] font-semibold text-[#13241A]">{q.name}</span>{q.role && <span className="text-[13.5px] text-[#46574D]">{q.role}</span>}</span></figcaption>
    </figure>
  )
}

/** Everyone gets a dinosaur egg, speckled in their own way. */
function Egg({ name, look, size = 44 }: { name: string; look: Pick<Look, 'egg' | 'spot' | 'ink'>; size?: number }) {
  const seed = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
  const spots = [[11, 15], [31, 12], [35, 27], [8, 30], [16, 41], [30, 41], [22, 6]].map(([x, y], i) => [x + ((seed >> i) % 4) - 1.5, y + ((seed >> (i + 2)) % 4) - 1.5, 2 + ((seed + i * 5) % 3) * 0.9])
  const initials = name.split(' ').map(p => p[0]).slice(0, 2).join('')
  return (
    <svg aria-hidden viewBox="0 0 44 50" width={size * 0.9} height={size * 1.02} className="shrink-0">
      <path d="M22 1C33 1 42 16 42 29S33 49 22 49 2 42 2 29 11 1 22 1Z" fill={look.egg} />
      <g fill={look.spot} opacity=".55">{spots.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
      <ellipse cx="14" cy="14" rx="4" ry="7" fill="#fff" opacity=".5" transform="rotate(24 14 14)" />
      <text x="22" y="33" textAnchor="middle" fontSize="14.5" fontWeight="800" fill={look.ink} style={{ fontFamily: 'inherit' }}>{initials}</text>
    </svg>
  )
}
