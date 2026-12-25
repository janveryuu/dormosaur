'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, BellRing, Check, Copy, FileCheck2, HardDriveDownload, Laptop, LayoutGrid, Link2, RefreshCw, type LucideIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { androidRelease, formatSize } from '@/lib/android-release'
import { InstallBackdrop } from './backdrops'
import { AndroidGlyph, DownloadButton } from './download-button'
import { AppleGlyph, useDevice, WEB_APP_URL, WebAppButton } from './get-app'
import { InstallGuide, InstallScreen, type Screen } from './install-screens'
import { useLandingMotion } from './motion'
import css from './scenes.module.css'
import { useSeen } from './scroll'
import { ease, Reveal } from './shared'

type Device = 'android' | 'iphone' | 'computer'
type Step = { title: string; body: string; screen: Screen }
type Fact = { icon: LucideIcon; title: string; body: string }

const SIZE = formatSize(androidRelease.sizeBytes)
const PICKS: { id: Device; label: string }[] = [{ id: 'android', label: 'Android' }, { id: 'iphone', label: 'iPhone' }, { id: 'computer', label: 'Computer' }]
const STEPS: Record<Device, Step[]> = {
  android: [
    { screen: 'download', title: 'Download the app', body: `It comes signed, straight from us. ${SIZE}, for Android ${androidRelease.minAndroid} or later.` },
    { screen: 'allow', title: 'Allow the install', body: 'Open the file from your downloads and tap Install. If Android asks, allow installs from the app you opened it with.' },
    { screen: 'week', title: 'Sign in and scan your schedule', body: 'Use Google or email, then add a photo or PDF. Check your classes and save them to set your alarms.' },
  ],
  iphone: [
    { screen: 'safari', title: 'Open it in Safari', body: 'Go to app.dormosaur.xyz. There is nothing to download.' },
    { screen: 'share', title: 'Add it to your Home Screen', body: 'Tap Share, then Add to Home Screen. Dormosaur then opens full screen.' },
    { screen: 'week', title: 'Sign in and scan your schedule', body: 'Use Google or email, then add a photo or PDF. Check your classes and save them.' },
  ],
  computer: [
    { screen: 'signin', title: 'Open it in your browser', body: 'Go to app.dormosaur.xyz in Chrome, Safari, or any browser, and sign in.' },
    { screen: 'upload', title: 'Scan your schedule', body: 'Add a photo, a portal screenshot, or a PDF. Check your classes and save them.' },
    { screen: 'both', title: 'Carry on from your phone', body: 'Sign in with the same account on your phone. Your classes are already there.' },
  ],
}
const FACTS: Record<Device, Fact[]> = {
  android: [
    { icon: HardDriveDownload, title: 'Free, with no ads', body: `Version ${androidRelease.versionName}, ${SIZE}.` },
    { icon: RefreshCw, title: 'Updates keep your data', body: 'Install a new version over the old one.' },
  ],
  iphone: [
    { icon: BellRing, title: 'Class alarms work too', body: 'From the Home Screen, on iOS 16.4 or later.' },
    { icon: LayoutGrid, title: 'Android only, for now', body: 'Widgets and schedule wallpapers.' },
  ],
  computer: [
    { icon: HardDriveDownload, title: 'Nothing to install', body: 'Use the browser you already have.' },
    { icon: RefreshCw, title: 'Always in sync', body: 'Switch between phone and browser anytime.' },
  ],
}

