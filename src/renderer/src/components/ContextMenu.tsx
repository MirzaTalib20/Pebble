import React, { useEffect, useState } from 'react'
import { native } from '@lib/native'
import { Copy, FileText, Palette, Pin, PinOff, Trash2, ChevronRight } from 'lucide-react'
import type { ClipboardItem, ColorFormatOption } from '@shared/types'

interface ContextMenuProps {
  item: ClipboardItem
  x: number
  y: number
  onClose: () => void
  onCopy: (item: ClipboardItem) => void
  onCopyPlainText: (item: ClipboardItem) => void
  onCopyCustomText: (item: ClipboardItem, text: string) => void
  onTogglePin: (item: ClipboardItem) => void
  onDelete: (item: ClipboardItem) => void
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  item,
  x,
  y,
  onClose,
  onCopy,
  onCopyPlainText,
  onCopyCustomText,
  onTogglePin,
  onDelete
}) => {
  const [showColorSub, setShowColorSub] = useState(false)
  const [colorFormats, setColorFormats] = useState<ColorFormatOption[]>([])

  useEffect(() => {
    if (item.column === 'colors' && (item.colorOriginal || item.colorHex)) {
      native
        .convertColor(item.colorOriginal ?? item.colorHex ?? '')
        .then(setColorFormats)
        .catch(() => setColorFormats([]))
    }
  }, [item])

  useEffect(() => {
    const handleClick = () => onClose()
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('click', handleClick)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('click', handleClick)
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  // Clamp position inside viewport
  const menuW = 196
  const menuH = item.column === 'colors' ? 210 : 176
  const left = Math.min(x, window.innerWidth - menuW - 8)
  const top = Math.min(y, window.innerHeight - menuH - 8)

  const subOnLeft = left + menuW + 224 > window.innerWidth

  return (
    <div
      className="glass-popover animate-popover-in fixed z-50 w-48 rounded-[12px] p-1 text-xs text-zinc-800 dark:text-white/90"
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] hover:bg-green-500/15 dark:hover:bg-[#4ade80]/20 hover:text-zinc-950 dark:hover:text-white transition-colors duration-150 text-left"
        onClick={() => {
          onCopy(item)
          onClose()
        }}
      >
        <Copy className="w-3.5 h-3.5 opacity-75" />
        <span>Copy</span>
      </button>

      {item.contentType !== 'image' && (
        <button
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] hover:bg-[#4ea1ff]/25 hover:text-white transition-colors duration-150 text-left"
          onClick={() => {
            onCopyPlainText(item)
            onClose()
          }}
        >
          <FileText className="w-3.5 h-3.5 opacity-75" />
          <span>Copy as plain text</span>
        </button>
      )}

      {item.column === 'colors' && (
        <div
          className="relative"
          onMouseEnter={() => setShowColorSub(true)}
          onMouseLeave={() => setShowColorSub(false)}
        >
          <button
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[#4ea1ff]/25 hover:text-white transition-colors duration-150 text-left"
            onClick={() => setShowColorSub((s) => !s)}
          >
            <span className="flex items-center gap-2.5">
              <Palette className="w-3.5 h-3.5 opacity-75" />
              <span>Copy as...</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          </button>

          {showColorSub && colorFormats.length > 0 && (
            <div
              className="glass-popover animate-popover-in absolute top-0 w-56 max-h-64 overflow-y-auto rounded-[12px] p-1"
              style={{
                left: subOnLeft ? undefined : '100%',
                right: subOnLeft ? '100%' : undefined,
                marginLeft: subOnLeft ? 0 : 4,
                marginRight: subOnLeft ? 4 : 0
              }}
            >
              {colorFormats.map((fmt) => (
                <button
                  key={fmt.id}
                  className="w-full flex flex-col px-2.5 py-1.5 rounded-[7px] hover:bg-[#4ea1ff]/25 text-left transition-colors duration-150"
                  onClick={() => {
                    onCopyCustomText(item, fmt.value)
                    onClose()
                  }}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-white/45">
                    {fmt.label}
                  </span>
                  <span className="font-mono text-[11px] truncate text-zinc-800 dark:text-white/90">
                    {fmt.value}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="my-1 mx-1 border-t border-black/[0.08] dark:border-white/[0.09]" />

      <button
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] hover:bg-[#4ea1ff]/25 hover:text-white transition-colors duration-150 text-left"
        onClick={() => {
          onTogglePin(item)
          onClose()
        }}
      >
        {item.pinned ? (
          <>
            <PinOff className="w-3.5 h-3.5 opacity-75" />
            <span>Unpin</span>
          </>
        ) : (
          <>
            <Pin className="w-3.5 h-3.5 opacity-75" />
            <span>Pin to top</span>
          </>
        )}
      </button>

      <button
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] hover:bg-red-500/25 text-red-400 hover:text-red-300 transition-colors duration-150 text-left"
        onClick={() => {
          onDelete(item)
          onClose()
        }}
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Delete</span>
      </button>
    </div>
  )
}
