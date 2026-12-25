'use client'

import { ScanBackdrop } from './backdrops'
import { SceneFrame, still } from './scene-frame'
import { Parts, StepDots, useTold, type Part } from './told'

const AT = [0, 0.24, 0.5] as const
const STILLS = [still('scan-0', 1400, 1424), still('scan-1', 1400, 1424), still('scan-2', 1400, 1424)]
const PARTS: Part[] = [
  { name: 'photo', title: 'Take a photo', body: 'Use a registration form, a portal screenshot, or a PDF. You can paste a class list too.' },
  { name: 'check', title: 'Check what it found', body: 'Every class comes back with its days, time, and room. Fix anything before you save.' },
  { name: 'week', title: 'Save your week', body: 'Your classes land on a weekly timetable, and each one gets its own alarm.' },
]

export function ScanSection() {
  const { ref, progress, step, go } = useTold(AT)
  return (
    <section id="scanner" ref={ref} style={{ scrollMarginTop: '-6rem' }} className="relative h-[270svh] bg-[#E6EDFB] text-[#0A1710]">
      <div className="sticky top-0 isolate h-svh overflow-hidden">
      <ScanBackdrop progress={progress} />
      <div className="mx-auto grid h-svh max-w-[1240px] grid-rows-[auto_1fr] items-center px-5 pb-4 pt-24 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:grid-rows-1 lg:gap-8 lg:pb-0 lg:pt-16">
        <div>
          <h2 className="text-balance text-[clamp(2.2rem,4.6vw,4rem)] font-bold leading-[1] tracking-[-0.045em] max-lg:text-center">Scan your schedule. <span className="text-[#0B6A40]">See your week.</span></h2>
          <div className="mt-4 lg:mt-9"><Parts parts={PARTS} step={step} go={go} label="How scanning works" /></div>
          <StepDots count={3} step={step} />
        </div>
        <SceneFrame scene="scan" stills={STILLS} step={step} progress={progress} label="A paper class schedule turns into a weekly timetable, one class at a time." className="h-full min-h-0 w-full max-lg:-mx-2 max-lg:w-[calc(100%+1rem)] lg:h-[88svh]" />
      </div>
      </div>
    </section>
  )
}
