/**
 * Hits the real production build of /api/doomosaur/score over HTTP, with a stand-in Supabase running the real
 * migration in memory. Never touches the live project.
 *
 *   npx next build        with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999 and NEXT_PUBLIC_SUPABASE_ANON_KEY=test
 *   npx tsx tests/doomosaur-load.mjs
 *   npx next build        again without them, so .next is the real site
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import * as S from '../lib/doomosaur/sim.ts'

const STUDENTS = 600, ROUNDS = 3, AT_ONCE = 60, PORT = 3107
async function main() {
  const db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(`create schema extensions; create extension pgcrypto with schema extensions;
    create role anon; create role authenticated; create role service_role; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$select null::uuid$$;`)
  for (const f of ['0004_study_invite', '0005_campus', '0007_doomosaur']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'))
  await db.exec("update public.event_config set enabled = true, starts_at = now() - interval '1 day', ends_at = now() + interval '1 day'")
  const ids = Array.from({ length: STUDENTS + 1 }, () => randomUUID())
  await db.query('insert into auth.users select unnest($1::uuid[])', [ids])
  const day = (await db.query("select (now() at time zone 'Asia/Manila')::date::text d")).rows[0].d

  const stub = http.createServer((req, res) => {
    let raw = ''
    req.on('data', d => { raw += d })
    req.on('end', async () => {
      const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
      const id = (req.headers.authorization ?? '').slice(7)
      if (req.url.startsWith('/auth/v1/user')) return ids.includes(id) ? send(200, { id, aud: 'authenticated', role: 'authenticated' }) : send(401, { message: 'invalid JWT' })
      if (req.url.startsWith('/rest/v1/rpc/doomosaur_submit')) {
        const b = JSON.parse(raw)
        try { send(200, (await db.query('select public.doomosaur_submit($1,$2,$3,$4,$5) r', [b.who, b.siege, b.points, b.won, JSON.stringify(b.played)])).rows[0].r) } catch (e) { send(400, { message: String(e) }) }
        return
      }
      send(404, {})
    })
  }).listen(54999, '127.0.0.1')

  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
    env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54999', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test', SUPABASE_SERVICE_ROLE_KEY: 'test' }, stdio: 'ignore',
  })
  const post = async (who, body) => {
    const t = performance.now()
    const r = await fetch(`http://127.0.0.1:${PORT}/api/doomosaur/score`, {
      method: 'POST', headers: { 'content-type': 'application/json', ...(who && { authorization: `Bearer ${who}` }) }, body: typeof body === 'string' ? body : JSON.stringify(body),
    })
    return { status: r.status, body: await r.json().catch(() => null), ms: performance.now() - t }
  }
  try {
    for (let i = 0; ; i++) { // until the server is up
      try { await fetch(`http://127.0.0.1:${PORT}/api/doomosaur/score`); break } catch (e) { if (i > 60) throw e; await new Promise(r => setTimeout(r, 250)) }
    }
    const shot = () => ({ vx: 700 + Math.floor(Math.random() * 300), vy: -Math.floor(Math.random() * 400), tap: Math.random() < 0.3 ? 20 : -1 })
    const good = () => ({ rules: S.RULES, day, shots: [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, 3).map(power => ({ ...shot(), power })) })

    // ── What a cheat would try ──
    const rogue = ids[STUDENTS]
    assert.equal((await post(null, good())).status, 401, 'signed out')
    assert.equal((await post('forged', good())).status, 401, 'forged session')
    assert.equal((await post(rogue, { ...good(), rules: 99 })).status, 409, 'old app')
    assert.equal((await post(rogue, { ...good(), day: '2026-02-30x' })).status, 400, 'bad day')
    assert.equal((await post(rogue, { ...good(), shots: [{ vx: 9999, vy: 0, tap: -1, power: 0 }] })).status, 400, 'impossible shot')
    assert.equal((await post(rogue, { ...good(), shots: [{ ...shot(), power: 0 }, { ...shot(), power: 0 }] })).status, 400, 'same power twice')
    assert.equal((await post(rogue, { ...good(), day: '2026-01-01' })).status, 409, 'another day')
    assert.ok([400, 413].includes((await post(rogue, 'x'.repeat(9000))).status), 'oversized')
    const lie = good(), told = await post(rogue, { ...lie, score: 99999, points: 99999, result: { points: 99999 } })
    assert.equal(told.body.result.points, S.replay(S.siegeLevel(day), lie.shots).points, 'claimed scores are ignored')
    let spam = 0
    for (let i = 0; i < 25; i++) if ((await post(rogue, good())).status === 429) spam++
    assert.ok(spam >= 5, 'spam is slowed')

    // ── A whole campus at once ──
    const best = new Map(), times = [], jobs = Array.from({ length: STUDENTS * ROUNDS }, (_, i) => ids[i % STUDENTS])
    const failed = {}
    const start = performance.now()
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let who; (who = jobs.pop());) {
        const body = good(), r = await post(who, body)
        times.push(r.ms)
        if (r.status !== 200) { failed[r.status] = (failed[r.status] ?? 0) + 1; continue }
        best.set(who, Math.max(best.get(who) ?? 0, r.body.result.points))
      }
    }))
    const secs = (performance.now() - start) / 1000
    times.sort((a, b) => a - b)
    const at = p => Math.round(times[Math.floor(times.length * p)])
    console.log(`${times.length} rounds from ${STUDENTS} students, ${AT_ONCE} at once: ${Math.round(times.length / secs)}/s, typical ${at(0.5)} ms, 95% under ${at(0.95)} ms, slowest ${Math.round(times.at(-1))} ms, failed ${JSON.stringify(failed)}`)
    assert.deepEqual(failed, {}, 'no failures under load')
    const rows = (await db.query('select owner, score from public.event_scores where owner <> $1', [rogue])).rows
    assert.equal(rows.length, STUDENTS)
    for (const r of rows) assert.equal(r.score, best.get(r.owner), 'saved best equals replayed best')
    console.log('Doomosaur load test passed: cheats refused, no lost or wrong scores')
  } finally { server.kill(); stub.close(); stub.closeAllConnections(); await db.close() }
}
main().catch(e => { console.error(e); process.exit(1) })
