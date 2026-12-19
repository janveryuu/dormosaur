import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterSales, rangeStart, salesToCsv, summarizeSales, type Sale } from '../lib/sales-summary'

const sale = (over: Partial<Sale>): Sale => ({
  id: Math.random().toString(36).slice(2),
  userId: 'u1',
  name: 'Ana',
  email: 'ana@example.com',
  plan: 'lifetime',
  planName: 'Lifetime',
  wallet: 'gcash',
  walletName: 'GCash',
  amount: 249,
  paidAt: '2026-12-10T04:00:00.000Z',
  approvedAt: '2026-12-10T05:00:00.000Z',
  referenceCode: 'DS-1',
  transactionRef: 'TX1',
  ...over,
})

test('totals are exact integer sums with counts, buyers and average', () => {
  const sales = [
    sale({ userId: 'u1', amount: 249 }),
    sale({ userId: 'u1', amount: 29, plan: 'monthly', planName: 'Monthly' }),
    sale({ userId: 'u2', amount: 99, plan: 'semester', planName: 'Semester', wallet: 'maya', walletName: 'Maya' }),
  ]
  const s = summarizeSales(sales)
  assert.equal(s.total, 377)
  assert.equal(s.count, 3)
  assert.equal(s.buyers, 2)
  assert.equal(s.average, 125.67)
  assert.deepEqual(s.byWallet.map(w => [w.key, w.count, w.total]), [['gcash', 2, 278], ['maya', 1, 99]])
  assert.deepEqual(s.byPlan.map(p => [p.key, p.total]), [['lifetime', 249], ['semester', 99], ['monthly', 29]])
  // Breakdowns always add back up to the grand total.
  assert.equal(s.byWallet.reduce((n, w) => n + w.total, 0), s.total)
  assert.equal(s.byPlan.reduce((n, p) => n + p.total, 0), s.total)
})

test('empty input gives zeros, never NaN', () => {
  const s = summarizeSales([])
  assert.deepEqual([s.total, s.count, s.buyers, s.average], [0, 0, 0, 0])
})

test('non-integer amounts are rejected instead of silently drifting', () => {
  assert.throws(() => summarizeSales([sale({ amount: 0.1 })]), /sale_amount_not_integer/)
})

test('a large ledger sums exactly', () => {
  const sales = Array.from({ length: 10_000 }, (_, i) => sale({ id: String(i), amount: [29, 99, 249][i % 3] }))
  // 3334 x 29 + 3333 x 99 + 3333 x 249
  assert.equal(summarizeSales(sales).total, 3334 * 29 + 3333 * 99 + 3333 * 249)
})

test('date ranges start at Manila midnight (UTC+8)', () => {
  // 2026-12-19 01:30 in Manila is still 2026-12-18 17:30 UTC.
  const now = new Date('2026-12-18T17:30:00Z')
  assert.equal(rangeStart('today', now)?.toISOString(), '2026-12-18T16:00:00.000Z')
  assert.equal(rangeStart('7d', now)?.toISOString(), '2026-12-12T16:00:00.000Z')
  assert.equal(rangeStart('month', now)?.toISOString(), '2026-11-30T16:00:00.000Z')
  assert.equal(rangeStart('30d', new Date('2026-03-05T04:00:00Z'))?.toISOString(), '2026-02-03T16:00:00.000Z')
  assert.equal(rangeStart('all', now), null)
})

test('filterSales applies range and wallet together', () => {
  const now = new Date('2026-12-19T04:00:00Z') // noon in Manila
  const sales = [
    sale({ id: 'today-gcash', paidAt: '2026-12-18T16:00:00Z' }), // exactly Manila midnight: included
    sale({ id: 'yesterday', paidAt: '2026-12-18T15:59:59Z' }),
    sale({ id: 'today-maya', paidAt: '2026-12-19T01:00:00Z', wallet: 'maya' }),
  ]
  assert.deepEqual(filterSales(sales, { range: 'today', now }).map(s => s.id), ['today-gcash', 'today-maya'])
  assert.deepEqual(filterSales(sales, { range: 'today', wallet: 'maya', now }).map(s => s.id), ['today-maya'])
  assert.equal(filterSales(sales, { range: 'all', now }).length, 3)
})

test('CSV quotes commas, neutralizes formulas and ends with the total', () => {
  const csv = salesToCsv([
    sale({ name: "O'Brien, Jo", amount: 249 }),
    sale({ name: '=HYPERLINK("x")', amount: 29 }),
  ])
  const lines = csv.split('\r\n')
  assert.equal(lines.length, 4)
  assert.match(lines[1], /"O'Brien, Jo"/)
  assert.match(lines[2], /"'=HYPERLINK\(""x""\)"/)
  assert.match(lines[3], /Total,278,/)
})
