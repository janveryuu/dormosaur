'use client'

import type { MotionValue } from 'framer-motion'
import Image from 'next/image'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useLandingMotion } from './motion'
import { addView, canDraw, getServerStatus, getStatus, getViews, startEngine, subscribe, touch, type SceneName, type View } from './world/views'

export type Still = { src: string; width: number; height: number }
type Props = {
  scene: SceneName
  stills: Still[]
  step?: number
  label: string
  progress?: MotionValue<number>
  act?: MotionValue<string>
  cover?: boolean
  className?: string
  sizes?: string
}

/**
 * A place on the page for a live 3D scene. The splash screen waits until every one is built, so visitors only ever
 * meet it moving. The pictures are for devices that cannot draw 3D, for visitors who turned motion off, and for
 * connections so slow that the splash lifted first.
 */
export function SceneFrame({ scene, stills, step = 0, label, progress, act, cover = false, className = '', sizes = '(min-width: 1024px) 60vw, 100vw' }: Props) {
  const { animate, cheer, eager } = useLandingMotion()
  const frame = useRef<HTMLDivElement>(null)
  const awake = useSyncExternalStore(() => () => {}, () => true, () => false)
  const capable = useSyncExternalStore(() => () => {}, canDraw, () => true)
  const { phase, open } = useSyncExternalStore(subscribe, getStatus, getServerStatus)
  const built = useSyncExternalStore(subscribe, () => getViews().some(v => v.scene === scene && v.built), () => false)
  const live = capable && animate && phase !== 'failed'

  useEffect(() => {
    const el = frame.current
    if (!live || !el) return
    const [canvas, patch = null] = el.querySelectorAll('canvas')
    const view: View = { scene, frame: el, canvas, patch, width: el.clientWidth, height: el.clientHeight, on: false, near: false, built: false, progress, act, cheer, eager }
    const size = new ResizeObserver(() => { if (view.width !== el.clientWidth || view.height !== el.clientHeight) { view.width = el.clientWidth; view.height = el.clientHeight; touch() } })
    const near = new IntersectionObserver(([e]) => { view.near = e.isIntersecting }, { rootMargin: '70% 0px' })
    const on = new IntersectionObserver(([e]) => { view.on = e.isIntersecting }, { rootMargin: '6% 0px' })
    for (const o of [size, near, on]) o.observe(el)
    const leave = addView(view)
    startEngine()
    return () => { for (const o of [size, near, on]) o.disconnect(); leave() }
  }, [live, scene, progress, act, cheer, eager])

  const shown = live && built, picture = awake && !shown && (!live || open)
  const fit = `absolute inset-0 size-full ${cover ? 'object-cover' : 'object-contain'}`
  return (
    <div role="img" aria-label={label} data-scene={scene} data-live={shown} className={`relative ${className}`}>
      {picture && stills.map((s, i) => <Image key={s.src} src={s.src} alt="" width={s.width} height={s.height} sizes={sizes} loading="eager" className={`${fit} transition-opacity duration-300 ${i === step ? '' : 'opacity-0'}`} />)}
      {live && <div ref={frame} aria-hidden className={`absolute inset-0 overflow-hidden transition-opacity duration-300 ${shown ? '' : 'opacity-0'}`}><canvas className="absolute left-0 top-0 max-w-none" />{cover && <canvas className="absolute left-0 top-0 max-w-none" />}</div>}
      <noscript><Image src={stills[0].src} alt="" width={stills[0].width} height={stills[0].height} sizes={sizes} className={fit} /></noscript>
    </div>
  )
}

export const still = (name: string, width: number, height: number): Still => ({ src: `/landing/still/${name}.webp`, width, height })
