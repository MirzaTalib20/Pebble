// Generates crisp PNG and ICO icons for ClipStack (tray, paused tray, and app/NSIS icon)
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
    }
  }
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const raw = Buffer.alloc(height * (1 + width * 4))
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4)
    raw[rowStart] = 0
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

function drawRoundedRect(rgba, size, x0, y0, x1, y1, radius, color) {
  const [r, g, b, a] = color
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(size, Math.ceil(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(size, Math.ceil(x1)); x++) {
      const cx = x + 0.5
      const cy = y + 0.5
      let dx = 0
      let dy = 0
      if (cx < x0 + radius) dx = x0 + radius - cx
      else if (cx > x1 - radius) dx = cx - (x1 - radius)
      if (cy < y0 + radius) dy = y0 + radius - cy
      else if (cy > y1 - radius) dy = cy - (y1 - radius)
      const dist = Math.hypot(dx, dy)
      if (dist <= radius + 0.5) {
        const cov = Math.max(0, Math.min(1, radius + 0.5 - dist))
        const alpha = (a / 255) * cov
        const idx = (y * size + x) * 4
        const dstA = rgba[idx + 3] / 255
        const outA = alpha + dstA * (1 - alpha)
        if (outA > 0) {
          rgba[idx] = Math.round((r * alpha + rgba[idx] * dstA * (1 - alpha)) / outA)
          rgba[idx + 1] = Math.round((g * alpha + rgba[idx + 1] * dstA * (1 - alpha)) / outA)
          rgba[idx + 2] = Math.round((b * alpha + rgba[idx + 2] * dstA * (1 - alpha)) / outA)
          rgba[idx + 3] = Math.round(outA * 255)
        }
      }
    }
  }
}

function renderClipStackIcon(size, paused = false) {
  const rgba = Buffer.alloc(size * size * 4, 0)
  const s = size / 256

  // Background rounded square (deep indigo / slate or muted amber if paused)
  const bg = paused ? [63, 63, 70, 255] : [24, 24, 34, 255]
  const accent = paused ? [245, 158, 11, 255] : [99, 102, 241, 255]
  const accentLight = paused ? [251, 191, 36, 255] : [129, 140, 248, 255]

  drawRoundedRect(rgba, size, 12 * s, 12 * s, 244 * s, 244 * s, 52 * s, bg)
  // Subtle border glow
  drawRoundedRect(rgba, size, 24 * s, 24 * s, 232 * s, 232 * s, 42 * s, [34, 34, 48, 255])

  // Back stacked card
  drawRoundedRect(rgba, size, 66 * s, 52 * s, 190 * s, 100 * s, 16 * s, [79, 70, 229, 180])
  // Middle stacked card
  drawRoundedRect(rgba, size, 52 * s, 82 * s, 204 * s, 148 * s, 18 * s, accent)
  // Front clipboard card
  drawRoundedRect(rgba, size, 42 * s, 114 * s, 214 * s, 206 * s, 20 * s, [248, 250, 252, 255])
  // Lines on front card
  drawRoundedRect(rgba, size, 68 * s, 144 * s, 188 * s, 158 * s, 7 * s, accentLight)
  drawRoundedRect(rgba, size, 68 * s, 172 * s, 150 * s, 186 * s, 7 * s, [148, 163, 184, 255])

  if (paused) {
    // Pause badge in bottom-right
    drawRoundedRect(rgba, size, 156 * s, 156 * s, 236 * s, 236 * s, 40 * s, [245, 158, 11, 255])
    drawRoundedRect(rgba, size, 178 * s, 174 * s, 192 * s, 218 * s, 4 * s, [24, 24, 27, 255])
    drawRoundedRect(rgba, size, 200 * s, 174 * s, 214 * s, 218 * s, 4 * s, [24, 24, 27, 255])
  }

  return encodePNG(size, size, rgba)
}

function buildICO(pngBuffersWithSizes) {
  const count = pngBuffersWithSizes.length
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2) // ICO
  header.writeUInt16LE(count, 4)

  const dirEntries = []
  let offset = 6 + count * 16
  for (const { size, buf } of pngBuffersWithSizes) {
    const entry = Buffer.alloc(16)
    entry[0] = size >= 256 ? 0 : size
    entry[1] = size >= 256 ? 0 : size
    entry[2] = 0
    entry[3] = 0
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(buf.length, 8)
    entry.writeUInt32LE(offset, 12)
    dirEntries.push(entry)
    offset += buf.length
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffersWithSizes.map((x) => x.buf)])
}

const root = process.cwd()
fs.mkdirSync(path.join(root, 'resources'), { recursive: true })
fs.mkdirSync(path.join(root, 'build'), { recursive: true })

const png256 = renderClipStackIcon(256, false)
const png64 = renderClipStackIcon(64, false)
const png32 = renderClipStackIcon(32, false)
const png16 = renderClipStackIcon(16, false)
const pngPaused32 = renderClipStackIcon(32, true)

fs.writeFileSync(path.join(root, 'resources', 'icon.png'), png256)
fs.writeFileSync(path.join(root, 'resources', 'tray-icon.png'), png32)
fs.writeFileSync(path.join(root, 'resources', 'tray-paused.png'), pngPaused32)

const ico = buildICO([
  { size: 16, buf: png16 },
  { size: 32, buf: png32 },
  { size: 64, buf: png64 },
  { size: 256, buf: png256 }
])
fs.writeFileSync(path.join(root, 'build', 'icon.ico'), ico)
console.log('Generated ClipStack icons in resources/ and build/')
