import { NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/admin-db'
import { InputError, apiError, readJson, requireAuthenticated } from '@/lib/api-security'
import { RULES, replay, siegeLevel, validShots } from '@/lib/doomosaur/sim'

export const runtime = 'nodejs'

const REFUSED: Record<string, [string, number]> = {
  closed: ['The event has ended.', 410],
  day: ['A new siege has begun. Play today’s fortress to take the throne.', 409],
  slow: ['Even tyrants rest. Try again in a few minutes.', 429],
}

/** Takes the shots, never the score: the server replays the siege and works the score out itself. */
export async function POST(req: Request) {
  try {
    const { user } = await requireAuthenticated('doomosaur', 20)
    const body = await readJson(req, 2048) as { rules?: unknown; day?: unknown; shots?: unknown } | null
    if (body?.rules !== RULES) throw new InputError('Update Dormosaur to join today’s siege.', 409)
    if (typeof body.day !== 'string' || !/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(body.day) || !validShots(body.shots)) {
      throw new InputError('That round could not be read. Please play it again.')
    }
    const shots = body.shots.map(({ vx, vy, tap, power }) => ({ vx, vy, tap, power }))
    const result = replay(siegeLevel(body.day), shots)
    const { data, error } = await getSupabaseAdminClient().rpc('doomosaur_submit', {
      who: user.id, siege: body.day, points: result.points, won: result.masks, played: shots,
    })
    if (error) throw error
    const refused = REFUSED[(data as { error?: string }).error ?? '']
    if (refused) throw new InputError(refused[0], refused[1])
    return NextResponse.json({ success: true, result, view: data }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return apiError(error, 'We could not record your score. It is saved on this phone, so try again.')
  }
}
