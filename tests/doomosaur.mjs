import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import * as S from '../lib/doomosaur/sim.ts'
import { LEVELS, conquestLevel, masksFor } from '../mobile/src/event/conquest.ts'
import { CELL } from '../mobile/src/event/sprites.ts'

// ── One game, two copies ──
assert.equal(readFileSync('lib/doomosaur/sim.ts', 'utf8').replace(/\r/g, ''), readFileSync('mobile/src/event/sim.ts', 'utf8').replace(/\r/g, ''), 'sim.ts copies drifted')
assert.ok(!/Math\.(sin|cos|tan|atan|pow|random|hypot|exp|log)|Date/.test(readFileSync('lib/doomosaur/sim.ts', 'utf8')), 'non-deterministic maths in sim.ts')

// ── Fortresses stand still until hit, and every siege can be won ──
let seed = 11
const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 2 ** 32 }
const aim = () => { const a = (6 + rnd() * 50) * Math.PI / 180, v = 780 + rnd() * 298; return { vx: Math.round(Math.cos(a) * v), vy: -Math.round(Math.sin(a) * v), tap: -1 } }
const stands = (level, name) => {
  const g = S.newGame(level)
  S.fire(g, { vx: -300, vy: -100, tap: -1, power: 1 })
  g.used = true; g.awake = true
  while (g.flying) S.step(g)
  g.bodies.forEach((b, i) => {
    if (level[i].slide) return
    assert.ok(b.alive && b.hp > b.full * 0.85, `${name}: block ${i} damaged at rest`)
    assert.ok(Math.abs(b.x - level[i].x) < 6 && Math.abs(b.y - level[i].y) < 6, `${name}: block ${i} drifted`)
  })
}
const days = [...Array(19)].map((_, i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10))
for (const day of days) {
  const level = S.siegeLevel(day)
  stands(level, day)
  // A player reads what is left standing before each shot, so the search does too.
  let won = false
  for (let run = 0; run < 6 && !won; run++) {
    let shots = []
    for (let n = 0; n < 3 && !won; n++) {
      const tries = [...Array(40)].map(() => { const left = [0, 1, 2, 3].filter(p => !shots.some(x => x.power === p)), s = [...shots, { ...aim(), tap: rnd() < 0.4 ? 12 + Math.floor(rnd() * 25) : -1, power: left[Math.floor(rnd() * left.length)] }]; return { s, r: S.replay(level, s) } })
      const top = tries.sort((x, y) => y.r.points - x.r.points)[0]
      shots = top.s; won = top.r.cleared
    }
  }
  assert.ok(won, day + ' cannot be cleared')
}
const cls = (n, d = 1, mins = 90) => [...Array(n)].map((_, i) => ({ code: 'C' + i, subject: 'S', days: ['Mon', 'Tue', 'Wed'].slice(0, d), start: '08:00', end: `${String(8 + Math.floor((mins + i * 17) / 60)).padStart(2, '0')}:${String((mins + i * 17) % 60).padStart(2, '0')}`, color: 1 }))
for (let n = 0; n <= 14; n++) for (const d of [1, 3]) for (const mins of [30, 90, 240]) {
  const level = S.scheduleLevel(cls(n, d, mins))
  stands(level, `schedule ${n}x${d}x${mins}`)
  assert.ok(Math.min(...level.map(b => b.y - b.h / 2)) > -480, 'taller than the screen')
}
const shots = [{ ...aim(), power: 0 }, { ...aim(), power: 3 }, { ...aim(), tap: 14, power: 2 }]
assert.deepEqual(S.replay(S.siegeLevel('2027-01-02'), shots), S.replay(S.siegeLevel('2027-01-02'), shots))
for (const bad of [null, [], [{ vx: 1.5, vy: 0, tap: -1, power: 0 }], [{ vx: 9000, vy: 0, tap: -1, power: 0 }], [{ vx: NaN, vy: 0, tap: -1, power: 0 }], [1], Array(4).fill(shots[0]), [{ vx: 1, vy: 1, tap: 1e9, power: 0 }], [{ vx: 1, vy: 1, tap: 1, power: 4 }], [{ vx: 1, vy: 1, tap: 1 }], [shots[0], { ...shots[1], power: 0 }]])
  assert.equal(S.validShots(bad), false)

