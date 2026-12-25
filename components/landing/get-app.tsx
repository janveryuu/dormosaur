'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, Globe } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { DownloadButton } from './download-button'
import { useLandingMotion } from './motion'
import { spring } from './shared'

export const WEB_APP_URL = 'https://app.dormosaur.xyz'

type Device = 'android' | 'ios' | 'other' | 'unknown'

function detect(): Device {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return 'android'
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  return 'other'
}

/** Visitor's device. 'unknown' on the server and during hydration, so markup matches. */
export function useDevice(): Device {
  return useSyncExternalStore(() => () => {}, detect, () => 'unknown')
}

/** Opens the browser app. Large size is the iPhone button, paired with the Android DownloadButton. */
export function WebAppButton({ size = 'lg', dark = false, onStart }: { size?: 'lg' | 'sm'; dark?: boolean; onStart?: () => void }) {
  const lg = size === 'lg'
  return (
    <motion.a
      href={WEB_APP_URL}
      onClick={onStart}
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      transition={spring}
      className={`group relative inline-flex items-center gap-3 overflow-hidden rounded-full font-semibold outline-none focus-visible:ring-4 focus-visible:ring-[#34C77B]/50 ${
        lg
          ? `h-[60px] w-[280px] lg:w-[250px] max-w-full whitespace-nowrap border pl-3 pr-6 text-[17px] ${dark ? 'border-white/30 bg-white/10 text-white hover:bg-white/15' : 'border-black/[0.12] bg-white text-[#0A1710] hover:border-black/25'}`
          : 'h-10 bg-[#0A1710] px-4 text-sm text-white'
      }`}
    >
      {lg ? (
        <>
          <span className={`grid size-10 shrink-0 place-items-center rounded-[11px] ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>
            <AppleGlyph className="size-[22px]" />
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className={`text-[11px] font-medium ${dark ? 'text-white/75' : 'text-black/60'}`}>For iPhone and iPad</span>
            <span className="mt-1">Open the app</span>
          </span>
          <ArrowUpRight aria-hidden className="ml-auto size-[18px] shrink-0 max-[350px]:hidden transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2.4} />
        </>
      ) : (
        <>
          <Globe className="size-4" strokeWidth={2.5} aria-hidden />
          <span>Open app</span>
        </>
      )}
    </motion.a>
  )
}

export function AppleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  )
}

/** Both ways in, side by side: the highlighted Android download and the iPhone button. iPhone visitors see theirs first. */
export function GetButtons({ apkUrl, dark = false, align = 'center' }: { apkUrl: string; dark?: boolean; align?: 'center' | 'start' }) {
  const ios = useDevice() === 'ios'
  const { cheer, eager } = useLandingMotion()
  const onStart = () => cheer.set(cheer.get() + 1)
  const android = <DownloadButton key="android" apkUrl={apkUrl} dark={dark} onStart={onStart} />
  const iphone = <WebAppButton key="ios" dark={dark} onStart={onStart} />
  return (
    <div
      onPointerEnter={e => { if (e.pointerType === 'mouse') eager.set(1) }}
      onPointerLeave={() => eager.set(0)}
      onFocus={() => eager.set(1)}
      onBlur={() => eager.set(0)}
      className={`flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4 ${align === 'start' ? 'lg:justify-start lg:max-[1359px]:flex-col lg:max-[1359px]:items-start' : ''}`}
    >
      {ios ? [iphone, android] : [android, iphone]}
    </div>
  )
}

export function GetAppCaption({ apkVersion, dark = false, align = 'center' }: { apkVersion: string; dark?: boolean; align?: 'center' | 'start' }) {
  const link = `font-semibold underline decoration-current/30 underline-offset-4 transition-colors ${dark ? 'text-white hover:decoration-white' : 'text-[#0A1710] hover:decoration-[#0A1710]'}`
  return (
    <p className={`text-center text-[13.5px] leading-[1.5] ${align === 'start' ? 'lg:text-left' : ''} ${dark ? 'text-white/75' : 'text-[#3F5347]'}`}>
      Free, with no ads. Version {apkVersion} for Android 8 or later.
      <span className="mt-1 block">On a computer? <a href={WEB_APP_URL} className={link}>Use it in your browser</a></span>
    </p>
  )
}

/** The page's main call to action. */
export function GetApp({ apkUrl, apkVersion, align = 'center' }: { apkUrl: string; apkVersion: string; align?: 'center' | 'start' }) {
  return (
    <div className={`flex flex-col items-center gap-3.5 ${align === 'start' ? 'lg:items-start' : ''}`}>
      <GetButtons apkUrl={apkUrl} align={align} />
      <GetAppCaption apkVersion={apkVersion} align={align} />
    </div>
  )
}
