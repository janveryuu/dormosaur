import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { isStrictUuid } from '@/lib/api-security'

type AuthUserRecord = {
  id: string
  email?: string
  last_sign_in_at?: string | null
  banned_until?: string | null
}

async function listAllAuthUsers(admin: ReturnType<typeof getSupabaseAdminClient>): Promise<Map<string, AuthUserRecord>> {
  const byId = new Map<string, AuthUserRecord>()
  const perPage = 1000
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
    if (error) {
      console.warn('[Admin DB]', { category: 'auth_list_users_failed', page })
      break
    }
    const users = (data?.users || []) as AuthUserRecord[]
    for (const u of users) byId.set(u.id, u)
    const nextPage = (data as { nextPage?: number | null } | undefined)?.nextPage
    if (!users.length || (!nextPage && users.length < perPage)) break
  }
  return byId
}

/** Auth records for a handful of known users, fetched in parallel (bounded batches). */
export async function getAuthUsersByIds(
  admin: ReturnType<typeof getSupabaseAdminClient>,
  userIds: string[],
): Promise<Map<string, AuthUserRecord>> {
  const ids = [...new Set(userIds)]
  // Past a few dozen users, paging the whole auth list (1,000 per call) is fewer round trips.
  if (ids.length > 50) {
    const all = await listAllAuthUsers(admin)
    const wanted = new Map<string, AuthUserRecord>()
    for (const id of ids) {
      const u = all.get(id)
      if (u) wanted.set(id, u)
    }
    return wanted
  }
  const byId = new Map<string, AuthUserRecord>()
  for (let i = 0; i < ids.length; i += 10) {
    const results = await Promise.all(
      ids.slice(i, i + 10).map((id) =>
        admin.auth.admin
          .getUserById(id)
          .then((r) => r.data.user as AuthUserRecord | null)
          .catch(() => null),
      ),
    )
    for (const u of results) if (u) byId.set(u.id, u)
  }
  return byId
}

export function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    throw new Error('Missing Supabase Service Role configuration in environment.')
  }
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export type OverviewStats = {
  totalStudents: number
  totalClasses: number
  totalAlarms: number
  totalDeadlines: number
  activeSubscriptionsCount: number
  countryCounts: { country: string; count: number; name: string }[]
  recentLogins: { id: string; name: string; email: string; school: string; lastSignIn: string }[]
  signupTrends: { date: string; count: number }[]
  dietaryCounts: { diet: string; count: number }[]
}

export type AdminUserRow = {
  id: string
  name: string
  email: string
  school: string
  country: string
  avatar_url?: string | null
  is_dorm_student: boolean
  created_at: string
  last_sign_in_at: string
  onboarding_completed: boolean
}

export type AdminUserDetail = {
  profile: AdminUserRow & {
    dorm: string
    year: string
    avatar_url?: string | null
    banned_until?: string | null
    initials: string
    timezone: string
    appliances: string[]
    dietary_preference: string
    dietary_note: string
  }
  classes: { id: string; subject: string; code: string; days: string[]; start_time: string; end_time: string; start?: string; end?: string; room: string; instructor: string }[]
  alarms: { id: string; subject: string; code: string; time: string; lead: number; enabled: boolean; day: string; label?: string; days?: string[] }[]
  deadlines: { id: string; title: string; code: string; due_date: string; type: string; completed: boolean; subject?: string; date?: string; priority?: string }[]
}

