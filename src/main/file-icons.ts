import { app } from 'electron'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const memoryIconCache = new Map<string, string>()
const languageIconCache = new Map<string, string | null>()

// Extensions whose icons are unique per file (never cached by extension)
const PER_FILE_ICON_EXTENSIONS = new Set(['.exe', '.lnk', '.ico'])

// Exact filename -> material-icon-theme SVG name (without .svg)
const MATERIAL_FILENAME_MAP: Record<string, string> = {
  'package.json': 'nodejs',
  'package-lock.json': 'nodejs',
  'pnpm-lock.yaml': 'pnpm',
  'yarn.lock': 'yarn',
  'tsconfig.json': 'tsconfig',
  'jsconfig.json': 'jsconfig',
  dockerfile: 'docker',
  'docker-compose.yml': 'docker',
  'docker-compose.yaml': 'docker',
  '.dockerignore': 'docker',
  '.env': 'tune',
  '.env.local': 'tune',
  '.env.development': 'tune',
  '.env.production': 'tune',
  '.gitignore': 'git',
  '.gitattributes': 'git',
  '.gitmodules': 'git',
  '.npmrc': 'npm',
  '.nvmrc': 'nodejs',
  '.eslintrc': 'eslint',
  '.eslintrc.js': 'eslint',
  '.eslintrc.json': 'eslint',
  'eslint.config.js': 'eslint',
  'eslint.config.mjs': 'eslint',
  '.prettierrc': 'prettier',
  '.prettierrc.json': 'prettier',
  'readme.md': 'readme',
  license: 'certificate',
  'license.md': 'certificate',
  makefile: 'makefile',
  'cargo.toml': 'rust',
  'cargo.lock': 'rust',
  'go.mod': 'go-mod',
  'go.sum': 'go-mod',
  'requirements.txt': 'python',
  'pyproject.toml': 'python',
  'vite.config.ts': 'vite',
  'vite.config.js': 'vite',
  'next.config.ts': 'next',
  'next.config.js': 'next',
  'next.config.mjs': 'next',
  'tailwind.config.ts': 'tailwindcss',
  'tailwind.config.js': 'tailwindcss',
  'postcss.config.js': 'postcss',
  'postcss.config.mjs': 'postcss',
  'electron-builder.yml': 'electron'
}

// Code & developer file extension -> material-icon-theme SVG name
const MATERIAL_CODE_EXT_MAP: Record<string, string> = {
  '.ts': 'typescript',
  '.mts': 'typescript',
  '.cts': 'typescript',
  '.tsx': 'react_ts',
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'react',
  '.py': 'python',
  '.rs': 'rust',
  '.go': 'go',
  '.java': 'java',
  '.cs': 'csharp',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.c': 'c',
  '.h': 'c',
  '.hpp': 'cpp',
  '.rb': 'ruby',
  '.php': 'php',
  '.swift': 'swift',
  '.kt': 'kotlin',
  '.kts': 'kotlin',
  '.scala': 'scala',
  '.dart': 'dart',
  '.html': 'html',
  '.htm': 'html',
  '.xml': 'xml',
  '.css': 'css',
  '.scss': 'sass',
  '.sass': 'sass',
  '.less': 'less',
  '.json': 'json',
  '.jsonc': 'json',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'toml',
  '.sql': 'database',
  '.sqlite': 'database',
  '.db': 'database',
  '.md': 'markdown',
  '.mdx': 'mdx',
  '.sh': 'console',
  '.bash': 'console',
  '.zsh': 'console',
  '.ps1': 'powershell',
  '.bat': 'console',
  '.cmd': 'console',
  '.vue': 'vue',
  '.svelte': 'svelte',
  '.astro': 'astro',
  '.graphql': 'graphql',
  '.gql': 'graphql',
  '.prisma': 'prisma',
  '.lua': 'lua',
  '.r': 'r',
  '.ex': 'elixir',
  '.exs': 'elixir',
  '.hs': 'haskell',
  '.zig': 'zig',
  '.sol': 'solidity',
  '.proto': 'proto',
  '.tf': 'terraform',
  '.ini': 'settings',
  '.cfg': 'settings',
  '.conf': 'settings',
  '.env': 'tune',
  '.diff': 'diff',
  '.patch': 'diff'
}

