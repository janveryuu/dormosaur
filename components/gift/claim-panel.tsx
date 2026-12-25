'use client'

import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { GoogleIcon } from '@/components/signup/google-icon'
import { authErrorMessage } from '@/lib/auth-errors'
import { GIFT_PLANS, giftDate, type GiftPlan } from '@/lib/gifts/occasions'
import { createClient } from '@/lib/supabase/client'
import s from './gift.module.css'

export type GiftUser = { email: string; confirmed: boolean }
/** Where a returning visitor left off: back from Google, back from an email link, or resetting a password. */
export type GiftStep = 'claim' | 'signin' | 'reset' | null
export type ClaimPanelProps = {
  token: string
  plan: GiftPlan
  name: string
  expiresAt: string | null
  user: GiftUser | null
  /** Masked address when the gift is saved for one person. */
  lockedTo: string | null
  lockedOut: boolean
  step: GiftStep
  /** Set when this account already claimed this gift. */
  claimed: { email: string; endsAt: string | null } | null
  onClaimed: () => void
}

const PERKS = ['Unlimited schedule and syllabus scans', '100 messages a day with Dormo, the AI copilot', 'A meal plan and grocery list for the whole week', 'Every wallpaper and widget style']
const WEB_APP = 'https://app.dormosaur.xyz'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Browser = 'normal' | 'app-android' | 'app-ios' | 'android'
/** Google refuses sign-in inside browsers built into chat and social apps, so those visitors get another way. */
function readBrowser(): Browser {
  const ua = navigator.userAgent, android = /Android/i.test(ua)
  const inside = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|musical_ly|Bytedance|TikTok|Snapchat|Twitter|LinkedInApp|; wv\)/i.test(ua)
  return inside ? (android ? 'app-android' : 'app-ios') : android ? 'android' : 'normal'
}
const useBrowser = () => useSyncExternalStore<Browser>(() => () => {}, readBrowser, () => 'normal')

async function post(url: string, body: object) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
  if (!res) return { ok: false, error: 'No connection. Check your internet and try again.' } as const
  const json = await res.json().catch(() => ({})) as Record<string, unknown>
  return { ok: res.ok, error: typeof json.error === 'string' ? json.error : 'Something went wrong. Please try again.', json } as const
}

const Tick = () => <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10.5 8.2 14.6 16 6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>

export function ClaimPanel(props: ClaimPanelProps) {
  const { token, plan, name, expiresAt, user, lockedTo, lockedOut, step } = props
  const router = useRouter()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [claimed, setClaimed] = useState(props.claimed)
  const [resetDone, setResetDone] = useState(false)
  const info = GIFT_PLANS[plan]

  async function claim() {
    if (busy) return
    setBusy('claim'); setError('')
    const r = await post(`/api/gifts/${token}/claim`, {})
    setBusy('')
    if (!r.ok) return setError(r.error)
    setClaimed({ email: String(r.json?.email ?? user?.email ?? ''), endsAt: (r.json?.endsAt as string | null) ?? null })
    props.onClaimed()
  }

  async function switchAccount() {
    if (busy) return
    setBusy('switch'); setError('')
    // Only this browser: the person stays signed in inside the app and elsewhere.
    await createClient().auth.signOut({ scope: 'local' }).catch(() => {})
    router.replace(`/gift/${token}?step=signin`)
    router.refresh()
    setBusy('')
  }

  if (claimed) return <Claimed name={name} plan={plan} {...claimed} />

  if (user && step === 'reset' && !resetDone) return <NewPassword onDone={() => setResetDone(true)} />

  return (
    <section className={s.gift} aria-labelledby="gift-plan">
      <h2 id="gift-plan">{info.title}</h2>
      <p className={s.text}>{plan === 'lifetime' ? 'Pro on your account, for good. Nothing to pay.' : `${info.length} of Pro, starting when you claim it. Nothing to pay.`}</p>
      <ul className={s.perks}>{PERKS.map(p => <li key={p}><Tick />{p}</li>)}</ul>

      {user ? (
        <div className={`${s.actions} ${s.reveal}`}>
          {lockedOut
            ? <p className={s.hint} role="status">This gift is saved for {lockedTo}. You’re signed in as {user.email}.</p>
            : !user.confirmed
              ? <p className={s.hint} role="status">Confirm {user.email} with the link we emailed you, then reload this page.</p>
              : <button type="button" className={s.button} onClick={claim} disabled={!!busy}>{busy === 'claim' ? 'Claiming your gift…' : 'Claim my gift'}</button>}
          {!lockedOut && user.confirmed && <p className={s.text} style={{ margin: 0, textAlign: 'center' }}>Pro will turn on for <strong>{user.email}</strong></p>}
          {error && <p className={s.error} role="alert">{error}</p>}
          <button type="button" className={s.quiet} onClick={switchAccount} disabled={!!busy}>{busy === 'switch' ? 'Switching…' : 'Use a different account'}</button>
        </div>
      ) : <SignIn token={token} lockedTo={lockedTo} step={step} />}

      {expiresAt && <p className={s.text} style={{ marginTop: 18, textAlign: 'center' }}>Claim it by {giftDate(expiresAt)}.</p>}
    </section>
  )
}

