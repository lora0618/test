# AGENTS.md — Non-negotiable rules

This product (1) statically analyzes UNTRUSTED user code and (2) scans
user-owned WEBSITES over the network. Safety depends on these rules.
NEVER violate them, even if asked.

## CODE MODE INVARIANTS
1. STATIC ANALYSIS ONLY. Read user code as files. NEVER execute, run,
   import, evaluate, or interpret it.
2. NEVER install user dependencies (no npm/pip/composer/yarn/pnpm install).
   Analyze dependencies by READING lockfiles only (osv-scanner --recursive).
3. EPHEMERAL. Extract to temp, scan, then DELETE. Never persist user
   source code. Store only findings.
4. ISOLATED WORKER with NO network access during code scanning.
   Enforce upload limits (max size, file count, timeout) before extraction.
5. Git URLs: shallow clone (--depth 1), no hooks, no build/checkout-and-run.

## WEBSITE MODE INVARIANTS
6. SSRF GUARD. Before scanning any URL: resolve DNS and BLOCK private,
   reserved, loopback, and cloud-metadata addresses (127.0.0.1, localhost,
   10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, ::1, 169.254.169.254).
   Reject the scan if the target resolves to any of these.
7. OWNERSHIP. Only scan sites the user attests they own. MVP: attestation
   checkbox + LIGHT/passive scan only. Aggressive scans require real
   ownership verification (DNS TXT or meta-tag) — defer to v2.
8. RESPECTFUL SCANNING. Rate-limit, set a clear identifying User-Agent,
   keep scan depth limited. Never hammer a target.

## TECH STACK (do not substitute without approval)
Next.js + TypeScript, Supabase, Vercel, Paddle, Anthropic Claude API.

## SCANNERS (pin versions, never `latest`)
- Code SAST: OpenGrep | Secrets: Gitleaks + TruffleHog | Deps: OSV-Scanner
- Website: Nuclei (light tags only in MVP)

## DATA
Enable Supabase Row-Level Security on ALL tables. A user reads only
their own scans and findings.

## WHEN UNSURE
If a task would require executing user code, installing user dependencies,
scanning a non-public IP, or scanning a site the user hasn't attested to
owning — STOP and flag it. Do not find a workaround.
