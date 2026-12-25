import 'server-only'
import { Resend } from 'resend'
import { getSupabaseAdminClient } from '@/lib/admin-db'
import { DEFAULT_SENDER_EMAIL } from '@/lib/resend'
import { OCCASIONS, giftDate, type OccasionId } from './occasions'
import { giftUrl, siteOrigin } from './server'

type MailGift = { id: string; token: string; occasion: OccasionId; recipient_name: string; sender_name: string; recipient_email: string | null; expires_at: string | null }

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (s: string) => s.replace(/[&<>"']/g, c => ESC[c])

export function giftEmail(g: MailGift, reminder = false) {
  const o = OCCASIONS[g.occasion], url = giftUrl(g.token)
  const title = reminder ? 'Your gift is still waiting' : `${g.sender_name} sent you a gift`
  const by = g.expires_at ? `Open it by ${giftDate(g.expires_at)}.` : ''
  const lead = reminder ? `${g.sender_name} sent you a gift and it hasn’t been claimed yet.` : `${g.sender_name} picked something out for you. Open the envelope to see what’s inside.`
  return {
    subject: title,
    text: `Hi ${g.recipient_name},\n\n${lead} ${by}\n\n${url}\n\nDormosaur`,
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:${o.table};font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${o.table}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${o.card};border-radius:20px;overflow:hidden">
<tr><td><a href="${url}"><img src="${siteOrigin()}/gifts/email/${g.occasion}.jpg" width="520" alt="${esc(o.greeting)} from Dormo, the Dormosaur mascot" style="display:block;width:100%;height:auto;border:0"></a></td></tr>
<tr><td style="padding:32px 32px 36px;color:${o.ink}">
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.25">Hi ${esc(g.recipient_name)}, you have a gift</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:${o.soft}">${esc(lead)} ${by}</p>
<a href="${url}" style="display:inline-block;background:${o.accent};color:${o.onAccent};text-decoration:none;font-size:16px;font-weight:700;padding:15px 28px;border-radius:14px">Open your gift</a>
<p style="margin:26px 0 0;font-size:13px;line-height:1.6;color:${o.soft}">This link works for one account, so keep it to yourself.</p>
</td></tr></table></td></tr></table></body></html>`,
  }
}

/** Emails gifts to their saved addresses, up to 100 per call, and records which ones went out. */
export async function sendGiftEmails(gifts: MailGift[], reminder = false): Promise<{ sent: number; failed: number }> {
  const list = gifts.filter(g => g.recipient_email)
  if (!list.length) return { sent: 0, failed: 0 }
  const key = process.env.RESEND_API_KEY
  if (!key) { console.warn('[Gifts]', { category: 'email_not_configured' }); return { sent: 0, failed: list.length } }
  const { error } = await new Resend(key).batch.send(list.map(g => ({ from: DEFAULT_SENDER_EMAIL, to: [g.recipient_email!], ...giftEmail(g, reminder) })))
  if (error) { console.warn('[Gifts]', { category: 'email_failed' }); return { sent: 0, failed: list.length } }
  if (!reminder) await getSupabaseAdminClient().from('gift_cards').update({ emailed_at: new Date().toISOString() }).in('id', list.map(g => g.id))
  return { sent: list.length, failed: 0 }
}

/** One nudge, 1 to 3 days before the claim-by date, only for gifts the admin emailed. Runs from the daily cron. */
export async function sendGiftReminders(now = new Date()) {
  const admin = getSupabaseAdminClient(), day = 86_400_000
  // Mark first, send second: a repeated cron run can skip a reminder but never send two.
  const { data, error } = await admin.from('gift_cards').update({ reminded_at: now.toISOString() })
    .is('claimed_at', null).is('cancelled_at', null).is('reminded_at', null).not('emailed_at', 'is', null)
    .lt('emailed_at', new Date(now.getTime() - day).toISOString())
    .gt('expires_at', now.toISOString()).lt('expires_at', new Date(now.getTime() + 3 * day).toISOString())
    .select('id,token,occasion,recipient_name,sender_name,recipient_email,expires_at')
  if (error) throw new Error('gift_reminders_failed')
  let sent = 0
  for (let i = 0; i < (data?.length ?? 0); i += 100) sent += (await sendGiftEmails(data!.slice(i, i + 100) as MailGift[], true)).sent
  return sent
}