// Fallback material-icon-theme icons for non-code files if Windows icon fails
const MATERIAL_FALLBACK_EXT_MAP: Record<string, string> = {
  ...MATERIAL_CODE_EXT_MAP,
  '.pdf': 'pdf',
  '.doc': 'word',
  '.docx': 'word',
  '.xls': 'table',
  '.xlsx': 'table',
  '.csv': 'table',
  '.ppt': 'powerpoint',
  '.pptx': 'powerpoint',
  '.zip': 'zip',
  '.rar': 'zip',
  '.7z': 'zip',
  '.tar': 'zip',
  '.gz': 'zip',
  '.png': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.gif': 'image',
  '.webp': 'image',
  '.svg': 'svg',
  '.mp4': 'video',
  '.mkv': 'video',
  '.mov': 'video',
  '.webm': 'video',
  '.avi': 'video',
  '.mp3': 'audio',
  '.wav': 'audio',
  '.flac': 'audio',
  '.ogg': 'audio',
  '.m4a': 'audio',
  '.txt': 'document',
  '.log': 'log',
  '.exe': 'exe'
}

// Known folder names -> material-icon-theme folder SVG name
const MATERIAL_FOLDER_MAP: Record<string, string> = {
  src: 'folder-src',
  source: 'folder-src',
  node_modules: 'folder-node',
  '.git': 'folder-git',
  '.github': 'folder-github',
  '.vscode': 'folder-vscode',
  public: 'folder-public',
  assets: 'folder-resource',
  resources: 'folder-resource',
  images: 'folder-images',
  img: 'folder-images',
  icons: 'folder-images',
  dist: 'folder-dist',
  out: 'folder-dist',
  build: 'folder-dist',
  components: 'folder-components',
  hooks: 'folder-hook',
  utils: 'folder-utils',
  helpers: 'folder-helper',
  lib: 'folder-lib',
  styles: 'folder-css',
  css: 'folder-css',
  scripts: 'folder-scripts',
  docs: 'folder-docs',
  test: 'folder-test',
  tests: 'folder-test',
  __tests__: 'folder-test',
  config: 'folder-config',
  app: 'folder-app',
  pages: 'folder-views',
  api: 'folder-api',
  shared: 'folder-shared',
  types: 'folder-typescript',
  database: 'folder-database',
  db: 'folder-database'
}

// highlight.js language id -> devicon directory name
const DEVICON_LANG_MAP: Record<string, string> = {
  javascript: 'javascript',
  js: 'javascript',
  typescript: 'typescript',
  ts: 'typescript',
  python: 'python',
  py: 'python',
  java: 'java',
  csharp: 'csharp',
  cs: 'csharp',
  cpp: 'cplusplus',
  c: 'c',
  go: 'go',
  golang: 'go',
  rust: 'rust',
  ruby: 'ruby',
  php: 'php',
  swift: 'swift',
  kotlin: 'kotlin',
  scala: 'scala',
  dart: 'dart',
  sql: 'azuresqldatabase',
  postgresql: 'postgresql',
  mysql: 'mysql',
  html: 'html5',
  xml: 'xml',
  css: 'css3',
  scss: 'sass',
  sass: 'sass',
  less: 'less',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  bash: 'bash',
  shell: 'bash',
  sh: 'bash',
  powershell: 'powershell',
  dockerfile: 'docker',
  docker: 'docker',
  markdown: 'markdown',
  graphql: 'graphql',
  lua: 'lua',
  perl: 'perl',
  r: 'r',
  elixir: 'elixir',
  erlang: 'erlang',
  haskell: 'haskell',
  clojure: 'clojure',
  ocaml: 'ocaml',
  fsharp: 'fsharp',
  zig: 'zig',
  julia: 'julia',
  groovy: 'groovy',
  objectivec: 'objectivec',
  matlab: 'matlab',
  fortran: 'fortran',
  nginx: 'nginx',
  apache: 'apache',
  cmake: 'cmake',
  nix: 'nixos',
  solidity: 'solidity',
  wasm: 'wasm',
  prisma: 'prisma',
  terraform: 'terraform',
  toml: 'toml'
}

