import AdmZip from 'adm-zip'
import fs from 'fs/promises'
import path from 'path'
import simpleGit from 'simple-git'

const MAX_UPLOAD_SIZE_MB = parseInt(process.env.MAX_UPLOAD_SIZE_MB || '50')
const MAX_FILE_COUNT = parseInt(process.env.MAX_FILE_COUNT || '5000')

// File extensions to skip (binary/media files — not useful for SAST)
const SKIP_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.ico', '.svg',
  '.mp4', '.mp3', '.wav', '.avi', '.mov',
  '.zip', '.tar', '.gz', '.rar', '.7z',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx',
  '.exe', '.dll', '.so', '.dylib', '.bin',
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.min.js', '.min.css',
])

export class ExtractionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ExtractionError'
  }
}

export async function extractZip(
  zipBuffer: Buffer,
  scanId: string
): Promise<string> {
  const scanDir = path.join('/tmp', `scan-${scanId}`)

  // Check buffer size
  if (zipBuffer.length > MAX_UPLOAD_SIZE_MB * 1024 * 1024) {
    throw new ExtractionError(
      `File too large. Maximum size is ${MAX_UPLOAD_SIZE_MB}MB.`
    )
  }

  await fs.mkdir(scanDir, { recursive: true })

  try {
    const zip = new AdmZip(zipBuffer)
    const entries = zip.getEntries()

    if (entries.length > MAX_FILE_COUNT) {
      throw new ExtractionError(
        `Too many files (${entries.length}). Maximum is ${MAX_FILE_COUNT} files.`
      )
    }

    let extractedCount = 0

    for (const entry of entries) {
      if (entry.isDirectory) continue

      const ext = path.extname(entry.name).toLowerCase()
      if (SKIP_EXTENSIONS.has(ext)) continue

      // Prevent path traversal
      const entryPath = entry.entryName.replace(/\.\.\//g, '').replace(/\.\.\\/g, '')
      const fullPath = path.join(scanDir, entryPath)

      // Ensure file stays within scan directory
      if (!fullPath.startsWith(scanDir)) continue

      // Skip files larger than 1MB individually
      if (entry.header.size > 1024 * 1024) continue

      await fs.mkdir(path.dirname(fullPath), { recursive: true })
      await fs.writeFile(fullPath, entry.getData())
      extractedCount++
    }

    if (extractedCount === 0) {
      throw new ExtractionError('No scannable files found in the uploaded archive.')
    }

    return scanDir
  } catch (err) {
    await cleanup(scanDir).catch(() => {})
    if (err instanceof ExtractionError) throw err
    throw new ExtractionError('Failed to extract archive. Please ensure it is a valid ZIP file.')
  }
}

export async function cloneGitRepo(
  repoUrl: string,
  scanId: string
): Promise<string> {
  const scanDir = path.join('/tmp', `scan-${scanId}`)

  // Validate URL is HTTPS (not file:// or git://)
  let parsed: URL
  try {
    parsed = new URL(repoUrl)
  } catch {
    throw new ExtractionError('Invalid repository URL.')
  }

  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw new ExtractionError('Only HTTPS Git repository URLs are supported.')
  }

  // Only allow known public Git hosts
  const allowedHosts = ['github.com', 'gitlab.com', 'bitbucket.org', 'codeberg.org']
  if (!allowedHosts.some(h => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`))) {
    throw new ExtractionError(
      `Only public repositories from GitHub, GitLab, Bitbucket, or Codeberg are supported.`
    )
  }

  await fs.mkdir(scanDir, { recursive: true })

  try {
    const git = simpleGit({
      timeout: { block: 30000 },
    })

    // Shallow clone — no hooks, no build
    await git.clone(repoUrl, scanDir, [
      '--depth', '1',
      '--no-tags',
      '--single-branch',
      '--config', 'core.hooksPath=/dev/null',
      '--config', 'transfer.fsckObjects=false',
    ])

    return scanDir
  } catch {
    await cleanup(scanDir).catch(() => {})
    throw new ExtractionError(
      'Failed to clone repository. Please ensure the URL is correct and the repository is public.'
    )
  }
}

export async function cleanup(scanDir: string): Promise<void> {
  if (!scanDir.startsWith('/tmp/scan-')) {
    console.error(`[cleanup] refusing to delete non-scan directory: ${scanDir}`)
    return
  }

  try {
    await fs.rm(scanDir, { recursive: true, force: true })
  } catch (err) {
    console.error(`[cleanup] failed to delete ${scanDir}:`, err)
    // Even if cleanup fails, log it — never let it crash the scan
  }
}
