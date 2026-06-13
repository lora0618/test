import { execFile } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs/promises'
import { RawFinding } from './types'

const execFileAsync = promisify(execFile)
const GITLEAKS_PATH = process.env.GITLEAKS_PATH || 'gitleaks'
const TIMEOUT_MS = (parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000) / 4

export async function runGitleaks(scanDir: string): Promise<RawFinding[]> {
  const outputFile = path.join('/tmp', `gitleaks-${Date.now()}.sarif`)

  try {
    await execFileAsync(
      GITLEAKS_PATH,
      [
        'detect',
        '--source', scanDir,
        '--no-git',
        '--report-format', 'sarif',
        '--report-path', outputFile,
        '--redact',
        '--exit-code', '0',
      ],
      {
        timeout: TIMEOUT_MS,
        env: { ...process.env, HOME: '/tmp' },
      }
    )
  } catch (err: unknown) {
    const error = err as { code?: number; stderr?: string }
    if (error.code !== 0) {
      console.error('[gitleaks] error:', error.stderr?.slice(0, 200))
      return []
    }
  }

  try {
    const sarifRaw = await fs.readFile(outputFile, 'utf-8')
    const sarif = JSON.parse(sarifRaw)
    await fs.unlink(outputFile).catch(() => {})
    return parseGitleaksSarif(sarif)
  } catch {
    return []
  }
}

function parseGitleaksSarif(sarif: Record<string, unknown>): RawFinding[] {
  const findings: RawFinding[] = []
  const runs = (sarif?.runs as Array<Record<string, unknown>>) || []

  for (const run of runs) {
    const results = (run?.results as Array<Record<string, unknown>>) || []

    for (const result of results) {
      const message = ((result.message as Record<string, unknown>)?.text as string) || 'Secret detected'
      const locations = (result.locations as Array<Record<string, unknown>>) || []
      const loc = locations[0]
      const physicalLoc = (loc?.physicalLocation as Record<string, unknown>) || {}
      const artLoc = (physicalLoc?.artifactLocation as Record<string, unknown>) || {}
      const region = (physicalLoc?.region as Record<string, unknown>) || {}

      const filePath = (artLoc?.uri as string) || 'unknown'
      const lineStart = (region?.startLine as number) || 1

      // Redact any potential secret value from the title
      const safeTitle = message.replace(/(['"`])[^'"` ]{8,}(['"`])/g, '$1[REDACTED]$2')

      findings.push({
        engine: 'gitleaks',
        severity: 'critical',
        category: 'secrets',
        location: `${filePath}:${lineStart}`,
        title: safeTitle.slice(0, 200),
        rawData: { ruleId: result.ruleId, location: `${filePath}:${lineStart}` },
      })
    }
  }

  return findings
}
