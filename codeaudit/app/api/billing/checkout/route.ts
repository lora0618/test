import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createPaddleCheckoutSession, PADDLE_PLANS } from '@/lib/paddle'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    const checkoutUrl = await createPaddleCheckoutSession(
      user.id,
      user.email || '',
      PADDLE_PLANS.pro.priceId
    )

    if (!checkoutUrl) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    return NextResponse.redirect(checkoutUrl)
  } catch (err) {
    console.error('[billing/checkout] error:', err)
    return NextResponse.redirect(new URL('/dashboard?error=billing', request.url))
  }
}