// ── Conquest: every level stands, can be won, and gets harder on the way up ──
const copy = g => ({ ...g, bodies: g.bodies.map(b => ({ ...b })), spent: [...g.spent], contacts: new Map(), hits: [], soon: [] })
const attempt = (n, looks) => {
  const L = LEVELS[n]
  let g = S.newGame(conquestLevel(n, []), L.shots)
  while (g.shotsUsed < L.shots && !S.score(g).cleared) {
    const left = L.powers.filter(p => !g.spent.includes(p))
    g = [...Array(looks)].map(() => {
      const c = copy(g)
      for (let i = Math.floor(rnd() * 90); i--;) S.idle(c)
      S.fire(c, { ...aim(), tap: rnd() < 0.35 ? 14 + Math.floor(rnd() * 30) : -1, power: left[Math.floor(rnd() * left.length)] })
      while (c.flying) S.step(c)
      return { c, worth: S.score(c).smashed * 1000 + S.score(c).points }
    }).sort((a, b) => b.worth - a.worth)[0].c
  }
  return g
}
const drawn = b => b.kind === 'class' ? `h${b.hero}m0` : b.kind === 'pillar' ? `p${b.mat}${b.h}0` : b.kind === 'beam' ? `b${b.mat}${b.w}0` : b.kind === 'gate' ? `sg${b.h}` : b.kind === 'wall' ? (b.w > b.h ? `sl${b.w}` : `sw${b.h}`) : 'k0'
const ease = LEVELS.map((L, n) => {
  const level = conquestLevel(n, [{ label: 'MATH 101', color: 1 }, { label: 'MATH 101', color: 1 }])
  stands(level, `level ${n + 1}`)
  assert.ok(L.powers.length >= L.shots && L.gold <= L.shots, L.title + ' runs out of powers')
  for (const b of [...level, ...S.siegeLevel(days[n])]) assert.ok(CELL[drawn(b)], `no drawing ${drawn(b)}`)
  let won = false
  for (let i = 0; i < 12 && !won; i++) won = S.score(attempt(n, 16)).cleared
  assert.ok(won, `level ${n + 1} cannot be won`)
  return [...Array(10)].reduce(a => a + S.score(attempt(n, 2)).percent / 10, 0)
})
const third = i => ease.slice(i * 5, i * 5 + 5).reduce((a, b) => a + b / 5, 0)
assert.ok(third(0) > third(2) + 8 && third(1) > third(2), `difficulty should climb: ${ease.map(Math.round)}`)
assert.deepEqual([masksFor(0, false, 1), masksFor(0, true, 1), masksFor(0, true, 2), masksFor(14, true, 4)], [0, 3, 2, 3])
// Powers find their own targets only near him: shots into the dirt must never smash a class.
for (const level of [...LEVELS.map((_, n) => conquestLevel(n, [])), ...days.map(S.siegeLevel)]) {
  const g = S.newGame(level, 4)
  for (const power of [1, 2, 0, 3]) { S.fire(g, { vx: 270, vy: 360, tap: -1, power }); while (g.flying) S.step(g) }
  assert.equal(S.score(g).smashed, 0, 'a level fell to shots into the dirt')
}
{ // iron never moves or breaks, gates keep sliding between shots, and a shield swallows exactly one blow
  const g = S.newGame(conquestLevel(12, []), 4), wall = g.level.findIndex(b => b.kind === 'wall'), was = g.bodies[wall].x, ward = g.level.findIndex(b => b.ward)
  S.fire(g, { vx: 1000, vy: -40, tap: -1, power: 0 }); while (g.flying) S.step(g)
  assert.ok(g.bodies[wall].alive && g.bodies[wall].x === was)
  assert.equal(S.newGame(g.level).bodies[ward].ward, true)
  const h = S.newGame(conquestLevel(7, [])), gate = h.level.findIndex(b => b.slide), y = h.bodies[gate].y
  for (let i = 0; i < 60; i++) S.idle(h)
  assert.ok(Math.abs(h.bodies[gate].y - y) > 40)
}

