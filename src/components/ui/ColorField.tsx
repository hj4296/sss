import { useEffect, useId, useState } from 'react'
import { hexToRgba, rgbaToHex } from '../../lib/pixels'

interface ColorFieldProps {
  label: string
  value: string
  onChange: (hex: string) => void
}

/** 컬러 피커 + HEX 직접 입력 */
export function ColorField({ label, value, onChange }: ColorFieldProps) {
  const id = useId()
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])

  const commit = (raw: string) => {
    const c = hexToRgba(raw)
    if (c != null) onChange(rgbaToHex(c))
    else setText(value)
  }

  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="flex-1 text-sm text-ink-200">
        {label}
      </label>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit((e.target as HTMLInputElement).value)
        }}
        className="w-24 rounded-md border border-ink-600 bg-ink-900 px-2 py-1 font-mono text-xs text-ink-100 uppercase focus:border-grass-500 focus:outline-none"
        aria-label={`${label} HEX 값`}
        spellCheck={false}
      />
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-10 cursor-pointer rounded-md border border-ink-600 bg-ink-900 p-0.5"
      />
    </div>
  )
}
