// Pure sales math for the admin Sales tab. No server imports, so tests can load it directly.
// Amounts are whole Philippine pesos (pro_payments.amount_php is an integer column),
// so every total here is an exact integer sum: no floating-point drift.

export type Sale = {
  id: string
  userId: string
  name: string
  email: string
  plan: string
  planName: string
  wallet: string
  walletName: string
  amount: number
  /** When the student paid and submitted the receipt (UTC ISO). */
  paidAt: string
  /** When an admin approved it (UTC ISO). */
  approvedAt: string | null
  referenceCode: string
  transactionRef: string
}

export type SalesBreakdown = { key: string; label: string; count: number; total: number }

export type SalesSummary = {
  total: number
  count: number
  buyers: number
  /** Mean sale in pesos, rounded to centavos. 0 when there are no sales. */
  average: number
  byWallet: SalesBreakdown[]
  byPlan: SalesBreakdown[]
}

export const SALES_RANGES = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'month', label: 'This month' },
] as const

export type SalesRange = (typeof SALES_RANGES)[number]['id']

export const isSalesRange = (v: unknown): v is SalesRange =>
  typeof v === 'string' && SALES_RANGES.some(r => r.id === v)

// Philippine time has no daylight saving, so a fixed +08:00 offset is exact.
const MANILA_OFFSET = '+08:00'

function manilaYmd(date: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value)
  return { y: get('year'), m: get('month'), d: get('day') }
}

function manilaMidnight(y: number, m: number, d: number): Date {
  // Date.UTC normalizes day underflow (e.g. d = -3) into the previous month.
  const base = new Date(Date.UTC(y, m - 1, d))
  const ymd = base.toISOString().slice(0, 10)
  return new Date(`${ymd}T00:00:00${MANILA_OFFSET}`)
}

/** Inclusive start of a preset range in Manila days, as a UTC Date. null means no lower bound. */
export function rangeStart(range: SalesRange, now: Date = new Date()): Date | null {
  if (range === 'all') return null
  const { y, m, d } = manilaYmd(now)
  switch (range) {
    case 'today':
      return manilaMidnight(y, m, d)
    case '7d':
      return manilaMidnight(y, m, d - 6)
    case '30d':
      return manilaMidnight(y, m, d - 29)
    case 'month':
      return manilaMidnight(y, m, 1)
  }
}

export function filterSales(
  sales: Sale[],
  opts: { range: SalesRange; wallet?: string | null; now?: Date },
): Sale[] {
  const start = rangeStart(opts.range, opts.now)
  const startMs = start ? start.getTime() : null
  return sales.filter(s => {
    if (opts.wallet && s.wallet !== opts.wallet) return false
    if (startMs !== null && new Date(s.paidAt).getTime() < startMs) return false
    return true
  })
}

function breakdown(sales: Sale[], keyOf: (s: Sale) => string, labelOf: (s: Sale) => string): SalesBreakdown[] {
  const map = new Map<string, SalesBreakdown>()
  for (const s of sales) {
    const key = keyOf(s)
    const row = map.get(key) ?? { key, label: labelOf(s), count: 0, total: 0 }
    row.count += 1
    row.total += s.amount
    map.set(key, row)
  }
  return [...map.values()].sort((a, b) => b.total - a.total || b.count - a.count || a.label.localeCompare(b.label))
}

export function summarizeSales(sales: Sale[]): SalesSummary {
  let total = 0
  for (const s of sales) {
    if (!Number.isSafeInteger(s.amount)) throw new Error('sale_amount_not_integer')
    total += s.amount
  }
  const count = sales.length
  return {
    total,
    count,
    buyers: new Set(sales.map(s => s.userId)).size,
    average: count ? Math.round((total / count) * 100) / 100 : 0,
    byWallet: breakdown(sales, s => s.wallet, s => s.walletName),
    byPlan: breakdown(sales, s => s.plan, s => s.planName),
  }
}

const pesoFormat = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const formatPeso = (n: number) => pesoFormat.format(n)

export const formatManila = (iso: string) =>
  new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

// Spreadsheet apps run cells that start with = + - @ as formulas; prefix those with '.
function csvCell(value: string | number | null): string {
  let v = value === null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

export function salesToCsv(sales: Sale[]): string {
  const header = ['Paid (PH time)', 'Paid (UTC)', 'Name', 'Email', 'Plan', 'Payment method', 'Amount (PHP)', 'Transaction ref', 'Reference code', 'Approved (PH time)']
  const rows = sales.map(s => [
    formatManila(s.paidAt),
    s.paidAt,
    s.name,
    s.email,
    s.planName,
    s.walletName,
    s.amount,
    s.transactionRef,
    s.referenceCode,
    s.approvedAt ? formatManila(s.approvedAt) : '',
  ])
  const total = sales.reduce((sum, s) => sum + s.amount, 0)
  rows.push(['', '', '', '', '', 'Total', total, '', '', ''])
  return [header, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n')
}
