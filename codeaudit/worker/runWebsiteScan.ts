import { createServiceClient } from '@/lib/supabase/server'
import { checkSsrfSafety } from '@/lib/scanners/website/ssrf-guard'
import { runNuclei } from '@/lib/scanners/website/nuclei'
import { translateFindings, generateScanSummary } from '@/lib/claude/translate'

const SCAN_TIMEOUT_MS = parseInt(process.env.SCAN_TIMEOUT_SECONDS || '300') * 1000

export async function runWebsiteScan(
  scanId: string,
  targetUrl: string,
  attested: boolean
): Promise<void> {
  const supabase = createServiceClient()

  // Validate ownership attestation
  if (!attested) {
    await supabase
      .from('scans')
      .update({
        status: 'error',
        error_message: 'You must confirm that you own this website before scanning.',
        completed_at: new Date().toISOString(),
      })
      .eq('id', scanId)
    return
  }

  await supabase
    .from('scans')
    .update({ status: 'scanning' })
    .eq('id', scanId)

  try {
    // Step 1: SSRF check — resolve DNS and block private/reserved IPs
    const ssrfCheck = await checkSsrfSafety(targetUrl)
    if (!ssrfCheck.safe) {
      throw new Error(`Cannot scan this URL: ${ssrfCheck.reason}`)
    }

    // Step 2: Run Nuclei (light/passive scan — MVP tags only)
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Scan timeout exceeded')), SCAN_TIMEOUT_MS)
    )

    const findings = await Promise.race([
      runNuclei(targetUrl),
      timeout,
    ])

    // Step 3: Translate with Claude
    const translated = await translateFindings(findings, 'website', targetUrl)
    const summary = await generateScanSummary(translated, 'website', targetUrl)

    // Step 4: Store findings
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

    // Step 5: Update scan status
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
    const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
    console.error(`[runWebsiteScan] scan ${scanId} failed:`, errorMessage)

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
