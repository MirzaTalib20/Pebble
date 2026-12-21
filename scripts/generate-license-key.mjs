// Generates a valid offline ClipStack Premium license key for local testing
import crypto from 'node:crypto'

const OFFLINE_KEY_SALT = 'ClipStack-Offline-License-v1-Salt-2025'

function randBlock() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  const bytes = crypto.randomBytes(4)
  for (let i = 0; i < 4; i++) {
    out += chars[bytes[i] % chars.length]
  }
  return out
}

const payload = `${randBlock()}-${randBlock()}-${randBlock()}`
const checksum = crypto
  .createHmac('sha256', OFFLINE_KEY_SALT)
  .update(payload)
  .digest('hex')
  .slice(0, 4)
  .toUpperCase()

console.log(`CLIP-${payload}-${checksum}`)
