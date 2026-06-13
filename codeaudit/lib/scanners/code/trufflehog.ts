import { execFile } from 'child_process'
import { promisify } from 'util'
import { RawFinding } from './types'

const execFileAsync = promisify(execFile)
const TRUFFLEHOG_PATH = process.env.TRUFFLEHOG_PATH || 'trufflehog'
const TIMEOUT_MS = (parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000) / 4

interface TruffleHogResult {
  SourceMetadata?: {
    Data?: {
      Filesystem?: {
        file?: string
        line?: number
      }
    }
  }
  DetectorName?: string
  Verified?: boolean
  Raw?: string
  RawV2?: string
  ExtraData?: Record<string, unknown>
}

export async function runTruffleHog(scanDir: string): Promise<RawFinding[]> {
  let stdout = ''

  try {
    const result = await execFileAsync(
      TRUFFLEHOG_PATH,
      [
        'filesystem',
        scanDir,
        '--only-verified',
        '--json',
        '--no-update',
      ],
      {
        timeout: TIMEOUT_MS,
        env: { ...process.env, HOME: '/tmp' },
        maxBuffer: 10 * 1024 * 1024,
      }
    )
    stdout = result.stdout
  } catch (err: unknown) {
    const error = err as { stdout?: string; code?: number; stderr?: string }
    // TruffleHog exits non-zero when it finds things
    stdout = error.stdout || ''
    if (!stdout && error.code !== 183) {
      console.error('[trufflehog] error:', error.stderr?.slice(0, 200))
      return []
    }
  }

  return parseTruffleHogOutput(stdout)
}

function parseTruffleHogOutput(output: string): RawFinding[] {
  const findings: RawFinding[] = []
  const lines = output.split('\n').filter(l => l.trim())

  for (const line of lines) {
    try {
      const result: TruffleHogResult = JSON.parse(line)
      const fileData = result.SourceMetadata?.Data?.Filesystem
      const file = fileData?.file || 'unknown'
      const lineNum = fileData?.line || 0
      const detectorName = result.DetectorName || 'Secret'
      const verified = result.Verified ? ' (verified live)' : ''

      findings.push({
        engine: 'trufflehog',
        severity: result.Verified ? 'critical' : 'high',
        category: 'secrets',
        location: `${file}:${lineNum}`,
        title: `${detectorName} secret detected${verified}`.slice(0, 200),
        rawData: {
          detector: result.DetectorName,
          verified: result.Verified,
          file,
          line: lineNum,
        },
      })
    } catch {
      // Skip malformed lines
    }
  }

  return findings
}
