import React, { useEffect, useState } from 'react'
import { Folder, File, Globe, Image as ImageIcon, Film, Music } from 'lucide-react'
import type { ClipboardItem, ColorFormatOption } from '@shared/types'
import { formatBytes, formatRelativeTime, highlightCodeAsync } from '../utils/format'

interface PreviewOverlayProps {
  item: ClipboardItem
  anchorRect?: DOMRect | null
  isPremium: boolean
}

export const PreviewOverlay: React.FC<PreviewOverlayProps> = ({
  item,
  anchorRect,
  isPremium
}) => {
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null)
  const [colorFormats, setColorFormats] = useState<ColorFormatOption[]>([])
  const [langIcon, setLangIcon] = useState<string | null>(null)
  const [fileIcons, setFileIcons] = useState<Record<string, string>>({})
  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null)

  useEffect(() => {
    setHighlightedHtml(null)
    if (item.column !== 'code' || !item.text || !isPremium) return
    let cancelled = false
    highlightCodeAsync(item.text.slice(0, 12000), item.codeLanguage)
      .then((html) => {
        if (!cancelled) setHighlightedHtml(html)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [item.column, item.text, item.codeLanguage, isPremium])

  useEffect(() => {
    setLangIcon(null)
    if (item.column === 'code' && item.codeLanguage) {
      window.clipstack
        .getLanguageIcon(item.codeLanguage)
        .then(setLangIcon)
        .catch(() => setLangIcon(null))
    }
  }, [item.column, item.codeLanguage])

  useEffect(() => {
    if (item.contentType !== 'files' || !item.fileMeta) {
      setFileIcons({})
      return
    }
    let cancelled = false
    Promise.all(
      item.fileMeta.slice(0, 20).map(async (f) => {
        const url = await window.clipstack.getFileIcon(f.path, f.isDirectory)
        return [f.path, url] as const
      })
    )
      .then((entries) => {
        if (cancelled) return
        const map: Record<string, string> = {}
        for (const [p, u] of entries) {
          if (u) map[p] = u
        }
        setFileIcons(map)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [item])

  useEffect(() => {
    setFullImageUrl(null)
    const targetPath =
      item.imagePath ?? item.fileMeta?.find((f) => f.kind === 'image')?.path ?? item.thumbnailPath
    if (targetPath && (item.contentType === 'image' || item.column === 'media' || item.thumbnailPath)) {
      window.clipstack
        .getImageDataUrl(targetPath)
        .then(setFullImageUrl)
        .catch(() => setFullImageUrl(null))
    }
  }, [item])

  useEffect(() => {
    if (item.column === 'colors' && (item.colorOriginal || item.colorHex)) {
      window.clipstack
        .convertColor(item.colorOriginal ?? item.colorHex ?? '')
        .then(setColorFormats)
        .catch(() => setColorFormats([]))
    } else {
      setColorFormats([])
    }
  }, [item])

  // Position anchored beside the hovered card (CopyHaste style), flipping left/right to stay in bounds
  const vw = window.innerWidth
  const vh = window.innerHeight
  const previewW = Math.min(390, vw - 24)
  const previewMaxH = Math.min(380, vh - 24)

  let posStyle: React.CSSProperties
  if (anchorRect && vw >= 640) {
    const gap = 10
    const fitsRight = anchorRect.right + gap + previewW <= vw - 12
    const fitsLeft = anchorRect.left - gap - previewW >= 12
    const left = fitsRight
      ? anchorRect.right + gap
      : fitsLeft
        ? anchorRect.left - gap - previewW
        : Math.max(12, Math.min(vw - previewW - 12, anchorRect.left))
    const top = Math.max(12, Math.min(vh - previewMaxH - 12, anchorRect.top - 8))
    posStyle = { left, top, width: previewW, maxHeight: previewMaxH }
  } else {
    // Narrow compact mode: center cleanly near bottom/middle
    posStyle = {
      left: Math.max(12, Math.round((vw - previewW) / 2)),
      top: Math.max(64, Math.min(vh - previewMaxH - 12, Math.round((vh - previewMaxH) / 2))),
      width: previewW,
      maxHeight: previewMaxH
    }
  }

  return (
    <div
      style={posStyle}
      className="fixed z-40 pointer-events-none flex flex-col"
    >
      <div className="glass-popover animate-popover-in w-full max-h-full flex flex-col rounded-[16px] overflow-hidden text-zinc-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-black/[0.07] dark:border-white/[0.09] bg-black/[0.025] dark:bg-white/[0.03]">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-900 dark:text-white">
            <span className="uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-md bg-green-500/15 dark:bg-[#22C55E]/20 text-green-600 dark:text-[#4ADE80] font-semibold">
              {item.column}
            </span>
            {item.codeLanguage && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-500 dark:text-white/65">
                {langIcon && (
                  <img src={langIcon} alt={item.codeLanguage} className="w-4 h-4 object-contain" />
                )}
                {item.codeLanguage}
              </span>
            )}
            {item.sourceApp && (
              <span className="text-[11px] text-zinc-400 dark:text-white/45">from {item.sourceApp}</span>
            )}
          </div>
          <span className="text-[11px] text-zinc-400 dark:text-white/45">{formatRelativeTime(item.updatedAt)}</span>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto text-xs text-zinc-800 dark:text-white/90">
          {item.column === 'colors' && item.colorHex && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <div
                  className="w-20 h-20 rounded-xl shadow-inner border border-black/10 dark:border-white/15 shrink-0"
                  style={{ backgroundColor: item.colorHex }}
                />
                <div>
                  <div className="text-lg font-bold font-mono">{item.colorHex}</div>
                  <div className="text-zinc-500 dark:text-white/55 text-xs">
                    Original ({item.colorFormat}): <span className="font-mono">{item.colorOriginal}</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {colorFormats.slice(0, 14).map((fmt) => (
                  <div
                    key={fmt.id}
                    className="rounded-lg bg-black/[0.04] dark:bg-white/[0.05] px-2.5 py-1.5 border border-black/[0.06] dark:border-white/[0.08]"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-white/45 font-semibold">
                      {fmt.label}
                    </div>
                    <div className="font-mono text-[11px] truncate text-zinc-900 dark:text-white/90">{fmt.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {item.column === 'code' && item.text && (
            <div className="clipstack-code rounded-xl bg-zinc-100/90 dark:bg-black/45 p-3 border border-black/[0.07] dark:border-white/[0.08] overflow-x-auto">
              {isPremium && highlightedHtml ? (
                <pre className="text-[11.5px] leading-relaxed">
                  <code
                    className={`hljs language-${item.codeLanguage ?? 'plaintext'}`}
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                  />
                </pre>
              ) : (
                <pre className="text-[11.5px] leading-relaxed font-mono whitespace-pre-wrap break-all text-zinc-800 dark:text-white/85">
                  {item.text.slice(0, 12000)}
                </pre>
              )}
            </div>
          )}

          {item.column === 'links' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {item.linkFavicon ? (
                  <img src={item.linkFavicon} alt="" className="w-5 h-5 rounded" />
                ) : (
                  <Globe className="w-5 h-5 text-[#16A34A] dark:text-[#4ADE80]" />
                )}
                <div className="text-sm font-semibold">{item.linkTitle || 'Web Link'}</div>
              </div>
              <div className="font-mono text-[11px] break-all text-[#16A34A] dark:text-[#4ADE80] bg-[#16A34A]/10 dark:bg-[#22C55E]/15 rounded-[8px] p-2.5">
                {item.linkUrl}
              </div>
              {item.linkOriginalUrl && item.linkOriginalUrl !== item.linkUrl && (
                <div className="text-[11px] text-zinc-500">
                  <span className="font-semibold">Original (tracking removed):</span>
                  <div className="font-mono break-all opacity-75 mt-0.5">{item.linkOriginalUrl}</div>
                </div>
              )}
            </div>
          )}

          {(item.contentType === 'image' || item.column === 'media' || Boolean(fullImageUrl)) && fullImageUrl && (
            <div className="flex flex-col items-center gap-2">
              <img
                src={fullImageUrl}
                alt="Preview"
                className="max-h-72 max-w-full rounded-xl object-contain border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950"
              />
              {item.imageWidth && item.imageHeight && (
                <span className="text-[11px] text-zinc-400 font-mono">
                  {item.imageWidth} × {item.imageHeight} px
                </span>
              )}
            </div>
          )}

          {item.contentType === 'files' && item.fileMeta && (
            <div className="space-y-1.5 mt-2">
              <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                {item.fileMeta.length} item{item.fileMeta.length === 1 ? '' : 's'}
              </div>
              {item.fileMeta.slice(0, 20).map((f) => (
                <div
                  key={f.path}
                  className="flex items-center justify-between gap-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/70 px-2.5 py-1.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {fileIcons[f.path] ? (
                      <img
                        src={fileIcons[f.path]}
                        alt={f.name}
                        className="w-6 h-6 object-contain shrink-0"
                      />
                    ) : f.kind === 'folder' ? (
                      <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : f.kind === 'image' ? (
                      <ImageIcon className="w-4 h-4 text-pink-400 shrink-0" />
                    ) : f.kind === 'video' ? (
                      <Film className="w-4 h-4 text-purple-400 shrink-0" />
                    ) : f.kind === 'audio' ? (
                      <Music className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <File className="w-4 h-4 text-green-500 dark:text-green-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium truncate">{f.name}</div>
                      <div className="text-[10px] text-zinc-400 truncate font-mono">{f.path}</div>
                    </div>
                  </div>
                  {!f.isDirectory && (
                    <span className="text-[10px] text-zinc-400 font-mono shrink-0">
                      {formatBytes(f.size)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {item.column === 'text' && item.text && (
            <div className="whitespace-pre-wrap break-words leading-relaxed text-[12.5px] font-normal">
              {item.text.slice(0, 8000)}
              {item.text.length > 8000 && (
                <span className="text-zinc-400"> ... ({item.text.length.toLocaleString()} chars)</span>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-1.5 border-t border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] text-[10px] text-zinc-500 dark:text-white/45 text-center">
          Click or press Enter to copy · Hold Alt for instant preview
        </div>
      </div>
    </div>
  )
}
