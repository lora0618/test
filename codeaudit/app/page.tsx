import Link from 'next/link'
import { Shield, Code, Globe, Zap, Lock, Eye, ChevronRight, CheckCircle } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950">
      {/* Nav */}
      <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-indigo-400" />
            <span className="font-bold text-lg text-white">CodeAudit</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="#pricing" className="text-gray-400 hover:text-white text-sm transition-colors">
              Pricing
            </Link>
            <Link
              href="/login"
              className="text-gray-400 hover:text-white text-sm transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-4 py-2 mb-8">
          <Zap className="w-4 h-4 text-indigo-400" />
          <span className="text-indigo-300 text-sm font-medium">
            Built for founders who build with AI
          </span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight mb-6">
          Is your app{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">
            actually safe
          </span>{' '}
          to launch?
        </h1>

        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
          Scan your AI-generated code and live website for security vulnerabilities.
          No technical knowledge needed — get plain-language reports with copy-paste fixes for Cursor, Claude, and Bolt.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link
            href="/signup"
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-8 py-4 rounded-xl text-lg transition-colors flex items-center gap-2 justify-center"
          >
            Scan for free <ChevronRight className="w-5 h-5" />
          </Link>
          <Link
            href="#how-it-works"
            className="border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white font-semibold px-8 py-4 rounded-xl text-lg transition-colors"
          >
            See how it works
          </Link>
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-500">
          <span className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-green-500" />
            Your code is never stored
          </span>
          <span className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-500" />
            Never executed on our servers
          </span>
          <span className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-green-500" />
            1 free scan — no credit card
          </span>
        </div>
      </section>

      {/* Two modes */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">
          Two ways to audit your security
        </h2>
        <p className="text-gray-400 text-center mb-12 max-w-xl mx-auto">
          Check your code before launch, and verify your live website is locked down after.
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6">
              <Code className="w-6 h-6 text-blue-400" />
            </div>
            <div className="inline-flex items-center gap-1 bg-blue-500/10 text-blue-400 text-xs font-semibold px-2 py-1 rounded mb-4">
              MODE A
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Code scan</h3>
            <p className="text-gray-400 mb-6">
              Upload your project as a ZIP or paste a GitHub URL. We statically analyze your code
              for vulnerabilities — without ever running it.
            </p>
            <ul className="space-y-2 text-sm">
              {[
                'Exposed API keys and passwords',
                'SQL injection & code injection risks',
                'Vulnerable dependencies (npm, pip, composer…)',
                'Broken authentication patterns',
                'Works with any language or framework',
              ].map(item => (
                <li key={item} className="flex items-start gap-2 text-gray-300">
                  <CheckCircle className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="w-12 h-12 bg-violet-500/10 rounded-xl flex items-center justify-center mb-6">
              <Globe className="w-6 h-6 text-violet-400" />
            </div>
            <div className="inline-flex items-center gap-1 bg-violet-500/10 text-violet-400 text-xs font-semibold px-2 py-1 rounded mb-4">
              MODE B
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Website scan</h3>
            <p className="text-gray-400 mb-6">
              Enter your live website URL. We scan it over the network — like a hacker would —
              and report what we find, in plain language.
            </p>
            <ul className="space-y-2 text-sm">
              {[
                'Exposed .env and config files',
                'Missing security headers',
                'TLS/SSL certificate issues',
                'Publicly accessible admin panels',
                'Known vulnerability patterns (CVEs)',
              ].map(item => (
                <li key={item} className="flex items-start gap-2 text-gray-300">
                  <CheckCircle className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Example report */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">
          Reports you can actually understand
        </h2>
        <p className="text-gray-400 text-center mb-12">
          No jargon. Every finding explained in plain English with a ready-to-use fix.
        </p>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden max-w-3xl mx-auto">
          <div className="border-b border-gray-800 p-4 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-gray-500 text-sm ml-2">scan-report.codeaudit.dev</span>
          </div>
          <div className="p-6 space-y-4">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded">CRITICAL</span>
                <span className="text-white font-semibold">Your .env file is publicly accessible</span>
              </div>
              <p className="text-gray-300 text-sm mb-4">
                The file containing your secret keys (.env) is accessible to anyone on the internet.
                It likely contains your database password, payment API keys, and other credentials
                that give full access to your app.
              </p>
              <div className="bg-gray-950 rounded-lg p-4">
                <p className="text-gray-500 text-xs mb-2 font-mono">{'// Copy this fix into Cursor or Claude:'}</p>
                <p className="text-green-400 text-sm font-mono">
                  Block public access to .env, .git, and other config files in your server
                  configuration. Add a rule that returns 404 for any request to these files.
                </p>
              </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-yellow-500 text-black text-xs font-bold px-2 py-0.5 rounded">HIGH</span>
                <span className="text-white font-semibold">Security headers are missing</span>
              </div>
              <p className="text-gray-300 text-sm">
                Your site is missing headers that protect users from common attacks like
                clickjacking and cross-site scripting (XSS). These are free to add.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Simple pricing</h2>
        <p className="text-gray-400 text-center mb-12">Start free. Upgrade when you need more.</p>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Free */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <h3 className="text-xl font-bold text-white mb-2">Free</h3>
            <div className="text-4xl font-bold text-white mb-6">$0</div>
            <ul className="space-y-3 mb-8 text-sm">
              {[
                '1 scan (code or website)',
                'Full vulnerability report',
                'AI-powered plain language',
                'Copy-paste fixes for AI tools',
              ].map(item => (
                <li key={item} className="flex items-center gap-2 text-gray-300">
                  <CheckCircle className="w-4 h-4 text-gray-500" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="block text-center border border-gray-700 hover:border-gray-500 text-white font-medium py-3 rounded-lg transition-colors"
            >
              Start free
            </Link>
          </div>

          {/* Pro */}
          <div className="bg-indigo-600/10 border border-indigo-500/30 rounded-2xl p-8 relative">
            <div className="absolute top-4 right-4 bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded">
              POPULAR
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Pro</h3>
            <div className="text-4xl font-bold text-white mb-1">$19</div>
            <div className="text-gray-400 text-sm mb-6">per month</div>
            <ul className="space-y-3 mb-8 text-sm">
              {[
                'Unlimited scans',
                'Code + website scanning',
                'All vulnerability categories',
                'Priority scanning',
                'Scan history',
              ].map(item => (
                <li key={item} className="flex items-center gap-2 text-gray-300">
                  <CheckCircle className="w-4 h-4 text-indigo-400" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="block text-center bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Get Pro
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-400" />
            <span className="font-semibold text-white">CodeAudit</span>
          </div>
          <div className="flex gap-6 text-sm text-gray-500">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          </div>
          <p className="text-gray-600 text-sm">© 2025 CodeAudit. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
