import type { ReactNode } from 'react'
import Link from 'next/link'
import { Banknote, Receipt, TrendingUp, Users } from 'lucide-react'
import { requireAdminSession } from '@/lib/admin-auth'
import { listAllSales } from '@/lib/sales-admin'
import { WALLETS, isWallet } from '@/lib/pro'
import {
  SALES_RANGES,
  filterSales,
  formatPeso,
  isSalesRange,
  summarizeSales,
  type SalesBreakdown,
  type SalesRange,
} from '@/lib/sales-summary'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { StatCard } from '@/components/admin/stat-card'
import { SalesTable } from '@/components/admin/sales-table'
import { cn } from '@/lib/utils'

export const revalidate = 0

type Params = { range?: string; wallet?: string }

function hrefFor(params: { range: SalesRange; wallet: string | null }) {
  const q = new URLSearchParams()
  if (params.range !== 'all') q.set('range', params.range)
  if (params.wallet) q.set('wallet', params.wallet)
  const s = q.toString()
  return s ? `/admin/sales?${s}` : '/admin/sales'
}

function Pill({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors active:scale-[0.97]',
        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </Link>
  )
}

function BreakdownCard({ title, rows, total }: { title: string; rows: SalesBreakdown[]; total: number }) {
  return (
    <section className="rounded-3xl border border-border/40 bg-card p-5 shadow-ios">
      <h2 className="mb-4 text-[15px] font-bold tracking-[-0.01em]">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No sales in this view.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map(r => {
            const share = total > 0 ? (r.total / total) * 100 : 0
            return (
              <li key={r.key} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span className="font-semibold">{r.label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {r.count} {r.count === 1 ? 'sale' : 'sales'} · <span className="font-semibold text-foreground">{formatPeso(r.total)}</span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default async function AdminSalesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [adminUser, params, allSales] = await Promise.all([requireAdminSession(), searchParams, listAllSales()])

  const range: SalesRange = isSalesRange(params.range) ? params.range : 'all'
  const wallet = isWallet(params.wallet) ? params.wallet : null
  const sales = filterSales(allSales, { range, wallet })
  const summary = summarizeSales(sales)
  const allTime = summarizeSales(allSales)
  const filtered = range !== 'all' || wallet !== null
  const rangeLabel = SALES_RANGES.find(r => r.id === range)!.label
  const adminInitials = adminUser.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div>
      <AdminTopbar
        title="Sales"
        description="Every approved Pro purchase: who paid, how, when, and what you earned. Times are Philippine time."
        adminName={adminUser.name}
        adminInitials={adminInitials}
      />

      <div className="mb-5 flex flex-col gap-3">
        <nav aria-label="Date range" className="flex flex-wrap gap-2">
          {SALES_RANGES.map(r => (
            <Pill key={r.id} href={hrefFor({ range: r.id, wallet })} active={range === r.id}>{r.label}</Pill>
          ))}
        </nav>
        <nav aria-label="Payment method" className="flex flex-wrap gap-2">
          <Pill href={hrefFor({ range, wallet: null })} active={wallet === null}>All methods</Pill>
          {Object.entries(WALLETS).map(([id, label]) => (
            <Pill key={id} href={hrefFor({ range, wallet: id })} active={wallet === id}>{label}</Pill>
          ))}
        </nav>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={filtered ? `Income · ${rangeLabel}` : 'Total income'}
          value={formatPeso(summary.total)}
          icon={Banknote}
          trend={filtered ? `All time: ${formatPeso(allTime.total)}` : undefined}
        />
        <StatCard label="Sales" value={summary.count.toLocaleString('en-PH')} icon={Receipt} />
        <StatCard label="Paying students" value={summary.buyers.toLocaleString('en-PH')} icon={Users} />
        <StatCard label="Average sale" value={formatPeso(summary.average)} icon={TrendingUp} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BreakdownCard title="By payment method" rows={summary.byWallet} total={summary.total} />
        <BreakdownCard title="By plan" rows={summary.byPlan} total={summary.total} />
      </div>

      <SalesTable sales={sales} total={summary.total} fileTag={`${range}${wallet ? `-${wallet}` : ''}`} />
    </div>
  )
}
