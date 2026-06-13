import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import FindingCard from './FindingCard'
import { Code, Globe, AlertTriangle, CheckCircle, Shield } from 'lucide-react'
import Link from 'next/link'

function ScoreDisplay({ score }: { score: number }) {
  const color = score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400'
  const ring = score >= 80 ? 'ring-green-500/30' : score >= 60 ? 'ring-yellow-500/30' : 'ring-red-500/30'
  const label = score >= 80 ? 'Good' : score >= 60 ? 'Fair' : score >= 40 ? 'Poor' : 'Critical'

  return (
    <div className={`w-28 h-28 rounded-full ring-4 ${ring} flex flex-col items-center justify-center bg-gray-900`}>
      <span className={`text-4xl font-bold ${color}`}>{score}</span>
      <span className={`text-xs font-semibold ${color} mt-1`}>{label}</span>
    </div>
  )
}

export default async function ReportView({ scanId }: { scanId: string }) {
  const supabase = await createClient()

  const [{ data: scan }, { data: findings }] = await Promise.all([
    supabase.from('scans').select('*').eq('id', scanId).single(),
    supabase
      .from('findings')
      .select('*')
      .eq('scan_id', scanId)
      .order('severity', { ascending: false }),
  ])

  if (!scan) redirect('/dashboard')

  if (scan.status === 'error') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Scan failed</h2>
          <p className="text-gray-400 mb-6">{scan.error_message || 'An unexpected error occurred.'}</p>
          <Link
            href="/scan/new"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-6 py-3 rounded-lg transition-colors"
          >
            Try again
          </Link>
        </div>
      </div>
    )
  }

  const sortedFindings = findings || []
  const severityOrder = ['critical', 'high', 'medium', 'low', 'info']
  sortedFindings.sort((a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity))

  const counts = {
    critical: sortedFindings.filter(f => f.severity === 'critical').length,
    high: sortedFindings.filter(f => f.severity === 'high').length,
    medium: sortedFindings.filter(f => f.severity === 'medium').length,
    low: sortedFindings.filter(f => f.severity === 'low').length,
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 mb-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              scan.mode === 'code' ? 'bg-blue-500/10' : 'bg-violet-500/10'
            }`}>
              {scan.mode === 'code'
                ? <Code className="w-6 h-6 text-blue-400" />
                : <Globe className="w-6 h-6 text-violet-400" />
              }
            </div>
            <div className="min-w-0">
              <p className="text-white font-semibold text-lg truncate">{scan.target}</p>
              <p className="text-gray-400 text-sm">
                {scan.mode === 'code' ? 'Code scan' : 'Website scan'} ·{' '}
                {scan.completed_at
                  ? new Date(scan.completed_at).toLocaleString()
                  : new Date(scan.created_at).toLocaleString()
                }
              </p>
            </div>
          </div>
          {scan.summary_score !== null && (
            <ScoreDisplay score={scan.summary_score} />
          )}
        </div>

        {scan.summary_text && (
          <div className="mt-6 p-4 bg-gray-800/50 rounded-xl">
            <p className="text-gray-300">{scan.summary_text}</p>
          </div>
        )}

        {/* Severity counts */}
        <div className="grid grid-cols-4 gap-3 mt-6">
          {[
            { label: 'Critical', count: counts.critical, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
            { label: 'High', count: counts.high, color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
            { label: 'Medium', count: counts.medium, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
            { label: 'Low', count: counts.low, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
          ].map(({ label, count, color }) => (
            <div key={label} className={`border rounded-xl p-3 text-center ${color}`}>
              <div className="text-2xl font-bold">{count}</div>
              <div className="text-xs font-medium mt-1 opacity-80">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Findings */}
      {sortedFindings.length === 0 ? (
        <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-12 text-center">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-3">No issues found</h2>
          <p className="text-gray-400">
            Great news! We didn&apos;t find any security issues.
            Consider running scans regularly as your app evolves.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white">
            {sortedFindings.length} finding{sortedFindings.length !== 1 ? 's' : ''}
          </h2>
          {sortedFindings.map(finding => (
            <FindingCard key={finding.id} finding={finding} />
          ))}
        </div>
      )}

      {/* CTA */}
      <div className="mt-8 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl p-6 text-center">
        <p className="text-white font-semibold mb-2">Fixed the issues? Scan again to verify.</p>
        <p className="text-gray-400 text-sm mb-4">
          Paste the fix suggestions into your AI tool, apply the changes, then run a new scan.
        </p>
        <Link
          href="/scan/new"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-6 py-3 rounded-lg transition-colors"
        >
          <Shield className="w-4 h-4" /> Run new scan
        </Link>
      </div>
    </div>
  )
}
