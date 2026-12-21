// Lazy-load highlight.js only when a code preview is actually opened (saves ~1 MB JS parse on boot)
let hljsInstance: typeof import('highlight.js').default | null = null
let hljsPromise: Promise<typeof import('highlight.js').default> | null = null

async function getHljs() {
  if (!hljsPromise) {
    hljsPromise = import('highlight.js').then((m) => {
      hljsInstance = m.default
      return m.default
    })
  }
  return hljsPromise
}

// Import all bundled highlight.js theme CSS files as raw strings so switching 30+ themes works 100% offline
const themeModules = import.meta.glob('../../../../node_modules/highlight.js/styles/*.css', {
  query: '?raw',
  import: 'default',
  eager: false
})

let currentThemeStyleEl: HTMLStyleElement | null = null

export async function applyCodeTheme(themeId: string): Promise<void> {
  const key = Object.keys(themeModules).find((k) => k.endsWith(`/${themeId}.css`))
  if (!key) return
  try {
    const css = (await themeModules[key]()) as string
    if (!currentThemeStyleEl) {
      currentThemeStyleEl = document.createElement('style')
      currentThemeStyleEl.id = 'clipstack-hljs-theme'
      document.head.appendChild(currentThemeStyleEl)
    }
    currentThemeStyleEl.textContent = css
  } catch (err) {
    console.warn('[ClipStack] Failed to load code theme:', themeId, err)
  }
}

export function highlightCode(code: string, language?: string | null): string {
  try {
    if (hljsInstance) {
      if (language && hljsInstance.getLanguage(language)) {
        return hljsInstance.highlight(code, { language, ignoreIllegals: true }).value
      }
      return hljsInstance.highlightAuto(code).value
    }
    return escapeHtml(code)
  } catch {
    return escapeHtml(code)
  }
}

export async function highlightCodeAsync(code: string, language?: string | null): Promise<string> {
  try {
    const hljs = await getHljs()
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code, { language, ignoreIllegals: true }).value
    }
    return hljs.highlightAuto(code).value
  } catch {
    return escapeHtml(code)
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 10) return 'just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 30) return `${diffDay}d ago`
  return new Date(timestamp).toLocaleDateString()
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const val = bytes / Math.pow(1024, exp)
  return `${val >= 10 || exp === 0 ? Math.round(val) : val.toFixed(1)} ${units[exp]}`
}

/**
 * Truncates long strings in the middle with an ellipsis ("…"), keeping start & end visible.
 */
export function middleTruncate(text: string, maxLength = 42): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLength) return clean
  const keep = maxLength - 1
  const front = Math.ceil(keep * 0.62)
  const back = keep - front
  return `${clean.slice(0, front)}…${clean.slice(clean.length - back)}`
}

export function applyAppTheme(theme: 'dark' | 'light' | 'system'): void {
  const root = document.documentElement
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  root.classList.toggle('dark', isDark)
}
