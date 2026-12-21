import { clipboard } from 'electron'
import type { AppSettings } from '../shared/types'

// Password manager / sensitive clipboard format markers on Windows
// Note: CanIncludeInClipboardHistory is a 4-byte DWORD where 0 = exclude, 1 = allow.
const UNCONDITIONAL_EXCLUDE_FORMATS = [
  'excludeclipboardcontentfrommonitorprocessing',
  'clipboard viewer ignore'
]

// Secret & API key patterns — ALWAYS blocked before saving
const SECRET_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  // AWS Access Key IDs
  { name: 'AWS Access Key', regex: /\b(?:AKIA|ASIA|AIDA|AROA|ANPA|ANVA)[0-9A-Z]{16}\b/ },
  // AWS Secret Access Key in env/config form
  {
    name: 'AWS Secret Key',
    regex: /aws[_-]?secret[_-]?access[_-]?key\s*[:=]\s*['"]?[A-Za-z0-9/+=]{40}['"]?/i
  },
  // OpenAI API Keys (legacy & project/service account keys)
  { name: 'OpenAI API Key', regex: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}\b/ },
  // Anthropic API Keys
  { name: 'Anthropic API Key', regex: /\bsk-ant-(?:api\d{2}-)?[A-Za-z0-9_-]{20,}\b/ },
  // GitHub Tokens
  { name: 'GitHub Token', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/ },
  { name: 'GitHub PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
  // Stripe Keys & Webhook Secrets
  { name: 'Stripe Key', regex: /\b(?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{24,}\b/ },
  { name: 'Stripe Webhook Secret', regex: /\bwhsec_[0-9a-zA-Z]{24,}\b/ },
  // Google API Keys
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  // Slack Tokens & Webhooks
  { name: 'Slack Token', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  {
    name: 'Slack Webhook',
    regex: /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/
  },
  // JWTs (header.payload.signature starting with eyJ)
  {
    name: 'JWT',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/
  },
  // Private Keys (PEM / OpenSSH / PGP)
  {
    name: 'Private Key',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----/
  },
  // SendGrid / Twilio / npm / HuggingFace / PyPI / DigitalOcean
  { name: 'SendGrid Key', regex: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/ },
  { name: 'npm Token', regex: /\bnpm_[A-Za-z0-9]{36}\b/ },
  { name: 'HuggingFace Token', regex: /\bhf_[A-Za-z0-9]{30,}\b/ },
  { name: 'PyPI Token', regex: /\bpypi-AgEIcHlwaS5vcmc[A-Za-z0-9_-]{50,}\b/ },
  { name: 'DigitalOcean Token', regex: /\bdop_v1_[a-f0-9]{64}\b/ },
  // Generic database URLs with embedded passwords
  {
    name: 'Database Credential URL',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s]+:[^@\s]{6,}@[^\s]+/i
  }
]

/**
 * Returns the matched secret type name if the text looks like an API key, token, or private key.
 * Always runs regardless of tier.
 */
export function detectSecret(text: string): string | null {
  if (!text || text.length < 16) return null
  // Skip huge blobs to keep polling snappy, only scan first 16 KB
  const sample = text.length > 16384 ? text.slice(0, 16384) : text
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.regex.test(sample)) {
      return pattern.name
    }
  }
  return null
}

/**
 * Checks if the current clipboard carries password-manager exclusion markers.
 * On Windows, `CanIncludeInClipboardHistory` is a 4-byte DWORD where 0 = exclude and 1 = allow.
 */
export function hasPasswordManagerFormat(): boolean {
  try {
    const rawFormats = clipboard.availableFormats()
    for (const rawFmt of rawFormats) {
      const fmt = rawFmt.toLowerCase()
      for (const marker of UNCONDITIONAL_EXCLUDE_FORMATS) {
        if (fmt.includes(marker)) {
          return true
        }
      }
      if (fmt.includes('canincludeinclipboardhistory')) {
        try {
          const buf = clipboard.readBuffer(rawFmt)
          // Only exclude when the DWORD is explicitly 0 (false); 1 means allowed!
          if (buf && buf.length >= 4 && buf.readUInt32LE(0) === 0) {
            return true
          }
        } catch {
          // If unreadable, don't falsely block normal copies
        }
      }
    }
  } catch {
    // Ignore platform read errors
  }
  return false
}

let getWindowsModule: { activeWindow: () => Promise<{ owner?: { name?: string; path?: string }; title?: string } | undefined> } | null | undefined

async function loadGetWindows() {
  if (getWindowsModule !== undefined) return getWindowsModule
  try {
    const mod = await import('get-windows')
    getWindowsModule = mod
    return mod
  } catch (err) {
    console.warn('[ClipStack] get-windows unavailable, source app detection disabled:', err)
    getWindowsModule = null
    return null
  }
}

export async function getForegroundAppInfo(): Promise<{ name: string | null; path: string | null }> {
  try {
    const mod = await loadGetWindows()
    if (!mod?.activeWindow) return { name: null, path: null }
    const info = await Promise.race([
      mod.activeWindow(),
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 700))
    ])
    const name = info?.owner?.name ? info.owner.name.replace(/\.exe$/i, '') : null
    const exePath = info?.owner?.path ?? null
    return { name, path: exePath }
  } catch {
    return { name: null, path: null }
  }
}

export async function getForegroundAppName(): Promise<string | null> {
  const info = await getForegroundAppInfo()
  return info.name
}

export function isAppExcluded(appName: string | null, settings: AppSettings): boolean {
  if (!appName || settings.excludedApps.length === 0) return false
  const lower = appName.toLowerCase()
  return settings.excludedApps.some((excluded) => {
    const target = excluded.trim().toLowerCase().replace(/\.exe$/i, '')
    return target.length > 0 && (lower === target || lower.includes(target))
  })
}

export function isUrlExcluded(url: string | null, settings: AppSettings): boolean {
  if (!url || settings.excludedUrls.length === 0) return false
  const lowerUrl = url.toLowerCase()
  let hostname = ''
  try {
    hostname = new URL(url).hostname.toLowerCase()
  } catch {
    // Fallback to raw substring match
  }

  return settings.excludedUrls.some((rule) => {
    const pattern = rule.trim().toLowerCase()
    if (!pattern) return false
    if (pattern.includes('*')) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
      return new RegExp(`^${escaped}$`, 'i').test(lowerUrl) || new RegExp(escaped, 'i').test(hostname)
    }
    return lowerUrl.includes(pattern) || (hostname !== '' && hostname.includes(pattern))
  })
}
