import type { CSSProperties } from 'react'
import { OCCASIONS, type OccasionId } from '@/lib/gifts/occasions'

/** The occasion's colours as CSS variables, for anything drawn with gift.module.css. */
export function giftTheme(id: OccasionId): CSSProperties {
  const o = OCCASIONS[id]
  return {
    '--g-table': o.table, '--g-table-deep': o.tableDeep, '--g-on-table': o.onTable, '--g-envelope': o.envelope, '--g-envelope-deep': o.envelopeDeep,
    '--g-on-envelope': o.onEnvelope, '--g-card': o.card, '--g-ink': o.ink, '--g-soft': o.soft, '--g-accent': o.accent, '--g-on-accent': o.onAccent,
  } as CSSProperties
}
