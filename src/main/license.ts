import { app } from 'electron'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  FREE_HISTORY_LIMIT,
  PREMIUM_HISTORY_LIMIT,
  TRIAL_DURATION_DAYS
} from '../shared/constants'
import type { LicenseStatus } from '../shared/types'

interface StoredLicense {
  trialStartedAt: number
  licenseKey: string | null
  licensedTo: string | null
}

// Offline HMAC secret for local license key checksum verification
const OFFLINE_KEY_SALT = 'ClipStack-Offline-License-v1-Salt-2025'
const MS_PER_DAY = 24 * 60 * 60 * 1000

let cachedLicense: StoredLicense | null = null

function getLicensePath(): string {
  return path.join(app.getPath('userData'), 'license.json')
}

function loadStoredLicense(): StoredLicense {
  if (cachedLicense) return cachedLicense
  const filePath = getLicensePath()
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Partial<StoredLicense>
      cachedLicense = {
        trialStartedAt:
          typeof parsed.trialStartedAt === 'number' ? parsed.trialStartedAt : Date.now(),
        licenseKey: typeof parsed.licenseKey === 'string' ? parsed.licenseKey : null,
        licensedTo: typeof parsed.licensedTo === 'string' ? parsed.licensedTo : null
      }
      return cachedLicense
    }
  } catch (err) {
    console.error('[ClipStack] Failed to read license.json:', err)
  }

  cachedLicense = {
    trialStartedAt: Date.now(),
    licenseKey: null,
    licensedTo: null
  }
  saveStoredLicense(cachedLicense)
  return cachedLicense
}

function saveStoredLicense(data: StoredLicense): void {
  cachedLicense = data
  const filePath = getLicensePath()
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
  } catch (err) {
    console.error('[ClipStack] Failed to write license.json:', err)
  }
}

/**
 * Generates a valid offline license key in the format:
 * CLIP-XXXX-XXXX-XXXX-CCCC
 * where CCCC is the first 4 hex chars (uppercase) of HMAC-SHA256(payload, OFFLINE_KEY_SALT).
 */
export function computeKeyChecksum(payload: string): string {
  return crypto
    .createHmac('sha256', OFFLINE_KEY_SALT)
    .update(payload.toUpperCase())
    .digest('hex')
    .slice(0, 4)
    .toUpperCase()
}

export function verifyOfflineLicenseKey(rawKey: string): { valid: boolean; normalized: string } {
  const normalized = rawKey.trim().toUpperCase()
  const match = /^CLIP-([A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(normalized)
  if (!match) {
    return { valid: false, normalized }
  }
  const [, payload, checksum] = match
  const expected = computeKeyChecksum(payload)
  // Constant-time comparison
  const a = Buffer.from(checksum, 'utf-8')
  const b = Buffer.from(expected, 'utf-8')
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b)
  return { valid, normalized }
}

export function getLicenseStatus(): LicenseStatus {
  const stored = loadStoredLicense()

  if (stored.licenseKey) {
    const check = verifyOfflineLicenseKey(stored.licenseKey)
    if (check.valid) {
      return {
        tier: 'premium',
        effectiveTier: 'premium',
        trialStartedAt: stored.trialStartedAt,
        trialDaysRemaining: 0,
        licenseKey: check.normalized,
        licensedTo: stored.licensedTo ?? 'Local License Holder',
        maxHistoryLimit: PREMIUM_HISTORY_LIMIT
      }
    }
  }

  const elapsedMs = Math.max(0, Date.now() - stored.trialStartedAt)
  const remainingMs = TRIAL_DURATION_DAYS * MS_PER_DAY - elapsedMs
  const trialDaysRemaining = Math.max(0, Math.ceil(remainingMs / MS_PER_DAY))

  if (trialDaysRemaining > 0) {
    return {
      tier: 'trial',
      effectiveTier: 'premium',
      trialStartedAt: stored.trialStartedAt,
      trialDaysRemaining,
      licenseKey: null,
      licensedTo: null,
      maxHistoryLimit: PREMIUM_HISTORY_LIMIT
    }
  }

  return {
    tier: 'free',
    effectiveTier: 'free',
    trialStartedAt: stored.trialStartedAt,
    trialDaysRemaining: 0,
    licenseKey: null,
    licensedTo: null,
    maxHistoryLimit: FREE_HISTORY_LIMIT
  }
}

export function isPremiumActive(): boolean {
  return getLicenseStatus().effectiveTier === 'premium'
}

export function activateLicense(
  rawKey: string
): { ok: boolean; error?: string; status: LicenseStatus } {
  const check = verifyOfflineLicenseKey(rawKey)
  if (!check.valid) {
    return {
      ok: false,
      error: 'Invalid license key. Expected format: CLIP-XXXX-XXXX-XXXX-XXXX',
      status: getLicenseStatus()
    }
  }

  const stored = loadStoredLicense()
  saveStoredLicense({
    ...stored,
    licenseKey: check.normalized,
    licensedTo: 'ClipStack Premium (Offline)'
  })

  return {
    ok: true,
    status: getLicenseStatus()
  }
}

export function deactivateLicense(): LicenseStatus {
  const stored = loadStoredLicense()
  saveStoredLicense({
    ...stored,
    licenseKey: null,
    licensedTo: null
  })
  return getLicenseStatus()
}