// ─── 1. OVERVIEW STATS ────────────────────────────────────────────────────────
export async function getOverviewStats(): Promise<OverviewStats> {
  const admin = getSupabaseAdminClient()

  // Every count and the profile sample are independent: run them in one parallel round trip.
  const head = { count: 'exact' as const, head: true }
  const [
    { count: totalStudents },
    { count: totalClasses },
    { count: totalAlarms },
    { count: totalDeadlines },
    { count: activeSubscriptionsCount },
    { data: profiles },
  ] = await Promise.all([
    admin.from('profiles').select('id', head),
    admin.from('classes').select('id', head),
    admin.from('alarms').select('id', head),
    admin.from('deadlines').select('id', head),
    admin.from('push_subscriptions').select('id', head),
    admin
      .from('profiles')
      .select('id, name, school, country, created_at, dietary_preference')
      .order('created_at', { ascending: false })
      .limit(500),
  ])

  const profileList = profiles || []

  // Recent Logins: only five rows need auth data, so look those up directly
  // instead of paging through every auth user.
  const recentProfiles = profileList.slice(0, 5)
  const authUsersMap = await getAuthUsersByIds(admin, recentProfiles.map((p) => p.id))
  const recentLogins = recentProfiles.map((p) => {
    const authUser = authUsersMap.get(p.id)
    return {
      id: p.id,
      name: p.name || 'Student',
      email: authUser?.email || 'No email',
      school: p.school || 'University',
      lastSignIn: authUser?.last_sign_in_at || p.created_at,
    }
  })

  // Country Counts Aggregation
  const countryMap: Record<string, number> = {}
  profileList.forEach((p) => {
    const c = (p.country || 'PH').toUpperCase()
    countryMap[c] = (countryMap[c] || 0) + 1
  })

  const COUNTRY_NAMES: Record<string, string> = {
    PH: 'Philippines',
    US: 'United States',
    CA: 'Canada',
    AU: 'Australia',
    JP: 'Japan',
    SG: 'Singapore',
  }

  const countryCounts = Object.entries(countryMap).map(([country, count]) => ({
    country,
    count,
    name: COUNTRY_NAMES[country] || country,
  }))

  // Signup Trends Aggregation (by date YYYY-MM-DD)
  const dateMap: Record<string, number> = {}
  profileList.forEach((p) => {
    if (!p.created_at) return
    const date = String(p.created_at).slice(0, 10)
    dateMap[date] = (dateMap[date] || 0) + 1
  })

  const signupTrends = Object.entries(dateMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }))

  // Dietary Counts Aggregation
  const dietMap: Record<string, number> = {}
  profileList.forEach((p) => {
    const d = p.dietary_preference || 'None'
    dietMap[d] = (dietMap[d] || 0) + 1
  })

  const dietaryCounts = Object.entries(dietMap).map(([diet, count]) => ({ diet, count }))

  return {
    totalStudents: totalStudents || profileList.length,
    totalClasses: totalClasses || 0,
    totalAlarms: totalAlarms || 0,
    totalDeadlines: totalDeadlines || 0,
    activeSubscriptionsCount: activeSubscriptionsCount || 0,
    countryCounts,
    recentLogins,
    signupTrends,
    dietaryCounts,
  }
}

// ─── 2. USERS LIST WITH PAGINATION & FILTERS ──────────────────────────────────
export async function getUsersList(options: {
  search?: string
  filter?: string
  page?: number
  pageSize?: number
}) {
  const admin = getSupabaseAdminClient()
  const requestedPage = Math.max(1, Number.isFinite(options.page) ? Math.floor(options.page!) : 1)
  const pageSize = Math.max(1, Math.min(100, options.pageSize || 10))
  const search = (options.search || '').trim().toLowerCase()
  const filter = options.filter || 'all'

  // Fetch all Auth Users to map emails & last_sign_in_at
  const authUsersMap = await listAllAuthUsers(admin)

  // Fetch Profiles
  let query = admin.from('profiles').select('*', { count: 'exact' })

  if (filter === 'dorm') {
    query = query.eq('is_dorm_student', true)
  } else if (filter === 'non-dorm') {
    query = query.eq('is_dorm_student', false)
  } else if (filter === 'onboarded') {
    query = query.eq('onboarding_completed', true)
  }

  const { data: profiles, error } = await query.order('created_at', { ascending: false }).limit(1000)

  if (error) {
    console.warn('[Admin DB]', { category: 'users_query_failed' })
  }

  let mappedRows: AdminUserRow[] = (profiles || []).map((p) => {
    const authUser = authUsersMap.get(p.id)
    return {
      id: p.id,
      name: p.name || 'Student',
      email: authUser?.email || 'No email',
      school: p.school || 'University',
      country: (p.country || 'PH').toUpperCase(),
      is_dorm_student: Boolean(p.is_dorm_student),
      created_at: p.created_at || new Date().toISOString(),
      last_sign_in_at: authUser?.last_sign_in_at || p.created_at || new Date().toISOString(),
      onboarding_completed: Boolean(p.onboarding_completed),
    }
  })

  // Filter search by Name, Email, or School
  if (search) {
    mappedRows = mappedRows.filter(
      (u) =>
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.school.toLowerCase().includes(search)
    )
  }

  const totalFiltered = mappedRows.length
  const totalPages = Math.ceil(totalFiltered / pageSize) || 1
  const currentPage = Math.min(requestedPage, totalPages)
  const startIndex = (currentPage - 1) * pageSize
  const paginatedRows = mappedRows.slice(startIndex, startIndex + pageSize)

  return {
    users: paginatedRows,
    totalCount: totalFiltered,
    totalPages,
    currentPage,
  }
}

