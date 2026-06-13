import { execFile } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs/promises'
import { RawFinding } from './types'

const execFileAsync = promisify(execFile)

const OPENGREP_PATH = process.env.OPENGREP_PATH || 'opengrep'
const TIMEOUT_MS = (parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000) / 4

export async function runOpengrep(scanDir: string): Promise<RawFinding[]> {
  const outputFile = path.join(scanDir, '__opengrep_out.sarif')

  try {
    await execFileAsync(
      OPENGREP_PATH,
      [
        'scan',
        '--config', 'auto',
        '--sarif',
        '--output', outputFile,
        '--no-git-ignore',
        '--timeout', '60',
        '--max-memory', '512',
        scanDir,
      ],
      {
        timeout: TIMEOUT_MS,
        env: { ...process.env, HOME: '/tmp' },
        cwd: '/tmp',
      }
    )
  } catch (err: unknown) {
    // opengrep exits non-zero when findings exist — that's expected
    const error = err as { code?: number; stderr?: string }
    if (error.code !== 1 && error.code !== 0) {
      console.error('[opengrep] unexpected exit:', error.code, error.stderr?.slice(0, 500))
      return []
    }
  }

  try {
    const sarifRaw = await fs.readFile(outputFile, 'utf-8')
    const sarif = JSON.parse(sarifRaw)
    return parseSarifToFindings(sarif, 'opengrep')
  } catch {
    return []
  }
}

function parseSarifToFindings(sarif: Record<string, unknown>, engine: string): RawFinding[] {
  const findings: RawFinding[] = []

  const runs = (sarif?.runs as Array<Record<string, unknown>>) || []
  for (const run of runs) {
    const results = (run?.results as Array<Record<string, unknown>>) || []
    const rules = buildRuleMap(run)

    for (const result of results) {
      const ruleId = (result.ruleId as string) || 'unknown'
      const rule = rules[ruleId] || {}
      const message = ((result.message as Record<string, unknown>)?.text as string) || ruleId
      const locations = (result.locations as Array<Record<string, unknown>>) || []
      const loc = locations[0]
      const physicalLoc = (loc?.physicalLocation as Record<string, unknown>) || {}
      const artLoc = (physicalLoc?.artifactLocation as Record<string, unknown>) || {}
      const region = (physicalLoc?.region as Record<string, unknown>) || {}

      const filePath = (artLoc?.uri as string) || 'unknown'
      const lineStart = (region?.startLine as number) || 1

      const severity = mapSarifSeverity(
        (result.level as string) ||
        ((rule?.defaultConfiguration as Record<string, unknown>)?.level as string) ||
        'warning'
      )

      findings.push({
        engine: engine as RawFinding['engine'],
        severity,
        category: categorizeRule(ruleId),
        location: `${filePath}:${lineStart}`,
        title: message.slice(0, 200),
        rawData: result,
      })
    }
  }

  return findings
}

function buildRuleMap(run: Record<string, unknown>): Record<string, Record<string, unknown>> {
  const map: Record<string, Record<string, unknown>> = {}
  const tool = (run?.tool as Record<string, unknown>) || {}
  const driver = (tool?.driver as Record<string, unknown>) || {}
  const rules = (driver?.rules as Array<Record<string, unknown>>) || []
  for (const rule of rules) {
    const id = rule.id as string
    if (id) map[id] = rule
  }
  return map
}

function mapSarifSeverity(level: string): RawFinding['severity'] {
  switch (level?.toLowerCase()) {
    case 'error': return 'high'
    case 'warning': return 'medium'
    case 'note': return 'low'
    default: return 'medium'
  }
}

function categorizeRule(ruleId: string): RawFinding['category'] {
  const id = ruleId.toLowerCase()
  if (id.includes('sql') || id.includes('injection') || id.includes('xss') || id.includes('command')) return 'injection'
  if (id.includes('auth') || id.includes('authn') || id.includes('authz') || id.includes('permission')) return 'auth'
  if (id.includes('secret') || id.includes('password') || id.includes('token') || id.includes('key') || id.includes('credential')) return 'secrets'
  if (id.includes('tls') || id.includes('ssl') || id.includes('cert')) return 'tls'
  return 'other'
}
