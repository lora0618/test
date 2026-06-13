import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ReportView from './ReportView'
import ScanPolling from './ScanPolling'
import { Shield, ArrowLeft } from 'lucide-react'

export default async function ScanReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: scan } = await supabase
    .from('scans')
    .select('*')
    .eq('id', id)
    .single()

  if (!scan) notFound()
  if (scan.user_id !== user.id) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-gray-950">
      <header className="border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Link href="/" className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-white">CodeAudit</span>
          </Link>
        </div>
      </header>

      {scan.status === 'done' || scan.status === 'error' ? (
        <ReportView scanId={id} />
      ) : (
        <ScanPolling scanId={id} initialStatus={scan.status} />
      )}
    </div>
  )
}
