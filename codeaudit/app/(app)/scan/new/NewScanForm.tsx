'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, Code, Globe, Upload, GitBranch, ArrowLeft, Lock, CheckCircle, AlertCircle } from 'lucide-react'

type Mode = 'code' | 'website'
type CodeInputType = 'zip' | 'git_url'

export default function NewScanForm({ isPro: _isPro }: { isPro: boolean }) { // eslint-disable-line @typescript-eslint/no-unused-vars
  const router = useRouter()
  const [mode, setMode] = useState<Mode | null>(null)
  const [codeInputType, setCodeInputType] = useState<CodeInputType>('zip')
  const [gitUrl, setGitUrl] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [attested, setAttested] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) {
      if (!f.name.endsWith('.zip')) {
        setError('Please upload a ZIP file.')
        return
      }
      if (f.size > 50 * 1024 * 1024) {
        setError('File too large. Maximum size is 50MB.')
        return
      }
      setFile(f)
      setError('')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f?.name.endsWith('.zip')) {
      setFile(f)
      setError('')
    } else {
      setError('Please drop a ZIP file.')
    }
  }

  const handleCodeScan = async () => {
    setLoading(true)
    setError('')

    const formData = new FormData()
    formData.append('sourceType', codeInputType)

    if (codeInputType === 'zip') {
      if (!file) { setError('Please upload a ZIP file.'); setLoading(false); return }
      formData.append('file', file)
    } else {
      if (!gitUrl.trim()) { setError('Please enter a Git repository URL.'); setLoading(false); return }
      formData.append('gitUrl', gitUrl.trim())
    }

    try {
      const res = await fetch('/api/scan/code', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to start scan')
      router.push(`/scan/${data.scanId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start scan')
      setLoading(false)
    }
  }

  const handleWebsiteScan = async () => {
    if (!attested) { setError('Please confirm you own this website.'); return }
    if (!websiteUrl.trim()) { setError('Please enter a website URL.'); return }

    let url = websiteUrl.trim()
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/scan/website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, attested }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to start scan')
      router.push(`/scan/${data.scanId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start scan')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <header className="border-b border-gray-800">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Link href="/" className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-white">CodeAudit</span>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-white mb-2">New security scan</h1>
        <p className="text-gray-400 mb-8">Choose what you want to scan.</p>

        {/* Mode selection */}
        {!mode && (
          <div className="grid md:grid-cols-2 gap-4">
            <button
              onClick={() => setMode('code')}
              className="bg-gray-900 border-2 border-gray-800 hover:border-blue-500/50 rounded-2xl p-8 text-left transition-all group"
            >
              <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-500/20 transition-colors">
                <Code className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Scan code</h3>
              <p className="text-gray-400 text-sm">
                Upload a ZIP file or paste a GitHub/GitLab URL.
                Finds secrets, vulnerabilities, and insecure patterns.
              </p>
              <p className="text-blue-400 text-xs mt-4 font-medium">
                30+ languages supported →
              </p>
            </button>

            <button
              onClick={() => setMode('website')}
              className="bg-gray-900 border-2 border-gray-800 hover:border-violet-500/50 rounded-2xl p-8 text-left transition-all group"
            >
              <div className="w-12 h-12 bg-violet-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-violet-500/20 transition-colors">
                <Globe className="w-6 h-6 text-violet-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Scan website</h3>
              <p className="text-gray-400 text-sm">
                Enter your live website URL. We check for exposed files,
                missing security headers, TLS issues, and more.
              </p>
              <p className="text-violet-400 text-xs mt-4 font-medium">
                Must be your own website →
              </p>
            </button>
          </div>
        )}

        {/* Code scan form */}
        {mode === 'code' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={() => setMode(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-blue-400" />
                <h2 className="text-lg font-bold text-white">Code scan</h2>
              </div>
            </div>

            {/* Input type tabs */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setCodeInputType('zip')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  codeInputType === 'zip'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                <Upload className="w-4 h-4" /> Upload ZIP
              </button>
              <button
                onClick={() => setCodeInputType('git_url')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  codeInputType === 'git_url'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                <GitBranch className="w-4 h-4" /> Git URL
              </button>
            </div>

            {codeInputType === 'zip' ? (
              <div
                className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
                  dragOver
                    ? 'border-blue-500 bg-blue-500/5'
                    : file
                    ? 'border-green-500/50 bg-green-500/5'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".zip"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {file ? (
                  <>
                    <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
                    <p className="text-white font-medium">{file.name}</p>
                    <p className="text-gray-400 text-sm mt-1">
                      {(file.size / 1024 / 1024).toFixed(2)} MB — Click to change
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-300 font-medium">Drop your ZIP here, or click to browse</p>
                    <p className="text-gray-500 text-sm mt-2">Max 50MB · Any language or framework</p>
                  </>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Public Git repository URL
                </label>
                <input
                  type="url"
                  value={gitUrl}
                  onChange={e => setGitUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-gray-500 text-xs mt-2">
                  GitHub, GitLab, and Bitbucket public repos are supported.
                </p>
              </div>
            )}

            <div className="mt-6 p-4 bg-gray-800/50 rounded-lg flex items-start gap-3">
              <Lock className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
              <p className="text-gray-400 text-sm">
                Your code is scanned and immediately deleted. We never store your source code.
              </p>
            </div>

            {error && (
              <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                <span className="text-red-400 text-sm">{error}</span>
              </div>
            )}

            <button
              onClick={handleCodeScan}
              disabled={loading || (codeInputType === 'zip' && !file) || (codeInputType === 'git_url' && !gitUrl.trim())}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
            >
              {loading ? 'Starting scan…' : 'Start code scan'}
            </button>
          </div>
        )}

        {/* Website scan form */}
        {mode === 'website' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={() => setMode(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-violet-400" />
                <h2 className="text-lg font-bold text-white">Website scan</h2>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Website URL
              </label>
              <input
                type="text"
                value={websiteUrl}
                onChange={e => setWebsiteUrl(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              />
            </div>

            {/* Ownership attestation — REQUIRED */}
            <div
              className={`p-5 rounded-xl border-2 cursor-pointer transition-all ${
                attested
                  ? 'border-violet-500/50 bg-violet-500/10'
                  : 'border-gray-700 hover:border-gray-600'
              }`}
              onClick={() => setAttested(!attested)}
            >
              <div className="flex items-start gap-3">
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                  attested ? 'bg-violet-600 border-violet-600' : 'border-gray-600'
                }`}>
                  {attested && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <div>
                  <p className="text-white font-medium text-sm">I confirm I own or have permission to scan this website</p>
                  <p className="text-gray-400 text-xs mt-1">
                    Scanning websites you don&apos;t own is prohibited. This tool may only be used on sites you control.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
              <p className="text-gray-400 text-sm">
                <span className="text-gray-300 font-medium">What we scan: </span>
                Security headers, exposed files (.env, .git), TLS configuration,
                misconfigurations, and known vulnerability patterns.
                We don&apos;t hammer your server — scans are rate-limited and respectful.
              </p>
            </div>

            {error && (
              <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                <span className="text-red-400 text-sm">{error}</span>
              </div>
            )}

            <button
              onClick={handleWebsiteScan}
              disabled={loading || !attested || !websiteUrl.trim()}
              className="mt-6 w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
            >
              {loading ? 'Starting scan…' : 'Start website scan'}
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
