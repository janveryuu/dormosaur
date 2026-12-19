'use client'

import Link from 'next/link'
import { useDeferredValue, useMemo, useState } from 'react'
import { Check, Download, Inbox, Search } from 'lucide-react'
import { formatManila, formatPeso, salesToCsv, type Sale } from '@/lib/sales-summary'

export function SalesTable({ sales, total, fileTag }: { sales: Sale[]; total: number; fileTag: string }) {
  const [query, setQuery] = useState('')
  const [downloaded, setDownloaded] = useState(false)
  const deferredQuery = useDeferredValue(query)

  const shown = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase()
    if (!q) return sales
    return sales.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.transactionRef.toLowerCase().includes(q) ||
      s.referenceCode.toLowerCase().includes(q),
    )
  }, [sales, deferredQuery])

  const shownTotal = useMemo(() => shown.reduce((sum, s) => sum + s.amount, 0), [shown])
  const searching = deferredQuery.trim().length > 0

  function downloadCsv() {
    // BOM so Excel reads the peso sign and accented names as UTF-8.
    const blob = new Blob(['﻿', salesToCsv(shown)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dormosaur-sales-${fileTag}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setDownloaded(true)
    window.setTimeout(() => setDownloaded(false), 1800)
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-border/40 bg-card shadow-ios">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 p-4">
        <label className="relative flex min-w-0 flex-1 items-center sm:max-w-xs">
          <span className="sr-only">Search sales</span>
          <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search name, email or reference"
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full rounded-full bg-muted pl-9 pr-4 text-[14px] outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </label>
        <button
          type="button"
          onClick={downloadCsv}
          disabled={shown.length === 0}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-[13.5px] font-semibold text-primary-foreground transition-[transform,opacity] active:scale-[0.97] disabled:opacity-50"
        >
          {downloaded ? <Check className="size-4" /> : <Download className="size-4" />}
          {downloaded ? 'Downloaded' : 'Export CSV'}
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 p-12 text-center">
          <Inbox className="size-9 text-muted-foreground" />
          <p className="font-semibold">{searching ? 'No sales match your search' : 'No sales in this view yet'}</p>
          <p className="text-sm text-muted-foreground">
            {searching ? 'Try a different name, email or reference.' : 'Approved Pro payments show up here.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13.5px]">
            <thead className="bg-muted/40 text-[11.5px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3">Student</th>
                <th scope="col" className="px-3 py-3">Plan</th>
                <th scope="col" className="px-3 py-3">Paid with</th>
                <th scope="col" className="px-3 py-3">Paid on</th>
                <th scope="col" className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(s => (
                <tr key={s.id} className="border-t border-border/40 transition-colors hover:bg-muted/30">
                  <td className="px-5 py-3">
                    <Link href={`/admin/users/${s.userId}`} className="font-semibold hover:underline">{s.name}</Link>
                    <div className="max-w-[260px] truncate text-[12.5px] text-muted-foreground">{s.email || 'No email'}</div>
                  </td>
                  <td className="px-3 py-3">{s.planName}</td>
                  <td className="px-3 py-3">
                    {s.walletName}
                    <div className="font-mono text-[11.5px] text-muted-foreground">{s.transactionRef}</div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap" suppressHydrationWarning>
                    {formatManila(s.paidAt)}
                    {s.approvedAt && <div className="text-[11.5px] text-muted-foreground">Approved {formatManila(s.approvedAt)}</div>}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatPeso(s.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border bg-muted/40">
                <th scope="row" colSpan={4} className="px-5 py-3 text-[13px] font-bold">
                  Total · {shown.length} {shown.length === 1 ? 'sale' : 'sales'}
                  {searching && <span className="ml-1 font-medium text-muted-foreground">(matching search, of {formatPeso(total)})</span>}
                </th>
                <td className="px-5 py-3 text-right text-[15px] font-black tabular-nums">{formatPeso(shownTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  )
}
