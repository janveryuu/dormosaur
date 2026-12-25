'use client'

import { AnimatePresence, motion, useMotionValue } from 'framer-motion'
import { Check, Copy, FileText, Lock, Mail, MoreHorizontal, Plus, Share, ShieldCheck, SquarePlus } from 'lucide-react'
import Image from 'next/image'
import { useEffect, type ReactNode } from 'react'
import { androidRelease, formatSize } from '@/lib/android-release'
import { SceneFrame, still } from './scene-frame'
import css from './scenes.module.css'
import { ease } from './shared'

export type Screen = 'download' | 'allow' | 'week' | 'safari' | 'share' | 'signin' | 'upload' | 'both'

/** The visitor's own kind of device, playing one install step. Pictures only: the steps are written next to it. */
export function InstallScreen({ screen, device }: { screen: Screen; device: 'android' | 'iphone' | 'computer' }) {
  const laptop = device === 'computer'
  return (
    <>
      <div className={`absolute left-1/2 ${laptop ? 'top-[62px] origin-top -translate-x-1/2 max-sm:top-9 max-sm:scale-[0.62] sm:max-lg:scale-95 lg:left-[318px] lg:top-[112px]' : 'top-7 origin-top -translate-x-[62%] max-sm:top-6 max-sm:-translate-x-[66%] max-sm:scale-[0.86] lg:left-[248px] lg:top-[52px] lg:-translate-x-1/2'}`}>
        {laptop ? (
          <div className="relative">
            <Computer><Swap id={screen === 'both' ? 'upload-done' : screen}>{screen === 'signin' ? <SignIn /> : <Upload finished={screen === 'both'} />}</Swap></Computer>
            <AnimatePresence>{screen === 'both' && <motion.div className="absolute -bottom-[104px] left-[8px] origin-bottom" initial={{ opacity: 0, y: 40, scale: 0.62 }} animate={{ opacity: 1, y: 0, scale: 0.62 }} exit={{ opacity: 0, y: 30, scale: 0.62 }} transition={{ duration: 0.42, ease }}><Handset><Week /></Handset></motion.div>}</AnimatePresence>
          </div>
        ) : (
          <Handset apple={device === 'iphone'}><Swap id={device + screen}>
            {screen === 'download' && <Download />}{screen === 'allow' && <Allow />}{screen === 'safari' && <Safari />}{screen === 'share' && <Safari sheet />}{screen === 'week' && <Week />}
          </Swap></Handset>
        )}
      </div>
    </>
  )
}

const ACTS = ['point', 'check', 'cheer'] as const, STILLS = ACTS.map(a => still(`guide-${a}`, 900, 876))
const DOES: Partial<Record<Screen, 0 | 1 | 2>> = { allow: 1, share: 1, upload: 1, week: 2, both: 2 }

/** Dormo, live, standing by the device. He acts out the step on its screen. */
export function InstallGuide({ screen, laptop }: { screen: Screen; laptop: boolean }) {
  const kind = DOES[screen] ?? 0, act = useMotionValue(`${ACTS[kind]}/${screen}`)
  useEffect(() => { act.set(`${ACTS[kind]}/${screen}`) }, [act, kind, screen])
  return (
    <div className={`pointer-events-none absolute bottom-0 right-0 origin-bottom-right transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${laptop ? 'scale-[0.78] max-sm:translate-x-3 lg:scale-[0.74]' : 'max-sm:translate-x-7'}`}>
      <SceneFrame scene="guide" stills={STILLS} step={kind} act={act} sizes="(min-width: 1024px) 420px, 320px" label="Dormo pointing at the screen and showing what to tap." className="h-[222px] w-[228px] sm:h-[312px] sm:w-[320px] lg:h-[409px] lg:w-[420px]" />
    </div>
  )
}

function Swap({ id, children }: { id: string; children: ReactNode }) {
  return <AnimatePresence initial={false}><motion.div key={id} className="absolute inset-0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.32, ease }}>{children}</motion.div></AnimatePresence>
}

const pop = (delay: number, y = 14) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.42, ease, delay } })
const Tap = ({ className = '' }: { className?: string }) => <span className={`${css.press} pointer-events-none absolute size-12 rounded-full bg-[#0A1710] ${className}`} />
const Icon = ({ size }: { size: number }) => <Image src="/dormosaur-icon.png" alt="" width={size} height={size} className="shrink-0" style={{ borderRadius: size * 0.26 }} />

