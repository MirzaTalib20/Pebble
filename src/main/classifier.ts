import fs from 'node:fs'
import path from 'node:path'
import hljs from 'highlight.js'
import {
  converter,
  formatCss,
  formatHex,
  formatHex8,
  formatHsl,
  formatRgb,
  parse
} from 'culori'
import {
  AUDIO_EXTENSIONS,
  IMAGE_EXTENSIONS,
  TRACKING_PARAMS,
  VIDEO_EXTENSIONS
} from '../shared/constants'
import type { ColorFormatOption, FileEntryMeta, ItemColumn } from '../shared/types'

// 60+ curated languages for reliable highlight.js auto-detection
const CODE_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'csharp',
  'cpp',
  'c',
  'go',
  'rust',
  'ruby',
  'php',
  'swift',
  'kotlin',
  'scala',
  'dart',
  'sql',
  'html',
  'xml',
  'css',
  'scss',
  'less',
  'json',
  'yaml',
  'toml',
  'bash',
  'shell',
  'powershell',
  'dockerfile',
  'makefile',
  'markdown',
  'graphql',
  'lua',
  'perl',
  'r',
  'elixir',
  'erlang',
  'haskell',
  'clojure',
  'ocaml',
  'fsharp',
  'zig',
  'nim',
  'julia',
  'groovy',
  'objectivec',
  'matlab',
  'fortran',
  'cobol',
  'vhdl',
  'verilog',
  'nginx',
  'apache',
  'ini',
  'diff',
  'protobuf',
  'prisma',
  'solidity',
  'wasm',
  'cmake',
  'nix'
].filter((lang) => hljs.getLanguage(lang) !== undefined)

const toRgb = converter('rgb')
const toHsl = converter('hsl')
const toHwb = converter('hwb')
const toOklch = converter('oklch')
const toOklab = converter('oklab')
const toLab = converter('lab')
const toLch = converter('lch')
const toXyz65 = converter('xyz65')
const toXyz50 = converter('xyz50')
const toP3 = converter('p3')
const toA98 = converter('a98')
const toProphoto = converter('prophoto')
const toRec2020 = converter('rec2020')
const toLrgb = converter('lrgb')
const toHsv = converter('hsv')

// Strict CMYK parser for cmyk(c%, m%, y%, k%) or device-cmyk(...)
function parseCmykString(input: string): { mode: 'rgb'; r: number; g: number; b: number; alpha?: number } | null {
  const m = /^(?:device-)?cmyk\(\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?(?:\s*[/,]\s*([\d.]+)%?)?\s*\)$/i.exec(
    input.trim()
  )
  if (!m) return null
  const norm = (val: string) => {
    const n = parseFloat(val)
    return n > 1 ? Math.min(1, n / 100) : Math.max(0, n)
  }
  const c = norm(m[1])
  const mg = norm(m[2])
  const y = norm(m[3])
  const k = norm(m[4])
  const r = (1 - c) * (1 - k)
  const g = (1 - mg) * (1 - k)
  const b = (1 - y) * (1 - k)
  const alpha = m[5] !== undefined ? norm(m[5]) : undefined
  return { mode: 'rgb', r, g, b, alpha }
}

