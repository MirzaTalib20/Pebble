import { clipboard, nativeImage } from 'electron'
import { execFile } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { promisify } from 'node:util'
import type { ClipboardItem } from '../shared/types'
import {
  detectCode,
  detectColor,
  detectLink,
  fetchLinkPreview,
  inspectFiles
} from './classifier'
import {
  bumpItemToTop,
  generateVideoThumbnail,
  getAllItems,
  updateItemThumbnail,
  updateLinkMetadata,
  upsertClipboardItem
} from './database'
import { getLicenseStatus, isPremiumActive } from './license'
import {
  detectSecret,
  getForegroundAppInfo,
  hasPasswordManagerFormat,
  isAppExcluded,
  isUrlExcluded
} from './privacy'
import { loadSettings } from './settings'

const execFileAsync = promisify(execFile)

const POLL_INTERVAL_MS = 400

let timer: NodeJS.Timeout | null = null
let polling = false
let lastObservedHash: string | null = null
let ignoredHash: string | null = null
let ignoreUntil = 0
let onItemsChangedCallback: ((items: ClipboardItem[]) => void) | null = null

function sha256(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex')
}

function readSingleFileNameW(): string | null {
  try {
    const buf = clipboard.readBuffer('FileNameW')
    if (!buf || buf.length < 4) return null
    const decoded = buf.toString('utf16le').replace(/\0+$/, '').trim()
    if (!decoded || decoded.length < 2) return null
    return decoded
  } catch {
    return null
  }
}

/**
 * Reads the full list of files from the Windows clipboard when FileNameW is present.
 * Uses FileNameW for zero-overhead detection, and queries .NET FileDropList only when
 * files are actually on the clipboard so multi-file selections are captured in full.
 */
async function readWindowsFileList(): Promise<string[] | null> {
  if (process.platform !== 'win32') return null
  const single = readSingleFileNameW()
  if (!single) return null

  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-STA',
        '-Command',
        'Add-Type -AssemblyName System.Windows.Forms; $f = [System.Windows.Forms.Clipboard]::GetFileDropList(); if ($f -and $f.Count -gt 0) { $f -join "`n" }'
      ],
      { timeout: 1500, windowsHide: true }
    )
    const lines = stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length > 0) return lines
  } catch {
    // Fall back cleanly to the FileNameW path
  }
  return [single]
}

async function writeWindowsFileList(filePaths: string[]): Promise<boolean> {
  const existing = filePaths.filter((p) => fs.existsSync(p))
  if (existing.length === 0) return false

  if (process.platform === 'win32') {
    try {
      const encodedPaths = Buffer.from(JSON.stringify(existing), 'utf-8').toString('base64')
      const script = [
        'Add-Type -AssemblyName System.Windows.Forms;',
        `$json = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encodedPaths}'));`,
        '$paths = $json | ConvertFrom-Json;',
        '$col = New-Object System.Collections.Specialized.StringCollection;',
        'foreach ($p in $paths) { [void]$col.Add([string]$p) };',
        '[System.Windows.Forms.Clipboard]::SetFileDropList($col);'
      ].join(' ')
      await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-STA', '-Command', script],
        { timeout: 2500, windowsHide: true }
      )
      return true
    } catch (err) {
      console.warn('[ClipStack] PowerShell SetFileDropList failed, falling back to FileNameW:', err)
    }
  }

  // Fallback: write single file via FileNameW buffer
  try {
    const buf = Buffer.from(existing[0] + '\0', 'utf16le')
    clipboard.writeBuffer('FileNameW', buf)
    return true
  } catch {
    return false
  }
}

function notifyChange(): void {
  if (onItemsChangedCallback) {
    onItemsChangedCallback(getAllItems())
  }
}