function Handset({ children, apple = false }: { children: ReactNode; apple?: boolean }) {
  return (
    <div className="relative h-[568px] w-[272px] rounded-[46px] bg-[linear-gradient(140deg,#35594A,#12251B_38%,#1B3529)] p-[9px] shadow-[inset_0_1.5px_1px_rgb(255_255_255/0.45),0_44px_60px_-28px_rgb(52_40_4/0.7)]">
      <span className="absolute -right-[3px] top-[132px] h-[62px] w-[4px] rounded-r-[3px] bg-[#1B3529]" />
      <div className="relative h-full overflow-hidden rounded-[38px] bg-[#F4FAF5] text-[#0A1710]">
        {children}
        <span className={`absolute left-1/2 top-[9px] z-10 -translate-x-1/2 rounded-full bg-[#0A1710] ${apple ? 'h-[21px] w-[74px]' : 'size-[12px]'}`} />
      </div>
    </div>
  )
}

function Computer({ children }: { children: ReactNode }) {
  return (
    <div className="w-[520px]">
      <div className="rounded-[20px] bg-[linear-gradient(140deg,#35594A,#12251B_40%)] p-[9px] shadow-[inset_0_1.5px_1px_rgb(255_255_255/0.4)]">
        <div className="relative h-[318px] overflow-hidden rounded-[12px] bg-[#F4FAF5] text-[#0A1710]">
          <div className="flex h-9 items-center gap-1.5 bg-[#E3ECE4] px-3"><i className="size-2.5 rounded-full bg-[#F0866F]" /><i className="size-2.5 rounded-full bg-[#F5C044]" /><i className="size-2.5 rounded-full bg-[#5FC48C]" /><span className="ml-3 flex h-6 flex-1 items-center gap-1.5 rounded-full bg-white px-3 text-[12.5px] font-medium"><Lock className="size-3" strokeWidth={2.6} />app.dormosaur.xyz</span></div>
          <div className="absolute inset-x-0 bottom-0 top-9 overflow-hidden">{children}</div>
        </div>
      </div>
      <div className="relative -mx-[34px] h-[17px] rounded-b-[18px] rounded-t-[4px] bg-[linear-gradient(180deg,#DDE8DE,#A9BDAE)] shadow-[0_34px_40px_-18px_rgb(52_40_4/0.6)]"><span className="absolute left-1/2 top-0 h-[6px] w-[86px] -translate-x-1/2 rounded-b-[7px] bg-[#8FA596]" /></div>
    </div>
  )
}

const Bar = ({ url }: { url: string }) => <div className="mx-3 flex h-9 items-center justify-center gap-1.5 rounded-full bg-white text-[13px] font-medium shadow-[0_4px_12px_-8px_rgb(10_23_16/0.4)]"><Lock className="size-3" strokeWidth={2.6} />{url}</div>
const Scene = () => <div className="relative h-[196px] overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#BFE3F4,#DDEFE2)]"><span className="absolute -bottom-10 left-1/2 h-24 w-[130%] -translate-x-1/2 rounded-[50%] bg-[#8FD0A0]" /><Image src="/landing/pose/wave.webp" alt="" width={1440} height={1312} sizes="190px" className="absolute bottom-1 left-1/2 h-auto w-[190px] -translate-x-1/2" /></div>

function Download() {
  return (
    <div className="h-full bg-[#F4FAF5] pt-9">
      <Bar url="dormosaur.xyz" />
      <div className="px-4 pt-4">
        <Scene />
        <p className="mt-4 text-center text-[21px] font-bold leading-[1.1] tracking-[-0.03em]">Your whole week,<br />from one photo</p>
        <div className="relative mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-[#0E7A4A] text-[15px] font-semibold text-white">Download the app<Tap className="right-3" /></div>
      </div>
      <motion.div {...pop(1.5, 60)} className="absolute inset-x-3 bottom-3 rounded-[24px] bg-white p-4 shadow-[0_-10px_36px_-14px_rgb(10_23_16/0.4)]">
        <div className="flex items-center gap-3"><Icon size={42} /><div className="min-w-0"><p className="truncate text-[13px] font-bold tracking-[-0.02em]">dormosaur-v{androidRelease.versionName}.apk</p><p className="text-[12.5px] text-[#46574D]">{formatSize(androidRelease.sizeBytes)}</p></div></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E3ECE4]"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.9, duration: 2, ease: [0.4, 0, 0.3, 1] }} className="block h-full origin-left rounded-full bg-[#34C77B]" /></div>
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0B5E39]"><ShieldCheck className="size-4" />Signed by Dormosaur<motion.span initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 3.9, duration: 0.3, ease }} className="ml-auto grid size-6 shrink-0 place-items-center rounded-full bg-[#34C77B]"><Check className="size-3.5" strokeWidth={3.2} /></motion.span></p>
      </motion.div>
    </div>
  )
}