// ─── 3. SINGLE USER DETAIL ────────────────────────────────────────────────────
export async function getUserDetail(userId: string): Promise<AdminUserDetail | null> {
  if (!isStrictUuid(userId)) return null
  const admin = getSupabaseAdminClient()

  const { data: profile } = await admin.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (!profile) return null

  const { data: authData } = await admin.auth.admin.getUserById(userId)
  const authUser = authData?.user as (AuthUserRecord | undefined)

  let signedAvatarUrl: string | null = null
  try {
    const { data: signed } = await admin.storage.from('avatars').createSignedUrl(`${userId}/avatar.jpg`, 3600)
    signedAvatarUrl = signed?.signedUrl ?? null
  } catch { /* avatar optional */ }

  const { data: classes } = await admin.from('classes').select('*').eq('user_id', userId).limit(200)
  const { data: alarms } = await admin.from('alarms').select('*').eq('user_id', userId).limit(200)
  const { data: deadlines } = await admin.from('deadlines').select('*').eq('user_id', userId).limit(200)

  return {
    profile: {
      id: profile.id,
      name: profile.name || 'Student',
      email: authUser?.email || 'No email',
      school: profile.school || 'University',
      country: (profile.country || 'PH').toUpperCase(),
      avatar_url: signedAvatarUrl || profile.avatar_url || null,
      banned_until: authUser?.banned_until ?? null,
      is_dorm_student: Boolean(profile.is_dorm_student),
      created_at: profile.created_at,
      last_sign_in_at: authUser?.last_sign_in_at || profile.created_at,
      onboarding_completed: Boolean(profile.onboarding_completed),
      dorm: profile.dorm || 'Off-campus',
      year: profile.year || 'Student',
      initials: profile.initials || 'ST',
      timezone: profile.timezone || 'Asia/Manila',
      appliances: profile.appliances || [],
      dietary_preference: profile.dietary_preference || 'none',
      dietary_note: profile.dietary_note || '',
    },
    classes: (classes || []).map((c) => ({
      ...c,
      start_time: c.start_time ?? c.start ?? '',
      end_time: c.end_time ?? c.end ?? '',
      start: c.start_time ?? c.start ?? '',
      end: c.end_time ?? c.end ?? '',
    })),
    alarms: (alarms || []).map((a) => ({
      ...a,
      day: a.day ?? (Array.isArray(a.days) ? a.days.join(', ') : a.days) ?? 'Scheduled',
    })),
    deadlines: deadlines || [],
  }
}

// ─── 4. SCHEDULES & ALARMS DATA ───────────────────────────────────────────────
export async function getSchedulesAndAlarmsData(search?: string) {
  const admin = getSupabaseAdminClient()
  const s = (search || '').trim().toLowerCase()

  // 1. All Classes Joined to Profile Name
  const { data: classesData } = await admin.from('classes').select('*').limit(500)
  const { data: profilesData } = await admin.from('profiles').select('id, name, school').limit(500)

  const profileMap = new Map((profilesData || []).map((p) => [p.id, p]))

  let parsedSchedules = (classesData || []).map((c) => {
    const prof = profileMap.get(c.user_id)
    const start = c.start_time ?? c.start ?? ''
    const end = c.end_time ?? c.end ?? ''
    return {
      id: c.id,
      userId: c.user_id,
      studentName: prof?.name || 'Student',
      schoolName: prof?.school || 'University',
      subject: c.subject || 'Untitled',
      code: c.code || '',
      days: Array.isArray(c.days) ? c.days.join(', ') : c.days || '',
      time: start && end ? `${start} - ${end}` : 'Time unset',
      room: c.room || 'TBA',
    }
  })

  if (s) {
    parsedSchedules = parsedSchedules.filter(
      (item) =>
        item.studentName.toLowerCase().includes(s) ||
        item.subject.toLowerCase().includes(s) ||
        item.code.toLowerCase().includes(s)
    )
  }

  // 2. All Alarms Joined to Profile Name
  const { data: alarmsData } = await admin.from('alarms').select('*').limit(500)

  let activeAlarms = (alarmsData || []).map((a) => {
    const prof = profileMap.get(a.user_id)
    return {
      id: a.id,
      userId: a.user_id,
      studentName: prof?.name || 'Student',
      label: a.label || a.subject || 'Class Alarm',
      time: a.time,
      days: Array.isArray(a.days) ? a.days.join(', ') : a.day || a.days || 'Scheduled',
      sound: a.sound || 'Default Ring',
      enabled: a.enabled !== false,
      nudge: a.nudge_text || '',
    }
  })

  if (s) {
    activeAlarms = activeAlarms.filter(
      (item) =>
        item.studentName.toLowerCase().includes(s) || item.label.toLowerCase().includes(s)
    )
  }

  // 3. Delivery Stats (real 24h rows from notification_deliveries)
  const since = new Date(Date.now() - 86_400_000).toISOString()
  const { data: deliveryLogs } = await admin
    .from('notification_deliveries')
    .select('status')
    .gte('created_at', since)
    .limit(2000)

  const logs = deliveryLogs || []
  const sentCount = logs.filter((l) => l.status === 'sent').length
  const failedCount = logs.filter((l) => l.status === 'failed').length
  const totalDeliveries = sentCount + failedCount
  const successRate = totalDeliveries > 0 ? `${Math.round((sentCount / totalDeliveries) * 100)}%` : 'N/A'

  return {
    parsedSchedules,
    activeAlarms,
    stats: {
      sent24h: sentCount,
      failed24h: failedCount,
      successRate,
    },
  }
}

