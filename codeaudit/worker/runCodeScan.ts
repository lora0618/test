import { createServiceClient } from '@/lib/supabase/server'
import { runOpengrep } from '@/lib/scanners/code/opengrep'
import { runGitleaks } from '@/lib/scanners/code/gitleaks'
import { runTruffleHog } from '@/lib/scanners/code/trufflehog'
import { runOsvScanner } from '@/lib/scanners/code/osv'
import { translateFindings, generateScanSummary } from '@/lib/claude/translate'
import { extractZip, cloneGitRepo, cleanup } from './extract'
import { RawFinding } from '@/lib/scanners/code/types'

const SCAN_TIMEOUT_MS = parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000

export async function runCodeScan(
  scanId: string,
  sourceType: 'zip' | 'git_url',
  target: string,
  zipBuffer?: Buffer
): Promise<void> {
  const supabase = createServiceClient()
  let scanDir: string | null = null

  // Update scan status to scanning
  await supabase
    .from('scans')
    .update({ status: 'scanning' })
    .eq('id', scanId)

  try {
    // Step 1: Extract/clone code into ephemeral temp directory
    if (sourceType === 'zip' && zipBuffer) {
      scanDir = await extractZip(zipBuffer, scanId)
    } else if (sourceType === 'git_url') {
      scanDir = await cloneGitRepo(target, scanId)
    } else {
      throw new Error('Invalid source type or missing data')
    }

    // Step 2: Run all static analysis engines in parallel
    // CRITICAL: These tools ONLY READ files — they never execute them
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Scan timeout exceeded')), SCAN_TIMEOUT_MS)
    )

    const scanPromise = Promise.allSettled([
      runOpengrep(scanDir),
      runGitleaks(scanDir),
      runTruffleHog(scanDir),
      runOsvScanner(scanDir),
    ])

    const results = await Promise.race([scanPromise, timeout]) as PromiseSettledResult<RawFinding[]>[]

    // Step 3: CRITICAL — Delete the code BEFORE storing anything
    // Code is ephemeral — we only keep findings, never source code
    await cleanup(scanDir)
    scanDir = null

    // Step 4: Collect all findings
    const allFindings: RawFinding[] = []
    for (const result of results) {
      if (result.status === 'fulfilled') {
        allFindings.push(...result.value)
      } else {
        console.error('[runCodeScan] engine error:', result.reason)
      }
    }

    // Step 5: Translate with Claude
    const translated = await translateFindings(allFindings, 'code', target)
    const summary = await generateScanSummary(translated, 'code', target)

    // Step 6: Store findings in database (NOT the code)
    if (translated.length > 0) {
      const findingsToInsert = translated.map(f => ({
        scan_id: scanId,
        engine: f.engine,
        severity: f.severity,
        category: f.category,
        location: f.location,
        title: f.title,
        title_plain: f.titlePlain,
        explanation: f.explanation,
        fix_for_ai: f.fixForAi,
        raw_data: f.rawData ? JSON.parse(JSON.stringify(f.rawData)) : null,
      }))

      await supabase.from('findings').insert(findingsToInsert)
    }

    // Step 7: Update scan status
    await supabase
      .from('scans')
      .update({
        status: 'done',
        summary_score: summary.score,
        summary_text: summary.summaryText,
        completed_at: new Date().toISOString(),
      })
      .eq('id', scanId)

  } catch (err) {
    // Ensure cleanup happens even on error
    if (scanDir) {
      await cleanup(scanDir).catch(() => {})
    }

    const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
    console.error(`[runCodeScan] scan ${scanId} failed:`, errorMessage)

    await supabase
      .from('scans')
      .update({
        status: 'error',
        error_message: errorMessage,
        completed_at: new Date().toISOString(),
      })
      .eq('id', scanId)
  }
}