function detectColorFormatName(raw: string): string {
  const s = raw.trim().toLowerCase()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) return 'HEX'
  if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/.test(s)) return 'HEX8'
  if (s.startsWith('rgba(')) return 'RGBA'
  if (s.startsWith('rgb(')) return 'RGB'
  if (s.startsWith('hsla(')) return 'HSLA'
  if (s.startsWith('hsl(')) return 'HSL'
  if (s.startsWith('hwb(')) return 'HWB'
  if (s.startsWith('oklch(')) return 'OKLCH'
  if (s.startsWith('oklab(')) return 'OKLAB'
  if (s.startsWith('lab(')) return 'LAB'
  if (s.startsWith('lch(')) return 'LCH'
  if (s.startsWith('cmyk(') || s.startsWith('device-cmyk(')) return 'CMYK'
  if (s.startsWith('color(display-p3')) return 'Display P3'
  if (s.startsWith('color(a98-rgb')) return 'A98 RGB'
  if (s.startsWith('color(prophoto-rgb')) return 'ProPhoto RGB'
  if (s.startsWith('color(rec2020')) return 'Rec2020'
  if (s.startsWith('color(xyz-d50')) return 'XYZ-D50'
  if (s.startsWith('color(xyz')) return 'XYZ-D65'
  if (s.startsWith('color(srgb-linear')) return 'Linear sRGB'
  if (s.startsWith('color(')) return 'CSS Color'
  return 'CSS Named'
}

export function detectColor(raw: string): {
  hex: string
  format: string
  original: string
} | null {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 80 || trimmed.includes('\n')) return null

  // Avoid matching plain words that aren't strict CSS color tokens unless valid
  // culori's parse() accepts CSS named colors, hex, rgb/rgba, hsl/hsla, hwb, oklch, oklab, lab, lch, color(...)
  let parsed = parse(trimmed)
  if (!parsed) {
    parsed = parseCmykString(trimmed) ?? undefined
  }
  if (!parsed) return null

  const hex = formatHex(parsed)
  if (!hex) return null

  return {
    hex: hex.toUpperCase(),
    format: detectColorFormatName(trimmed),
    original: trimmed
  }
}

function round(n: number | undefined, decimals = 2): number {
  if (n === undefined || Number.isNaN(n)) return 0
  const p = Math.pow(10, decimals)
  return Math.round(n * p) / p
}

