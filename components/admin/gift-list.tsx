'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChevronDown, Mail } from 'lucide-react'
import { GiftShare } from '@/components/admin/gift-share'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GIFT_PLANS, OCCASIONS, giftDate, type GiftState } from '@/lib/gifts/occasions'
import type { AdminGift, GiftFilter } from '@/lib/gifts/server'

const STATE: Record<GiftState, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  unclaimed: { label: 'Unclaimed', variant: 'secondary' }, claimed: { label: 'Claimed', variant: 'default' }, expired: { label: 'Expired', variant: 'outline' }, cancelled: { label: 'Cancelled', variant: 'outline' },
}

export function GiftList({ gifts, tab }: { gifts: AdminGift[]; tab: GiftFilter }) {
  if (!gifts.length) return (
    <div className="rounded-3xl border border-border/40 bg-card px-6 py-12 text-center">
      <Image src="/landing/pose/think.webp" alt="" width={150} height={137} className="mx-auto" />
      <p className="mt-4 font-semibold">{tab === 'all' ? 'No gifts yet' : `No ${tab} gifts`}</p>
      <p className="mt-1 text-sm text-muted-foreground">{tab === 'all' ? 'Fill in the card above to make your first one.' : 'Gifts show up here when their status changes.'}</p>
    </div>
  )
  return <ul className="divide-y divide-border/50 overflow-hidden rounded-3xl border border-border/40 bg-card shadow-ios">{gifts.map(g => <Row key={g.id} g={g} />)}</ul>
}

function Row({ g }: { g: AdminGift }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null)
  const act = async (action: 'cancel' | 'email') => {
    if (busy) return
    setBusy(action); setNote(null)
    try {
      const res = await fetch(`/api/admin/gifts/${g.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Something went wrong. Please try again.')
      if (action === 'email') setNote({ text: `Emailed to ${g.recipient_email}.`, bad: false })
      router.refresh()
    } catch (e) { setNote({ text: e instanceof TypeError ? 'No connection. Please try again.' : e instanceof Error ? e.message : 'Something went wrong.', bad: true }) } finally { setBusy(''); setConfirm(false) }
  }
  const status = g.state === 'claimed' ? (g.claimedBy ? <>Claimed by <Link className="font-medium text-foreground underline-offset-2 hover:underline" href={`/admin/users/${g.claimedBy.id}`}>{g.claimedBy.email || 'this student'}</Link> on {giftDate(g.claimed_at!)}</> : <>Claimed on {giftDate(g.claimed_at!)}. That account was deleted.</>)
    : g.state === 'cancelled' ? <>Cancelled on {giftDate(g.cancelled_at!)}</> : g.state === 'expired' ? <>Expired on {giftDate(g.expires_at!)}</>
      : <>{g.opened_at ? 'Opened, not claimed yet' : 'Not opened yet'}{g.expires_at ? `, claim by ${giftDate(g.expires_at)}` : ''}</>
  return (
    <li>
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} className="flex w-full items-center gap-4 px-4 py-3.5 text-left outline-none transition-colors hover:bg-muted/40 focus-visible:bg-muted/60 sm:px-5">
        <span className="relative size-12 shrink-0 overflow-hidden rounded-xl">
          <Image src={`/gifts/scenes/${g.occasion}-sky.webp`} alt="" fill sizes="48px" className="object-cover" /><Image src={`/gifts/scenes/${g.occasion}-dormo-paws.webp`} alt="" fill sizes="96px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{g.recipient_name}</span>
          <span className="block truncate text-sm text-muted-foreground">{GIFT_PLANS[g.plan].label} for {OCCASIONS[g.occasion].label === 'Just because' ? 'no special reason' : OCCASIONS[g.occasion].label}</span>
        </span>
        <Badge variant={STATE[g.state].variant}>{STATE[g.state].label}</Badge>
        <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="grid gap-4 px-4 pb-5 sm:pl-[84px] sm:pr-5">
          <div className="text-sm leading-relaxed text-muted-foreground">
            <p>{status}</p>
            {g.recipient_email && <p>{g.email_locked ? 'Only for' : 'Email'} {g.recipient_email}{g.emailed_at ? `, sent ${giftDate(g.emailed_at)}` : ''}</p>}
            <p>From {g.sender_name}, made {giftDate(g.created_at)}</p>
            {g.message && <p className="mt-2 max-w-prose whitespace-pre-line text-foreground">{g.message}</p>}
          </div>
          {g.state === 'unclaimed' && <>
            <GiftShare gift={g} />
            <div className="flex flex-wrap gap-2">
              {g.recipient_email && <Button type="button" variant="outline" className="h-11 px-4" onClick={() => act('email')} disabled={!!busy}><Mail />{busy === 'email' ? 'Sending…' : g.emailed_at ? 'Email it again' : 'Email it'}</Button>}
              <Button type="button" variant="destructive" className="h-11 px-4" onClick={() => setConfirm(true)} disabled={!!busy}>Cancel gift</Button>
            </div>
          </>}
          {note && <p className={`text-sm font-medium ${note.bad ? 'text-destructive' : 'text-primary'}`} role={note.bad ? 'alert' : 'status'}>{note.text}</p>}
        </div>
      )}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel {g.recipient_name}’s gift?</AlertDialogTitle>
            <AlertDialogDescription>The link and QR code stop working right away. You can’t undo this, but you can make a new gift.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busy}>Keep it</AlertDialogCancel>
            <AlertDialogAction disabled={!!busy} onClick={e => { e.preventDefault(); void act('cancel') }}>{busy === 'cancel' ? 'Cancelling…' : 'Cancel gift'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