// Every block has a drawing, and every power does something on its own.
for (const day of days) for (const b of S.siegeLevel(day)) {
  const sizes = b.kind === 'class' ? S.SIZES.crate : b.kind === 'pillar' ? S.SIZES.pillar : b.kind === 'beam' ? S.SIZES.beam : null
  if (sizes) assert.ok(sizes.includes(b.kind === 'beam' ? b.w : b.h), `no drawing for ${b.kind} ${b.w}x${b.h}`)
}
S.POWERS.forEach((name, power) => assert.ok(S.replay(S.siegeLevel('2027-01-02'), [{ vx: 1000, vy: -220, tap: -1, power }]).points > 0, name + ' does nothing'))

// ── Database ──
const db = new PGlite({ extensions: { pgcrypto } })
await db.exec(`create schema extensions; create extension pgcrypto with schema extensions;
  create role anon; create role authenticated; create role service_role; create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;`)
for (const f of ['0004_study_invite', '0005_campus', '0007_doomosaur']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'))
const ids = (await db.query('insert into auth.users select gen_random_uuid() from generate_series(1,3) returning id')).rows.map(r => r.id)
const as = async (role, i, sql, args = []) => {
  await db.exec('reset role'); await db.query("select set_config('test.uid',$1,false)", [i === null ? '' : ids[i]])
  if (role) await db.exec('set role ' + role)
  try { return (await db.query(sql, args)).rows[0]?.r } finally { await db.exec('reset role') }
}
const view = i => as('authenticated', i, 'select public.doomosaur() r')
const today = async (off = 0) => as(null, null, `select ((now() at time zone 'Asia/Manila')::date + ${off})::text r`)
const submit = async (i, points, day) => as('service_role', null, 'select public.doomosaur_submit($1,$2,$3,2,$4) r', [ids[i], day ?? await today(), points, JSON.stringify(shots)])

assert.equal((await view(0)).enabled, false, 'must ship switched off')
assert.equal((await submit(0, 500)).error, 'closed')
await db.exec("update public.event_config set enabled = true, starts_at = now() - interval '1 day', ends_at = now() + interval '1 day'")
await assert.rejects(as('authenticated', 0, 'select public.doomosaur_submit($1,current_date,99999,3,$2) r', [ids[0], '[]']), /permission denied/)
await assert.rejects(as('authenticated', 0, 'select public.doomosaur_view($1) r', [ids[1]]), /permission denied/)
await assert.rejects(as('anon', null, 'select public.doomosaur() r'), /permission denied/)
await assert.rejects(as('authenticated', 0, 'select score r from public.event_scores'), /permission denied/)
await assert.rejects(as('authenticated', 0, 'update public.event_config set enabled=true'), /permission denied/)

const campus = (i, op, args = {}) => as('authenticated', i, 'select public.campus($1,$2) r', [op, JSON.stringify(args)])
await campus(1, 'connect', { code: await campus(0, 'code', { name: 'Ana' }), name: 'Ben' })
await submit(0, 900); await submit(1, 1200); await submit(2, 9000)
assert.deepEqual((await view(0)).throne.map(x => [x.name, x.score, x.me]), [['Ben', 1200, false], ['Ana', 900, true]], 'only your Circle, best first')
assert.equal((await submit(1, 300)).throne[0].score, 1200, 'a worse round never lowers a score')
await submit(0, 1200)
assert.equal((await view(0)).throne[0].name, 'Ben', 'a tie does not take the throne')
assert.equal((await submit(0, 1, await today(-3))).error, 'day'); assert.equal((await submit(0, 1, await today(1))).error, 'day')
await campus(0, 'block', { peer: ids[1] })
assert.equal((await view(0)).throne.length, 1); assert.equal((await view(1)).throne.length, 1, 'blocking hides both ways')
let last; for (let i = 0; i < 45; i++) last = await submit(2, 5)
assert.equal(last.error, 'slow')
await db.exec('update public.event_config set enabled = false')
assert.equal((await submit(0, 5)).error, 'closed', 'stop switch')
await db.query('delete from auth.users where id=$1', [ids[2]])
assert.equal(await as(null, null, 'select count(*)::int r from public.event_scores where owner=$1', [ids[2]]), 0, 'account deletion')
await db.close()
console.log(`Doomosaur passed: ${days.length} sieges stable and winnable, 90 schedules stable, ${LEVELS.length} Conquest levels stable and winnable (${ease.map(x => Math.round(x)).join(' ')}% smashed by an average player), replay, tamper, throne, limits, stop switch`)