export function convertColorToFormats(input: string, isPremium: boolean): ColorFormatOption[] {
  let parsed = parse(input.trim())
  if (!parsed) {
    parsed = parseCmykString(input.trim()) ?? undefined
  }
  if (!parsed) return []

  const rgb = toRgb(parsed)
  const hex = (formatHex(parsed) ?? '#000000').toUpperCase()
  const hex8 = (formatHex8(parsed) ?? '#000000FF').toUpperCase()
  const r255 = Math.round(Math.max(0, Math.min(1, rgb?.r ?? 0)) * 255)
  const g255 = Math.round(Math.max(0, Math.min(1, rgb?.g ?? 0)) * 255)
  const b255 = Math.round(Math.max(0, Math.min(1, rgb?.b ?? 0)) * 255)
  const alpha = round(rgb?.alpha ?? 1, 3)

  const basic: ColorFormatOption[] = [
    { id: 'hex', label: 'HEX', value: hex },
    { id: 'hex-lower', label: 'HEX (lower)', value: hex.toLowerCase() },
    { id: 'rgb', label: 'RGB', value: formatRgb(parsed) ?? `rgb(${r255}, ${g255}, ${b255})` },
    { id: 'rgba', label: 'RGBA', value: `rgba(${r255}, ${g255}, ${b255}, ${alpha})` }
  ]

  if (!isPremium) {
    return basic
  }

  const hsl = toHsl(parsed)
  const hwb = toHwb(parsed)
  const oklch = toOklch(parsed)
  const oklab = toOklab(parsed)
  const lab = toLab(parsed)
  const lch = toLch(parsed)
  const hsv = toHsv(parsed)
  const xyz65 = toXyz65(parsed)
  const xyz50 = toXyz50(parsed)
  const p3 = toP3(parsed)
  const a98 = toA98(parsed)
  const prophoto = toProphoto(parsed)
  const rec2020 = toRec2020(parsed)
  const lrgb = toLrgb(parsed)

  // Compute CMYK from sRGB
  const rn = r255 / 255
  const gn = g255 / 255
  const bn = b255 / 255
  const k = 1 - Math.max(rn, gn, bn)
  const c = k === 1 ? 0 : (1 - rn - k) / (1 - k)
  const m = k === 1 ? 0 : (1 - gn - k) / (1 - k)
  const y = k === 1 ? 0 : (1 - bn - k) / (1 - k)

  const hexInt = ((r255 << 16) | (g255 << 8) | b255).toString(16).padStart(6, '0').toUpperCase()

  const advanced: ColorFormatOption[] = [
    { id: 'hex8', label: 'HEX8 (Alpha)', value: hex8, premiumOnly: true },
    {
      id: 'rgb-css4',
      label: 'RGB (CSS4)',
      value: alpha < 1 ? `rgb(${r255} ${g255} ${b255} / ${round(alpha * 100, 1)}%)` : `rgb(${r255} ${g255} ${b255})`,
      premiumOnly: true
    },
    {
      id: 'hsl',
      label: 'HSL',
      value: formatHsl(parsed) ?? `hsl(${round(hsl?.h, 1)}, ${round((hsl?.s ?? 0) * 100, 1)}%, ${round((hsl?.l ?? 0) * 100, 1)}%)`,
      premiumOnly: true
    },
    {
      id: 'hsla',
      label: 'HSLA',
      value: `hsla(${round(hsl?.h, 1)}, ${round((hsl?.s ?? 0) * 100, 1)}%, ${round((hsl?.l ?? 0) * 100, 1)}%, ${alpha})`,
      premiumOnly: true
    },
    {
      id: 'hwb',
      label: 'HWB',
      value: `hwb(${round(hwb?.h, 1)} ${round((hwb?.w ?? 0) * 100, 1)}% ${round((hwb?.b ?? 0) * 100, 1)}%)`,
      premiumOnly: true
    },
    {
      id: 'hsv',
      label: 'HSV / HSB',
      value: `hsv(${round(hsv?.h, 1)}, ${round((hsv?.s ?? 0) * 100, 1)}%, ${round((hsv?.v ?? 0) * 100, 1)}%)`,
      premiumOnly: true
    },
    {
      id: 'oklch',
      label: 'OKLCH',
      value: `oklch(${round((oklch?.l ?? 0) * 100, 2)}% ${round(oklch?.c, 4)} ${round(oklch?.h, 2)})`,
      premiumOnly: true
    },
    {
      id: 'oklab',
      label: 'OKLAB',
      value: `oklab(${round((oklab?.l ?? 0) * 100, 2)}% ${round(oklab?.a, 4)} ${round(oklab?.b, 4)})`,
      premiumOnly: true
    },
    {
      id: 'lab',
      label: 'CIE Lab',
      value: `lab(${round(lab?.l, 2)}% ${round(lab?.a, 2)} ${round(lab?.b, 2)})`,
      premiumOnly: true
    },
    {
      id: 'lch',
      label: 'CIE LCH',
      value: `lch(${round(lch?.l, 2)}% ${round(lch?.c, 2)} ${round(lch?.h, 2)})`,
      premiumOnly: true
    },
    {
      id: 'cmyk',
      label: 'CMYK',
      value: `cmyk(${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%)`,
      premiumOnly: true
    },
    {
      id: 'p3',
      label: 'Display P3',
      value: p3 ? formatCss(p3) : '',
      premiumOnly: true
    },
    {
      id: 'a98',
      label: 'A98 RGB',
      value: a98 ? formatCss(a98) : '',
      premiumOnly: true
    },
    {
      id: 'prophoto',
      label: 'ProPhoto RGB',
      value: prophoto ? formatCss(prophoto) : '',
      premiumOnly: true
    },
    {
      id: 'rec2020',
      label: 'Rec.2020',
      value: rec2020 ? formatCss(rec2020) : '',
      premiumOnly: true
    },
    {
      id: 'xyz65',
      label: 'XYZ-D65',
      value: xyz65 ? formatCss(xyz65) : '',
      premiumOnly: true
    },
    {
      id: 'xyz50',
      label: 'XYZ-D50',
      value: xyz50 ? formatCss(xyz50) : '',
      premiumOnly: true
    },
    {
      id: 'lrgb',
      label: 'Linear sRGB',
      value: lrgb ? formatCss(lrgb) : '',
      premiumOnly: true
    },
    {
      id: 'tailwind',
      label: 'Tailwind Arbitrary',
      value: `[${hex}]`,
      premiumOnly: true
    },
    {
      id: 'swiftui',
      label: 'SwiftUI Color',
      value: `Color(red: ${round(rn, 3)}, green: ${round(gn, 3)}, blue: ${round(bn, 3)})`,
      premiumOnly: true
    },
    {
      id: 'android',
      label: 'Android ARGB',
      value: `0x${Math.round(alpha * 255).toString(16).padStart(2, '0').toUpperCase()}${hexInt}`,
      premiumOnly: true
    }
  ].filter((item) => Boolean(item.value))

  return [...basic, ...advanced]
}

