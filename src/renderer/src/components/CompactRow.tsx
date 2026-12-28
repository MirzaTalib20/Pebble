import React, { useEffect, useMemo, useState } from 'react'
import { native } from '@lib/native'
import {
  AlignLeft,
  File,
  Film,
  Folder,
  Globe,
  Image as ImageIcon,
  Music,
  Play,
  X
} from 'lucide-react'
import type { ClipboardItem, FileEntryMeta } from '@shared/types'
import { middleTruncate } from '../utils/format'

interface CompactRowProps {
  item: ClipboardItem
  columnId?: string
  isFirstInHistory?: boolean
  selected: boolean
  gridTile?: boolean
  onSelect: () => void
  onCopy: (item: ClipboardItem) => void
  onDelete: (item: ClipboardItem) => void
  onContextMenu: (e: React.MouseEvent, item: ClipboardItem) => void
  onHoverChange: (item: ClipboardItem | null, rect?: DOMRect | null) => void
}

const MAX_IMAGE_CACHE = 60
const MAX_ICON_CACHE = 180
const imageCache = new Map<string, string>()
const fileIconCache = new Map<string, string | null>()

function setBounded<T>(map: Map<string, T>, key: string, value: T, max: number): void {
  if (map.size >= max) {
    const oldest = map.keys().next().value
    if (oldest !== undefined) map.delete(oldest)
  }
  map.set(key, value)
}

