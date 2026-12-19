import 'server-only'
import { getAuthUsersByIds, getSupabaseAdminClient } from '@/lib/admin-db'
import { PLANS, WALLETS, type PaidPlan, type Wallet } from '@/lib/pro'
import type { Sale } from '@/lib/sales-summary'

const PAGE = 1000
const MAX_PAGES = 50 // 50,000 sales before this page would need server-side aggregation

/** Every approved Pro payment, newest first. Approved is the only status that counts as income. */
export async function listAllSales(): Promise<Sale[]> {
  const admin = getSupabaseAdminClient()
  const rows: {
    id: string
    user_id: string
    plan: string
    amount_php: number
    wallet: string
    reference_code: string
    transaction_ref: string
    created_at: string
    reviewed_at: string | null
  }[] = []

  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error } = await admin
      .from('pro_payments')
      .select('id,user_id,plan,amount_php,wallet,reference_code,transaction_ref,created_at,reviewed_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(page * PAGE, page * PAGE + PAGE - 1)
    if (error) throw new Error('sales_unavailable')
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) break
  }
  if (!rows.length) return []

  const userIds = [...new Set(rows.map(r => r.user_id))]
  const [profiles, authUsers] = await Promise.all([
    admin.from('profiles').select('id,name').in('id', userIds),
    getAuthUsersByIds(admin, userIds),
  ])
  const names = new Map((profiles.data ?? []).map(p => [p.id as string, (p.name as string) || '']))

  return rows.map(r => ({
    id: r.id,
    userId: r.user_id,
    name: names.get(r.user_id) || 'Student',
    email: authUsers.get(r.user_id)?.email || '',
    plan: r.plan,
    planName: PLANS[r.plan as PaidPlan]?.name ?? r.plan,
    wallet: r.wallet,
    walletName: WALLETS[r.wallet as Wallet] ?? r.wallet,
    amount: r.amount_php,
    paidAt: r.created_at,
    approvedAt: r.reviewed_at,
    referenceCode: r.reference_code,
    transactionRef: r.transaction_ref,
  }))
}
