'use client'

import { GetAppCaption, GetButtons } from './get-app'
import { SceneFrame, still } from './scene-frame'

const STILLS = [still('room', 3100, 1000)]

export function FinalCta({ apkUrl, apkVersion }: { apkUrl: string; apkVersion: string }) {
  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden bg-[#0B1B2B] text-white">
      <div className="relative z-10 px-5 pt-20 text-center sm:pt-24">
        <h2 className="text-balance text-[clamp(2.6rem,6vw,5.2rem)] font-bold leading-[0.98] tracking-[-0.045em]">Ready for tomorrow’s class.</h2>
        <p className="mx-auto mt-4 max-w-[40ch] text-pretty text-[17px] leading-[1.5] text-[#C6D6E2] sm:text-[19px]">Get Dormosaur tonight, scan your schedule, and let the alarm do the rest.</p>
        <div className="mt-7 flex flex-col items-center gap-4"><GetButtons apkUrl={apkUrl} dark /><GetAppCaption apkVersion={apkVersion} dark /></div>
      </div>
      <SceneFrame scene="room" stills={STILLS} cover sizes="100vw" label="Dormo in his dorm room at night, with string lights on and his bag packed." className="mt-6 min-h-[340px] flex-1 [mask-image:linear-gradient(to_bottom,transparent,black_16%)]" />
    </section>
  )
}
