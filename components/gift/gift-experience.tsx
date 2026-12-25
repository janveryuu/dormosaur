'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { OCCASIONS, type OccasionId } from '@/lib/gifts/occasions'
import { ClaimPanel, type ClaimPanelProps } from './claim-panel'
import { Confetti, type ConfettiHandle } from './confetti'
import { Envelope } from './envelope'
import s from './gift.module.css'
import { PopupScene } from './popup-scene'
import { giftTheme } from './theme'

type Props = Omit<ClaimPanelProps, 'onClaimed'> & { occasion: OccasionId; sender: string; message: string; fonts: string; startOpen: boolean }

/** Candle positions on the birthday cake, as percentages of the scene. */
const FLAMES = [222, 265, 308].map(x => ({ left: `${x / 12}%`, top: '70.2%' }))

export function GiftExperience({ occasion, sender, message, fonts, startOpen, ...panel }: Props) {
  const [opened, setOpened] = useState(startOpen)
  const [entering, setEntering] = useState(false)
  const [blown, setBlown] = useState(false)
  const confetti = useRef<ConfettiHandle>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const o = OCCASIONS[occasion]
  const burst = useCallback((at?: { x: number; y: number }, n?: number) => confetti.current?.burst(at, n), [])

  // The scene is behind the envelope; fetch it now so the pop-up is never half empty.
  useEffect(() => {
    if (!startOpen) for (const l of ['back', 'mid', 'front']) { const img = new Image(); img.src = `/gifts/scenes/${occasion}-${l}.webp` }
  }, [occasion, startOpen])

  useEffect(() => {
    if (!entering) return
    scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
    const t = setTimeout(() => burst(undefined, 90), 850)
    return () => clearTimeout(t)
  }, [entering, burst])

  const blow = (e: React.MouseEvent) => {
    if (blown) return setBlown(false)
    setBlown(true)
    burst({ x: e.clientX || innerWidth * 0.25, y: e.clientY || innerHeight * 0.4 }, 90)
  }

  return (
    <div className={`${s.root} ${fonts}`} style={giftTheme(occasion)}>
      <Confetti ref={confetti} occasion={occasion} drifting={!opened} className={s.confetti} />
      {!opened ? (
        <Envelope occasion={occasion} name={panel.name} sender={sender}
          onStart={() => { void fetch(`/api/gifts/${panel.token}/open`, { method: 'POST', keepalive: true }).catch(() => {}) }}
          onOpened={() => { setOpened(true); setEntering(true) }} />
      ) : (
        <main className={s.page}>
          <div className={s.spread} data-enter={entering}>
            <PopupScene occasion={occasion} pop={entering} sizes="(min-width: 960px) 860px, 100vw" onPlay={at => burst(at, 40)}
              extra={occasion === 'birthday' && (
                <button type="button" className={s.cake} style={{ left: 0, top: 0, width: '100%', height: '100%', clipPath: 'inset(66% 63% 3% 8%)' }} onClick={blow} aria-label={blown ? 'Light the candles again' : 'Blow out the candles'}>
                  {FLAMES.map(f => <span key={f.left} className={s.flame} style={f} data-out={blown} />)}
                </button>
              )} />
            <div className={s.crease} aria-hidden="true" />
            <div className={s.writing}>
              <h1 ref={heading} tabIndex={-1} className={`${s.greeting} ${s.display}`}>{o.greeting}</h1>
              <div className={`${s.note} ${s.hand}`}>
                <p>{panel.name},</p>
                {message && <p>{message}</p>}
                <p>From {sender}</p>
              </div>
              <ClaimPanel {...panel} onClaimed={() => { burst(undefined, 130); setTimeout(() => burst({ x: innerWidth * 0.2, y: innerHeight * 0.35 }, 50), 260); setTimeout(() => burst({ x: innerWidth * 0.8, y: innerHeight * 0.35 }, 50), 420) }} />
            </div>
          </div>
        </main>
      )}
    </div>
  )
}
