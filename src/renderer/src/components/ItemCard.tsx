import React, { useEffect, useMemo, useState } from 'react'
import { native } from '@lib/native'
import {
  Code2,
  File,
  Film,
  Folder,
  Globe,
  Image as ImageIcon,
  Music,
  Pin,
  Play,
  Sparkles
} from 'lucide-react'
import type { ClipboardItem, FileEntryMeta } from '@shared/types'
import { formatBytes, formatRelativeTime, highlightCode } from '../utils/format'

interface ItemCardProps {
  item: ClipboardItem
  selected: boolean
  viewMode: 'list' | 'grid'
  isPremium: boolean
  onSelect: () => void
  onCopy: (item: ClipboardItem) => void
  onContextMenu: (e: React.MouseEvent, item: ClipboardItem) => void
  onHoverChange: (item: ClipboardItem | null) => void
}

const imageCache = new Map<string, string>()
const fileIconCache = new Map<string, string | null>()
const langIconCache = new Map<string, string | null>()

function useFileIcons(files: FileEntryMeta[] | null | undefined, maxCount = 3): Array<string | null> {
  const slice = useMemo(() => (files ? files.slice(0, maxCount) : []), [files, maxCount])
  const sliceKey = slice.map((f) => `${f.path}|${f.isDirectory ? 1 : 0}`).join('::')

  const [icons, setIcons] = useState<Array<string | null>>(() =>
    slice.map((f) => fileIconCache.get(f.path) ?? null)
  )

  useEffect(() => {
    if (slice.length === 0) {
      setIcons([])
      return
    }
    let cancelled = false
    Promise.all(
      slice.map(async (f) => {
        if (fileIconCache.has(f.path)) {
          return fileIconCache.get(f.path) ?? null
        }
        const url = await native.getFileIcon(f.path, f.isDirectory)
        fileIconCache.set(f.path, url)
        return url
      })
    )
      .then((resolved) => {
        if (!cancelled) setIcons(resolved)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sliceKey])

  return icons
}

function useLanguageIcon(language: string | null | undefined): string | null {
  const [iconUrl, setIconUrl] = useState<string | null>(() =>
    language ? langIconCache.get(language) ?? null : null
  )

  useEffect(() => {
    if (!language) {
      setIconUrl(null)
      return
    }
    if (langIconCache.has(language)) {
      setIconUrl(langIconCache.get(language) ?? null)
      return
    }
    let cancelled = false
    native
      .getLanguageIcon(language)
      .then((url) => {
        langIconCache.set(language, url)
        if (!cancelled) setIconUrl(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [language])

  return iconUrl
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  selected,
  viewMode,
  isPremium,
  onSelect,
  onCopy,
  onContextMenu,
  onHoverChange
}) => {
  const [thumbUrl, setThumbUrl] = useState<string | null>(() => {
    const key = item.thumbnailPath ?? item.imagePath
    return key ? imageCache.get(key) ?? null : null
  })
  const [faviconError, setFaviconError] = useState(false)

  const fileIcons = useFileIcons(item.contentType === 'files' ? item.fileMeta : null, 3)
  const languageIcon = useLanguageIcon(item.column === 'code' ? item.codeLanguage : null)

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
          imageCache.set(key, url)
          setThumbUrl(url)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [item.thumbnailPath, item.imagePath])

  const highlightedCode = useMemo(() => {
    if (item.column !== 'code' || !item.text || !isPremium) return null
    const snippet = item.text.split(/\r?\n/).slice(0, viewMode === 'grid' ? 6 : 4).join('\n')
    return highlightCode(snippet.slice(0, 600), item.codeLanguage)
  }, [item.column, item.text, item.codeLanguage, isPremium, viewMode])

  const isGrid = viewMode === 'grid'
  // 32px in list view, 48px in grid view (sharp on high-DPI)
  const logoSizeClass = isGrid ? 'w-12 h-12' : 'w-8 h-8'

  const renderBody = () => {
    // 1. Colors
    if (item.column === 'colors' && item.colorHex) {
      return (
        <div className={`flex ${isGrid ? 'flex-col gap-2' : 'items-center gap-3'}`}>
          <div
            className={`${
              isGrid ? 'w-full h-16' : 'w-10 h-10 shrink-0'
            } rounded-lg border border-black/15 dark:border-white/15 shadow-inner`}
            style={{ backgroundColor: item.colorHex }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {item.colorOriginal ?? item.colorHex}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-medium shrink-0">
                {item.colorFormat ?? 'COLOR'}
              </span>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
              {item.colorHex} · Right-click for formats
            </div>
          </div>
        </div>
      )
    }

    // 2. Code (with real Devicon language logo next to the language badge)
    if (item.column === 'code' && item.text) {
      return (
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2">
            {languageIcon ? (
              <img
                src={languageIcon}
                alt={item.codeLanguage ?? 'code'}
                className="w-4 h-4 object-contain shrink-0"
              />
            ) : (
              <Code2 className="w-4 h-4 text-[#16A34A] dark:text-[#4ADE80] shrink-0" />
            )}
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#16A34A]/10 dark:bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] font-semibold">
              {item.codeLanguage ?? 'code'}
            </span>
          </div>
          <div className="clipstack-code rounded-[8px] bg-[#f5f5f7] dark:bg-[#1c1c1e] border border-black/[0.07] dark:border-white/[0.08] px-2.5 py-1.5 overflow-hidden">
            {highlightedCode ? (
              <pre className="text-[11px] leading-snug overflow-hidden whitespace-pre-wrap break-all line-clamp-4">
                <code
                  className={`hljs language-${item.codeLanguage ?? 'plaintext'}`}
                  dangerouslySetInnerHTML={{ __html: highlightedCode }}
                />
              </pre>
            ) : (
              <pre className="text-[11px] leading-snug font-mono text-zinc-700 dark:text-zinc-300 overflow-hidden whitespace-pre-wrap break-all line-clamp-4">
                {item.text.slice(0, 400)}
              </pre>
            )}
          </div>
        </div>
      )
    }

    // 3. Links
    if (item.column === 'links') {
      const cleaned = Boolean(item.linkOriginalUrl && item.linkOriginalUrl !== item.linkUrl)
      return (
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700/70 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
            {item.linkFavicon && !faviconError ? (
              <img
                src={item.linkFavicon}
                alt=""
                className="w-4 h-4 object-contain"
                onError={() => setFaviconError(true)}
              />
            ) : (
              <Globe className="w-4 h-4 text-green-500 dark:text-green-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {item.linkTitle || item.linkUrl}
              </span>
              {cleaned && (
                <span
                  title="Tracking parameters stripped"
                  className="inline-flex items-center gap-0.5 text-[9.5px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-medium shrink-0"
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  Clean
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-green-600 dark:text-green-400/90 truncate mt-0.5">
              {item.linkUrl}
            </div>
          </div>
        </div>
      )
    }

    // 4. Media (images & videos show real thumbnails; audio files show their Windows file icon at 32px/48px)
    if (item.contentType === 'image' || item.column === 'media') {
      const count = item.fileMeta?.length ?? 1
      const firstMedia = item.fileMeta?.[0]
      const isAudio = firstMedia?.kind === 'audio'
      const isVideo = firstMedia?.kind === 'video'
      const audioIcon = isAudio ? fileIcons[0] : null

      return (
        <div className={`flex ${isGrid ? 'flex-col gap-2' : 'items-center gap-3'} min-w-0`}>
          {isAudio ? (
            <div className={`${logoSizeClass} shrink-0 flex items-center justify-center`}>
              {audioIcon ? (
                <img
                  src={audioIcon}
                  alt={firstMedia?.name ?? 'Audio'}
                  className={`${logoSizeClass} object-contain`}
                />
              ) : (
                <Music className="w-6 h-6 text-emerald-400" />
              )}
            </div>
          ) : (
            <div
              className={`relative ${
                isGrid ? 'w-full h-28' : 'w-14 h-12 shrink-0'
              } rounded-lg bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden`}
            >
              {thumbUrl ? (
                <>
                  <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
                  {isVideo && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center">
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      </span>
                    </span>
                  )}
                </>
              ) : isVideo ? (
                <Film className="w-5 h-5 text-purple-400" />
              ) : (
                <ImageIcon className="w-5 h-5 text-pink-400" />
              )}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {item.contentType === 'image'
                ? 'Clipboard Image'
                : count === 1
                  ? firstMedia?.name ?? 'Media file'
                  : `${count} media files`}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              {item.imageWidth && item.imageHeight
                ? `${item.imageWidth} × ${item.imageHeight} px · PNG`
                : item.fileMeta
                  ? item.fileMeta
                      .slice(0, 3)
                      .map((f) => f.name)
                      .join(', ')
                  : 'Media'}
            </div>
          </div>
        </div>
      )
    }

    // 5. Files (real Windows / Material Icon Theme logos at 32px List / 48px Grid;
    //    multi-file items show first 3 logos overlapped as a stack + "+N" badge)
    if (item.contentType === 'files' && item.fileMeta) {
      const files = item.fileMeta
      const folderCount = files.filter((f) => f.isDirectory).length
      const fileCount = files.length - folderCount
      const totalSize = files.reduce((sum, f) => sum + (f.size || 0), 0)
      const label =
        files.length === 1
          ? files[0].name
          : [
              fileCount > 0 ? `${fileCount} file${fileCount === 1 ? '' : 's'}` : '',
              folderCount > 0 ? `${folderCount} folder${folderCount === 1 ? '' : 's'}` : ''
            ]
              .filter(Boolean)
              .join(', ')

      const stackedFiles = files.slice(0, 3)
      const extraCount = Math.max(0, files.length - 3)

      return (
        <div className={`flex ${isGrid ? 'flex-col gap-2.5' : 'items-center gap-3'} min-w-0`}>
          {/* Single logo OR overlapped 3-logo stack + "+N" badge */}
          <div className="flex items-center shrink-0">
            <div className="flex items-center">
              {stackedFiles.map((f, idx) => {
                const iconUrl = fileIcons[idx]
                return (
                  <div
                    key={f.path}
                    style={{ zIndex: stackedFiles.length - idx }}
                    className={`${logoSizeClass} ${
                      idx > 0 ? (isGrid ? '-ml-4' : '-ml-3') : ''
                    } rounded-lg flex items-center justify-center bg-zinc-100/90 dark:bg-zinc-900/90 ring-2 ring-white dark:ring-zinc-900 overflow-hidden shrink-0`}
                  >
                    {iconUrl ? (
                      <img
                        src={iconUrl}
                        alt={f.name}
                        className={`${logoSizeClass} object-contain p-0.5`}
                      />
                    ) : f.isDirectory ? (
                      <Folder className="w-5 h-5 text-amber-400" />
                    ) : (
                      <File className="w-5 h-5 text-zinc-400" />
                    )}
                  </div>
                )
              })}
            </div>
            {extraCount > 0 && (
              <span className="-ml-1.5 z-10 inline-flex items-center justify-center px-1.5 h-5 rounded-full bg-[#16A34A] dark:bg-[#22C55E] text-white text-[10px] font-semibold shadow-sm ring-2 ring-white dark:ring-[#262629]">
                +{extraCount}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {label}
              </span>
              {files.length > 1 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-semibold shrink-0">
                  {files.length}
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              {files.length === 1
                ? `${files[0].isDirectory ? 'Folder' : formatBytes(files[0].size)} · ${files[0].path}`
                : `${files
                    .slice(0, 3)
                    .map((f) => f.name)
                    .join(', ')}${files.length > 3 ? ` +${files.length - 3} more` : ''}${
                    totalSize > 0 ? ` · ${formatBytes(totalSize)}` : ''
                  }`}
            </div>
          </div>
        </div>
      )
    }

    // 6. Plain Text / HTML
    return (
      <div className="min-w-0">
        <p
          className={`text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words ${
            isGrid ? 'line-clamp-5' : 'line-clamp-2'
          }`}
        >
          {item.text ?? ''}
        </p>
      </div>
    )
  }

  return (
    <div
      data-item-id={item.id}
      onClick={() => {
        onSelect()
        onCopy(item)
      }}
      onContextMenu={(e) => {
        onSelect()
        onContextMenu(e, item)
      }}
      onMouseEnter={() => {
        onSelect()
        onHoverChange(item)
      }}
      onMouseLeave={() => onHoverChange(null)}
      className={`cs-card group relative rounded-[10px] border px-3 py-2.5 cursor-pointer ${
        selected
          ? 'border-[#16A34A]/60 dark:border-[#22C55E]/65 bg-[#16A34A]/[0.08] dark:bg-[#22C55E]/[0.16]'
          : 'border-black/[0.07] dark:border-white/[0.07] bg-white dark:bg-[#262629] hover:border-black/[0.14] dark:hover:border-white/[0.14]'
      } ${isGrid ? 'flex flex-col justify-between min-h-[132px]' : ''}`}
    >
      {renderBody()}

      {/* Card metadata footer */}
      <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-black/[0.06] dark:border-white/[0.07] text-[10.5px] text-[#86868b]">
        <div className="flex items-center gap-1.5 min-w-0">
          {item.pinned && (
            <span className="inline-flex items-center gap-0.5 text-[#16A34A] dark:text-[#4ADE80] font-medium">
              <Pin className="w-2.5 h-2.5 fill-current" />
              Pinned
            </span>
          )}
          {item.sourceApp && (
            <span className="truncate max-w-[130px] px-1.5 py-0.2 rounded bg-black/[0.05] dark:bg-white/[0.07] text-[#6e6e73] dark:text-[#98989d]">
              {item.sourceApp}
            </span>
          )}
          {item.contentType === 'html' && (
            <span className="text-[9.5px] uppercase tracking-wider text-zinc-400">HTML</span>
          )}
        </div>
        <span className="shrink-0 tabular-nums">{formatRelativeTime(item.updatedAt)}</span>
      </div>
    </div>
  )
}
