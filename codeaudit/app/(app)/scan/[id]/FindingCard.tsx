'use client'

import { useState } from 'react'
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import { Finding } from '@/types/database'

const SEVERITY_CONFIG = {
  critical: {
    label: 'CRITICAL',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    badge: 'bg-red-500 text-white',
    text: 'text-red-400',
  },
  high: {
    label: 'HIGH',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/20',
    badge: 'bg-orange-500 text-white',
    text: 'text-orange-400',
  },
  medium: {
    label: 'MEDIUM',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/20',
    badge: 'bg-yellow-500 text-black',
    text: 'text-yellow-400',
  },
  low: {
    label: 'LOW',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    badge: 'bg-blue-500 text-white',
    text: 'text-blue-400',
  },
  info: {
    label: 'INFO',
    bg: 'bg-gray-800/50',
    border: 'border-gray-700',
    badge: 'bg-gray-600 text-white',
    text: 'text-gray-400',
  },
}

export default function FindingCard({ finding }: { finding: Finding }) {
  const [expanded, setExpanded] = useState(
    finding.severity === 'critical' || finding.severity === 'high'
  )
  const [copied, setCopied] = useState(false)

  const config = SEVERITY_CONFIG[finding.severity] || SEVERITY_CONFIG.info

  const copyFix = async () => {
    if (!finding.fix_for_ai) return
    await navigator.clipboard.writeText(finding.fix_for_ai)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={`${config.bg} border ${config.border} rounded-xl overflow-hidden`}>
      <button
        className="w-full p-5 text-left flex items-start justify-between gap-4 hover:bg-white/5 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className={`${config.badge} text-xs font-bold px-2 py-1 rounded shrink-0 mt-0.5`}>
            {config.label}
          </span>
          <div className="min-w-0">
            <p className="text-white font-semibold leading-snug">
              {finding.title_plain || finding.title}
            </p>
            <p className={`text-xs mt-1 font-mono truncate ${config.text} opacity-70`}>
              {finding.location}
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-gray-500 shrink-0 mt-0.5" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-500 shrink-0 mt-0.5" />
        )}
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4">
          {finding.explanation && (
            <p className="text-gray-300 text-sm leading-relaxed">
              {finding.explanation}
            </p>
          )}

          {finding.fix_for_ai && (
            <div className="bg-gray-950 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
                <span className="text-xs text-gray-500 font-medium">
                  Copy this fix into Cursor, Claude, or your AI tool:
                </span>
                <button
                  onClick={copyFix}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-green-400" />
                      <span className="text-green-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy fix
                    </>
                  )}
                </button>
              </div>
              <p className="px-4 py-3 text-green-400 text-sm font-mono leading-relaxed">
                {finding.fix_for_ai}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 text-xs text-gray-600">
            <span>Engine: {finding.engine}</span>
            <span>·</span>
            <span>Category: {finding.category}</span>
          </div>
        </div>
      )}
    </div>
  )
}
