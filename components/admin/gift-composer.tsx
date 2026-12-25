'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Download, Gift } from 'lucide-react'
import { CopyLink, GiftShare } from '@/components/admin/gift-share'
import { giftFonts } from '@/components/gift/fonts'
import card from '@/components/gift/gift.module.css'
import { PopupScene } from '@/components/gift/popup-scene'
import { giftTheme } from '@/components/gift/theme'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { GIFT_PLANS, LIMITS, OCCASIONS, OCCASION_IDS, parseRecipients, type GiftPlan, type OccasionId } from '@/lib/gifts/occasions'
import type { AdminGift } from '@/lib/gifts/server'
import { cn } from '@/lib/utils'

type Draft = { occasion: OccasionId; plan: GiftPlan; many: boolean; name: string; email: string; list: string; sender: string; message: string; expiresOn: string; locked: boolean; send: boolean }
type Result = { gifts: AdminGift[]; email: { sent: number; failed: number } | null }

const DRAFT_KEY = 'dormosaur-gift-draft'
const manilaDay = (addDays = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(Date.now() + addDays * 86_400_000)
const blank = (sender: string): Draft => ({ occasion: 'christmas', plan: 'semester', many: false, name: '', email: '', list: '', sender: sender.slice(0, LIMITS.name), message: OCCASIONS.christmas.message, expiresOn: manilaDay(90), locked: false, send: false })

export function GiftComposer({ defaultSender }: { defaultSender: string }) {
  const router = useRouter()
  const [d, setDraft] = useState<Draft>(() => blank(defaultSender))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  // One key per finished form: tapping twice, or retrying after a dropped connection, returns the same gifts.
  const requestKey = useRef('')
  const done = useRef<HTMLHeadingElement>(null)

  const set = (patch: Partial<Draft>) => { requestKey.current = ''; setDraft(prev => ({ ...prev, ...patch })) }

  useEffect(() => {
    // A half-written gift survives a refresh. Read after mount so the server and browser agree on first paint.
    const t = setTimeout(() => {
      try { const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as Partial<Draft> | null; if (saved?.occasion && saved.occasion in OCCASIONS) setDraft(prev => ({ ...prev, ...saved })) } catch {}
    })
    return () => clearTimeout(t)
  }, [])
  useEffect(() => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)) } catch {} }, [d])
  useEffect(() => { if (result) done.current?.focus() }, [result])

  const recipients = useMemo(() => (d.many ? parseRecipients(d.list) : d.name.trim() ? [{ name: d.name.trim(), email: d.email.trim().toLowerCase() }] : []), [d.many, d.list, d.name, d.email])
  const missingEmail = recipients.filter(r => !r.email).length
  const needsEmail = d.locked || d.send
  const blocked = !recipients.length ? (d.many ? 'Add at least one name.' : 'Add who it’s for.')
    : recipients.length > LIMITS.bulk ? `You can create ${LIMITS.bulk} at a time. This list has ${recipients.length}.`
      : needsEmail && missingEmail ? (d.many ? `${missingEmail} ${missingEmail === 1 ? 'line needs' : 'lines need'} an email address.` : 'Add an email address.')
        : !d.sender.trim() ? 'Add who it’s from.' : ''

  const pickOccasion = (id: OccasionId) => set({ occasion: id, ...(d.message.trim() === '' || Object.values(OCCASIONS).some(o => o.message === d.message) ? { message: OCCASIONS[id].message } : {}) })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (blocked) return setError(blocked)
    setBusy(true); setError('')
    requestKey.current ||= crypto.randomUUID()
    try {
      const res = await fetch('/api/admin/gifts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestKey: requestKey.current, occasion: d.occasion, plan: d.plan, senderName: d.sender, message: d.message, expiresOn: d.expiresOn || null, emailLocked: d.locked, sendEmail: d.send, recipients }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'The gift could not be created. Please try again.')
      setResult({ gifts: json.gifts, email: json.email })
      requestKey.current = ''
      setDraft(prev => ({ ...prev, name: '', email: '', list: '' }))
      router.refresh()
    } catch (err) {
      setError(err instanceof TypeError ? 'No connection. Your gift is still here, so try again.' : err instanceof Error ? err.message : 'The gift could not be created. Please try again.')
    } finally { setBusy(false) }
  }

  if (result) return <Created result={result} heading={done} onAgain={() => setResult(null)} />

  const o = OCCASIONS[d.occasion]
  const label = 'grid gap-1.5 text-sm font-semibold'
  const field = 'h-11 rounded-xl text-base md:text-[15px]'
  return (
    <form onSubmit={submit} className="grid gap-8 rounded-3xl border border-border/40 bg-card p-5 shadow-ios sm:p-7 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid min-w-0 content-start gap-7">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Occasion</legend>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {OCCASION_IDS.map(id => (
              <label key={id} className="group cursor-pointer text-center">
                <input type="radio" name="occasion" value={id} checked={d.occasion === id} onChange={() => pickOccasion(id)} className="peer sr-only" />
                <span className={cn('relative block aspect-square overflow-hidden rounded-2xl ring-offset-2 ring-offset-card transition-shadow peer-focus-visible:ring-3 peer-focus-visible:ring-ring', d.occasion === id && 'ring-3 ring-primary')}>
                  <Image src={`/gifts/scenes/${id}-sky.webp`} alt="" fill sizes="120px" className="object-cover" />
                  <Image src={`/gifts/scenes/${id}-dormo-paws.webp`} alt="" fill sizes="200px" className="object-cover" />
                </span>
                <span className={cn('mt-1.5 block text-[13px] font-medium', d.occasion === id ? 'text-foreground' : 'text-muted-foreground')}>{OCCASIONS[id].label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold">What they get</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(GIFT_PLANS) as GiftPlan[]).map(id => (
              <label key={id} className={cn('cursor-pointer rounded-2xl border-2 px-4 py-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/60', d.plan === id ? 'border-primary bg-primary/8' : 'border-border hover:border-primary/40')}>
                <input type="radio" name="plan" value={id} checked={d.plan === id} onChange={() => set({ plan: id })} className="sr-only" />
                <span className="block font-semibold">{GIFT_PLANS[id].label}</span>
                <span className="block text-sm text-muted-foreground">{GIFT_PLANS[id].length}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4">
          <div className="flex w-fit rounded-full bg-muted p-1 text-sm font-semibold" role="group" aria-label="How many people">
            {[false, true].map(m => <button key={String(m)} type="button" aria-pressed={d.many === m} onClick={() => set({ many: m })} className={cn('min-h-10 rounded-full px-4 transition-colors', d.many === m ? 'bg-card shadow-ios-sm' : 'text-muted-foreground')}>{m ? 'Many people' : 'One person'}</button>)}
          </div>
          {d.many ? (
            <label className={label}>Recipients
              <Textarea value={d.list} onChange={e => set({ list: e.target.value })} rows={6} placeholder={'Mia Santos, mia@gmail.com\nMiguel O’Brien'} className="rounded-xl text-base md:text-[15px]" spellCheck={false} />
              <span className="font-normal text-muted-foreground">One person per line. Add a comma and an email if you have it. {recipients.length > 0 && `${recipients.length} ${recipients.length === 1 ? 'person' : 'people'} so far, ${recipients.length - missingEmail} with an email.`}</span>
            </label>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>For<Input className={field} value={d.name} onChange={e => set({ name: e.target.value })} maxLength={LIMITS.name} autoComplete="off" placeholder="Mia" /></label>
              <label className={label}><span>Email <span className="font-normal text-muted-foreground">{needsEmail ? '' : '(optional)'}</span></span><Input className={field} type="email" value={d.email} onChange={e => set({ email: e.target.value })} maxLength={254} autoComplete="off" autoCapitalize="none" /></label>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>From<Input className={field} value={d.sender} onChange={e => set({ sender: e.target.value })} maxLength={LIMITS.name} autoComplete="off" /></label>
            <label className={label}><span>Claim by <span className="font-normal text-muted-foreground">(empty means any time)</span></span><Input className={field} type="date" value={d.expiresOn} min={manilaDay()} onChange={e => set({ expiresOn: e.target.value })} /></label>
          </div>
          <label className={label}>Message
            <Textarea value={d.message} onChange={e => set({ message: e.target.value })} maxLength={LIMITS.message} rows={3} className="rounded-xl text-base md:text-[15px]" />
            <span className="font-normal text-muted-foreground">{LIMITS.message - d.message.length} characters left</span>
          </label>
          <Toggle checked={d.send} onChange={v => set({ send: v })} title="Email it for me" text="They also get one reminder if it isn’t claimed 3 days before the claim-by date." />
          <Toggle checked={d.locked} onChange={v => set({ locked: v })} title="Only this email can claim it" text="A forwarded link won’t work for anyone else." />
        </div>

        <div>
          {error && <p className="mb-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
          <Button type="submit" disabled={busy} className="h-12 px-6 text-[15px]"><Gift />{busy ? 'Creating…' : recipients.length > 1 ? `Create ${recipients.length} gifts` : 'Create gift'}</Button>
        </div>
      </div>

      <aside aria-label="Card preview" className="min-w-0 lg:sticky lg:top-6 lg:self-start">
        <div className={`${card.mini} ${giftFonts(d.occasion)} shadow-ios-lg`} style={giftTheme(d.occasion)}>
          <PopupScene key={d.occasion} occasion={d.occasion} pop sizes="340px" />
          <div className={card.writing}>
            <p className={`${card.greeting} ${card.display}`}>{o.greeting}</p>
            <div className={`${card.note} ${card.hand}`}>
              <p>{(recipients[0]?.name || 'Their name').slice(0, LIMITS.name)},</p>
              {d.message.trim() && <p>{d.message}</p>}
              <p>From {d.sender.trim() || 'you'}</p>
            </div>
          </div>
        </div>
      </aside>
    </form>
  )
}

function Toggle({ checked, onChange, title, text }: { checked: boolean; onChange: (v: boolean) => void; title: string; text: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <Switch checked={checked} onCheckedChange={onChange} className="mt-0.5" />
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-sm text-muted-foreground">{text}</span></span>
    </label>
  )
}

/** Quotes every cell, and disarms names that a spreadsheet would run as a formula. */
const cell = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`

function Created({ result, heading, onAgain }: { result: Result; heading: React.Ref<HTMLHeadingElement>; onAgain: () => void }) {
  const { gifts, email } = result, one = gifts.length === 1 ? gifts[0] : null
  const csv = () => {
    const rows = [['Name', 'Email', 'Link'], ...gifts.map(g => [g.recipient_name, g.recipient_email ?? '', g.url])]
    const href = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })), a = document.createElement('a')
    a.href = href; a.download = 'dormosaur-gifts.csv'; a.click()
    setTimeout(() => URL.revokeObjectURL(href), 10_000)
  }
  return (
    <section className="rounded-3xl border border-border/40 bg-card p-5 shadow-ios sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="text-xl font-bold tracking-tight outline-none">{one ? `${one.recipient_name}’s gift is ready` : `${gifts.length} gifts are ready`}</h2>
      <p className="mt-1 text-sm text-muted-foreground" role="status">
        {email ? (email.failed ? `The email couldn’t be sent${email.sent ? ` to ${email.failed} of them` : ''}. Share the ${one ? 'link' : 'links'} yourself instead.` : `Emailed to ${email.sent === 1 ? 'them' : `${email.sent} people`}. You can also share the ${one ? 'link' : 'links'} yourself.`) : `Send the ${one ? 'link or the image' : 'links or images'}. The first account to claim ${one ? 'it' : 'each one'} keeps it.`}
      </p>
      {one ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-end">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin-only image drawn on request */}
          <img src={`/api/admin/gifts/${one.id}/image?format=story`} width={1080} height={1920} alt={`Shareable card with a QR code for ${one.recipient_name}`} className="aspect-[9/16] w-[200px] rounded-2xl bg-muted object-cover shadow-ios" />
          <div className="grid gap-4">
            <p className="rounded-xl bg-muted px-4 py-3 text-sm break-all select-all">{one.url}</p>
            <GiftShare gift={one} />
          </div>
        </div>
      ) : (
        <>
          <Button type="button" className="mt-5 h-11 px-4" onClick={csv}><Download /> Download all links (CSV)</Button>
          <ul className="mt-4 max-h-96 divide-y divide-border/60 overflow-y-auto rounded-2xl border border-border/60">
            {gifts.map(g => <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"><span className="min-w-0 truncate font-medium">{g.recipient_name}</span><CopyLink url={g.url} /></li>)}
          </ul>
        </>
      )}
      <Button type="button" variant="outline" className="mt-6 h-11 px-4" onClick={onAgain}>Make another gift</Button>
    </section>
  )
}
