import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Shield, Plus, Code, Globe, CheckCircle, XCircle, Clock } from 'lucide-react'
import { Scan } from '@/types/database'

function ScoreRing({ score }: { score: number | null }) {
  if (score === null) return null
  const color = score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400'
  return (
    <span className={`text-2xl font-bold ${color}`}>{score}</span>
  )
}

function StatusBadge({ status }: { status: Scan['status'] }) {
  switch (status) {
    case 'done':
      return <span className="flex items-center gap-1 text-green-400 text-xs"><CheckCircle className="w-3 h-3" /> Done</span>
    case 'scanning':
      return <span className="flex items-center gap-1 text-blue-400 text-xs"><Clock className="w-3 h-3" /> Scanning…</span>
    case 'queued':
      return <span className="flex items-center gap-1 text-gray-400 text-xs"><Clock className="w-3 h-3" /> Queued</span>
    case 'error':
      return <span className="flex items-center gap-1 text-red-400 text-xs"><XCircle className="w-3 h-3" /> Error</span>
  }
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const params = await searchParams
  const justUpgraded = params.upgraded === 'true'

  const [{ data: scans }, { data: subscription }, { data: usage }] = await Promise.all([
    supabase
      .from('scans')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('free_scan_usage')
      .select('*')
      .eq('user_id', user.id)
      .single(),
  ])

  const isPro = subscription?.plan === 'pro' && subscription?.status === 'active'
  const freeScansLeft = isPro ? -1 : 1 - (usage?.scans_used || 0)

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-indigo-400" />
            <span className="font-bold text-white">CodeAudit</span>
          </Link>
          <div className="flex items-center gap-4">
            {!isPro && (
              <Link
                href="/api/billing/checkout"
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
              >
                Upgrade to Pro
              </Link>
            )}
            {isPro && (
              <span className="bg-indigo-500/20 text-indigo-300 text-xs font-semibold px-3 py-1 rounded-full border border-indigo-500/30">
                PRO
              </span>
            )}
            <form action="/api/auth/signout" method="post">
              <button className="text-gray-400 hover:text-white text-sm transition-colors">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {justUpgraded && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 mb-6 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
            <span className="text-green-300">You&apos;re now on Pro! Unlimited scans unlocked.</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm mb-1">Total scans</p>
            <p className="text-3xl font-bold text-white">{scans?.length || 0}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm mb-1">Plan</p>
            <p className="text-xl font-bold text-white capitalize">{subscription?.plan || 'Free'}</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm mb-1">Scans remaining</p>
            <p className="text-3xl font-bold text-white">
              {isPro ? '∞' : Math.max(0, freeScansLeft)}
            </p>
          </div>
        </div>

        {/* New scan CTA */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Your scans</h2>
          {(isPro || freeScansLeft > 0) ? (
            <Link
              href="/scan/new"
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg transition-colors text-sm"
            >
              <Plus className="w-4 h-4" /> New scan
            </Link>
          ) : (
            <Link
              href="/api/billing/checkout"
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg transition-colors text-sm"
            >
              <Plus className="w-4 h-4" /> Upgrade to scan
            </Link>
          )}
        </div>

        {/* Scan list */}
        {!scans || scans.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 border-dashed rounded-2xl p-16 text-center">
            <Shield className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-400 mb-2">No scans yet</h3>
            <p className="text-gray-500 text-sm mb-6">
              Run your first security scan — it only takes a minute.
            </p>
            <Link
              href="/scan/new"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-6 py-3 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" /> Start scanning
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {scans.map((scan) => (
              <Link
                key={scan.id}
                href={`/scan/${scan.id}`}
                className="block bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-5 transition-colors group"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      scan.mode === 'code'
                        ? 'bg-blue-500/10'
                        : 'bg-violet-500/10'
                    }`}>
                      {scan.mode === 'code'
                        ? <Code className="w-5 h-5 text-blue-400" />
                        : <Globe className="w-5 h-5 text-violet-400" />
                      }
                    </div>
                    <div className="min-w-0">
                      <p className="text-white font-medium truncate group-hover:text-indigo-300 transition-colors">
                        {scan.target}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <StatusBadge status={scan.status} />
                        <span className="text-gray-600 text-xs">
                          {new Date(scan.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  {scan.summary_score !== null && (
                    <div className="text-right shrink-0">
                      <ScoreRing score={scan.summary_score} />
                      <p className="text-gray-500 text-xs">score</p>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
