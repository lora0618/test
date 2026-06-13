import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { verifyPaddleWebhook, PaddleWebhookPayload } from '@/lib/paddle'

export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  const signature = request.headers.get('paddle-signature') || ''
  const webhookSecret = process.env.PADDLE_WEBHOOK_SECRET || ''

  // Verify webhook signature
  if (!verifyPaddleWebhook(rawBody, signature, webhookSecret)) {
    console.error('[paddle webhook] invalid signature')
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let payload: PaddleWebhookPayload
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const serviceClient = createServiceClient()
  const { event_type, data } = payload

  switch (event_type) {
    case 'subscription.created':
    case 'subscription.activated': {
      const userId = data.custom_data?.user_id
      if (!userId) {
        console.error('[paddle webhook] no user_id in custom_data')
        break
      }

      await serviceClient.from('subscriptions').upsert({
        user_id: userId,
        plan: 'pro',
        status: 'active',
        paddle_sub_id: data.id,
        paddle_customer_id: data.customer_id,
        renews_at: data.current_billing_period?.ends_at,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })
      break
    }

    case 'subscription.updated': {
      if (!data.id) break
      const updateData: Record<string, unknown> = {
        status: data.status || 'active',
        renews_at: data.current_billing_period?.ends_at,
        updated_at: new Date().toISOString(),
      }

      await serviceClient
        .from('subscriptions')
        .update(updateData)
        .eq('paddle_sub_id', data.id)
      break
    }

    case 'subscription.canceled': {
      if (!data.id) break
      await serviceClient
        .from('subscriptions')
        .update({
          status: 'canceled',
          canceled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('paddle_sub_id', data.id)
      break
    }

    case 'subscription.past_due': {
      if (!data.id) break
      await serviceClient
        .from('subscriptions')
        .update({ status: 'past_due', updated_at: new Date().toISOString() })
        .eq('paddle_sub_id', data.id)
      break
    }

    default:
      console.log(`[paddle webhook] unhandled event: ${event_type}`)
  }

  return NextResponse.json({ received: true })
}
