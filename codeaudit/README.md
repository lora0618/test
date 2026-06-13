# CodeAudit — Universal Code + Website Security Audit SaaS

A SaaS platform that lets non-technical founders and developers audit their code and websites for security vulnerabilities using static analysis and network scanning, with AI-powered plain-language reports.

## Two Scanning Modes

**Mode A — Code:** Upload a ZIP file or provide a public Git repo URL → static analysis (never executes code).

**Mode B — Website:** Enter a live website URL → active/passive network scan (your server runs your code, we scan it over the network).

## Tech Stack

- **Frontend + Backend:** Next.js 15 + TypeScript
- **Hosting:** Vercel
- **DB + Auth + Storage:** Supabase
- **LLM Layer:** Anthropic Claude API
- **Billing:** Paddle

## Security Engines

### Code Mode (static — reads, never executes)
- **OpenGrep** (SAST) — 30+ languages, SARIF output
- **Gitleaks** + **TruffleHog** — secret detection
- **OSV-Scanner** — dependency vulnerability scanning (reads lockfiles)

### Website Mode (network scan)
- **Nuclei** — exposure, misconfiguration, headers, TLS, CVE scanning

## Security Invariants

1. Code is NEVER executed on our servers
2. Dependencies are NEVER installed (`npm install` etc.) — only lockfiles are read
3. User code is ephemeral — deleted immediately after scanning
4. SSRF protection: private/loopback/metadata IPs are always blocked
5. Only scan websites the user attests they own

## Setup

### Prerequisites

- Node.js 18+
- Supabase project
- Anthropic API key
- Paddle account (billing)

### Install

```bash
npm install
```

### Install scanning engines

```bash
chmod +x scripts/install-engines.sh
./scripts/install-engines.sh
```

### Environment variables

Copy `.env.example` to `.env.local` and fill in values.

### Database

Run the SQL migrations in `supabase/migrations/` in your Supabase project.

### Run development server

```bash
npm run dev
```

## Build Phases

- **Phase 0:** Project setup, auth, DB schema
- **Phase 1:** Code scanning pipeline
- **Phase 2:** Website scanning pipeline
- **Phase 3:** Claude translation layer
- **Phase 4:** Full UI
- **Phase 5:** Billing (Paddle)
- **Phase 6:** Polish, limits, error handling

## Privacy

User code is scanned and immediately deleted. We never store your source code — only findings.
