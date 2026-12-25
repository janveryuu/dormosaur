'use client'

import Image from 'next/image'
import { useRef, useState, type ReactNode } from 'react'
import type { OccasionId } from '@/lib/gifts/occasions'
import s from './gift.module.css'

const SHEETS = [
  { id: 'back', depth: 3, delay: 0.1 }, { id: 'mid', depth: 7, delay: 0.24 },
  { id: 'dormo', depth: 11, delay: 0.4 }, { id: 'front', depth: 17, delay: 0.54 },
] as const

/** Paper sheets that fold up out of the card. Moving a finger or the mouse across shifts them by depth. */
export function PopupScene({ occasion, up = true, pop = false, sizes, onPlay, extra }: {
  occasion: OccasionId; up?: boolean; pop?: boolean; sizes: string; onPlay?: (at: { x: number; y: number }) => void; extra?: ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const [hops, setHops] = useState(0)
  return (
    <div ref={box} className={s.scene} data-up={up} data-pop={pop}
      onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); box.current?.style.setProperty('--px', (0.5 - (e.clientX - r.left) / r.width).toFixed(3)) }}
      onPointerLeave={() => box.current?.style.setProperty('--px', '0')}>
      <Image src={`/gifts/scenes/${occasion}-sky.webp`} alt="" fill sizes={sizes} unoptimized priority={!!onPlay} draggable={false} style={{ objectFit: 'cover' }} />
      <div className={s.layers}>
        {SHEETS.map(({ id, depth, delay }) => (
          <div key={id} className={s.layer} style={{ '--depth': depth * 2, '--delay': `${delay}s` } as React.CSSProperties}>
            {/* Already compressed and sized; the optimizer would only add a delay before the reveal. */}
            <Image key={id === 'dormo' ? hops : id} className={id === 'dormo' && hops ? s.hop : undefined} src={`/gifts/scenes/${occasion}-${id === 'dormo' ? 'dormo-paws' : id}.webp`} alt="" fill sizes={sizes} unoptimized priority={!!onPlay} draggable={false} />
            {id === 'front' && extra}
          </div>
        ))}
        {onPlay && <button type="button" className={s.dormoButton} aria-label="Celebrate with Dormo" onClick={e => { setHops(n => n + 1); const r = e.currentTarget.getBoundingClientRect(); onPlay({ x: r.left + r.width / 2, y: r.top + r.height / 4 }) }} />}
      </div>
    </div>
  )
}
