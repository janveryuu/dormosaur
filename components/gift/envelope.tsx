'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { OCCASIONS, type OccasionId } from '@/lib/gifts/occasions'
import s from './gift.module.css'

/** What is pressed into the wax for each occasion, drawn in a 100-unit square. */
const EMBLEM: Record<OccasionId, string> = {
  christmas: 'M50 26 53 44 66 33 58 47 75 50 58 53 66 67 53 56 50 74 47 56 34 67 42 53 25 50 42 47 34 33 47 44Z',
  newyear: 'M50 24 57 42 76 43 61 55 66 74 50 63 34 74 39 55 24 43 43 42Z',
  valentines: 'M50 74C20 53 26 29 40 30 46 30 50 36 50 40 50 36 54 30 60 30 74 29 80 53 50 74Z',
  birthday: 'M46 46V38H54V46H70V54Q66 60 62 54 58 60 54 54 50 60 46 54 42 60 38 54 34 60 30 54V46ZM30 60H70V72H30ZM50 24Q56 32 50 36 44 32 50 24Z',
  graduation: 'M50 30 80 43 50 56 20 43ZM33 52V63Q50 74 67 63V52L50 60ZM74 47H78V64H74Z',
  justbecause: 'M50 44C44 24 56 24 50 44 66 30 74 40 56 48 76 50 70 62 55 54 62 74 48 76 48 56 38 74 26 64 45 52 24 50 28 36 45 46 36 30 46 24 50 44Z',
}
const WAX = 'M50 3C61 1 68 8 77 12 87 15 93 23 94 33 96 43 99 51 95 61 93 72 86 78 78 86 70 93 60 96 50 97 39 97 30 95 21 88 12 82 6 73 5 62 2 51 3 41 7 31 10 21 19 14 28 9 35 5 42 4 50 3Z'
const LEFT = 'polygon(-20% -20%, 52% -20%, 45% 22%, 56% 41%, 44% 60%, 53% 120%, -20% 120%)'
const RIGHT = 'polygon(120% -20%, 52% -20%, 45% 22%, 56% 41%, 44% 60%, 53% 120%, 120% 120%)'

function WaxHalf({ occasion, clip }: { occasion: OccasionId; clip: string }) {
  const o = OCCASIONS[occasion]
  return (
    <svg viewBox="0 0 100 100" style={{ clipPath: clip }} aria-hidden="true">
      <path d={WAX} fill={o.seal} />
      <path d={WAX} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2.5" transform="translate(4 3.4) scale(.92)" strokeDasharray="70 300" strokeDashoffset="-215" strokeLinecap="round" />
      <circle cx="50" cy="50" r="35" fill={o.sealDeep} opacity=".34" />
      <circle cx="50" cy="51.6" r="35" fill={o.seal} />
      <path d={EMBLEM[occasion]} fill={o.sealDeep} transform="translate(0 -1)" />
      <path d={EMBLEM[occasion]} fill={o.seal} style={{ filter: 'brightness(1.12)' }} transform="translate(0 1.2)" />
    </svg>
  )
}

const STEPS = [0, 820, 1230, 1720, 2480] // turn, crack the seal, lift the flap, pull the card out, done

/** The sealed envelope. One tap turns it over, breaks the seal and pulls the card out; a second tap skips ahead. */
export function Envelope({ occasion, name, sender, onStart, onOpened }: { occasion: OccasionId; name: string; sender: string; onStart: () => void; onOpened: () => void }) {
  const [step, setStep] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const open = () => {
    if (step > 0) { timers.current.forEach(clearTimeout); return onOpened() }
    onStart()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onOpened()
    setStep(1)
    timers.current = STEPS.slice(1).map((ms, i) => setTimeout(() => (i === STEPS.length - 2 ? onOpened() : setStep(i + 2)), ms))
  }

  return (
    <main className={s.desk}>
      <button type="button" className={s.envelope} onClick={open} aria-label={`An envelope for ${name}, from ${sender}. Open your gift.`}
        data-turned={step >= 1} data-cracked={step >= 2} data-flap={step >= 3} data-away={step >= 4}>
        <span className={`${s.face} ${s.front}`}>
          <svg className={s.postmark} viewBox="0 0 170 70" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <circle cx="35" cy="35" r="31" /><circle cx="35" cy="35" r="23" strokeWidth="1.4" />
            <path d="M35 20 39 31 50 31 41 38 45 49 35 42 25 49 29 38 20 31 31 31Z" fill="currentColor" stroke="none" />
            {[16, 29, 42, 55].map(y => <path key={y} d={`M72 ${y}q12 -8 24 0t24 0 24 0 24 0`} />)}
          </svg>
          <span className={s.stamp}><span>
            <Image src={`/gifts/scenes/${occasion}-sky.webp`} alt="" fill sizes="120px" priority />
            <Image src={`/gifts/scenes/${occasion}-dormo-paws.webp`} alt="" fill sizes="240px" priority />
          </span></span>
          <span className={s.address}>
            <span className={`${s.name} ${s.hand}`} data-long={name.length > 14}>{name}</span>
            <span className={`${s.from} ${s.hand}`}>from {sender}</span>
          </span>
        </span>
        <span className={`${s.face} ${s.back}`} aria-hidden="true">
          <span className={s.inside}><Image src={`/gifts/scenes/${occasion}-sky.webp`} alt="" fill sizes="480px" priority style={{ objectFit: 'cover' }} /></span>
          <span className={s.letter}><span className={s.display}>{OCCASIONS[occasion].greeting}</span></span>
          <span className={s.pocket} />
          <span className={s.flapShade} />
          <span className={s.flap}>
            <span className={s.flapOut} />
            <span className={s.flapIn}><Image src={`/gifts/scenes/${occasion}-sky.webp`} alt="" fill sizes="480px" style={{ objectFit: 'cover' }} /></span>
          </span>
          <span className={s.seal}><WaxHalf occasion={occasion} clip={LEFT} /><WaxHalf occasion={occasion} clip={RIGHT} /></span>
        </span>
      </button>
      <button type="button" className={s.open} data-gone={step > 0} onClick={open} tabIndex={step ? -1 : 0}>Open your gift</button>
    </main>
  )
}
