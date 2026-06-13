import Link from 'next/link'
import { Shield, ArrowLeft } from 'lucide-react'

export default function TermsPage() {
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
        <h1 className="text-4xl font-bold text-white mb-2">Terms of Service</h1>
        <p className="text-gray-400 mb-10">Last updated: January 2025</p>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Acceptable use</h2>
            <p className="text-gray-300 mb-4">By using CodeAudit, you agree to:</p>
            <ul className="space-y-3 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Only scan code and websites that you own or have explicit permission to audit.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Use scan results to improve the security of your own projects.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-400 mt-1">✗</span>
                <span>Not to scan websites or code belonging to others without authorization.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-400 mt-1">✗</span>
                <span>Not to use this service to identify vulnerabilities to exploit.</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Website scanning responsibility</h2>
            <p className="text-gray-300">
              When you initiate a website scan, you confirm that you own or have authorization
              to scan that website. Unauthorized scanning of third-party websites is a violation
              of these terms and may violate applicable law. We reserve the right to suspend
              accounts that abuse the scanning functionality.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">No warranty</h2>
            <p className="text-gray-300">
              Security scans are provided on an as-is basis. We do not guarantee that all
              vulnerabilities will be detected. You should use multiple security measures
              beyond this tool. Security findings should be reviewed by a qualified professional
              for critical applications.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Billing</h2>
            <p className="text-gray-300">
              Subscriptions are billed monthly and managed by Paddle, our payment processor.
              You can cancel at any time. Refunds are handled on a case-by-case basis.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">Contact</h2>
            <p className="text-gray-300">
              Questions? Email us at{' '}
              <a href="mailto:hello@codeaudit.dev" className="text-indigo-400 hover:text-indigo-300">
                hello@codeaudit.dev
              </a>
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
