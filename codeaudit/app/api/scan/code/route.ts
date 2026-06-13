import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { runCodeScan } from '@/worker/runCodeScan'
import { v4 as uuidv4 } from 'uuid'

const MAX_UPLOAD_SIZE_MB = parseInt(process.env.MAX_UPLOAD_SIZE_MB || '50')

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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

  // Parse form data
  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid request format' }, { status: 400 })
  }

  const sourceType = formData.get('sourceType') as 'zip' | 'git_url' | null
  if (!sourceType || !['zip', 'git_url'].includes(sourceType)) {
    return NextResponse.json({ error: 'Invalid source type' }, { status: 400 })
  }

  let target = ''
  let zipBuffer: Buffer | undefined

  if (sourceType === 'zip') {
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }
    if (file.size > MAX_UPLOAD_SIZE_MB * 1024 * 1024) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_UPLOAD_SIZE_MB}MB.` },
        { status: 400 }
      )
    }
    zipBuffer = Buffer.from(await file.arrayBuffer())
    target = file.name
  } else {
    const gitUrl = formData.get('gitUrl') as string | null
    if (!gitUrl || !gitUrl.startsWith('https://')) {
      return NextResponse.json({ error: 'Invalid Git URL. Must start with https://' }, { status: 400 })
    }
    target = gitUrl
  }

  // Create scan record
  const scanId = uuidv4()
  const { error: insertError } = await serviceClient.from('scans').insert({
    id: scanId,
    user_id: user.id,
    mode: 'code',
    source_type: sourceType,
    target,
    status: 'queued',
  })

  if (insertError) {
    console.error('[scan/code] insert error:', insertError)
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

  // Run scan asynchronously (fire-and-forget in Edge/Node)
  // In production this would be a queue worker; in MVP we run it in the background
  runCodeScan(scanId, sourceType, target, zipBuffer).catch(err => {
    console.error('[scan/code] background scan error:', err)
  })

  return NextResponse.json({ scanId })
}
