import Link from 'next/link'
import { Shield, ArrowLeft } from 'lucide-react'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-950">
      <header className="border-b border-gray-800">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link href="/" className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Link href="/" className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-white">CodeAudit</span>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
        <p className="text-gray-400 mb-10">Last updated: January 2025</p>

        <div className="prose prose-invert max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-white mb-4">The short version</h2>
            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-6">
              <p className="text-indigo-200 font-medium">
                Your code is scanned and immediately deleted. We never store your source code — only the security findings.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">What we collect</h2>
            <ul className="space-y-3 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span><strong className="text-white">Account information:</strong> Email address and name when you register.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span><strong className="text-white">Scan targets:</strong> URLs or filenames you provide for scanning.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span><strong className="text-white">Security findings:</strong> The results of your scans (vulnerability descriptions, not code content).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span>
                <span><strong className="text-white">Billing information:</strong> Processed by Paddle — we never see or store your payment details.</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">What we do NOT collect</h2>
            <ul className="space-y-3 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="text-red-400 mt-1">✗</span>
                <span>Your source code (deleted immediately after scanning)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-400 mt-1">✗</span>
                <span>We never execute your code on our servers</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-400 mt-1">✗</span>
                <span>We never install your dependencies</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Code scanning</h2>
            <p className="text-gray-300">
              When you upload code for scanning, it is extracted to a temporary directory,
              analyzed by our static analysis engines, and then permanently deleted.
              The deletion happens before findings are stored. Only the security findings
              (descriptions, file paths, line numbers) are retained — never the actual code content.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Website scanning</h2>
            <p className="text-gray-300">
              Website scans are performed over the network. You must confirm ownership before scanning.
              We store the findings (vulnerability descriptions, affected URLs) but not the full responses
              or page content of your website.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Data retention</h2>
            <p className="text-gray-300">
              Your account data and scan findings are retained until you delete your account.
              You can request deletion at any time by emailing us.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Contact</h2>
            <p className="text-gray-300">
              Questions about privacy? Email us at{' '}
              <a href="mailto:privacy@codeaudit.dev" className="text-indigo-400 hover:text-indigo-300">
                privacy@codeaudit.dev
              </a>
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