/** Pick a device, then watch Dormo show each step. It plays by itself until the visitor takes over. */
export function InstallSteps({ apkUrl }: { apkUrl: string }) {
  const visitor = useDevice(), { animate, cheer } = useLandingMotion()
  const [chosen, setChosen] = useState<Device | null>(null), [active, setActive] = useState(0)
  const [held, setHeld] = useState(false), [over, setOver] = useState(false), [box, seen] = useSeen<HTMLDivElement>(0.35)
  const device = chosen ?? (visitor === 'ios' ? 'iphone' : 'android'), steps = STEPS[device]
  const playing = animate && !held, celebrate = () => cheer.set(cheer.get() + 1)

  return (
    <section id="install" className="scroll-mt-20 bg-white px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <Reveal className="flex flex-col gap-7 px-1 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-[13ch] text-balance text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.04em]">Install Dormosaur in three steps</h2>
            <p className="mt-4 text-[16.5px] text-[#35463C]">Pick your device and Dormo will show you how.</p>
          </div>
          <div role="group" aria-label="Your device" className="grid grid-cols-3 rounded-[22px] bg-[#EAF1EA] p-1.5 sm:w-[440px]">
            {PICKS.map(p => {
              const on = p.id === device
              return (
                <button key={p.id} type="button" aria-pressed={on} onClick={() => { setChosen(p.id); setActive(0); setHeld(false) }}
                  className={`relative isolate flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[17px] text-[15px] font-semibold outline-offset-2 transition-colors duration-200 focus-visible:outline-3 focus-visible:outline-[#0E7A4A] active:scale-[0.98] ${on ? 'text-white' : 'text-[#1D3528] hover:bg-white/70'}`}>
                  {on && <motion.span layoutId="install-device" transition={{ duration: 0.32, ease }} className="absolute inset-0 -z-10 rounded-[17px] bg-[#0B6A40]" />}
                  {p.id === 'android' ? <AndroidGlyph className="size-[21px] max-[359px]:hidden" /> : p.id === 'iphone' ? <AppleGlyph className="size-[19px] max-[359px]:hidden" /> : <Laptop aria-hidden className="size-[19px] max-[359px]:hidden" strokeWidth={2.2} />}{p.label}
                </button>
              )
            })}
          </div>
        </Reveal>

        <div ref={box} className="relative isolate mt-9 overflow-hidden rounded-[32px] bg-[#FFF7E0] sm:rounded-[40px] lg:min-h-[668px]">
          <div aria-hidden className={`${seen ? '' : css.rest} relative isolate h-[430px] overflow-hidden sm:h-[500px] lg:absolute lg:inset-0 lg:h-auto`}>
            <InstallBackdrop />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={device === 'computer' ? 'laptop' : 'phone'} className="absolute inset-0 lg:left-[470px]" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }} transition={{ duration: 0.28, ease }}>
                <InstallScreen screen={steps[active].screen} device={device} />
              </motion.div>
            </AnimatePresence>
            <InstallGuide screen={steps[active].screen} laptop={device === 'computer'} />
          </div>

          <div className="relative p-3 sm:p-5 lg:w-[494px] lg:p-7" onPointerEnter={e => { if (e.pointerType === 'mouse') setOver(true) }} onPointerLeave={() => setOver(false)}>
            <ol className="space-y-2">
              {steps.map((s, i) => {
                const on = i === active
                return (
                  <li key={device + s.title}>
                    <button type="button" aria-current={on ? 'step' : undefined} onClick={() => { setActive(i); setHeld(true) }}
                      className={`relative flex w-full cursor-pointer gap-4 overflow-hidden rounded-[24px] p-4 pr-5 text-left outline-offset-2 transition-[background-color,box-shadow] duration-300 focus-visible:outline-3 focus-visible:outline-[#0E7A4A] sm:p-5 ${on ? 'bg-white shadow-[0_24px_44px_-26px_rgb(80_54_4/0.6)]' : 'bg-white/60 hover:bg-white/80 lg:bg-[#FFFBF0]/80 lg:hover:bg-[#FFFBF0]'}`}>
                      <span className={`grid size-11 shrink-0 place-items-center rounded-[15px] text-[19px] font-bold tabular-nums transition-colors duration-300 ${on ? 'bg-[#0B6A40] text-white' : 'bg-[#FFE7A3] text-[#5B4000]'}`}>{i + 1}</span>
                      <span className="min-w-0">
                        <span className="block text-[18.5px] font-bold leading-tight tracking-[-0.02em]">{s.title}</span>
                        <span className="mt-1.5 block text-pretty text-[15px] leading-[1.5] text-[#35463C]">{s.body}</span>
                      </span>
                      {on && playing && <span aria-hidden key={active} onAnimationEnd={() => setActive((active + 1) % steps.length)} className={`${css.left} ${seen && !over ? '' : css.halt} absolute inset-x-0 bottom-0 h-[3px] bg-[#34C77B]`} style={{ '--long': '6.5s' } as CSSProperties} />}
                    </button>
                  </li>
                )
              })}
            </ol>

            <div className="mt-4 flex flex-col items-stretch gap-3 rounded-[24px] bg-white p-4 shadow-[0_24px_44px_-26px_rgb(80_54_4/0.6)] sm:p-5">
              <div className="flex flex-wrap items-center gap-3 max-sm:justify-center">
                {device === 'android' && <><DownloadButton apkUrl={apkUrl} onStart={celebrate} /><CopyButton key="link" icon={Link2} label="Copy link" done="Link copied" text={() => new URL(apkUrl, window.location.origin).toString()} /></>}
                {device === 'iphone' && <><WebAppButton onStart={celebrate} /><CopyButton key="app" icon={Link2} label="Copy link" done="Link copied" text={() => WEB_APP_URL} /></>}
                {device === 'computer' && (
                  <a href={WEB_APP_URL} onClick={celebrate} className="group inline-flex h-[60px] w-[280px] max-w-full items-center gap-3 rounded-full bg-[#0E7A4A] pl-3 pr-6 text-[17px] font-semibold text-white outline-none transition-[background-color,transform] duration-200 hover:bg-[#0B6A40] focus-visible:ring-4 focus-visible:ring-[#34C77B]/50 active:scale-[0.97]">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#34C77B] text-[#0A1710]"><Laptop aria-hidden className="size-5" strokeWidth={2.3} /></span>Open in browser<ArrowUpRight aria-hidden className="ml-auto size-[18px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2.4} />
                  </a>
                )}
              </div>
              {visitor === 'other' && (
                <div className="flex items-center gap-3.5 border-t border-[#0A1710]/[0.08] pt-3">
                  <Image src="/landing/qr-install.svg" alt="QR code for dormosaur.xyz" width={76} height={76} unoptimized className="size-[76px] shrink-0" />
                  <p className="text-balance text-[14.5px] leading-[1.45] text-[#35463C]"><strong className="block text-[15.5px] font-semibold text-[#0A1710]">Get it on your phone</strong>Point your phone’s camera here to open this page.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <ul className="mt-7 grid gap-x-8 gap-y-5 px-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.25fr]">
          {FACTS[device].map(f => <FactRow key={f.title} {...f} />)}
          <li className="flex items-center gap-3.5 sm:col-span-2 lg:col-span-1">
            {device === 'android' ? (
              <>
                <Badge icon={FileCheck2} />
                <div className="min-w-0 text-[14.5px] leading-[1.45] text-[#35463C]"><strong className="block text-[15.5px] font-semibold text-[#0A1710]">Check the file is ours</strong>SHA-256 <code className="whitespace-nowrap font-mono text-[13px]">{androidRelease.sha256.slice(0, 8)}…{androidRelease.sha256.slice(-6)}</code></div>
                <CopyButton key="sum" small icon={Copy} label="Copy" done="Copied" text={() => androidRelease.sha256} what="the full SHA-256 checksum" />
              </>
            ) : <FactRow bare icon={HardDriveDownload} title="Have an Android phone?" body="Pick Android above to get the full app." />}
          </li>
        </ul>
        {device === 'android' && (
          <Link href="/docs/install" className="group mt-4 inline-flex min-h-11 items-center gap-1.5 px-2 text-[15px] font-semibold text-[#0B6A40] underline-offset-4 hover:underline">
            Read the full install guide<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        )}
      </div>
    </section>
  )
}

