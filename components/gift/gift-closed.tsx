import Link from 'next/link'
import { giftFonts } from './fonts'
import s from './gift.module.css'
import { PopupScene } from './popup-scene'
import { giftTheme } from './theme'
import type { OccasionId } from '@/lib/gifts/occasions'

/** Shown when a link can no longer be claimed. Never repeats the name or message: the visitor may be a stranger. */
export function GiftClosed({ occasion, title, body }: { occasion: OccasionId; title: string; body: string }) {
  return (
    <div className={`${s.root} ${giftFonts(occasion)}`} style={giftTheme(occasion)}>
      <main className={s.page}>
        <div className={s.spread}>
          <PopupScene occasion={occasion} sizes="(min-width: 960px) 860px, 100vw" />
          <div className={s.crease} aria-hidden="true" />
          <div className={s.writing}>
            <h1 className={`${s.greeting} ${s.display}`} style={{ fontSize: 40 }}>{title}</h1>
            <p className={s.text} style={{ marginTop: 16, fontSize: 17 }}>{body}</p>
            <div className={s.actions}>
              <Link className={s.button} href="/">See what Dormosaur does</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
