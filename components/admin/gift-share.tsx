'use client'

import { useState } from 'react'
import { Check, Copy, Download, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Shareable = { id: string; url: string; recipient_name: string; occasion: string }

const fileName = (g: Shareable, format: string) => `${g.recipient_name.normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'gift'}-${g.occasion}-${format}.png`

export function CopyLink({ url, label = 'Copy link' }: { url: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setState('done') } catch { setState('failed') }
    setTimeout(() => setState('idle'), 2000)
  }
  return <Button type="button" onClick={copy} className="h-11 px-4">{state === 'done' ? <Check /> : <Copy />}{state === 'done' ? 'Copied' : state === 'failed' ? 'Copy it by hand' : label}</Button>
}

/** Copy, preview and download buttons for one gift. */
export function GiftShare({ gift }: { gift: Shareable }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const download = async (format: 'story' | 'square') => {
    if (busy) return
    setBusy(format); setError('')
    try {
      const res = await fetch(`/api/admin/gifts/${gift.id}/image?format=${format}`)
      if (!res.ok) throw new Error()
      const href = URL.createObjectURL(await res.blob()), a = document.createElement('a')
      a.href = href; a.download = fileName(gift, format); a.click()
      setTimeout(() => URL.revokeObjectURL(href), 10_000)
    } catch { setError('The image could not be made. Please try again.') } finally { setBusy('') }
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <CopyLink url={gift.url} />
        <Button type="button" variant="outline" className="h-11 px-4" onClick={() => download('story')} disabled={!!busy}><Download />{busy === 'story' ? 'Making the image…' : 'Tall image'}</Button>
        <Button type="button" variant="outline" className="h-11 px-4" onClick={() => download('square')} disabled={!!busy}><Download />{busy === 'square' ? 'Making the image…' : 'Square image'}</Button>
        <a href={gift.url} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-2xl px-3 text-sm font-semibold text-primary hover:underline"><ExternalLink className="size-4" /> Open</a>
      </div>
      {error && <p className="mt-2 text-sm font-medium text-destructive" role="alert">{error}</p>}
    </div>
  )
}
