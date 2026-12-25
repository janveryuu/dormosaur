'use client'

import { MotionConfig } from 'framer-motion'
import { SiteFooter } from '@/components/site-footer'
import { CirclesSection } from './circles-section'
import { DaySection } from './day-section'
import { Faq } from './faq'
import { FinalCta } from './final-cta'
import { Glide } from './glide'
import { Hero } from './hero'
import { InstallSteps } from './install-steps'
import { MoreFeatures } from './more-features'
import { LandingMotionProvider, useLandingMotion } from './motion'
import { MotionSwitch } from './motion-switch'
import { ScanSection } from './scan-section'
import { Schools } from './schools'
import { SiteNav } from './site-nav'
import { Splash } from './splash'
import { Testimonials } from './testimonials'

type Props = { apkUrl: string; apkVersion: string }

export function Landing(props: Props) {
  return <LandingMotionProvider><Page {...props} /></LandingMotionProvider>
}

function Page({ apkUrl, apkVersion }: Props) {
  const { on, animate } = useLandingMotion()
  return (
    <MotionConfig reducedMotion={on ? 'user' : 'always'}>
      <div className="relative min-h-dvh overflow-x-clip bg-white text-[#0A1710] selection:bg-[#34C77B]/30" style={{ fontFamily: 'var(--font-geist), -apple-system, system-ui, sans-serif' }}>
        <Splash />
        <Glide />
        <div id="landing-page">
        <a href="#landing-main" className="sr-only z-[70] rounded-md bg-[#0A1710] px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
          Skip to content
        </a>
        <SiteNav apkUrl={apkUrl} />
        <main id="landing-main">
          <Hero apkUrl={apkUrl} apkVersion={apkVersion} />
          <Schools animate={animate} />
          <ScanSection />
          <DaySection />
          <CirclesSection />
          <MoreFeatures />
          <Testimonials />
          <InstallSteps apkUrl={apkUrl} />
          <Faq />
          <FinalCta apkUrl={apkUrl} apkVersion={apkVersion} />
        </main>
        <SiteFooter><MotionSwitch /></SiteFooter>
        </div>
      </div>
    </MotionConfig>
  )
}