function Allow() {
  return (
    <div className="flex h-full flex-col justify-between bg-[#E6EEE7] px-3 pb-3 pt-11">
      <motion.div {...pop(0.15)} className="rounded-[24px] bg-white p-4">
        <p className="text-[18px] font-bold tracking-[-0.02em]">Install unknown apps</p>
        <div className="mt-4 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-[#E3ECE4]"><FileText className="size-5 text-[#35463C]" /></span><p className="text-[13.5px] font-semibold leading-tight">Allow from<br />this source</p>
          <span className="relative ml-auto h-[30px] w-[52px] rounded-full bg-[#C6D2C9]"><motion.i initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.25 }} className="absolute inset-0 rounded-full bg-[#0E7A4A]" /><motion.i initial={{ x: 0 }} animate={{ x: 22 }} transition={{ delay: 1.05, duration: 0.32, ease }} className="absolute left-1 top-1 size-[22px] rounded-full bg-white shadow" /></span></div>
        <p className="mt-3 text-[12.5px] leading-[1.45] text-[#46574D]">Android asks this for apps from outside the Play Store.</p>
      </motion.div>
      <motion.div {...pop(1.9, 70)} className="rounded-[30px] bg-white p-5 text-center shadow-[0_-10px_36px_-14px_rgb(10_23_16/0.4)]">
        <span className="inline-block"><Icon size={64} /></span>
        <p className="mt-3 text-[20px] font-bold tracking-[-0.02em]">Dormosaur</p>
        <p className="mt-1 text-balance text-[13.5px] leading-[1.35] text-[#46574D]">Do you want to install this app?</p>
        <div className="mt-5 flex items-center gap-2 text-[15px] font-semibold"><span className="grid h-12 flex-1 place-items-center rounded-full bg-[#EAF1EA]">Cancel</span><span className="relative grid h-12 flex-1 place-items-center rounded-full bg-[#0E7A4A] text-white">Install<Tap /></span></div>
      </motion.div>
    </div>
  )
}

