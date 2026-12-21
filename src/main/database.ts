import { app, nativeImage } from 'electron'
import Database from 'better-sqlite3'
import { execFile } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import type { ClipboardItem, ContentType, FileEntryMeta, ItemColumn } from '../shared/types'

const execFileAsync = promisify(execFile)

let db: Database.Database | null = null

interface ItemRow {
  id: string
  hash: string
  column_name: ItemColumn
  content_type: ContentType
  text_content: string | null
  html_content: string | null
  image_path: string | null
  thumbnail_path: string | null
  image_width: number | null
  image_height: number | null
  file_paths: string | null
  file_meta: string | null
  code_language: string | null
  link_url: string | null
  link_original_url: string | null
  link_title: string | null
  link_favicon: string | null
  color_hex: string | null
  color_format: string | null
  color_original: string | null
  source_app: string | null
  source_app_path: string | null
  pinned: number
  created_at: number
  updated_at: number
}

function getMediaDirs(): { imagesDir: string; thumbsDir: string } {
  const userData = app.getPath('userData')
  const imagesDir = path.join(userData, 'images')
  const thumbsDir = path.join(userData, 'thumbnails')
  fs.mkdirSync(imagesDir, { recursive: true })
  fs.mkdirSync(thumbsDir, { recursive: true })
  return { imagesDir, thumbsDir }
}

