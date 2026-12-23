import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
const db = new PGlite({ extensions: { pgcrypto } })
await db.exec('create schema extensions; create extension pgcrypto with schema extensions')
await db.exec(
  "create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$",
)
for (const name of ['0004_study_invite', '0005_campus'])
  await db.exec(readFileSync('supabase/migrations/' + name + '.sql', 'utf8'))
const ids = (
  await db.query('insert into auth.users select gen_random_uuid() from generate_series(1,3) returning id')
).rows.map((x) => x.id)
await db.exec('set role authenticated')
async function run(i, op, args = {}) {
  await db.query("select set_config('test.uid',$1,false)", [ids[i]])
  return (await db.query('select public.campus($1,$2) result', [op, JSON.stringify(args)])).rows[0].result
}
await assert.rejects(db.query('select * from public.campus_private'))
const code = await run(0, 'code', { name: 'A' })
await run(1, 'connect', { code, name: 'B' })
assert.match((await run(2, 'connect', { code })).error, /That code didn't work/)
assert.equal((await run(2, 'list')).friends.length, 0)
await run(0, 'save', { revision: 0, state: { changes: [], entries: ['private'] } })
await assert.rejects(run(0, 'save', { revision: 0, state: {} }))
const slot = Math.ceil(Date.now() / 1800000) * 1800000 + 1800000
for (const i of [0, 1]) await run(i, 'publish', { slots: [slot] })
assert.ok(!JSON.stringify(await run(1, 'list')).includes('private'))
await run(0, 'invite', { peer: ids[1], activity: 'Study', slot })
await run(1, 'accept', { peer: ids[0], slot })
assert.equal((await run(0, 'list')).plans[0].accepted, true)
await run(1, 'block', { peer: ids[0] })
assert.equal((await run(0, 'list')).friends.length, 0)
await assert.rejects(run(0, 'invite', { peer: ids[1], activity: 'Study', slot }))
await db.close()
console.log('Campus SQL passed: isolation, one-use invites, conflicts, acceptance and blocking')