async function pollOnce(): Promise<void> {
  if (polling) return
  polling = true
  try {
    const settings = loadSettings()
    if (settings.paused) return

    const premium = isPremiumActive()

    // 1. Password manager clipboard format check (runs BEFORE reading/saving)
    if (premium && settings.passwordExclusion && hasPasswordManagerFormat()) {
      return
    }

    // 2. Check for copied files (Windows FileNameW / FileDropList)
    const singleFile = readSingleFileNameW()
    if (singleFile) {
      const filePaths = await readWindowsFileList()
      if (filePaths && filePaths.length > 0) {
        const hash = sha256('files:' + filePaths.join('\n'))
        if (hash === lastObservedHash) return
        lastObservedHash = hash

        if (hash === ignoredHash && Date.now() < ignoreUntil) {
          ignoredHash = null
          return
        }

        const { name: sourceApp, path: sourceAppPath } = await getForegroundAppInfo()
        if (premium && isAppExcluded(sourceApp, settings)) return

        const { fileMeta, column: detectedColumn } = inspectFiles(filePaths)
        // Free tier consolidates files & media into a single Files column
        const finalColumn = !premium && detectedColumn === 'media' ? 'files' : detectedColumn
        const firstImage = fileMeta.find((f) => f.kind === 'image')
        const firstVideo = !firstImage ? fileMeta.find((f) => f.kind === 'video') : undefined

        const maxLimit = Math.min(settings.historyLimit, getLicenseStatus().maxHistoryLimit)
        const saved = upsertClipboardItem(
          {
            hash,
            column: finalColumn,
            contentType: 'files',
            text: fileMeta.map((f) => f.name).join(', '),
            filePaths,
            fileMeta,
            thumbnailSourceFile: firstImage?.path ?? null,
            sourceApp,
            sourceAppPath
          },
          maxLimit
        )
        notifyChange()

        // Extract real first-frame video thumbnail asynchronously via ffmpeg-static
        if (firstVideo && !saved.thumbnailPath) {
          generateVideoThumbnail(saved.id, firstVideo.path)
            .then((thumbPath) => {
              if (thumbPath) {
                updateItemThumbnail(saved.id, thumbPath)
                notifyChange()
              }
            })
            .catch(() => {})
        }
        return
      }
    }

    // 3. Check for clipboard image
    const image = clipboard.readImage()
    if (image && !image.isEmpty()) {
      const pngBuffer = image.toPNG()
      if (pngBuffer.length > 0) {
        const hash = sha256(Buffer.concat([Buffer.from('img:'), pngBuffer]))
        if (hash === lastObservedHash) return
        lastObservedHash = hash

        if (hash === ignoredHash && Date.now() < ignoreUntil) {
          ignoredHash = null
          return
        }

        const { name: sourceApp, path: sourceAppPath } = await getForegroundAppInfo()
        if (premium && isAppExcluded(sourceApp, settings)) return

        const maxLimit = Math.min(settings.historyLimit, getLicenseStatus().maxHistoryLimit)
        const finalColumn = premium ? 'media' : 'files'
        upsertClipboardItem(
          {
            hash,
            column: finalColumn,
            contentType: 'image',
            imageBuffer: pngBuffer,
            sourceApp,
            sourceAppPath
          },
          maxLimit
        )
        notifyChange()
        return
      }
    }

    // 4. Check for text / HTML
    const rawText = clipboard.readText()
    const rawHtml = clipboard.readHTML()
    if (!rawText || rawText.trim().length === 0) return

    const contentType = rawHtml && rawHtml.trim().length > 0 ? 'html' : 'text'
    const hash = sha256(`${contentType}:${rawText}`)
    if (hash === lastObservedHash) return
    lastObservedHash = hash

    if (hash === ignoredHash && Date.now() < ignoreUntil) {
      ignoredHash = null
      return
    }

    // Privacy filter: ALWAYS skip API keys / secrets / JWTs / private keys
    const secretHit = detectSecret(rawText)
    if (secretHit) {
      console.info(`[ClipStack] Skipped clipboard item matching secret pattern: ${secretHit}`)
      return
    }

    const { name: sourceApp, path: sourceAppPath } = await getForegroundAppInfo()
    if (premium && isAppExcluded(sourceApp, settings)) return

    const maxLimit = Math.min(settings.historyLimit, getLicenseStatus().maxHistoryLimit)

    // Auto-classify: Color -> Link -> Code -> Text
    const colorMatch = detectColor(rawText)
    if (colorMatch) {
      upsertClipboardItem(
        {
          hash,
          column: 'colors',
          contentType: 'text',
          text: rawText.trim(),
          colorHex: colorMatch.hex,
          colorFormat: colorMatch.format,
          colorOriginal: colorMatch.original,
          sourceApp,
          sourceAppPath
        },
        maxLimit
      )
      notifyChange()
      return
    }

    const linkMatch = detectLink(rawText, settings.linkCleaning)
    if (linkMatch) {
      if (premium && isUrlExcluded(linkMatch.originalUrl, settings)) return

      const saved = upsertClipboardItem(
        {
          hash,
          column: 'links',
          contentType: 'text',
          text: linkMatch.url,
          linkUrl: linkMatch.url,
          linkOriginalUrl: linkMatch.originalUrl,
          sourceApp,
          sourceAppPath
        },
        maxLimit
      )
      notifyChange()

      // Async metadata preview fetch (the only network call in ClipStack)
      fetchLinkPreview(linkMatch.url)
        .then(({ title, favicon }) => {
          if (title || favicon) {
            updateLinkMetadata(saved.id, title, favicon)
            notifyChange()
          }
        })
        .catch(() => {})
      return
    }

    // Code detection (on Free tier or when disabled, code is saved as plain text)
    if (premium && settings.codeDetection) {
      const codeMatch = detectCode(rawText)
      if (codeMatch) {
        upsertClipboardItem(
          {
            hash,
            column: 'code',
            contentType: 'text',
            text: rawText,
            codeLanguage: codeMatch.language,
            sourceApp,
            sourceAppPath
          },
          maxLimit
        )
        notifyChange()
        return
      }
    }

    // Plain text / HTML
    upsertClipboardItem(
      {
        hash,
        column: 'text',
        contentType,
        text: rawText,
        html: contentType === 'html' ? rawHtml : null,
        sourceApp,
        sourceAppPath
      },
      maxLimit
    )
    notifyChange()
  } catch (err) {
    console.error('[ClipStack] Clipboard poll error:', err)
  } finally {
    polling = false
  }
}