function Badge({ icon: Icon }: { icon: LucideIcon }) {
  return <span className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-[#DDEFE2] text-[#0B6A40]"><Icon aria-hidden className="size-[21px]" strokeWidth={2.1} /></span>
}

function FactRow({ icon, title, body, bare = false }: Fact & { bare?: boolean }) {
  const inside = <><Badge icon={icon} /><p className="text-[14.5px] leading-[1.45] text-[#35463C]"><strong className="block text-[15.5px] font-semibold text-[#0A1710]">{title}</strong>{body}</p></>
  return bare ? inside : <li className="flex items-center gap-3.5">{inside}</li>
}

function CopyButton({ text, label, done, what, icon: Icon, small = false }: { text: () => string; label: string; done: string; what?: string; icon: LucideIcon; small?: boolean }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle'), timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  async function copy() {
    try { await navigator.clipboard.writeText(text()); setState('done') } catch { setState('failed') }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2400)
  }
  return (
    <button type="button" onClick={copy} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 font-semibold text-[#0A1710] outline-offset-2 transition-[background-color,transform] duration-200 focus-visible:outline-3 focus-visible:outline-[#0E7A4A] active:scale-[0.97] ${small ? 'ml-auto shrink-0 bg-[#EAF1EA] text-[14px] hover:bg-[#DDEFE2]' : 'text-[15px] hover:bg-[#EAF1EA]'}`}>
      {state === 'done' ? <Check aria-hidden className="size-[17px] text-[#0B6A40]" strokeWidth={2.8} /> : <Icon aria-hidden className="size-[17px]" strokeWidth={2.2} />}
      <span aria-live="polite">{state === 'done' ? done : state === 'failed' ? 'Couldn’t copy' : label}{what && state === 'idle' && <span className="sr-only"> {what}</span>}</span>
    </button>
  )
}
