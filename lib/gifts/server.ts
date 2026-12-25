import 'server-only'
import { randomBytes } from 'node:crypto'
import { getAuthUsersByIds, getSupabaseAdminClient } from '@/lib/admin-db'
import { InputError, isStrictUuid } from '@/lib/api-security'
import { clockAt } from '@/lib/copilot/time'
import { localDateTimeToIso, validDate } from '@/lib/date-time'
import { isValidEmailFormat } from '@/lib/email-utils'
import { GIFT_TOKEN, LIMITS, giftState, isGiftPlan, isOccasion, type GiftPlan, type GiftState, type OccasionId } from './occasions'

export type GiftRow = {
  id: string
  token: string
  occasion: OccasionId
  plan: GiftPlan
  recipient_name: string
  sender_name: string
  message: string
  recipient_email: string | null
  email_locked: boolean
  expires_at: string | null
  created_at: string
  opened_at: string | null
  claimed_at: string | null
  claimed_by: string | null
  cancelled_at: string | null
  emailed_at: string | null
}
const COLUMNS = 'id,token,occasion,plan,recipient_name,sender_name,message,recipient_email,email_locked,expires_at,created_at,opened_at,claimed_at,claimed_by,cancelled_at,emailed_at'

export type AdminGift = Omit<GiftRow, 'claimed_by'> & { url: string; state: GiftState; claimedBy: { id: string; email: string } | null }
export type ClaimResult = 'claimed' | 'yours' | 'taken' | 'expired' | 'cancelled' | 'wrong_email' | 'has_lifetime' | 'not_found'

export const siteOrigin = () => {
  const raw = process.env.NEXT_PUBLIC_APP_URL
  return raw && /^https?:\/\//.test(raw) ? new URL(raw).origin : 'https://dormosaur.xyz'
}
export const giftUrl = (token: string) => `${siteOrigin()}/gift/${token}`