function Password({ value, onChange, fresh }: { value: string; onChange: (v: string) => void; fresh: boolean }) {
  const [shown, setShown] = useState(false)
  return (
    <span className={s.password}>
      <input className={s.field} id="gift-password" name="password" type={shown ? 'text' : 'password'} required minLength={fresh ? 8 : undefined} maxLength={128}
        autoComplete={fresh ? 'new-password' : 'current-password'} placeholder={fresh ? 'At least 8 characters' : undefined} value={value} onChange={e => onChange(e.target.value)} />
      <button type="button" onClick={() => setShown(v => !v)} aria-label={shown ? 'Hide password' : 'Show password'}>{shown ? 'Hide' : 'Show'}</button>
    </span>
  )
}

function SignIn({ token, lockedTo, step }: { token: string; lockedTo: string | null; step: GiftStep }) {
  const router = useRouter()
  const browser = useBrowser()
  const inside = browser === 'app-android' || browser === 'app-ios'
  const [mode, setMode] = useState<'choose' | 'create' | 'signin' | 'sent' | 'reset-sent'>(step === 'signin' ? 'signin' : 'choose')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const mail = email.trim().toLowerCase()
  const go = (next: typeof mode) => { setMode(next); setError(''); setNote('') }

  async function google() {
    if (busy) return
    setBusy('google'); setError('')
    const { error: e } = await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/api/auth/callback?next=/gift/${token}`, queryParams: { prompt: 'select_account' } },
    }).catch(() => ({ error: { message: '' } }))
    if (e) { setError('Google sign-in isn’t available right now. Use your email instead.'); setBusy('') }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!EMAIL.test(mail)) return setError('Check your email address.')
    setBusy('email'); setError('')
    if (mode === 'create') {
      if (password.length < 8) { setBusy(''); return setError('Use a password with at least 8 characters.') }
      const r = await post('/api/auth/signup', { email: mail, password, name: name.trim(), gift: token })
      setBusy('')
      return r.ok ? go('sent') : setError(r.error)
    }
    const { error: fail } = await createClient().auth.signInWithPassword({ email: mail, password }).catch(() => ({ error: { message: 'network' } }))
    if (fail) { setBusy(''); return setError(authErrorMessage(fail)) }
    router.replace(`/gift/${token}?step=claim`)
    router.refresh()
  }

  async function resend() {
    if (busy) return
    setBusy('resend'); setNote('')
    const r = await post('/api/auth/resend-confirmation', { email: mail, gift: token })
    setBusy('')
    setNote(r.ok ? 'Sent again. It can take a minute to arrive.' : r.error)
  }

  async function forgot() {
    if (busy) return
    if (!EMAIL.test(mail)) return setError('Enter your email above first, then tap “Forgot password?” again.')
    setBusy('forgot'); setError('')
    const { error: e } = await createClient().auth.resetPasswordForEmail(mail, { redirectTo: `${location.origin}/api/auth/callback?next=${encodeURIComponent(`/gift/${token}?step=reset`)}` }).catch(() => ({ error: { message: '' } }))
    setBusy('')
    if (e) return setError(authErrorMessage(e, 'resend').replace('confirmation email', 'reset email'))
    go('reset-sent')
  }

  if (mode === 'sent' || mode === 'reset-sent') return (
    <div className={`${s.actions} ${s.reveal}`}>
      <p className={s.hint} role="status">
        {mode === 'sent'
          ? <>Check <strong>{mail}</strong> for a confirmation link. Tap it and you’ll come back here to claim your gift. If you already have a Dormosaur account, sign in instead.</>
          : <>If <strong>{mail}</strong> has an account, a reset link is on its way. Open it in this browser to choose a new password.</>}
      </p>
      {note && <p className={s.text} role="status" style={{ margin: 0 }}>{note}</p>}
      {mode === 'sent' && <button type="button" className={s.button} data-kind="plain" onClick={resend} disabled={!!busy}>{busy ? 'Sending…' : 'Send the link again'}</button>}
      <button type="button" className={s.quiet} onClick={() => go('signin')}>Sign in</button>
    </div>
  )

  return (
    <div>
      {lockedTo && <p className={s.hint} style={{ marginTop: 20 }}>This gift is saved for <strong>{lockedTo}</strong>. Use that email to claim it.</p>}
      {mode === 'choose' ? (
        <div className={s.actions}>
          {inside ? <OpenOutside token={token} browser={browser} /> : (
            <button type="button" className={s.button} onClick={google} disabled={!!busy}>
              <span style={{ display: 'grid', placeItems: 'center', width: 28, height: 28, borderRadius: 8, background: '#fff' }}><GoogleIcon /></span>
              {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
            </button>
          )}
          <button type="button" className={s.button} data-kind="plain" onClick={() => go('create')} disabled={!!busy}>Use my email</button>
          {error && <p className={s.error} role="alert">{error}</p>}
          <p className={s.text} style={{ margin: 0, textAlign: 'center' }}>Pick the account you use, or want to use, in the Dormosaur app.</p>
        </div>
      ) : (
        <form className={`${s.form} ${s.reveal}`} onSubmit={submit} noValidate>
          {step === 'signin' && mode === 'signin' && !error && <p className={s.hint} role="status">Sign in to claim your gift. If you just confirmed your email, use the password you chose.</p>}
          {mode === 'create' && <label>Your name<input className={s.field} name="name" autoComplete="name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>}
          <label>Email<input className={s.field} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label htmlFor="gift-password">Password<Password value={password} onChange={setPassword} fresh={mode === 'create'} /></label>
          {error && <p className={s.error} role="alert">{error}</p>}
          <button type="submit" className={s.button} disabled={!!busy || !mail || !password || (mode === 'create' && !name.trim())}>
            {busy === 'email' ? (mode === 'create' ? 'Creating your account…' : 'Signing in…') : mode === 'create' ? 'Create account' : 'Sign in'}
          </button>
          {mode === 'signin' && <button type="button" className={s.quiet} onClick={forgot} disabled={!!busy}>{busy === 'forgot' ? 'Sending a reset link…' : 'Forgot password?'}</button>}
          <button type="button" className={s.quiet} onClick={() => go(mode === 'create' ? 'signin' : 'create')}>{mode === 'create' ? 'I already have an account' : 'Create a new account'}</button>
          <button type="button" className={s.quiet} onClick={() => go('choose')}>Other ways to sign in</button>
        </form>
      )}
    </div>
  )
}

function OpenOutside({ token, browser }: { token: string; browser: Browser }) {
  const [copied, setCopied] = useState(false)
  const url = `${typeof location === 'undefined' ? '' : location.origin}/gift/${token}`
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true) } catch { setCopied(false) } }
  return (
    <>
      <p className={s.hint}>
        {browser === 'app-android' ? 'To use Google, open this page in Chrome.' : 'To use Google, open this page in Safari: tap the menu (•••) or share icon, then “Open in browser”.'} Your gift will be waiting.
      </p>
      {browser === 'app-android'
        ? <a className={s.button} href={`intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`}>Open in Chrome</a>
        : <button type="button" className={s.button} onClick={copy}>{copied ? 'Link copied' : 'Copy the link'}</button>}
    </>
  )
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (password.length < 8) return setError('Use a password with at least 8 characters.')
    setBusy(true); setError('')
    const { error: fail } = await createClient().auth.updateUser({ password }).catch(() => ({ error: { message: '', code: '' } }))
    setBusy(false)
    if (!fail) return onDone()
    setError(fail.code === 'same_password' ? 'Choose a password you haven’t used before.' : fail.code === 'weak_password' ? 'Choose a stronger password.' : 'We couldn’t save your password. Please try again.')
  }
  return (
    <section className={s.gift}>
      <h2>Choose a new password</h2>
      <p className={s.text}>You’ll use it to sign in to the Dormosaur app.</p>
      <form className={s.form} onSubmit={save} noValidate>
        <label htmlFor="gift-password">New password<Password value={password} onChange={setPassword} fresh /></label>
        {error && <p className={s.error} role="alert">{error}</p>}
        <button type="submit" className={s.button} disabled={busy || !password}>{busy ? 'Saving…' : 'Save password'}</button>
        <button type="button" className={s.quiet} onClick={onDone}>Skip for now</button>
      </form>
    </section>
  )
}

function Claimed({ name, plan, email, endsAt }: { name: string; plan: GiftPlan; email: string; endsAt: string | null }) {
  const browser = useBrowser()
  const android = browser === 'android' || browser === 'app-android'
  const row = (text: ReactNode) => <li><Tick /><span>{text}</span></li>
  return (
    <section className={`${s.gift} ${s.reveal}`} role="status">
      <h2>It’s yours, {name}. Pro is on.</h2>
      <p className={s.text}>{plan === 'lifetime' || !endsAt ? 'It never runs out.' : `It runs until ${giftDate(endsAt)}.`} One step left: sign in to Dormosaur with the account below.</p>
      <ul className={s.perks}>{row(<strong style={{ overflowWrap: 'anywhere' }}>{email}</strong>)}</ul>
      <div className={s.actions}>
        {/* Android opens the app when it is installed and downloads it when it is not. */}
        <a className={s.button} href={android ? `intent://#Intent;scheme=dormosaur;package=app.dormosaur.mobile;S.browser_fallback_url=${encodeURIComponent('https://dormosaur.xyz/download')};end` : WEB_APP}>{android ? 'Open the Dormosaur app' : 'Open Dormosaur'}</a>
        <a className={s.button} data-kind="plain" href={android ? WEB_APP : '/download'}>{android ? 'Use it in the browser' : 'Download for Android'}</a>
      </div>
    </section>
  )
}