export function detectLink(raw: string, cleanTracking: boolean): {
  url: string
  originalUrl: string
  cleaned: boolean
} | null {
  const trimmed = raw.trim()
  if (!trimmed || /\s/.test(trimmed) || trimmed.length > 2048) return null
  if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) return null

  try {
    const parsed = new URL(trimmed)
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      // Allow localhost too
      if (parsed.hostname !== 'localhost') return null
    }
    const originalUrl = parsed.toString()
    if (!cleanTracking) {
      return { url: originalUrl, originalUrl, cleaned: false }
    }

    let removed = false
    const keys = [...parsed.searchParams.keys()]
    for (const key of keys) {
      const lower = key.toLowerCase()
      if (TRACKING_PARAMS.has(lower) || lower.startsWith('utm_')) {
        parsed.searchParams.delete(key)
        removed = true
      }
    }
    return {
      url: parsed.toString(),
      originalUrl,
      cleaned: removed
    }
  } catch {
    return null
  }
}

export async function fetchLinkPreview(
  url: string
): Promise<{ title: string | null; favicon: string | null }> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 3500)
  try {
    const parsed = new URL(url)
    const fallbackFavicon = `${parsed.origin}/favicon.ico`

    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ClipStack/1.0',
        Accept: 'text/html,application/xhtml+xml'
      }
    })

    const contentType = response.headers.get('content-type') ?? ''
    if (!response.ok || !contentType.includes('text/html')) {
      return { title: null, favicon: fallbackFavicon }
    }

    // Read only first 32 KB of HTML
    const reader = response.body?.getReader()
    let html = ''
    if (reader) {
      const decoder = new TextDecoder()
      while (html.length < 32768) {
        const { done, value } = await reader.read()
        if (done) break
        html += decoder.decode(value, { stream: true })
        if (html.toLowerCase().includes('</head>')) break
      }
      reader.cancel().catch(() => {})
    } else {
      html = (await response.text()).slice(0, 32768)
    }

    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
    let title = titleMatch
      ? titleMatch[1]
          .replace(/\s+/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .trim()
      : null
    if (title && title.length > 160) {
      title = title.slice(0, 157) + '...'
    }

    let favicon = fallbackFavicon
    const iconLinkMatch =
      /<link[^>]+rel=["'][^"']*(?:icon|shortcut icon|apple-touch-icon)[^"']*["'][^>]*>/i.exec(html)
    if (iconLinkMatch) {
      const hrefMatch = /href=["']([^"']+)["']/i.exec(iconLinkMatch[0])
      if (hrefMatch?.[1]) {
        try {
          favicon = new URL(hrefMatch[1], parsed.origin).toString()
        } catch {
          favicon = fallbackFavicon
        }
      }
    }

    return { title, favicon }
  } catch {
    try {
      const parsed = new URL(url)
      return { title: null, favicon: `${parsed.origin}/favicon.ico` }
    } catch {
      return { title: null, favicon: null }
    }
  } finally {
    clearTimeout(timeout)
  }
}