export function startClipboardWatcher(onChange: (items: ClipboardItem[]) => void): void {
  onItemsChangedCallback = onChange
  if (timer) return

  // Poll immediately on startup and every 400ms thereafter
  void pollOnce()

  timer = setInterval(() => {
    void pollOnce()
  }, POLL_INTERVAL_MS)
}

export function stopClipboardWatcher(): void {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

/**
 * Writes an existing item back to the system clipboard in its original format
 * (or custom/plain text if requested). Suppresses self-recording in the watcher
 * and bumps the existing item to the top. NEVER simulates paste / keystrokes.
 */
export async function copyItemBackToClipboard(
  item: ClipboardItem,
  options?: { plainText?: boolean; customText?: string }
): Promise<boolean> {
  try {
    ignoreUntil = Date.now() + 2000

    if (options?.customText !== undefined) {
      const hash = sha256(`text:${options.customText}`)
      ignoredHash = hash
      lastObservedHash = hash
      clipboard.writeText(options.customText)
      bumpItemToTop(item.id)
      notifyChange()
      return true
    }

    if (options?.plainText) {
      const plain = item.linkUrl ?? item.text ?? (item.filePaths?.join('\n') ?? '')
      const hash = sha256(`text:${plain}`)
      ignoredHash = hash
      lastObservedHash = hash
      clipboard.writeText(plain)
      bumpItemToTop(item.id)
      notifyChange()
      return true
    }

    if (item.contentType === 'files' && item.filePaths && item.filePaths.length > 0) {
      const hash = sha256('files:' + item.filePaths.join('\n'))
      ignoredHash = hash
      lastObservedHash = hash
      const ok = await writeWindowsFileList(item.filePaths)
      if (!ok) return false
      bumpItemToTop(item.id)
      notifyChange()
      return true
    }

    if (item.contentType === 'image' && item.imagePath && fs.existsSync(item.imagePath)) {
      const pngBuffer = fs.readFileSync(item.imagePath)
      const img = nativeImage.createFromBuffer(pngBuffer)
      if (img.isEmpty()) return false
      const hash = sha256(Buffer.concat([Buffer.from('img:'), img.toPNG()]))
      ignoredHash = hash
      lastObservedHash = hash
      clipboard.writeImage(img)
      bumpItemToTop(item.id)
      notifyChange()
      return true
    }

    if (item.contentType === 'html' && item.html) {
      const text = item.text ?? ''
      const hash = sha256(`html:${text}`)
      ignoredHash = hash
      lastObservedHash = hash
      clipboard.write({ text, html: item.html })
      bumpItemToTop(item.id)
      notifyChange()
      return true
    }

    const text = item.linkUrl ?? item.text ?? ''
    const hash = sha256(`text:${text}`)
    ignoredHash = hash
    lastObservedHash = hash
    clipboard.writeText(text)
    bumpItemToTop(item.id)
    notifyChange()
    return true
  } catch (err) {
    console.error('[ClipStack] Failed to copy item back to clipboard:', err)
    return false
  }
}
