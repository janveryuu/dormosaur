import Link from 'next/link'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { GiftComposer } from '@/components/admin/gift-composer'
import { GiftList } from '@/components/admin/gift-list'
import { requireAdminSession } from '@/lib/admin-auth'
import { GIFT_PAGE, listGifts, type GiftFilter } from '@/lib/gifts/server'
import { cn } from '@/lib/utils'

export const revalidate = 0

const TABS: { id: GiftFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'unclaimed', label: 'Unclaimed' }, { id: 'claimed', label: 'Claimed' },
  { id: 'expired', label: 'Expired' }, { id: 'cancelled', label: 'Cancelled' },
]

export default async function AdminGiftsPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  const adminUser = await requireAdminSession()
  const params = await searchParams
  const tab = TABS.find(t => t.id === params.tab)?.id ?? 'all'
  const page = Math.max(1, Math.min(1000, Number.parseInt(params.page ?? '1', 10) || 1))
  const { gifts, total } = await listGifts(tab, page)
  const pages = Math.max(1, Math.ceil(total / GIFT_PAGE))
  const initials = adminUser.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  const href = (p: number) => `/admin/gifts?tab=${tab}&page=${p}`

  return (
    <div>
      <AdminTopbar title="Gift Cards" description="Give someone Dormosaur Pro with a card made for the occasion. Each link works for one account." adminName={adminUser.name} adminInitials={initials} />
      <GiftComposer defaultSender={adminUser.name} />
      <nav aria-label="Gift status" className="mb-5 mt-10 flex flex-wrap gap-2">
        {TABS.map(t => (
          <Link key={t.id} href={`/admin/gifts?tab=${t.id}`} aria-current={tab === t.id ? 'page' : undefined}
            className={cn('flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors', tab === t.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground')}>
            {t.label}
          </Link>
        ))}
      </nav>
      <GiftList gifts={gifts} tab={tab} />
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-4 text-sm font-semibold">
          {page > 1 ? <Link className="flex min-h-11 items-center rounded-full bg-muted px-4" href={href(page - 1)}>Newer</Link> : null}
          <span className="text-muted-foreground">Page {page} of {pages}</span>
          {page < pages ? <Link className="flex min-h-11 items-center rounded-full bg-muted px-4" href={href(page + 1)}>Older</Link> : null}
        </nav>
      )}
    </div>
  )
}
