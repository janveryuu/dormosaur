'use client'

import { CirclesBackdrop } from './backdrops'
import { SceneFrame, still } from './scene-frame'
import { useTold } from './told'

const AT = [0, 0.6] as const
const STILLS = [still('circles-0', 1744, 1048), still('circles-1', 1744, 1048)]
const FACTS = [
  ['Private by default', 'Friends see your first name and free half-hours, never your classes. Sharing turns off after 2 hours.'],
  ['Join with a code', 'Send a 6-letter code to a classmate. They type it in and you’re connected.'],
  ['Focus together', 'Start one 25-minute timer and study side by side.'],
] as const

export function CirclesSection() {
  const { ref, progress, step } = useTold(AT)
  return (
    <section id="circles" ref={ref} className="relative h-[190svh] bg-[#0E2A1E] text-[#F0F6EE]">
      <div className="sticky top-0 isolate h-svh overflow-hidden">
      <CirclesBackdrop progress={progress} />
      <div className="mx-auto grid h-svh max-w-[1240px] grid-rows-[auto_1fr_auto] px-5 pb-8 pt-24 sm:px-8 lg:pb-12 lg:pt-28">
        <div className="text-center">
          <h2 className="text-balance text-[clamp(2.2rem,5vw,4.2rem)] font-bold leading-[1] tracking-[-0.045em]">Find a break you <span className="text-[#FFD24A]">both have.</span></h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-pretty text-[16px] leading-[1.55] text-[#D3E2D6] sm:text-[18px]">Add a friend in Circles and see when you’re both free, so lunch takes one message to plan.</p>
        </div>
        <SceneFrame scene="circles" stills={STILLS} step={step} progress={progress} sizes="(min-width: 1024px) 1100px, 100vw" label="Maya and Dr. Doomosaur put their Thursday schedules side by side. The hour they are both free, 12:00 PM, lights up, and he lifts his mask and smiles." className="mt-3 min-h-0 w-full max-lg:-mx-5 max-lg:w-[calc(100%+2.5rem)] sm:max-lg:-mx-8 sm:max-lg:w-[calc(100%+4rem)]" />
        <dl className="hidden gap-8 border-t border-white/15 pt-5 sm:grid sm:grid-cols-3">
          {FACTS.map(([t, b]) => <div key={t}><dt className="text-[16px] font-semibold">{t}</dt><dd className="mt-1 text-pretty text-[14.5px] leading-[1.5] text-[#D3E2D6]">{b}</dd></div>)}
        </dl>
        <p className="text-balance text-center text-[14px] leading-[1.5] text-[#D3E2D6] sm:hidden">{FACTS[0][1]}</p>
      </div>
      </div>
    </section>
  )
}
