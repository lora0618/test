import { execFile } from 'child_process'
import { promisify } from 'util'
import { RawFinding } from './types'

const execFileAsync = promisify(execFile)
const OSV_PATH = process.env.OSV_SCANNER_PATH || 'osv-scanner'
const TIMEOUT_MS = (parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000) / 4

interface OsvResult {
  results?: Array<{
    source?: { path?: string }
    packages?: Array<{
      package?: { name?: string; version?: string; ecosystem?: string }
      groups?: Array<{
        ids?: string[]
        aliases?: string[]
        max_severity?: string
      }>
      vulnerabilities?: Array<{
        id?: string
        summary?: string
        severity?: Array<{ score?: string; type?: string }>
        affected?: Array<{
          package?: { name?: string; ecosystem?: string }
        }>
      }>
    }>
  }>
}

export async function runOsvScanner(scanDir: string): Promise<RawFinding[]> {
  let stdout = ''

  try {
    const result = await execFileAsync(
      OSV_PATH,
      [
        'scan',
        '--recursive',
        '--format', 'json',
        '--call-analysis=none',
        scanDir,
      ],
      {
        timeout: TIMEOUT_MS,
        env: { ...process.env, HOME: '/tmp' },
        maxBuffer: 20 * 1024 * 1024,
      }
    )
    stdout = result.stdout
  } catch (err: unknown) {
    const error = err as { stdout?: string; code?: number; stderr?: string }
    // OSV-Scanner exits 1 when vulnerabilities are found
    stdout = error.stdout || ''
    if (!stdout) {
      if (error.stderr?.includes('No package lock files found')) {
        return []
      }
      console.error('[osv-scanner] error:', error.stderr?.slice(0, 200))
      return []
    }
  }

  return parseOsvOutput(stdout)
}

function parseOsvOutput(output: string): RawFinding[] {
  const findings: RawFinding[] = []

  try {
    const data: OsvResult = JSON.parse(output)

    for (const result of data.results || []) {
      const lockfilePath = result.source?.path || 'unknown'

      for (const pkg of result.packages || []) {
        const pkgName = pkg.package?.name || 'unknown'
        const pkgVersion = pkg.package?.version || 'unknown'
        const ecosystem = pkg.package?.ecosystem || ''

        for (const vuln of pkg.vulnerabilities || []) {
          const vulnId = vuln.id || 'UNKNOWN'
          const summary = vuln.summary || `Vulnerability in ${pkgName}`
          const severity = mapOsvSeverity(pkg.groups)

          findings.push({
            engine: 'osv',
            severity,
            category: 'dependency',
            location: lockfilePath,
            title: `${vulnId}: ${pkgName}@${pkgVersion} (${ecosystem}) — ${summary}`.slice(0, 300),
            rawData: {
              vulnId,
              package: pkgName,
              version: pkgVersion,
              ecosystem,
              lockfile: lockfilePath,
            },
          })
        }
      }
    }
  } catch {
    // JSON parse failed — skip
  }

  return findings
}

function mapOsvSeverity(
  groups?: Array<{ max_severity?: string; ids?: string[] }>
): RawFinding['severity'] {
  if (!groups || groups.length === 0) return 'medium'

  const maxSev = groups[0]?.max_severity?.toUpperCase() || ''
  if (maxSev === 'CRITICAL') return 'critical'
  if (maxSev === 'HIGH') return 'high'
  if (maxSev === 'MEDIUM') return 'medium'
  return 'low'
}
