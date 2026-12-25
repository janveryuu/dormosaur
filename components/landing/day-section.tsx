'use client'

import { DayBackdrop } from './backdrops'
import { SceneFrame, still } from './scene-frame'
import { Parts, StepDots, useTold, type Part } from './told'

const AT = [0, 0.25, 0.5, 0.75] as const
const STILLS = [0, 1, 2, 3].map(i => still(`day-${i}`, 1530, 1200))
const PARTS: Part[] = [
  { name: 'today', title: 'Know what’s next', body: 'See your next class, its room, and when it starts. An alarm rings 15 minutes before, even offline. Pro adds 30 and 60.' },
  { name: 'tasks', title: 'See what’s due', body: 'Scan a syllabus or add deadlines yourself. Exams, quizzes, and projects line up by due date.' },
  { name: 'kitchen', title: 'Cook in your dorm', body: 'Browse 200 recipes for rice cookers, hot plates, and microwaves. Check the time and the peso cost first.' },
  { name: 'wallpaper', title: 'Put your week on your lock screen', body: 'Save your schedule as a wallpaper. Checking a room takes one glance.' },
]

export function DaySection() {
  const { ref, progress, step, go } = useTold(AT)
  return (
    <section id="features" ref={ref} style={{ scrollMarginTop: '-6rem' }} className="relative h-[330svh] bg-[#DDEFE8]">
      <span id="app-preview" aria-hidden className="absolute top-0" />
      <div className="sticky top-0 isolate h-svh overflow-hidden">
      <DayBackdrop step={step} />
      <div className="mx-auto grid h-svh max-w-[1500px] grid-rows-[auto_1fr] items-center px-5 pb-4 pt-24 sm:px-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)] lg:grid-rows-1 lg:gap-6 lg:pl-0 lg:pr-[max(2rem,calc((100vw-1240px)/2))] lg:pb-0 lg:pt-16">
        {/* Only the words fade to white. On the whole section, the browser would restyle every drawing in it each frame. */}
        <div className={`relative z-10 transition-colors duration-700 lg:order-2 ${step === 3 ? 'text-white' : 'text-[#0A1710]'}`}>
          <h2 className="text-balance text-[clamp(2.2rem,4.6vw,4rem)] font-bold leading-[1] tracking-[-0.045em] max-lg:text-center">One app for your whole day.</h2>
          <div className="mt-4 lg:mt-8"><Parts parts={PARTS} step={step} go={go} label="What the app does" dark={step === 3} /></div>
          <StepDots count={4} step={step} />
        </div>
        <SceneFrame scene="day" stills={STILLS} step={step} progress={progress} label={`The Dormosaur app on a phone: ${PARTS[step].title}.`} className="h-full min-h-0 w-full max-lg:-mx-5 max-lg:w-[calc(100%+2.5rem)] sm:max-lg:-mx-8 sm:max-lg:w-[calc(100%+4rem)] lg:mx-[min(0px,calc((1500px-100vw)/2))] lg:h-[90svh] lg:w-auto" />
      </div>
      </div>
    </section>
  )
}
