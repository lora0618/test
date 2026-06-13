import crypto from 'crypto'

export const PADDLE_PLANS = {
  pro: {
    name: 'Pro',
    priceId: process.env.NEXT_PUBLIC_PADDLE_PRO_PRICE_ID || '',
    price: 19,
    scansPerMonth: -1, // unlimited
  },
} as const

export type PaddlePlan = keyof typeof PADDLE_PLANS

export interface PaddleWebhookPayload {
  event_type: string
  data: {
    id: string
    customer_id?: string
    status?: string
    items?: Array<{
      price?: { id: string; product_id?: string }
    }>
    current_billing_period?: {
      ends_at?: string
    }
    custom_data?: {
      user_id?: string
    }
  }
}

export function verifyPaddleWebhook(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  try {
    const [ts, h1] = signature.split(';')
    const timestamp = ts.replace('ts=', '')
    const hash = h1.replace('h1=', '')

    const payload = `${timestamp}:${rawBody}`
    const expectedHash = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')

    return crypto.timingSafeEqual(
      Buffer.from(hash),
      Buffer.from(expectedHash)
    )
  } catch {
    return false
  }
}

export async function createPaddleCheckoutSession(
  userId: string,
  userEmail: string,
  priceId: string
): Promise<string> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  const response = await fetch('https://api.paddle.com/transactions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.PADDLE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [{ price_id: priceId, quantity: 1 }],
      customer: { email: userEmail },
      custom_data: { user_id: userId },
      success_url: `${appUrl}/dashboard?upgraded=true`,
    }),
  })

  if (!response.ok) {
    throw new Error(`Paddle API error: ${response.status}`)
  }

  const data = await response.json()
  return data.data?.checkout?.url || ''
}
