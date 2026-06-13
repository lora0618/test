import { execFile } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs/promises'
import { RawFinding } from '../code/types'

const execFileAsync = promisify(execFile)
const NUCLEI_PATH = process.env.NUCLEI_PATH || 'nuclei'
const TIMEOUT_MS = parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000

// MVP: light/passive scan tags only
const MVP_TAGS = 'exposure,misconfiguration,headers,ssl'
const MVP_SEVERITIES = 'low,medium,high,critical'

interface NucleiResult {
  template?: string
  'template-id'?: string
  info?: {
    name?: string
    severity?: string
    description?: string
    tags?: string[]
    classification?: {
      cvss_score?: number
    }
  }
  type?: string
  host?: string
  matched_at?: string
  curl_command?: string
  request?: string
  response?: string
  timestamp?: string
}

export async function runNuclei(targetUrl: string): Promise<RawFinding[]> {
  const outputFile = path.join('/tmp', `nuclei-${Date.now()}.json`)

  try {
    await execFileAsync(
      NUCLEI_PATH,
      [
        '-u', targetUrl,
        '-tags', MVP_TAGS,
        '-severity', MVP_SEVERITIES,
        '-json-export', outputFile,
        '-silent',
        '-no-interactsh',
        '-rate-limit', '10',
        '-timeout', '10',
        '-retries', '1',
        '-max-host-error', '3',
        '-H', `User-Agent: CodeAudit-Scanner/1.0 (security audit; contact: security@codeaudit.dev)`,
        '-stats-interval', '0',
      ],
      {
        timeout: TIMEOUT_MS,
        env: { ...process.env, HOME: '/tmp' },
        maxBuffer: 50 * 1024 * 1024,
      }
    )
  } catch (err: unknown) {
    const error = err as { code?: number; stderr?: string }
    // Nuclei exits 0 normally; some non-zero exits are acceptable
    if (error.code && error.code > 1) {
      console.error('[nuclei] error:', error.stderr?.slice(0, 500))
    }
  }

  try {
    const content = await fs.readFile(outputFile, 'utf-8')
    await fs.unlink(outputFile).catch(() => {})
    return parseNucleiOutput(content)
  } catch {
    return []
  }
}

function parseNucleiOutput(content: string): RawFinding[] {
  const findings: RawFinding[] = []
  const lines = content.split('\n').filter(l => l.trim())

  for (const line of lines) {
    try {
      const result: NucleiResult = JSON.parse(line)
      const info = result.info || {}
      const severity = mapNucleiSeverity(info.severity || 'info')
      const category = mapNucleiCategory(info.tags || [], result['template-id'] || '')

      findings.push({
        engine: 'nuclei',
        severity,
        category,
        location: result.matched_at || result.host || 'unknown',
        title: (info.name || result['template-id'] || 'Security issue').slice(0, 200),
        rawData: {
          templateId: result['template-id'],
          host: result.host,
          matchedAt: result.matched_at,
          tags: info.tags,
          description: info.description,
        },
      })
    } catch {
      // Skip malformed lines
    }
  }

  return findings
}

function mapNucleiSeverity(severity: string): RawFinding['severity'] {
  switch (severity.toLowerCase()) {
    case 'critical': return 'critical'
    case 'high': return 'high'
    case 'medium': return 'medium'
    case 'low': return 'low'
    default: return 'info'
  }
}

function mapNucleiCategory(tags: string[], templateId: string): RawFinding['category'] {
  const allTags = [...tags, templateId.toLowerCase()].join(' ')
  if (allTags.includes('headers') || allTags.includes('security-headers')) return 'headers'
  if (allTags.includes('ssl') || allTags.includes('tls') || allTags.includes('cert')) return 'tls'
  if (allTags.includes('exposure') || allTags.includes('env') || allTags.includes('git') || allTags.includes('config')) return 'exposure'
  if (allTags.includes('auth') || allTags.includes('login') || allTags.includes('bypass')) return 'auth'
  return 'misconfiguration'
}
