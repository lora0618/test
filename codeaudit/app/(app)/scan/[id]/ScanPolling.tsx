'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Shield } from 'lucide-react'

interface ScanPollingProps {
  scanId: string
  initialStatus: string
}

const MESSAGES = [
  'Analyzing your code for vulnerabilities…',
  'Checking for exposed secrets…',
  'Scanning dependencies…',
  'Running security checks…',
  'Almost done…',
]

export default function ScanPolling({ scanId, initialStatus }: ScanPollingProps) {
  const router = useRouter()
  const [status, setStatus] = useState(initialStatus) // eslint-disable-line
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/report/${scanId}`)
        const data = await res.json()
        if (data.status === 'done' || data.status === 'error') {
          clearInterval(interval)
          router.refresh()
        }
        setStatus(data.status)      } catch {
        // Keep polling
      }
    }, 3000)

    return () => clearInterval(interval)
  }, [scanId, router])

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex(i => (i + 1) % MESSAGES.length)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
        <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-3">Scanning…</h2>
      <p className="text-gray-400 text-lg mb-8 transition-all">
        {MESSAGES[messageIndex]}
      </p>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-left max-w-md mx-auto">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
          <p className="text-gray-400 text-sm">
            Your code is being analyzed statically — we never execute it.
            After scanning, your files are permanently deleted.
          </p>
        </div>
      </div>
    </div>
  )
}
