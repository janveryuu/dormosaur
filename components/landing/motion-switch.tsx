'use client'

import { Pause, Play } from 'lucide-react'
import { useLandingMotion } from './motion'

/** Stops every moving thing on the page. */
export function MotionSwitch({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const { on, setOn, reduce } = useLandingMotion()
  if (reduce) return null
  const Icon = on ? Pause : Play
  const label = on ? 'Pause animations' : 'Play animations'
  return (
    <button type="button" onClick={() => setOn(!on)} aria-label={label}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors active:scale-[0.97] ${compact ? 'size-11 bg-white/70 text-[#1D3528] hover:bg-white' : 'px-4 text-[#D5E1D6] ring-1 ring-white/20 hover:bg-white/10'} ${className}`}>
      <Icon className="size-4" aria-hidden fill="currentColor" strokeWidth={0} />
      {!compact && label}
    </button>
  )
}
