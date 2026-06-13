import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import NewScanForm from './NewScanForm'

export default async function NewScanPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [{ data: subscription }, { data: usage }] = await Promise.all([
    supabase.from('subscriptions').select('*').eq('user_id', user.id).single(),
    supabase.from('free_scan_usage').select('*').eq('user_id', user.id).single(),
  ])

  const isPro = subscription?.plan === 'pro' && subscription?.status === 'active'
  const freeScansLeft = isPro ? -1 : 1 - (usage?.scans_used || 0)

  if (!isPro && freeScansLeft <= 0) {
    redirect('/api/billing/checkout')
  }

  return <NewScanForm isPro={isPro} />
}