/** Trims, flattens spaces and drops invisible control or text-direction characters. */
const clean = (v: unknown, keepLines = false) => typeof v !== 'string' ? '' : v
  .replace(keepLines ? /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g : /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
  .replace(/ {2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim()

const toAdmin = (g: GiftRow, emails?: Map<string, string>): AdminGift => {
  const { claimed_by, ...rest } = g
  return { ...rest, url: giftUrl(g.token), state: giftState(g), claimedBy: claimed_by ? { id: claimed_by, email: emails?.get(claimed_by) ?? '' } : null }
}

export function readGiftInput(body: Record<string, unknown>, now = new Date()) {
  if (!isOccasion(body.occasion)) throw new InputError('Choose an occasion.')
  if (!isGiftPlan(body.plan)) throw new InputError('Choose a plan.')
  if (!isStrictUuid(body.requestKey)) throw new InputError('Refresh the page and try again.')
  const sender = clean(body.senderName)
  if (!sender || sender.length > LIMITS.name) throw new InputError(`Add who the gift is from (up to ${LIMITS.name} characters).`)
  const message = clean(body.message, true)
  if (message.length > LIMITS.message) throw new InputError(`Keep the message under ${LIMITS.message} characters.`)

  let expiresAt: string | null = null
  if (body.expiresOn) {
    if (!validDate(body.expiresOn)) throw new InputError('Choose a valid claim-by date.')
    if (body.expiresOn < clockAt(now, 'Asia/Manila').date) throw new InputError('Choose a claim-by date that hasn’t passed.')
    // The whole chosen day counts, in Philippine time.
    expiresAt = new Date(Date.parse(localDateTimeToIso(body.expiresOn, '23:59')) + 59_999).toISOString()
  }

  const list = Array.isArray(body.recipients) ? body.recipients : []
  if (!list.length) throw new InputError('Add at least one recipient.')
  if (list.length > LIMITS.bulk) throw new InputError(`Create up to ${LIMITS.bulk} gifts at a time.`)
  const locked = body.emailLocked === true, send = body.sendEmail === true
  const recipients = list.map((raw: unknown, i: number) => {
    const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const where = list.length > 1 ? ` (line ${i + 1})` : ''
    const name = clean(item.name), email = clean(item.email).toLowerCase()
    if (!name || name.length > LIMITS.name) throw new InputError(`Add a recipient name up to ${LIMITS.name} characters${where}.`)
    if (email && (email.length > 254 || !isValidEmailFormat(email))) throw new InputError(`Check the email address${where}.`)
    if (!email && (locked || send)) throw new InputError(`Add an email address to ${send ? 'send this gift' : 'lock this gift'}${where}.`)
    return { name, email: email || null }
  })
  return { requestKey: body.requestKey.trim().toLowerCase(), occasion: body.occasion, plan: body.plan, sender, message, expiresAt, locked, send, recipients }
}

/** Rows in the order the admin typed them, without the internal key. */
const inOrder = (rows: unknown) => ((rows ?? []) as (GiftRow & { request_key: string })[])
  .sort((a, b) => Number(a.request_key.split(':')[1]) - Number(b.request_key.split(':')[1]))
  .map(row => { const g: Partial<typeof row> = { ...row }; delete g.request_key; return toAdmin(g as GiftRow) })

/** Creates one gift per recipient. Repeating the same request returns the first set instead of making more. */
export async function createGifts(input: ReturnType<typeof readGiftInput>, adminId: string): Promise<{ gifts: AdminGift[]; repeated: boolean }> {
  const admin = getSupabaseAdminClient()
  const keys = input.recipients.map((_, i) => `${input.requestKey}:${i}`)
  const { data, error } = await admin.from('gift_cards').insert(input.recipients.map((r, i) => ({
    token: randomBytes(16).toString('base64url'), request_key: keys[i], occasion: input.occasion, plan: input.plan,
    recipient_name: r.name, sender_name: input.sender, message: input.message, recipient_email: r.email,
    email_locked: input.locked, expires_at: input.expiresAt, created_by: adminId,
  }))).select(`${COLUMNS},request_key`)
  if (!error) return { gifts: inOrder(data), repeated: false }
  if (error.code !== '23505') throw new Error('gift_create_failed')
  const again = await admin.from('gift_cards').select(`${COLUMNS},request_key`).in('request_key', keys)
  if (again.error || !again.data?.length) throw new Error('gift_create_failed')
  return { gifts: inOrder(again.data), repeated: true }
}

export type GiftFilter = 'all' | GiftState
export const GIFT_PAGE = 30

export async function listGifts(filter: GiftFilter, page = 1) {
  const admin = getSupabaseAdminClient(), now = new Date().toISOString()
  let q = admin.from('gift_cards').select(COLUMNS, { count: 'exact' })
  if (filter === 'claimed') q = q.not('claimed_at', 'is', null)
  if (filter === 'cancelled') q = q.not('cancelled_at', 'is', null)
  if (filter === 'expired') q = q.is('claimed_at', null).is('cancelled_at', null).lte('expires_at', now)
  if (filter === 'unclaimed') q = q.is('claimed_at', null).is('cancelled_at', null).or(`expires_at.is.null,expires_at.gt.${now}`)
  const { data, error, count } = await q.order('created_at', { ascending: false }).order('id').range((page - 1) * GIFT_PAGE, page * GIFT_PAGE - 1)
  if (error) throw new Error('gifts_unavailable')
  const rows = (data ?? []) as GiftRow[]
  const users = await getAuthUsersByIds(admin, [...new Set(rows.map(g => g.claimed_by).filter((v): v is string => !!v))])
  const emails = new Map([...users].map(([id, u]) => [id, u?.email ?? '']))
  return { gifts: rows.map(g => toAdmin(g, emails)), total: count ?? 0 }
}

export async function getGiftById(id: string): Promise<GiftRow | null> {
  if (!isStrictUuid(id)) return null
  const { data, error } = await getSupabaseAdminClient().from('gift_cards').select(COLUMNS).eq('id', id).maybeSingle()
  if (error) throw new Error('gift_unavailable')
  return data as GiftRow | null
}

export async function getGiftByToken(token: string): Promise<GiftRow | null> {
  if (!GIFT_TOKEN.test(token)) return null
  const { data, error } = await getSupabaseAdminClient().from('gift_cards').select(COLUMNS).eq('token', token).maybeSingle()
  if (error) throw new Error('gift_unavailable')
  return data as GiftRow | null
}

/** Cancels an unclaimed gift. False when it was claimed or cancelled first. */
export async function cancelGift(id: string) {
  const { data, error } = await getSupabaseAdminClient().from('gift_cards').update({ cancelled_at: new Date().toISOString() })
    .eq('id', id).is('claimed_at', null).is('cancelled_at', null).select('id')
  if (error) throw new Error('gift_cancel_failed')
  return !!data?.length
}

/** Remembers the first time the envelope was opened. Link previews never call this. */
export async function markOpened(token: string) {
  await getSupabaseAdminClient().from('gift_cards').update({ opened_at: new Date().toISOString() }).eq('token', token).is('opened_at', null)
}

export async function claimGift(token: string, user: { id: string; email?: string }) {
  const { data, error } = await getSupabaseAdminClient().rpc('gift_claim', { p_token: token, p_user: user.id, p_email: user.email ?? '' })
  const row = (Array.isArray(data) ? data[0] : data) as { result: ClaimResult; plan: GiftPlan | null; starts_at: string | null; ends_at: string | null } | null
  if (error || !row) throw new Error('gift_claim_failed')
  return row
}

/** m•••@gmail.com: enough for the right person to recognise, not enough to leak the address. */
export const maskEmail = (email: string) => email.replace(/^(.).*(@.*)$/, '$1•••$2')
