import React, { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { native } from '@lib/native'

export const ToastApp: React.FC = () => {
  const [payload, setPayload] = useState<{ message: string; detail?: string }>({
    message: 'Copied'
  })
  const [key, setKey] = useState(0)

  useEffect(() => {
    const unsub = native.onToastMessage((data) => {
      setPayload(data)
      setKey((k) => k + 1)
    })
    return unsub
  }, [])

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-transparent">
      <div
        key={key}
        className="animate-toast-in flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/12 bg-[#1c1c1e]/95 text-[#f5f5f7] shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      >
        <span className="w-4 h-4 rounded-full bg-[#30d158]/20 text-[#30d158] flex items-center justify-center shrink-0">
          <Check className="w-3 h-3 stroke-[2.5]" />
        </span>
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <span>{payload.message}</span>
          {payload.detail && (
            <span className="text-[11px] text-[#98989d] font-normal truncate max-w-[130px]">
              · {payload.detail}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
