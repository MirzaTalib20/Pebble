import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const OUT_BASE = path.join(ROOT, 'src-tauri', 'resources', 'icons-pkg')

const MATERIAL_ICONS = [
  'folder-src', 'folder-node', 'folder-git', 'folder-github', 'folder-vscode',
  'folder-public', 'folder-resource', 'folder-images', 'folder-dist', 'folder-components',
  'folder-hook', 'folder-utils', 'folder-helper', 'folder-lib', 'folder-css',
  'folder-scripts', 'folder-docs', 'folder-test', 'folder-config', 'folder-app',
  'folder-views', 'folder-api', 'folder-shared', 'folder-typescript', 'folder-database',
  'folder-base',
  'nodejs', 'pnpm', 'yarn', 'tsconfig', 'jsconfig', 'docker', 'tune', 'git', 'npm',
  'eslint', 'prettier', 'readme', 'certificate', 'makefile', 'rust', 'go-mod', 'python',
  'vite', 'next', 'tailwindcss', 'postcss', 'electron',
  'typescript', 'react_ts', 'javascript', 'react', 'go', 'java', 'csharp', 'cpp', 'c',
  'ruby', 'php', 'swift', 'kotlin', 'scala', 'dart', 'html', 'xml', 'css', 'sass', 'less',
  'json', 'yaml', 'toml', 'database', 'markdown', 'mdx', 'console', 'powershell', 'vue',
  'svelte', 'astro', 'graphql', 'prisma', 'lua', 'r', 'elixir', 'haskell', 'zig',
  'solidity', 'proto', 'terraform', 'settings', 'diff',
  'pdf', 'word', 'table', 'powerpoint', 'zip', 'image', 'svg', 'video', 'audio',
  'document', 'log', 'exe', 'file'
]

const DEVICON_SLUGS = [
  'javascript', 'typescript', 'python', 'java', 'csharp', 'cplusplus', 'c', 'go', 'rust',
  'ruby', 'php', 'swift', 'kotlin', 'scala', 'dart', 'azuresqldatabase', 'postgresql',
  'mysql', 'html5', 'xml', 'css3', 'sass', 'less', 'json', 'yaml', 'bash', 'powershell',
  'docker', 'markdown', 'graphql', 'lua', 'perl', 'r', 'elixir', 'erlang', 'haskell',
  'clojure', 'ocaml', 'fsharp', 'zig', 'julia', 'groovy', 'objectivec', 'matlab', 'fortran',
  'nginx', 'apache', 'cmake', 'nixos', 'solidity', 'wasm', 'prisma', 'terraform', 'toml'
]

const matSrc = path.join(ROOT, 'node_modules', 'material-icon-theme', 'icons')
const matDst = path.join(OUT_BASE, 'material-icon-theme', 'icons')
fs.mkdirSync(matDst, { recursive: true })

let matCount = 0
for (const name of MATERIAL_ICONS) {
  const src = path.join(matSrc, `${name}.svg`)
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(matDst, `${name}.svg`))
    matCount++
  }
}

const devSrc = path.join(ROOT, 'node_modules', 'devicon', 'icons')
const devDst = path.join(OUT_BASE, 'devicon', 'icons')
let devCount = 0
for (const slug of DEVICON_SLUGS) {
  const dir = path.join(devSrc, slug)
  if (!fs.existsSync(dir)) continue
  for (const suffix of ['original', 'plain', 'line']) {
    const src = path.join(dir, `${slug}-${suffix}.svg`)
    if (fs.existsSync(src)) {
      const targetDir = path.join(devDst, slug)
      fs.mkdirSync(targetDir, { recursive: true })
      fs.copyFileSync(src, path.join(targetDir, `${slug}-${suffix}.svg`))
      devCount++
      break
    }
  }
}

console.log(`[stage-tauri-icons] Staged ${matCount} material icons + ${devCount} devicons into src-tauri/resources/icons-pkg`)