export function initDatabase(): void {
  if (db) return
  const userData = app.getPath('userData')
  fs.mkdirSync(userData, { recursive: true })
  const dbPath = path.join(userData, 'clipstack.db')

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      hash TEXT NOT NULL UNIQUE,
      column_name TEXT NOT NULL,
      content_type TEXT NOT NULL,
      text_content TEXT,
      html_content TEXT,
      image_path TEXT,
      thumbnail_path TEXT,
      image_width INTEGER,
      image_height INTEGER,
      file_paths TEXT,
      file_meta TEXT,
      code_language TEXT,
      link_url TEXT,
      link_original_url TEXT,
      link_title TEXT,
      link_favicon TEXT,
      color_hex TEXT,
      color_format TEXT,
      color_original TEXT,
      source_app TEXT,
      source_app_path TEXT,
      pinned INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_items_pinned_updated ON items(pinned DESC, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_items_column ON items(column_name);
    CREATE INDEX IF NOT EXISTS idx_items_hash ON items(hash);
  `)

  // Safe migration for existing databases
  try {
    db.exec('ALTER TABLE items ADD COLUMN source_app_path TEXT')
  } catch {
    // Column already exists
  }
}

export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
  }
}

function rowToItem(row: ItemRow): ClipboardItem {
  return {
    id: row.id,
    hash: row.hash,
    column: row.column_name,
    contentType: row.content_type,
    text: row.text_content,
    html: row.html_content,
    imagePath: row.image_path,
    thumbnailPath: row.thumbnail_path,
    imageWidth: row.image_width,
    imageHeight: row.image_height,
    filePaths: row.file_paths ? (JSON.parse(row.file_paths) as string[]) : null,
    fileMeta: row.file_meta ? (JSON.parse(row.file_meta) as FileEntryMeta[]) : null,
    codeLanguage: row.code_language,
    linkUrl: row.link_url,
    linkOriginalUrl: row.link_original_url,
    linkTitle: row.link_title,
    linkFavicon: row.link_favicon,
    colorHex: row.color_hex,
    colorFormat: row.color_format,
    colorOriginal: row.color_original,
    sourceApp: row.source_app,
    sourceAppPath: row.source_app_path ?? null,
    pinned: row.pinned === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export function saveImageAndThumbnail(
  id: string,
  pngBuffer: Buffer
): { imagePath: string; thumbnailPath: string; width: number; height: number } {
  const { imagesDir, thumbsDir } = getMediaDirs()
  const imagePath = path.join(imagesDir, `${id}.png`)
  const thumbnailPath = path.join(thumbsDir, `${id}.png`)

  fs.writeFileSync(imagePath, pngBuffer)

  const img = nativeImage.createFromBuffer(pngBuffer)
  const size = img.getSize()
  const maxThumbWidth = 320
  const thumb =
    size.width > maxThumbWidth
      ? img.resize({ width: maxThumbWidth, quality: 'good' })
      : img
  fs.writeFileSync(thumbnailPath, thumb.toPNG())

  return {
    imagePath,
    thumbnailPath,
    width: size.width,
    height: size.height
  }
}

export function saveThumbnailFromFile(id: string, sourceFilePath: string): string | null {
  try {
    const { thumbsDir } = getMediaDirs()
    const img = nativeImage.createFromPath(sourceFilePath)
    if (img.isEmpty()) return null
    const size = img.getSize()
    const thumb =
      size.width > 320 ? img.resize({ width: 320, quality: 'good' }) : img
    const thumbnailPath = path.join(thumbsDir, `${id}.png`)
    fs.writeFileSync(thumbnailPath, thumb.toPNG())
    return thumbnailPath
  } catch {
    return null
  }
}

function resolveFfmpegPath(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const raw = require('ffmpeg-static') as string | null
    if (!raw) return null
    // In packaged Electron apps, ffmpeg-static is unpacked from app.asar
    const unpacked = raw.replace('app.asar', 'app.asar.unpacked')
    if (fs.existsSync(unpacked)) return unpacked
    if (fs.existsSync(raw)) return raw
    return null
  } catch {
    return null
  }
}

export async function generateVideoThumbnail(
  id: string,
  videoFilePath: string
): Promise<string | null> {
  const ffmpegPath = resolveFfmpegPath()
  if (!ffmpegPath || !fs.existsSync(videoFilePath)) return null

  const { thumbsDir } = getMediaDirs()
  const thumbnailPath = path.join(thumbsDir, `${id}.png`)
  try {
    await execFileAsync(
      ffmpegPath,
      [
        '-y',
        '-i',
        videoFilePath,
        '-frames:v',
        '1',
        '-vf',
        'scale=320:-1',
        thumbnailPath
      ],
      { timeout: 8000, windowsHide: true }
    )
    return fs.existsSync(thumbnailPath) ? thumbnailPath : null
  } catch (err) {
    console.warn('[ClipStack] Video thumbnail extraction failed:', err)
    return null
  }
}

export function updateItemThumbnail(id: string, thumbnailPath: string): void {
  if (!db) return
  db.prepare('UPDATE items SET thumbnail_path = ? WHERE id = ?').run(thumbnailPath, id)
}

function safeUnlink(filePath: string | null): void {
  if (!filePath) return
  try {
    const userData = app.getPath('userData')
    // Only delete files we own inside userData
    if (filePath.startsWith(userData) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  } catch {
    // Ignore cleanup errors
  }
}

export interface NewItemInput {
  hash: string
  column: ItemColumn
  contentType: ContentType
  text?: string | null
  html?: string | null
  imageBuffer?: Buffer | null
  thumbnailSourceFile?: string | null
  filePaths?: string[] | null
  fileMeta?: FileEntryMeta[] | null
  codeLanguage?: string | null
  linkUrl?: string | null
  linkOriginalUrl?: string | null
  linkTitle?: string | null
  linkFavicon?: string | null
  colorHex?: string | null
  colorFormat?: string | null
  colorOriginal?: string | null
  sourceApp?: string | null
  sourceAppPath?: string | null
}

export function upsertClipboardItem(input: NewItemInput, maxUnpinned: number): ClipboardItem {
  if (!db) initDatabase()
  const now = Date.now()

  // Check if an exact duplicate exists by hash
  const existing = db!
    .prepare('SELECT * FROM items WHERE hash = ?')
    .get(input.hash) as ItemRow | undefined

  if (existing) {
    db!
      .prepare(
        'UPDATE items SET updated_at = ?, source_app = COALESCE(?, source_app), source_app_path = COALESCE(?, source_app_path) WHERE id = ?'
      )
      .run(now, input.sourceApp ?? null, input.sourceAppPath ?? null, existing.id)
    const updated = db!.prepare('SELECT * FROM items WHERE id = ?').get(existing.id) as ItemRow
    return rowToItem(updated)
  }

  const id = crypto.randomUUID()
  let imagePath: string | null = null
  let thumbnailPath: string | null = null
  let imageWidth: number | null = null
  let imageHeight: number | null = null

  if (input.imageBuffer) {
    const saved = saveImageAndThumbnail(id, input.imageBuffer)
    imagePath = saved.imagePath
    thumbnailPath = saved.thumbnailPath
    imageWidth = saved.width
    imageHeight = saved.height
  } else if (input.thumbnailSourceFile) {
    thumbnailPath = saveThumbnailFromFile(id, input.thumbnailSourceFile)
  }

  db!
    .prepare(
      `INSERT INTO items (
        id, hash, column_name, content_type, text_content, html_content,
        image_path, thumbnail_path, image_width, image_height,
        file_paths, file_meta, code_language,
        link_url, link_original_url, link_title, link_favicon,
        color_hex, color_format, color_original, source_app, source_app_path,
        pinned, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        0, ?, ?
      )`
    )
    .run(
      id,
      input.hash,
      input.column,
      input.contentType,
      input.text ?? null,
      input.html ?? null,
      imagePath,
      thumbnailPath,
      imageWidth,
      imageHeight,
      input.filePaths ? JSON.stringify(input.filePaths) : null,
      input.fileMeta ? JSON.stringify(input.fileMeta) : null,
      input.codeLanguage ?? null,
      input.linkUrl ?? null,
      input.linkOriginalUrl ?? null,
      input.linkTitle ?? null,
      input.linkFavicon ?? null,
      input.colorHex ?? null,
      input.colorFormat ?? null,
      input.colorOriginal ?? null,
      input.sourceApp ?? null,
      input.sourceAppPath ?? null,
      now,
      now
    )

  pruneHistory(maxUnpinned)

  const inserted = db!.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow
  return rowToItem(inserted)
}

export function updateLinkMetadata(
  id: string,
  title: string | null,
  favicon: string | null
): void {
  if (!db) return
  db.prepare('UPDATE items SET link_title = ?, link_favicon = ? WHERE id = ?').run(
    title,
    favicon,
    id
  )
}

export function bumpItemToTop(id: string): ClipboardItem | null {
  if (!db) return null
  const now = Date.now()
  db.prepare('UPDATE items SET updated_at = ? WHERE id = ?').run(now, id)
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  return row ? rowToItem(row) : null
}

export function getAllItems(limit = 500): ClipboardItem[] {
  if (!db) initDatabase()
  const rows = db!
    .prepare('SELECT * FROM items ORDER BY pinned DESC, updated_at DESC LIMIT ?')
    .all(limit) as ItemRow[]
  return rows.map(rowToItem)
}

export function getItemById(id: string): ClipboardItem | null {
  if (!db) initDatabase()
  const row = db!.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  return row ? rowToItem(row) : null
}

export function toggleItemPin(id: string): ClipboardItem | null {
  if (!db) initDatabase()
  const row = db!.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  if (!row) return null
  const nextPinned = row.pinned === 1 ? 0 : 1
  db!.prepare('UPDATE items SET pinned = ? WHERE id = ?').run(nextPinned, id)
  const updated = db!.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow
  return rowToItem(updated)
}

export function deleteItemById(id: string): boolean {
  if (!db) initDatabase()
  const row = db!.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined
  if (!row) return false
  db!.prepare('DELETE FROM items WHERE id = ?').run(id)
  safeUnlink(row.image_path)
  safeUnlink(row.thumbnail_path)
  return true
}

export function clearAllItems(includePinned = false): void {
  if (!db) initDatabase()
  const rows = (
    includePinned
      ? db!.prepare('SELECT image_path, thumbnail_path FROM items').all()
      : db!.prepare('SELECT image_path, thumbnail_path FROM items WHERE pinned = 0').all()
  ) as Array<{ image_path: string | null; thumbnail_path: string | null }>

  if (includePinned) {
    db!.prepare('DELETE FROM items').run()
  } else {
    db!.prepare('DELETE FROM items WHERE pinned = 0').run()
  }

  for (const r of rows) {
    safeUnlink(r.image_path)
    safeUnlink(r.thumbnail_path)
  }
}

export function pruneHistory(maxUnpinned: number): void {
  if (!db) return
  const limit = Math.max(1, maxUnpinned)
  const overflow = db
    .prepare(
      `SELECT id, image_path, thumbnail_path FROM items
       WHERE pinned = 0
       ORDER BY updated_at DESC
       LIMIT -1 OFFSET ?`
    )
    .all(limit) as Array<{ id: string; image_path: string | null; thumbnail_path: string | null }>

  if (overflow.length === 0) return

  const del = db.prepare('DELETE FROM items WHERE id = ?')
  const tx = db.transaction((ids: string[]) => {
    for (const id of ids) del.run(id)
  })
  tx(overflow.map((o) => o.id))

  for (const r of overflow) {
    safeUnlink(r.image_path)
    safeUnlink(r.thumbnail_path)
  }
}