function Safari({ sheet = false }: { sheet?: boolean }) {
  return (
    <div className="h-full bg-[#F4FAF5] pt-10">
      <div className="px-4 pt-2"><Scene /><p className="mt-5 text-center text-[21px] font-bold leading-[1.1] tracking-[-0.03em]">Sign in to<br />Dormosaur</p><Doors /></div>
      <div className="absolute inset-x-0 bottom-0 bg-[#E9F1EA] pb-6 pt-3"><Bar url="app.dormosaur.xyz" /><div className="relative mt-3 flex justify-center text-[#0B6A40]"><Share className="size-6" strokeWidth={2} />{!sheet && <Tap className="-top-3" />}</div></div>
      {sheet && (
        <>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.2 }} className="absolute inset-0 bg-[#0A1710]/35" />
          <motion.div {...pop(0.3, 120)} className="absolute inset-x-0 bottom-0 rounded-t-[30px] bg-[#EFF4F0] p-4 pb-8">
            <div className="flex items-center gap-3"><Icon size={44} /><div><p className="text-[15px] font-bold">Dormosaur</p><p className="text-[12.5px] text-[#46574D]">app.dormosaur.xyz</p></div></div>
            <div className="mt-4 overflow-hidden rounded-[18px] bg-white text-[14.5px] font-medium">
              <p className="flex h-[50px] items-center justify-between px-4 text-[#46574D]">Copy<Copy className="size-[18px]" /></p>
              <p className="relative flex h-[54px] items-center justify-between overflow-hidden bg-[#DDEFE2] px-4 font-semibold text-[#0B5E39]">Add to Home Screen<SquarePlus className="size-5" /><Tap className="right-1" /></p>
              <p className="flex h-[50px] items-center justify-between px-4 text-[#46574D]">More<MoreHorizontal className="size-[18px]" /></p>
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}

const Doors = () => <div className="mt-4 space-y-2 text-[14px] font-semibold"><p className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#0E7A4A] text-white">Continue with Google</p><p className="flex h-11 items-center justify-center gap-2 rounded-full bg-white shadow-[inset_0_0_0_1.5px_rgb(10_23_16/0.12)]"><Mail className="size-4" />Use your email</p></div>

function Week() {
  return (
    <div className="h-full overflow-hidden bg-[#F1FAF4]">
      <Image src="/day/1.webp" alt="" width={760} height={1688} sizes="(min-width: 1024px) 380px, 300px" className="mt-7 h-auto w-full" />
      <motion.p {...pop(0.7, 30)} className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-[20px] bg-[#0B3D28] p-3 text-[13.5px] font-semibold text-white shadow-[0_14px_30px_-12px_rgb(10_23_16/0.7)]"><span className="grid size-7 place-items-center rounded-full bg-[#34C77B] text-[#052414]"><Check className="size-4" strokeWidth={3.2} /></span>Classes saved, alarms on</motion.p>
    </div>
  )
}

function SignIn() {
  return <div className="grid h-full grid-cols-[1fr_1.05fr] items-center gap-6 bg-[#F4FAF5] px-6"><Scene /><div><p className="text-[23px] font-bold leading-[1.08] tracking-[-0.03em]">Sign in to Dormosaur</p><Doors /></div></div>
}

const BLOCKS = [['MATH 101', 0, 16, 34, '#7FA9F2'], ['ENG 205', 1, 30, 36, '#F391AB'], ['MATH 101', 2, 16, 34, '#7FA9F2'], ['ENG 205', 3, 30, 36, '#F391AB'], ['MATH 101', 4, 16, 34, '#7FA9F2'], ['CHEM 120', 0, 64, 50, '#69C792'], ['CHEM 120', 2, 64, 50, '#69C792'], ['CS 150', 1, 118, 46, '#F6B25E'], ['CS 150', 3, 118, 46, '#F6B25E'], ['CS 150', 4, 118, 46, '#F6B25E']] as const
function Upload({ finished }: { finished: boolean }) {
  return (
    <div className="flex h-full gap-4 bg-[#F4FAF5] p-4">
      <div className="relative w-[148px] shrink-0 rounded-[18px] border-2 border-dashed border-[#9CC8AC] bg-white p-3">
        <motion.div initial={finished ? false : { opacity: 0, y: -50, rotate: -9 }} animate={{ opacity: 1, y: 0, rotate: -3 }} transition={{ duration: 0.6, ease, delay: 0.3 }} className="rounded-[10px] bg-[#FFFDF6] p-3 shadow-[0_12px_22px_-12px_rgb(10_23_16/0.5)]"><i className="block h-2 w-14 rounded-full bg-[#1D3528]" />{BLOCKS.slice(1, 6).map((b, i) => <span key={i} className="mt-2.5 flex items-center gap-2"><i className="h-2.5 w-7 rounded-full" style={{ background: b[4] }} /><i className="h-1.5 flex-1 rounded-full bg-[#DDE4DE]" /></span>)}</motion.div>
        <p className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[#0B5E39]"><Plus className="size-4" strokeWidth={2.6} />Photo or PDF</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[19px] font-bold tracking-[-0.03em]">Your week</p>
        <div className="mt-1.5 grid grid-cols-5 text-center text-[12px] font-semibold text-[#46574D]">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => <span key={d}>{d}</span>)}</div>
        <div className="relative mt-1 h-[176px] rounded-[14px] bg-white">
          {BLOCKS.map(([name, day, top, tall, c], i) => <motion.span key={i} initial={finished ? false : { opacity: 0, scale: 0.6, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.36, ease, delay: 1.1 + i * 0.11 }} className="absolute rounded-[8px] px-1 pt-1 text-[8.5px] font-bold leading-none tracking-[-0.02em] text-[#0A1710]" style={{ left: `calc(${day * 20}% + 3px)`, width: 'calc(20% - 6px)', top, height: tall, background: c }}>{name}</motion.span>)}
        </div>
      </div>
    </div>
  )
}
