import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  freeSlots,
  commonSlots,
  money,
  allowance,
  resolveDay,
  overlaps,
  dateKey,
} from '../mobile/src/lib/live'
const classes = [{ id: 'a', days: ['Wed'], room: 'A', start: '09:00', end: '10:00' }]
test('cancellation preserves next Wednesday', () => {
  const changes = [{ id: 'a', date: '2026-12-16', cancel: true }]
  assert.equal(resolveDay(classes, 'Wed', '2026-12-16', changes).length, 0)
  assert.deepEqual(resolveDay(classes, 'Wed', '2026-12-23', changes), classes)
})
test('local dates and room changes preserve the template', () => {
  const date = dateKey(new Date(2026, 11, 16))
  assert.equal(date, '2026-12-16')
  assert.equal(resolveDay(classes, 'Wed', date, [{ id: 'a', date, room: 'Online' }])[0].room, 'Online')
  assert.equal(classes[0].room, 'A')
})
test('integer centavos and daily limits', () => {
  assert.equal(allowance(money('840'), 4), 21000)
  assert.equal(allowance(-100, 3), 0)
  assert.equal(money('0.29'), 29)
  assert.equal(money('4.555'), 0)
})
test('adjacent classes do not overlap', () => {
  assert.equal(overlaps(1, 2, 2, 3), false)
  assert.equal(overlaps(1, 3, 2, 4), true)
})

test('moved occurrences appear once on their new date', () => {
  const edits = [{ id: 'a', date: '2026-12-16', movedTo: '2026-12-17' }]
  assert.equal(resolveDay(classes, 'Wed', '2026-12-16', edits).length, 0)
  assert.equal(resolveDay(classes, 'Thu', '2026-12-17', edits).length, 1)
  assert.equal(resolveDay(classes, 'Wed', '2026-12-23', edits).length, 1)
})
test('shared breaks require every participant and exclude travel', () => {
  const slots = freeSlots([[1700000, 3500000]], 0, 7200000)
  assert.deepEqual(slots, [3600000, 5400000])
  assert.deepEqual(commonSlots([slots, [3600000]]), [3600000])
  assert.deepEqual(commonSlots([slots, []]), [])
})