function useSingleIcon(targetPath: string | null | undefined, isDirectory?: boolean): string | null {
  const cacheKey = targetPath ? `${targetPath}|${isDirectory ? 1 : 0}` : ''
  const [url, setUrl] = useState<string | null>(() =>
    cacheKey ? fileIconCache.get(cacheKey) ?? null : null
  )

  useEffect(() => {
    if (!targetPath || !cacheKey) {
      setUrl(null)
      return
    }
    if (fileIconCache.has(cacheKey)) {
      setUrl(fileIconCache.get(cacheKey) ?? null)
      return
    }
    let cancelled = false
    native
      .getFileIcon(targetPath, isDirectory)
      .then((res) => {
        setBounded(fileIconCache, cacheKey, res, MAX_ICON_CACHE)
        if (!cancelled) setUrl(res)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [targetPath, isDirectory, cacheKey])

  return url
}

function useFileIcons(files: FileEntryMeta[] | null | undefined, maxCount = 3): Array<string | null> {
  const slice = useMemo(() => (files ? files.slice(0, maxCount) : []), [files, maxCount])
  const sliceKey = slice.map((f) => `${f.path}|${f.isDirectory ? 1 : 0}`).join('::')

  const [icons, setIcons] = useState<Array<string | null>>(() =>
    slice.map((f) => fileIconCache.get(`${f.path}|${f.isDirectory ? 1 : 0}`) ?? null)
  )

  useEffect(() => {
    if (slice.length === 0) {
      setIcons([])
      return
    }
    let cancelled = false
    Promise.all(
      slice.map(async (f) => {
        const key = `${f.path}|${f.isDirectory ? 1 : 0}`
        if (fileIconCache.has(key)) return fileIconCache.get(key) ?? null
        const res = await native.getFileIcon(f.path, f.isDirectory)
        setBounded(fileIconCache, key, res, MAX_ICON_CACHE)
        return res
      })
    )
      .then((res) => {
        if (!cancelled) setIcons(res)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sliceKey])

  return icons
}

/**
 * Ultra-lightweight inline code tokenizer (zero highlight.js boot cost)
 * matching the reference screenshot's clean sky/purple/amber syntax palette.
 */
function renderTintedCode(snippet: string): React.ReactNode {
  const keywords =
    /^(const|let|var|function|return|interface|type|export|import|from|async|await|if|else|for|while|class|new|def|pub|fn|struct|enum|SELECT|FROM|WHERE|true|false|null|undefined)$/
  const tokens = snippet.split(/(\s+|[{}()[\]:;.,=<>+\-*/]+)/)
  return tokens.map((tok, i) => {
    if (!tok) return null
    if (/^\s+$/.test(tok)) return tok
    if (/^[{}()[\]:;.,=<>+\-*/]+$/.test(tok)) {
      return (
        <span key={i} className="text-zinc-500 dark:text-zinc-400">
          {tok}
        </span>
      )
    }
    if (keywords.test(tok)) {
      return (
        <span key={i} className="text-violet-600 dark:text-violet-400">
          {tok}
        </span>
      )
    }
    if (/^(['"`].*['"`]|#?[0-9]+(\.[0-9]+)?(px|rem|em|%|vh|vw|ms|s)?)$/.test(tok)) {
      return (
        <span key={i} className="text-amber-600 dark:text-amber-300">
          {tok}
        </span>
      )
    }
    if (/^[a-zA-Z_][\w-]*$/.test(tok)) {
      return (
        <span key={i} className="text-green-600 dark:text-green-300">
          {tok}
        </span>
      )
    }
    return (
      <span key={i} className="text-zinc-800 dark:text-zinc-200">
        {tok}
      </span>
    )
  })
}

export const CompactRow: React.FC<CompactRowProps> = ({
  item,
  columnId,
  isFirstInHistory = false,
  selected,
  gridTile = false,
  onSelect,
  onCopy,
  onDelete,
  onContextMenu,
  onHoverChange
}) => {
  const [thumbUrl, setThumbUrl] = useState<string | null>(() => {
    const key = item.thumbnailPath ?? item.imagePath
    return key ? imageCache.get(key) ?? null : null
  })
  const [faviconError, setFaviconError] = useState(false)

  const fileIcons = useFileIcons(item.contentType === 'files' ? item.fileMeta : null, 3)
  const sourceAppIcon = useSingleIcon(
    item.column === 'text' ? item.sourceAppPath : null,
    false
  )

  useEffect(() => {
    const key = item.thumbnailPath ?? item.imagePath
    if (!key) {
      setThumbUrl(null)
      return
    }
    const cached = imageCache.get(key)
    if (cached) {
      setThumbUrl(cached)
      return
    }
    let cancelled = false
    native
      .getImageDataUrl(key)
      .then((url) => {
        if (!cancelled && url) {
          setBounded(imageCache, key, url, MAX_IMAGE_CACHE)
          setThumbUrl(url)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [item.thumbnailPath, item.imagePath])

  const justCopied = isFirstInHistory && Date.now() - item.updatedAt < 90_000

  const rowClasses = `group relative flex items-center gap-2.5 px-2.5 py-2 rounded-[12px] cursor-pointer transition-all duration-150 active:scale-[0.985] select-none ${
    selected
      ? 'bg-white/80 dark:bg-white/[0.13] ring-1 ring-inset ring-black/[0.08] dark:ring-white/[0.12] shadow-[0_2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.2)]'
      : 'hover:bg-white/55 dark:hover:bg-white/[0.07]'
  }`

  const handleCommon = {
    'data-item-id': item.id,
    onClick: () => {
      onSelect()
      onCopy(item)
    },
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault()
      onSelect()
      onContextMenu(e, item)
    },
    onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => {
      onSelect()
      onHoverChange(item, e.currentTarget.getBoundingClientRect())
    },
    onMouseLeave: () => onHoverChange(null, null)
  }

  // GRID TILE MODE (Media default 3-per-row rounded tiles, plus Files & Colors when toggled)
  if (gridTile) {
    if (item.column === 'colors' && item.colorHex) {
      return (
        <div
          {...handleCommon}
          className={`group relative flex flex-col items-center gap-1.5 p-1.5 rounded-[12px] cursor-pointer transition-colors duration-150 ${
            selected
              ? 'bg-white/80 dark:bg-white/[0.14] ring-1 ring-black/[0.08] dark:ring-white/15'
              : 'hover:bg-white/55 dark:hover:bg-white/[0.08]'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(item)
            }}
            aria-label="Delete color"
            className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-zinc-700/85 hover:bg-zinc-900 text-white flex items-center justify-center transition-opacity duration-150"
          >
            <X className="w-2.5 h-2.5 stroke-[3]" />
          </button>
          <div
            className="w-11 h-11 rounded-[12px] border border-black/10 dark:border-white/15 shadow-sm"
            style={{ backgroundColor: item.colorHex }}
          />
          <span className="w-full text-center font-mono text-[10.5px] text-zinc-700 dark:text-white/85 truncate">
            {item.colorHex}
          </span>
        </div>
      )
    }

    if (item.contentType === 'files' && item.fileMeta && item.column === 'files') {
      const first = item.fileMeta[0]
      const label =
        item.fileMeta.length > 1
          ? `${item.fileMeta.length} Items`
          : middleTruncate(first?.name ?? 'File', 12)

      return (
        <div
          {...handleCommon}
          className={`group relative flex flex-col items-center gap-1.5 p-1.5 rounded-[12px] cursor-pointer transition-colors duration-150 ${
            selected
              ? 'bg-white/80 dark:bg-white/[0.14] ring-1 ring-black/[0.08] dark:ring-white/15'
              : 'hover:bg-white/55 dark:hover:bg-white/[0.08]'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(item)
            }}
            aria-label="Delete file"
            className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-zinc-700/85 hover:bg-zinc-900 text-white flex items-center justify-center transition-opacity duration-150"
          >
            <X className="w-2.5 h-2.5 stroke-[3]" />
          </button>
          <div className="w-11 h-11 flex items-center justify-center">
            {fileIcons[0] ? (
              <img src={fileIcons[0]} alt={first?.name ?? ''} className="w-11 h-11 object-contain" />
            ) : first?.isDirectory ? (
              <Folder className="w-9 h-9 text-green-500" />
            ) : (
              <File className="w-9 h-9 text-zinc-500 dark:text-white/70" />
            )}
          </div>
          <span className="w-full text-center text-[11px] leading-tight text-zinc-700 dark:text-white/85 truncate">
            {label}
          </span>
        </div>
      )
    }

    // Media rounded thumbnail tile (3 per row, matches reference image)
    const first = item.fileMeta?.[0]
    const isVideo = first?.kind === 'video'
    const isAudio = first?.kind === 'audio'
    const isSvg = first?.ext === '.svg'
    const rawName =
      item.contentType === 'image' ? 'Screenshot.png' : first?.name ?? 'Media'
    const displayName = middleTruncate(rawName, 11)

    return (
      <div
        {...handleCommon}
        className={`group relative flex flex-col items-center gap-1.5 p-1 rounded-[12px] cursor-pointer transition-colors duration-150 ${
          selected
            ? 'bg-white/80 dark:bg-white/[0.14] ring-1 ring-black/[0.08] dark:ring-white/15'
            : 'hover:bg-white/55 dark:hover:bg-white/[0.08]'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(item)
          }}
          aria-label="Delete media"
          className="opacity-0 group-hover:opacity-100 absolute top-0.5 right-0.5 z-10 w-[18px] h-[18px] rounded-full bg-zinc-700/85 hover:bg-zinc-900 text-white flex items-center justify-center shadow transition-opacity duration-150"
        >
          <X className="w-3 h-3 stroke-[2.75]" />
        </button>

        <div className="relative w-12 h-12 rounded-[14px] overflow-hidden bg-black/[0.05] dark:bg-white/[0.07] border border-black/[0.07] dark:border-white/[0.08] flex items-center justify-center shrink-0 shadow-sm">
          {(isAudio || isSvg) && fileIcons[0] ? (
            <img src={fileIcons[0]} alt={rawName} className="w-9 h-9 object-contain" />
          ) : thumbUrl ? (
            <>
              <img src={thumbUrl} alt={rawName} className="w-full h-full object-cover" />
              {isVideo && (
                <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
              )}
            </>
          ) : isAudio ? (
            <Music className="w-5 h-5 text-zinc-700 dark:text-emerald-400" />
          ) : isVideo ? (
            <Film className="w-5 h-5 text-purple-500 dark:text-purple-400" />
          ) : (
            <ImageIcon className="w-5 h-5 text-zinc-400 dark:text-white/60" />
          )}
        </div>

        <span className="w-full text-center text-[10.5px] leading-tight text-zinc-500 dark:text-white/75 truncate">
          {displayName}
        </span>
      </div>
    )
  }

  // CODE CARD (matches reference image: bordered syntax-tinted rounded card in Code column & compact pill in History)
  if (item.column === 'code' && item.text) {
    const isHistoryPill = columnId === 'history'
    const lines = item.text
      .trim()
      .split(/\r?\n/)
      .slice(0, isHistoryPill ? 1 : 6)
      .join('\n')
      .slice(0, isHistoryPill ? 46 : 220)

    return (
      <div
        {...handleCommon}
        className={`group relative rounded-[12px] border px-3 py-2.5 cursor-pointer transition-all duration-150 active:scale-[0.985] select-none ${
          selected
            ? 'bg-white/90 dark:bg-white/[0.11] border-green-400/50 dark:border-white/25 shadow-sm'
            : 'bg-white/45 dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] hover:bg-white/75 dark:hover:bg-white/[0.08]'
        }`}
      >
        <pre className="m-0 font-mono text-[11.5px] leading-[1.45] whitespace-pre-wrap break-words overflow-hidden">
          {renderTintedCode(lines)}
        </pre>
      </div>
    )
  }

  // COLORS ROW (36px rounded-square swatch + monospace value)
  if (item.column === 'colors' && item.colorHex) {
    return (
      <div {...handleCommon} className={rowClasses}>
        <span
          className="w-9 h-9 rounded-[10px] border border-black/10 dark:border-white/15 shrink-0 shadow-sm"
          style={{ backgroundColor: item.colorHex }}
        />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[12.5px] font-medium leading-[1.3] text-zinc-900 dark:text-white truncate">
            {item.colorOriginal ?? item.colorHex}
          </div>
          {justCopied && (
            <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-0.5">
              Just copied
            </div>
          )}
        </div>
      </div>
    )
  }

  // LINKS ROW (rounded-square favicon + bold title + sky-blue URL)
  if (item.column === 'links') {
    const cleanUrl = (() => {
      try {
        const u = new URL(item.linkUrl ?? '')
        const p = u.pathname !== '/' ? u.pathname : ''
        return `${u.hostname.replace(/^www\./, '')}${p}`
      } catch {
        return item.linkUrl ?? ''
      }
    })()

    return (
      <div {...handleCommon} className={rowClasses}>
        <div className="w-9 h-9 rounded-[10px] bg-zinc-900/90 dark:bg-white/[0.1] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
          {item.linkFavicon && !faviconError ? (
            <img
              src={item.linkFavicon}
              alt=""
              className="w-5 h-5 object-contain"
              onError={() => setFaviconError(true)}
            />
          ) : (
            <Globe className="w-4 h-4 text-green-500 dark:text-green-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium leading-[1.3] text-zinc-900 dark:text-white truncate">
            {item.linkTitle || cleanUrl}
          </div>
          <div className="text-[12px] leading-[1.3] text-green-600 dark:text-[#4ade80] truncate mt-0.5">
            {cleanUrl}
          </div>
        </div>
      </div>
    )
  }

  // FILES ROW (real Windows icon / folder / stack + filename or "N Items")
  if (item.contentType === 'files' && item.fileMeta && item.column === 'files') {
    const files = item.fileMeta
    const stacked = files.slice(0, 3)
    const label =
      files.length > 1 ? `${files.length} Items` : middleTruncate(files[0].name, 22)

    return (
      <div {...handleCommon} className={rowClasses}>
        <div className="flex items-center shrink-0">
          {stacked.map((f, idx) => (
            <div
              key={f.path}
              style={{ zIndex: stacked.length - idx }}
              className={`w-8 h-8 rounded-[9px] flex items-center justify-center overflow-hidden shrink-0 ${
                idx > 0
                  ? '-ml-4 ring-1 ring-black/15 dark:ring-black/40 bg-white dark:bg-[#242429]'
                  : 'bg-black/[0.04] dark:bg-white/[0.08]'
              }`}
            >
              {fileIcons[idx] ? (
                <img src={fileIcons[idx]!} alt={f.name} className="w-7 h-7 object-contain" />
              ) : f.isDirectory ? (
                <Folder className="w-5 h-5 text-green-500" />
              ) : (
                <File className="w-5 h-5 text-zinc-500 dark:text-white/75" />
              )}
            </div>
          ))}
        </div>
        <span className="text-[13px] font-medium leading-[1.3] text-zinc-900 dark:text-white truncate flex-1">
          {label}
        </span>
      </div>
    )
  }

  // MEDIA LIST ROW (when Media is in List view, or shown inside History)
  if (item.contentType === 'image' || item.column === 'media') {
    const first = item.fileMeta?.[0]
    const isVideo = first?.kind === 'video'
    const isAudio = first?.kind === 'audio'
    const rawName =
      item.contentType === 'image'
        ? `Screenshot_${item.imageWidth ?? 0}x${item.imageHeight ?? 0}.png`
        : first?.name ?? 'Media'

    return (
      <div {...handleCommon} className={rowClasses}>
        <div className="relative w-9 h-9 rounded-[10px] overflow-hidden bg-black/[0.06] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
          {isAudio && fileIcons[0] ? (
            <img src={fileIcons[0]} alt="" className="w-8 h-8 object-contain" />
          ) : thumbUrl ? (
            <>
              <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
              {isVideo && (
                <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-black/75 text-white flex items-center justify-center">
                  <Play className="w-2 h-2 fill-current ml-0.5" />
                </span>
              )}
            </>
          ) : isAudio ? (
            <Music className="w-4 h-4 text-emerald-500" />
          ) : isVideo ? (
            <Film className="w-4 h-4 text-purple-500" />
          ) : (
            <ImageIcon className="w-4 h-4 text-zinc-400 dark:text-white/70" />
          )}
        </div>
        <span className="text-[13px] font-medium leading-[1.3] text-zinc-900 dark:text-white line-clamp-2 break-words flex-1">
          {middleTruncate(rawName, 30)}
        </span>
      </div>
    )
  }

  // TEXT ROW (clean rounded-square icon + 2-line text)
  return (
    <div {...handleCommon} className={rowClasses}>
      <div className="w-8 h-8 rounded-[9px] bg-black/[0.04] dark:bg-white/[0.08] border border-black/[0.05] dark:border-white/[0.06] flex items-center justify-center shrink-0 overflow-hidden">
        {sourceAppIcon ? (
          <img
            src={sourceAppIcon}
            alt={item.sourceApp ?? ''}
            className="w-6 h-6 object-contain"
          />
        ) : (
          <AlignLeft className="w-4 h-4 text-zinc-400 dark:text-white/55" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-[1.35] text-zinc-800 dark:text-white line-clamp-2 break-words">
          {middleTruncate(item.text ?? '', 46)}
        </p>
        {justCopied && (
          <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-0.5">
            Just copied
          </div>
        )}
      </div>
    </div>
  )
}
