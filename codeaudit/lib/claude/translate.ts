import Anthropic from '@anthropic-ai/sdk'
import { RawFinding } from '../scanners/code/types'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

export interface TranslatedFinding {
  engine: RawFinding['engine']
  severity: RawFinding['severity']
  category: RawFinding['category']
  location: string
  title: string
  titlePlain: string
  explanation: string
  fixForAi: string
  rawData?: unknown
}

export interface ScanSummary {
  score: number
  summaryText: string
}

const SYSTEM_PROMPT = `You are a security expert who explains technical security findings to non-technical founders and developers. 
Your audience cannot read code and doesn't use technical jargon.

Rules:
- Use simple, clear language (8th grade reading level)
- Always explain WHY a finding is dangerous in plain terms
- Always provide a concrete, paste-ready fix instruction for AI coding tools (Claude, Cursor, etc.)
- Never use terms like "SSRF", "RCE", "CVE" without explaining them in parentheses
- Be specific about the risk (e.g., "attackers can steal your database passwords")
- Fix instructions should be complete sentences the user can paste into their AI tool

Response format (JSON only, no markdown):
{
  "titlePlain": "Short title in plain language (max 80 chars)",
  "explanation": "2-3 sentences explaining what this is and why it's dangerous",
  "fixForAi": "Complete instruction to paste into AI tool to fix this"
}`

export async function translateFindings(
  findings: RawFinding[],
  scanMode: 'code' | 'website',
  target: string
): Promise<TranslatedFinding[]> {
  if (findings.length === 0) return []

  // Deduplicate similar findings to reduce API calls
  const deduped = deduplicateFindings(findings)

  // Process in batches to manage costs
  const BATCH_SIZE = 10
  const translated: TranslatedFinding[] = []

  for (let i = 0; i < deduped.length; i += BATCH_SIZE) {
    const batch = deduped.slice(i, i + BATCH_SIZE)
    const batchResults = await translateBatch(batch, scanMode, target)
    translated.push(...batchResults)
  }

  return translated
}

async function translateBatch(
  findings: RawFinding[],
  scanMode: 'code' | 'website',
  target: string
): Promise<TranslatedFinding[]> {
  const modeContext = scanMode === 'code'
    ? `We scanned source code from: ${target}`
    : `We scanned the website: ${target}`

  const findingsText = findings.map((f, i) => `
Finding ${i + 1}:
- Engine: ${f.engine}
- Severity: ${f.severity}
- Category: ${f.category}
- Location: ${f.location}
- Title: ${f.title}
`).join('\n')

  const userMessage = `${modeContext}

Please translate these security findings into plain language for a non-technical founder:

${findingsText}

Return a JSON array with one object per finding, in the same order.
Each object: { "titlePlain": "...", "explanation": "...", "fixForAi": "..." }`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    })

    const content = response.content[0]
    if (content.type !== 'text') throw new Error('Unexpected response type')

    const jsonText = content.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const translations = JSON.parse(jsonText)

    return findings.map((finding, i) => ({
      engine: finding.engine,
      severity: finding.severity,
      category: finding.category,
      location: finding.location,
      title: finding.title,
      titlePlain: translations[i]?.titlePlain || finding.title,
      explanation: translations[i]?.explanation || 'Security issue detected.',
      fixForAi: translations[i]?.fixForAi || 'Review and fix this security issue.',
      rawData: finding.rawData,
    }))
  } catch (err) {
    console.error('[claude] translation error:', err)
    // Fallback: return findings with basic translations
    return findings.map(f => ({
      engine: f.engine,
      severity: f.severity,
      category: f.category,
      location: f.location,
      title: f.title,
      titlePlain: f.title,
      explanation: `A ${f.severity} severity security issue was detected by ${f.engine}.`,
      fixForAi: `Fix the ${f.severity} security issue at ${f.location}.`,
      rawData: f.rawData,
    }))
  }
}

export async function generateScanSummary(
  findings: TranslatedFinding[],
  scanMode: 'code' | 'website',
  target: string
): Promise<ScanSummary> {
  const criticalCount = findings.filter(f => f.severity === 'critical').length
  const highCount = findings.filter(f => f.severity === 'high').length
  const mediumCount = findings.filter(f => f.severity === 'medium').length
  const lowCount = findings.filter(f => f.severity === 'low').length

  // Calculate score: 100 = perfect, decreases with findings
  let score = 100
  score -= criticalCount * 25
  score -= highCount * 10
  score -= mediumCount * 5
  score -= lowCount * 2
  score = Math.max(0, score)

  if (findings.length === 0) {
    return {
      score: 100,
      summaryText: `Great news! No security issues were found when scanning ${target}. Your ${scanMode === 'code' ? 'code' : 'website'} looks clean.`,
    }
  }

  const prompt = `Summarize this security scan in 2-3 sentences for a non-technical founder.
Target: ${target} (${scanMode} scan)
Critical: ${criticalCount}, High: ${highCount}, Medium: ${mediumCount}, Low: ${lowCount}
Top issues: ${findings.slice(0, 3).map(f => f.titlePlain).join('; ')}

Be direct about the overall risk level. Don't use technical jargon.`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : ''
    return { score, summaryText: text }
  } catch {
    const urgency = criticalCount > 0 ? 'urgent action required' : highCount > 0 ? 'attention needed' : 'minor issues found'
    return {
      score,
      summaryText: `Scan complete: ${findings.length} issue(s) found (${criticalCount} critical, ${highCount} high, ${mediumCount} medium, ${lowCount} low). ${urgency}.`,
    }
  }
}

function deduplicateFindings(findings: RawFinding[]): RawFinding[] {
  const seen = new Set<string>()
  return findings.filter(f => {
    const key = `${f.engine}:${f.category}:${f.title.slice(0, 50)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
