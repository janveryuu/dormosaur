import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextRing, ringMinutes } from '../mobile/src/lib/alarms'
import type { Alarm, ClassEntry } from '../mobile/src/lib/repo'

const cls = (id: string, days: string[], start: string) => ({ id, days, start, end: '23:00', room: '', subject: id, code: '', color: 1 }) as unknown as ClassEntry
const alarm = (classId: string, lead: 15 | 30 | 60, enabled = true) => ({ id: `al-${classId}`, classId, subject: classId, code: '', time: '', day: '', lead, enabled, color: 1 }) as Alarm
// Monday, 28 December 2026.
const at = (h: number, m = 0, d = 28) => new Date(2026, 11, d, h, m)

test('the next ring is the soonest enabled alarm, minus its lead', () => {
  const classes = [cls('math', ['Mon', 'Wed'], '09:00'), cls('eng', ['Mon'], '10:00')]
  const all = [alarm('math', 30), alarm('eng', 15)]
  assert.deepEqual(nextRing(all, classes, [], at(8))?.at, at(8, 30))
  assert.deepEqual(nextRing(all, classes, [], at(8, 30))?.at, at(9, 45))
  assert.deepEqual(nextRing(all, classes, [], at(9, 45))?.at, at(8, 30, 30))
  assert.equal(nextRing(all.map(a => ({ ...a, enabled: false })), classes, [], at(8)), null)
})
test('a cancelled class does not ring, and a moved one rings on its new day', () => {
  const classes = [cls('math', ['Mon'], '09:00')]
  const cancelled = [{ id: 'math', date: '2026-12-28', cancel: true }]
  assert.deepEqual(nextRing([alarm('math', 30)], classes, cancelled, at(7))?.at, new Date(2027, 0, 4, 8, 30))
  const moved = [{ id: 'math', date: '2026-12-28', movedTo: '2026-12-29', start: '13:00', end: '14:00' }]
  assert.deepEqual(nextRing([alarm('math', 60)], classes, moved, at(7))?.at, at(12, 0, 29))
})
test('a class just after midnight rings the night before', () => {
  assert.equal(ringMinutes('00:10', 30), 23 * 60 + 40)
  assert.deepEqual(nextRing([alarm('late', 30)], [cls('late', ['Tue'], '00:10')], [], at(20))?.at, at(23, 40))
})