// ─── 5. KITCHEN CONTENT ───────────────────────────────────────────────────────
export async function getKitchenContent() {
  const admin = getSupabaseAdminClient()
  const { data: groceryItems } = await admin.from('grocery_items').select('*')
  const { data: mealPlans } = await admin.from('meal_plan').select('*')

  return {
    groceryItems: groceryItems || [],
    mealPlans: mealPlans || [],
  }
}

// ─── 6. COUNTRIES DISTRIBUTION ────────────────────────────────────────────────
export async function getCountriesDistribution() {
  const admin = getSupabaseAdminClient()
  const { data: profiles } = await admin.from('profiles').select('country, timezone')

  const countryMap: Record<string, { count: number; timezone: string }> = {}

  const COUNTRY_INFO: Record<string, { name: string; flag: string; timezone: string }> = {
    PH: { name: 'Philippines', flag: '🇵🇭', timezone: 'Asia/Manila (GMT+8)' },
    US: { name: 'United States', flag: '🇺🇸', timezone: 'America/New_York (GMT-5)' },
    CA: { name: 'Canada', flag: '🇨🇦', timezone: 'America/Toronto (GMT-5)' },
    AU: { name: 'Australia', flag: '🇦🇺', timezone: 'Australia/Sydney (GMT+10)' },
    JP: { name: 'Japan', flag: '🇯🇵', timezone: 'Asia/Tokyo (GMT+9)' },
    SG: { name: 'Singapore', flag: '🇸🇬', timezone: 'Asia/Singapore (GMT+8)' },
  }

  const profileList = profiles || []
  const total = profileList.length || 1

  profileList.forEach((p) => {
    const code = (p.country || 'PH').toUpperCase()
    if (!countryMap[code]) {
      countryMap[code] = { count: 0, timezone: p.timezone || 'Asia/Manila' }
    }
    countryMap[code].count += 1
  })

  const countries = Object.entries(countryMap).map(([code, data]) => {
    const info = COUNTRY_INFO[code] || { name: code, flag: '🌐', timezone: data.timezone }
    const percentage = Math.round((data.count / total) * 100)
    return {
      code,
      name: info.name,
      flag: info.flag,
      timezone: info.timezone,
      studentsCount: data.count,
      percentage: `${percentage}%`,
      status: 'Active',
    }
  })

  return {
    totalStudents: total,
    countries,
  }
}

// ─── 7. ACTIVITY LOG ──────────────────────────────────────────────────────────
export async function getActivityLogs(eventTypeFilter = 'all') {
  const admin = getSupabaseAdminClient()
  let query = admin.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50)

  if (eventTypeFilter !== 'all') {
    query = query.eq('event_type', eventTypeFilter)
  }

  const { data: logs, error } = await query

  if (error) {
    console.warn('[Admin DB]', { category: 'activity_log_failed' })
    return []
  }

  return logs || []
}

// ─── 8. ADMIN SETTINGS ────────────────────────────────────────────────────────
export async function getAdminSettings() {
  const admin = getSupabaseAdminClient()
  const { data, error } = await admin.from('admin_settings').select('*').eq('id', 'global').maybeSingle()

  if (error || !data) {
    return {
      alarm_failure_alerts: true,
      weekly_digest_email: true,
      new_signup_notifs: false,
      require_2fa: false,
      auto_suspend_payment: false,
      auto_sync_exchange: true,
    }
  }

  return {
    alarm_failure_alerts: Boolean(data.alarm_failure_alerts),
    weekly_digest_email: Boolean(data.weekly_digest_email),
    new_signup_notifs: Boolean(data.new_signup_notifs),
    require_2fa: Boolean(data.require_2fa),
    auto_suspend_payment: Boolean(data.auto_suspend_payment),
    auto_sync_exchange: Boolean(data.auto_sync_exchange),
  }
}

export async function updateAdminSettings(settings: Record<string, boolean>) {
  const admin = getSupabaseAdminClient()
  const payload = {
    id: 'global',
    alarm_failure_alerts: settings.alarm_failure_alerts,
    weekly_digest_email: settings.weekly_digest_email,
    new_signup_notifs: settings.new_signup_notifs,
    require_2fa: settings.require_2fa,
    auto_suspend_payment: settings.auto_suspend_payment,
    auto_sync_exchange: settings.auto_sync_exchange,
    updated_at: new Date().toISOString(),
  }

  const { error } = await admin.from('admin_settings').upsert(payload)
  if (error) {
    console.warn('[Admin settings]', { category: 'write_failed' })
    throw new Error('Settings could not be saved. Please try again.')
  }
  return payload
}
