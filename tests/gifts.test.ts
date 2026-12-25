import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import jsQR from 'jsqr'
import sharp from 'sharp'
import { giftNextPath, safeNextPath } from '../lib/auth-errors'
import { OCCASIONS, OCCASION_IDS, giftState, isGiftPlan, isOccasion, parseRecipients } from '../lib/gifts/occasions'
import { qrSvg } from '../lib/gifts/qr'

// Runs the real migrations in an in-memory database. Never touches the live project.
const db = new PGlite()
const [admin, mia, other] = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333']
let count = 0
async function gift(extra: Record<string, unknown> = {}) {
  const row: Record<string, unknown> = { token: String(++count).padStart(22, 'A'), request_key: `k${count}`, occasion: 'birthday', plan: 'monthly', recipient_name: 'Mia', sender_name: 'Janver', created_by: admin, ...extra }
  const keys = Object.keys(row)
  await db.query(`insert into gift_cards(${keys}) values (${keys.map((_, i) => `$${i + 1}`)})`, Object.values(row))
  return row.token as string
}
const claim = async (token: string, user = mia, email = 'mia@test.dev') => (await db.query<{ result: string; starts_at: Date; ends_at: Date | null }>('select * from gift_claim($1,$2,$3)', [token, user, email])).rows[0]

before(async () => {
  await db.exec(`create schema auth; create table auth.users(id uuid primary key);
    create role anon; create role authenticated; create role service_role;
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
    create function storage.foldername(text) returns text[] language sql as 'select string_to_array($1, chr(47))';`)
  for (const f of ['0001_schema_constraints_and_rls', '0002_pro_atomic_rpcs', '0006_pro_entitlement_guards', '0008_gift_cards']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'))
  await db.query('insert into auth.users select unnest($1::uuid[])', [[admin, mia, other]])
})
after(() => db.close())

test('a gift works once, for one account, and later gifts add on', async () => {
  const first = await gift(), a = await claim(first)
  assert.equal(a.result, 'claimed')
  assert.equal((+a.ends_at! - +a.starts_at) / 86_400_000, 30)
  assert.equal((await claim(first)).result, 'yours')
  assert.equal((await claim(first, other)).result, 'taken')
  const b = await claim(await gift({ plan: 'semester' }))
  assert.equal(+b.starts_at, +a.ends_at!)
})

test('locked, cancelled, expired and unknown gifts are refused', async () => {
  const locked = await gift({ recipient_email: 'mia@test.dev', email_locked: true })
  assert.equal((await claim(locked, other, 'other@test.dev')).result, 'wrong_email')
  assert.equal((await claim(locked, mia, ' MIA@test.dev ')).result, 'claimed')
  assert.equal((await claim(await gift({ cancelled_at: new Date() }))).result, 'cancelled')
  assert.equal((await claim(await gift({ expires_at: new Date(Date.now() - 1000) }))).result, 'expired')
  assert.equal((await claim('Z'.repeat(22))).result, 'not_found')
})

test('a lifetime account leaves the gift for someone else', async () => {
  assert.equal((await claim(await gift({ plan: 'lifetime' }))).ends_at, null)
  const next = await gift()
  assert.equal((await claim(next)).result, 'has_lifetime')
  assert.equal((await claim(next, other)).result, 'claimed')
})

test('deleting an account never frees its gift', async () => {
  const token = await gift()
  await claim(token, other)
  await db.query('delete from auth.users where id=$1', [other])
  assert.equal((await claim(token, admin)).result, 'taken')
})

test('students and visitors cannot reach gifts directly', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`)
    await assert.rejects(db.query('select * from gift_cards'), /permission denied/)
    await assert.rejects(claim('A'.repeat(22)), /permission denied/)
    await db.exec('reset role')
  }
})

test('sign-in only returns to a real gift path', () => {
  const ok = `/gift/${'a'.repeat(22)}`
  assert.equal(giftNextPath(ok), ok)
  assert.equal(giftNextPath(`${ok}?step=reset`), `${ok}?step=reset`)
  for (const bad of [null, '//evil.example', '/gift/short', `${ok}/../admin`, `${ok}?next=//evil.example`, `https://evil.example${ok}`]) assert.equal(giftNextPath(bad), null)
  assert.equal(safeNextPath(ok), '/admin')
})

test('recipient lists, status and choices', () => {
  assert.deepEqual(parseRecipients("Mia Santos, MIA@x.com\n\n Miguel O'Brien \nSantos, Jr."), [{ name: 'Mia Santos', email: 'mia@x.com' }, { name: "Miguel O'Brien", email: '' }, { name: 'Santos, Jr.', email: '' }])
  const g = { claimed_at: null, cancelled_at: null, expires_at: '2027-01-01T00:00:00Z' }
  assert.equal(giftState(g, Date.parse('2026-12-31T23:59:59Z')), 'unclaimed')
  assert.equal(giftState(g, Date.parse('2027-01-01T00:00:00Z')), 'expired')
  assert.ok(!isOccasion('constructor') && !isGiftPlan('toString'))
})

test('text and buttons stay readable for every occasion', () => {
  const lum = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
  const low: string[] = []
  for (const id of OCCASION_IDS) {
    const o = OCCASIONS[id]
    for (const [name, a, b, min] of [['ink', o.ink, o.card, 4.5], ['soft', o.soft, o.card, 4.5], ['accent', o.accent, o.card, 4.5], ['button', o.onAccent, o.accent, 4.5], ['open button', o.tableDeep, o.onTable, 4.5], ['envelope', o.onEnvelope, o.envelope, 4.5]] as const) {
      if (ratio(a, b) < min) low.push(`${id} ${name} ${ratio(a, b).toFixed(2)}`)
    }
  }
  assert.deepEqual(low, [])
})

test('every QR code scans', async () => {
  for (const id of OCCASION_IDS) {
    const url = `https://dormosaur.xyz/gift/${id.padEnd(22, 'x')}`
    const { data, info } = await sharp(Buffer.from(qrSvg(url, OCCASIONS[id].ink, '#FFFFFF'))).resize(400).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    assert.equal(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data, url)
  }
})
