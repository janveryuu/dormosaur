'use client'

import { Analytics } from '@vercel/analytics/next'

/** Visit counts, with gift links blanked out: the link itself is what lets someone claim the gift. */
export function SiteAnalytics() {
  return <Analytics beforeSend={event => ({ ...event, url: event.url.replace(/\/gift\/[^/?#]+/, '/gift/[token]') })} />
}
