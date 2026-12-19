'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, Globe } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { DownloadButton } from './download-button'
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

/** Opens the browser app. Same shape as DownloadButton so the two can swap places. */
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
        lg ? 'h-[60px] pl-3 pr-7 text-[17px]' : 'h-10 px-4 text-sm'
      } ${dark ? 'bg-white text-[#0A1710]' : 'bg-[#0A1710] text-white shadow-[0_18px_40px_-18px_rgba(14,122,74,0.9)]'}`}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      {lg ? (
        <>
          <span className={`grid size-10 place-items-center rounded-full ${dark ? 'bg-[#0E7A4A] text-white' : 'bg-[#34C77B] text-[#0A1710]'}`}>
            <Globe className="size-5" strokeWidth={2.4} aria-hidden />
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className={`text-[11px] font-medium ${dark ? 'text-black/55' : 'text-white/60'}`}>Free · No download</span>
            <span className="mt-1">Open the web app</span>
          </span>
          <ArrowUpRight aria-hidden className="ml-1 size-[18px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2.4} />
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

/** The main button for this visitor: APK on Android, web app on iPhone and computers. */
export function PrimaryGetButton({ apkUrl, dark = false, onStart }: { apkUrl: string; dark?: boolean; onStart?: () => void }) {
  const device = useDevice()
  return device === 'ios' || device === 'other'
    ? <WebAppButton dark={dark} onStart={onStart} />
    : <DownloadButton apkUrl={apkUrl} dark={dark} onStart={onStart} />
}

/** The line under the main button, always offering the other way in. */
export function GetAppCaption({ apkUrl, apkVersion, dark = false }: { apkUrl: string; apkVersion: string; dark?: boolean }) {
  const device = useDevice()
  const webFirst = device === 'ios' || device === 'other'
  const muted = dark ? 'text-white/55' : 'text-[#506057]'
  const link = `font-semibold underline decoration-current/30 underline-offset-4 transition-colors ${dark ? 'text-white hover:decoration-white' : 'text-[#0A1710] hover:decoration-[#0A1710]'}`
  return (
    <p className={`text-center text-[13px] ${muted}`}>
      {webFirst ? (
        <>
          {device === 'ios' ? 'Works on iPhone: add it to your Home Screen.' : 'Works in any browser. Free, no ads.'}
          <span className="mt-1 block">On Android? <a href={apkUrl} download className={link}>Get the APK (v{apkVersion})</a></span>
        </>
      ) : (
        <>
          Version {apkVersion} · Android 8+ · Free, no ads
          <span className="mt-1 block">iPhone or computer? <a href={WEB_APP_URL} className={link}>Use the web app</a></span>
        </>
      )}
    </p>
  )
}

/**
 * The page's main call to action. Android visitors get the APK first; iPhone and computer
 * visitors get the web app first. The other option is always one tap away underneath.
 */
export function GetApp({ apkUrl, apkVersion, dark = false, onStart }: { apkUrl: string; apkVersion: string; dark?: boolean; onStart?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <PrimaryGetButton apkUrl={apkUrl} dark={dark} onStart={onStart} />
      <GetAppCaption apkUrl={apkUrl} apkVersion={apkVersion} dark={dark} />
    </div>
  )
}
