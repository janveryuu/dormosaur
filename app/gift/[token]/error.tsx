'use client'

/** The gift is safe in the database; only this page load failed. */
export default function GiftError({ reset }: { reset: () => void }) {
  return (
    <main style={{ minHeight: '100svh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 14, padding: 24, textAlign: 'center', background: '#A9D69A', color: '#143F2B' }}>
      <h1 style={{ fontSize: 28, fontWeight: 750, letterSpacing: '-0.015em' }}>Your gift didn’t load</h1>
      <p style={{ fontSize: 17, maxWidth: 340, lineHeight: 1.5 }}>It’s still safe and still yours. Check your connection and try again.</p>
      <button type="button" onClick={reset} style={{ marginTop: 8, minHeight: 54, padding: '0 30px', borderRadius: 16, background: '#256547', color: '#fff', fontSize: 17, fontWeight: 700 }}>Try again</button>
    </main>
  )
}
