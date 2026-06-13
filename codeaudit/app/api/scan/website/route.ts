import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { runWebsiteScan } from '@/worker/runWebsiteScan'
import { checkSsrfSafety } from '@/lib/scanners/website/ssrf-guard'
import { v4 as uuidv4 } from 'uuid'

// Rate limiting: max 5 website scans per hour per user
const websiteScanTracker = new Map<string, number[]>()

function checkRateLimit(userId: string): boolean {
  const now = Date.now()
  const hourAgo = now - 60 * 60 * 1000
  const scans = (websiteScanTracker.get(userId) || []).filter(t => t > hourAgo)
  if (scans.length >= 5) return false
  scans.push(now)
  websiteScanTracker.set(userId, scans)
  return true
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { url?: string; attested?: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { url, attested } = body

  if (!url || typeof url !== 'string') {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 })
  }

  if (!attested) {
    return NextResponse.json(
      { error: 'You must confirm that you own this website before scanning.' },
      { status: 400 }
    )
  }

  // Rate limiting
  if (!checkRateLimit(user.id)) {
    return NextResponse.json(
      { error: 'Too many scans. Please wait before starting another website scan.' },
      { status: 429 }
    )
  }

  // SSRF check — CRITICAL security invariant
  const ssrfCheck = await checkSsrfSafety(url)
  if (!ssrfCheck.safe) {
    return NextResponse.json({ error: ssrfCheck.reason }, { status: 400 })
  }

  // Check scan quota
  const serviceClient = createServiceClient()
  const [{ data: subscription }, { data: usage }] = await Promise.all([
    serviceClient.from('subscriptions').select('*').eq('user_id', user.id).single(),
    serviceClient.from('free_scan_usage').select('*').eq('user_id', user.id).single(),
  ])

  const isPro = subscription?.plan === 'pro' && subscription?.status === 'active'
  const freeScansLeft = isPro ? Infinity : 1 - (usage?.scans_used || 0)

  if (!isPro && freeScansLeft <= 0) {
    return NextResponse.json(
      { error: 'You have used your free scan. Please upgrade to Pro for unlimited scans.' },
      { status: 402 }
    )
  }

  // Create scan record
  const scanId = uuidv4()
  const { error: insertError } = await serviceClient.from('scans').insert({
    id: scanId,
    user_id: user.id,
    mode: 'website',
    source_type: 'url',
    target: url,
    status: 'queued',
  })

  if (insertError) {
    console.error('[scan/website] insert error:', insertError)
    return NextResponse.json({ error: 'Failed to create scan' }, { status: 500 })
  }

  // Increment free scan usage
  if (!isPro) {
    await serviceClient.from('free_scan_usage').upsert({
      user_id: user.id,
      scans_used: (usage?.scans_used || 0) + 1,
      updated_at: new Date().toISOString(),
    })
  }

  // Run scan asynchronously
  runWebsiteScan(scanId, url, true).catch(err => {
    console.error('[scan/website] background scan error:', err)
  })

  return NextResponse.json({ scanId })
}
