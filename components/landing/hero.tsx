'use client'

import { motion } from 'framer-motion'
import { HeroBackdrop } from './backdrops'
import { GetApp } from './get-app'
import { MotionSwitch } from './motion-switch'
import { SceneFrame, still } from './scene-frame'
import { ease } from './shared'

const STILLS = [still('hero', 1600, 1300)]

export function Hero({ apkUrl, apkVersion }: { apkUrl: string; apkVersion: string }) {
  return (
    <section id="top" className="relative isolate overflow-hidden bg-[#DDEFE2]">
      <HeroBackdrop />
      <div className="mx-auto grid min-h-svh max-w-[1440px] grid-rows-[auto_1fr] px-5 pt-24 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:grid-rows-1 lg:items-center lg:gap-2 lg:pb-8 lg:pl-[max(2rem,calc((100vw-1240px)/2))] lg:pr-0 lg:pt-20 2xl:pl-24">
        <motion.div initial={{ y: 18 }} animate={{ y: 0 }} transition={{ duration: 0.7, ease }} className="relative z-10 text-center lg:text-left">
          <h1 className="text-balance text-[clamp(2.6rem,10.6vw,4rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[#0A1710] lg:text-[clamp(3.4rem,5.1vw,5.1rem)]">
            Your class schedule, <span className="text-[#0B6A40]">from one photo.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-[34ch] text-pretty text-[16.5px] leading-[1.5] text-[#2D4538] sm:max-w-[42ch] sm:text-[18px] lg:mx-0 lg:mt-6">
            Snap your timetable and get your week, class alarms, due dates, and meals you can cook in a dorm.
          </p>
          <div className="mt-6 lg:mt-8"><GetApp apkUrl={apkUrl} apkVersion={apkVersion} align="start" /></div>
        </motion.div>
        <div className="relative -mx-5 min-h-[330px] sm:-mx-8 sm:min-h-[460px] lg:mx-0 lg:h-[min(86svh,820px)]">
          <SceneFrame scene="hero" stills={STILLS} label="Dormo at his dorm desk. A paper class schedule goes into his phone and his classes land on a weekly board." className="absolute inset-0 size-full" />
          <MotionSwitch compact className="absolute bottom-4 right-4 z-10 lg:bottom-6 lg:right-8" />
        </div>
      </div>
    </section>
  )
}
