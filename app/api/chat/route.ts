import { NextRequest, NextResponse } from 'next/server'
import { apiError, requireAuthenticated } from '@/lib/api-security'
import { consumeFeature } from '@/lib/pro'
import { loadStudentContext, type Diagnostic } from '@/lib/copilot/context'
import { emptyContext, InputError, readPayload, record, resolveContext, sanitizeMessages } from '@/lib/copilot/input'
import { providerConfigs } from '@/lib/copilot/providers'
import { answerConversation } from '@/lib/copilot/service'

export const runtime = 'nodejs'
export const maxDuration = 40

export async function POST(req: NextRequest) {
  const requestId = crypto.randomUUID()
  // Only operational metadata: never raw errors, messages, IDs, profiles or keys.
  const diagnostic: Diagnostic = (event, details) => console.info('[Dormosaur Copilot]', JSON.stringify({ requestId, event, ...details }))
  let refund: () => Promise<void> = async () => {}
  try {
    const { supabase, user } = await requireAuthenticated('copilot', 20)
    const body = await readPayload(req)
    const messages = sanitizeMessages(body.messages)
    // Free: 15 messages a day. Pro: 100 a day (fair use). Refunded if Copilot fails outright.
    refund = await consumeFeature(user.id, 'copilot')
    const device = record(body.context ?? body.userContext)
    let context = emptyContext('unavailable')
    let authTimer: ReturnType<typeof setTimeout> | undefined
    try {
      context = await Promise.race([
        loadStudentContext(supabase, user.id, diagnostic),
        new Promise<never>((_resolve, reject) => {
          authTimer = setTimeout(() => reject(new Error('auth_timeout')), 5000)
        }),
      ])
      context = resolveContext(true, context, device)
      const changes=Array.isArray(device.changes)?device.changes.slice(-80).map(record):[]
      for(const cls of context.classes){
        if(!cls.id)continue
        cls.changes=changes.filter(x=>x.id===cls.id&&typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>{
          const time=(v:unknown)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:undefined
          return {date:String(x.date),movedTo:typeof x.movedTo==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.movedTo)?x.movedTo:undefined,cancel:x.cancel===true,start:time(x.start),end:time(x.end),room:typeof x.room==='string'?x.room.slice(0,80):undefined}
        })
      }
    } catch {
      diagnostic('context_unavailable', { collection: 'authentication' })
    } finally { clearTimeout(authTimer) }
    const result = await answerConversation({ messages, context, timeZone: context.profile.timezone || device.timeZone,
      providers: providerConfigs(process.env, diagnostic), diagnostic })
    if (result.mode === 'limited') await refund().catch(() => {})
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    await refund().catch(() => {})
    if (error instanceof InputError) return apiError(error, 'Copilot could not complete that request.')
    if (error instanceof Error && error.message === 'usage_unavailable') return NextResponse.json({ error: 'Copilot couldn’t complete that request. Please try again shortly.' }, { status: 503 })
    diagnostic('request_failed', { reason: 'unexpected_error' })
    return NextResponse.json({ error: 'Copilot couldn’t complete that request. Please try again shortly.' }, { status: 500 })
  }
}