function getIconCacheDir(): string {
  const dir = path.join(app.getPath('userData'), 'icon-cache')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function resolvePackageDir(pkgName: string): string | null {
  const candidates = [
    path.join(app.getAppPath(), 'node_modules', pkgName),
    path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', pkgName),
    path.join(process.cwd(), 'node_modules', pkgName)
  ]
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir
  }
  return null
}

function readSvgAsDataUrl(svgPath: string): string | null {
  try {
    if (!fs.existsSync(svgPath)) return null
    const raw = fs.readFileSync(svgPath)
    return `data:image/svg+xml;base64,${raw.toString('base64')}`
  } catch {
    return null
  }
}

function getMaterialIconDataUrl(iconName: string): string | null {
  const memKey = `mat:${iconName}`
  const cached = memoryIconCache.get(memKey)
  if (cached) return cached

  const pkgDir = resolvePackageDir('material-icon-theme')
  if (!pkgDir) return null

  const svgPath = path.join(pkgDir, 'icons', `${iconName}.svg`)
  const dataUrl = readSvgAsDataUrl(svgPath)
  if (dataUrl) {
    memoryIconCache.set(memKey, dataUrl)
  }
  return dataUrl
}

function readDiskPngCache(cacheFileName: string): string | null {
  try {
    const full = path.join(getIconCacheDir(), cacheFileName)
    if (!fs.existsSync(full)) return null
    const buf = fs.readFileSync(full)
    if (buf.length === 0) return null
    return `data:image/png;base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

function writeDiskPngCache(cacheFileName: string, pngBuffer: Buffer): void {
  try {
    const full = path.join(getIconCacheDir(), cacheFileName)
    fs.writeFileSync(full, pngBuffer)
  } catch {
    // Ignore disk cache write errors
  }
}

async function getWindowsSystemIconDataUrl(
  filePath: string,
  cacheKey: string,
  diskFileName: string
): Promise<string | null> {
  const mem = memoryIconCache.get(cacheKey)
  if (mem) return mem

  const disk = readDiskPngCache(diskFileName)
  if (disk) {
    memoryIconCache.set(cacheKey, disk)
    return disk
  }

  if (!fs.existsSync(filePath)) return null

  try {
    const icon = await app.getFileIcon(filePath, { size: 'large' })
    if (!icon || icon.isEmpty()) return null
    const pngBuf = icon.toPNG()
    if (!pngBuf || pngBuf.length === 0) return null
    writeDiskPngCache(diskFileName, pngBuf)
    const dataUrl = icon.toDataURL()
    memoryIconCache.set(cacheKey, dataUrl)
    return dataUrl
  } catch {
    return null
  }
}

/**
 * Resolves the real file-type or folder logo as a PNG or SVG data URL:
 * 1. Known folders -> material-icon-theme folder SVG; other folders -> Windows folder icon.
 * 2. Known developer filenames (package.json, Dockerfile, .env, .gitignore...) & code files -> material-icon-theme SVG.
 * 3. All other files (Word, Excel, PDF, PSD, audio, archives, .exe, .lnk, .ico, etc.) -> Windows system icon
 *    via app.getFileIcon(filePath, { size: 'large' }), cached in memory + userData/icon-cache/<ext>.png
 *    (and per-file for .exe, .lnk, .ico).
 * 4. Fallback -> material-icon-theme SVG by extension, or generic document/folder SVG.
 */
export async function getFileLogoDataUrl(
  filePath: string,
  isDirectory?: boolean
): Promise<string | null> {
  const baseName = path.basename(filePath || '').toLowerCase()
  const ext = path.extname(baseName).toLowerCase()

  let dirFlag = isDirectory
  if (dirFlag === undefined) {
    try {
      dirFlag = fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()
    } catch {
      dirFlag = false
    }
  }

  // 1. Folders: Material Icon Theme for known folder names, Windows folder icon for general folders
  if (dirFlag) {
    const knownFolderIcon = MATERIAL_FOLDER_MAP[baseName]
    if (knownFolderIcon) {
      const svg = getMaterialIconDataUrl(knownFolderIcon)
      if (svg) return svg
    }
    const winFolder = await getWindowsSystemIconDataUrl(
      filePath,
      'win:folder-default',
      'folder-default.png'
    )
    if (winFolder) return winFolder
    return getMaterialIconDataUrl('folder-base')
  }

  // 2. Known developer filenames (package.json, Dockerfile, .env, .gitignore, etc.)
  const knownFileIcon = MATERIAL_FILENAME_MAP[baseName]
  if (knownFileIcon) {
    const svg = getMaterialIconDataUrl(knownFileIcon)
    if (svg) return svg
  }

  // 3. Code files -> crisp Material Icon Theme SVG
  const codeIcon = MATERIAL_CODE_EXT_MAP[ext]
  if (codeIcon) {
    const svg = getMaterialIconDataUrl(codeIcon)
    if (svg) return svg
  }

  // 4. Primary source for all other files: Windows system icon (File Explorer logo)
  if (PER_FILE_ICON_EXTENSIONS.has(ext)) {
    const pathHash = crypto
      .createHash('sha1')
      .update(filePath.toLowerCase())
      .digest('hex')
      .slice(0, 16)
    const winIcon = await getWindowsSystemIconDataUrl(
      filePath,
      `win:file:${pathHash}`,
      `file-${pathHash}.png`
    )
    if (winIcon) return winIcon
  } else if (ext) {
    const safeExt = ext.replace(/[^a-z0-9]/gi, '')
    if (safeExt) {
      const winIcon = await getWindowsSystemIconDataUrl(
        filePath,
        `win:ext:${safeExt}`,
        `${safeExt}.png`
      )
      if (winIcon) return winIcon
    }
  }

  // 5. Fallback -> Material Icon Theme SVG by extension, or generic file SVG
  const fallbackName = MATERIAL_FALLBACK_EXT_MAP[ext] ?? 'file'
  return getMaterialIconDataUrl(fallbackName) ?? getMaterialIconDataUrl('document')
}

/**
 * Resolves a real programming language SVG logo from `devicon` (MIT).
 */
export function getLanguageLogoDataUrl(language: string | null | undefined): string | null {
  if (!language) return null
  const key = language.trim().toLowerCase()
  if (languageIconCache.has(key)) {
    return languageIconCache.get(key) ?? null
  }

  const pkgDir = resolvePackageDir('devicon')
  if (!pkgDir) {
    languageIconCache.set(key, null)
    return null
  }

  const slug = DEVICON_LANG_MAP[key] ?? key
  const iconDir = path.join(pkgDir, 'icons', slug)
  const candidates = [
    path.join(iconDir, `${slug}-original.svg`),
    path.join(iconDir, `${slug}-plain.svg`),
    path.join(iconDir, `${slug}-line.svg`)
  ]

  for (const candidate of candidates) {
    const dataUrl = readSvgAsDataUrl(candidate)
    if (dataUrl) {
      languageIconCache.set(key, dataUrl)
      return dataUrl
    }
  }

  languageIconCache.set(key, null)
  return null
}