// Structural heuristics + highlight.js auto-detection to prevent false positives on prose
const STRONG_CODE_REGEXES = [
  /^\s*(?:import|export|from|const|let|var|function|class|interface|type|async|return)\b/m,
  /^\s*(?:def|class|import|from|elif|lambda|yield|async def)\b/m,
  /^\s*(?:public|private|protected|static|void|namespace|using|package)\b/m,
  /^\s*(?:fn|pub|struct|enum|impl|trait|match|mod|crate)\b/m,
  /^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE TABLE|ALTER TABLE|WITH)\b/im,
  /^\s*<[a-zA-Z][\w-]*(?:\s+[^>]*)?>[\s\S]*<\/[a-zA-Z][\w-]*>\s*$/,
  /^\s*\{[\s\S]*"[^"]+"\s*:[\s\S]*\}\s*$/,
  /^\s*\[[\s\S]*\{[\s\S]*"[^"]+"\s*:[\s\S]*\}\s*\]\s*$/,
  /^\s*#!\s*\/(?:usr\/bin\/env|bin)\//,
  /=>\s*\{|\bfunction\s*\(|\bconsole\.\w+\(|\bSystem\.out\./,
  /^\s*(?:FROM|RUN|COPY|WORKDIR|CMD|ENTRYPOINT)\s+/m
]

export function detectCode(raw: string): { language: string } | null {
  const trimmed = raw.trim()
  if (trimmed.length < 12 || trimmed.length > 100000) return null

  const lines = trimmed.split(/\r?\n/)
  const hasStrongSignal = STRONG_CODE_REGEXES.some((re) => re.test(trimmed))

  // JSON fast-path
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      const parsed = JSON.parse(trimmed)
      if (typeof parsed === 'object' && parsed !== null) {
        return { language: 'json' }
      }
    } catch {
      // Not valid JSON, continue
    }
  }

  // Single-line prose check: require strong code signal or code punctuation density
  const codeChars = (trimmed.match(/[{}();=<>[\]`]/g) ?? []).length
  const ratio = codeChars / trimmed.length

  if (!hasStrongSignal && lines.length === 1 && ratio < 0.08) {
    return null
  }
  if (!hasStrongSignal && ratio < 0.03) {
    return null
  }

  const sample = trimmed.length > 6000 ? trimmed.slice(0, 6000) : trimmed
  const result = hljs.highlightAuto(sample, CODE_LANGUAGES)

  if (!result.language) return null
  const minRelevance = hasStrongSignal ? 3 : 7
  if (result.relevance < minRelevance) return null

  return { language: result.language }
}

export function inspectFiles(filePaths: string[]): {
  fileMeta: FileEntryMeta[]
  column: ItemColumn
} {
  const fileMeta: FileEntryMeta[] = []
  let allMedia = filePaths.length > 0

  for (const fp of filePaths) {
    const name = path.basename(fp) || fp
    const ext = path.extname(fp).toLowerCase()
    let isDirectory = false
    let size = 0

    try {
      const stat = fs.statSync(fp)
      isDirectory = stat.isDirectory()
      size = isDirectory ? 0 : stat.size
    } catch {
      // File may no longer exist or be inaccessible
    }

    let kind: FileEntryMeta['kind'] = 'file'
    if (isDirectory) {
      kind = 'folder'
      allMedia = false
    } else if (IMAGE_EXTENSIONS.has(ext)) {
      kind = 'image'
    } else if (VIDEO_EXTENSIONS.has(ext)) {
      kind = 'video'
    } else if (AUDIO_EXTENSIONS.has(ext)) {
      kind = 'audio'
    } else {
      allMedia = false
    }

    fileMeta.push({ path: fp, name, ext, isDirectory, size, kind })
  }

  return {
    fileMeta,
    column: allMedia ? 'media' : 'files'
  }
}
