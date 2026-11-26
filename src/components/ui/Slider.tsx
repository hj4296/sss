import { useId } from 'react'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  format?: (value: number) => string
  disabled?: boolean
  hint?: string
}

export function Slider({ label, value, min, max, step, onChange, format, disabled, hint }: SliderProps) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className={disabled ? 'opacity-45' : undefined}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm text-ink-200">
          {label}
        </label>
        <span className="rounded bg-ink-900 px-1.5 py-0.5 font-mono text-xs text-grass-300 tabular-nums">
          {format ? format(value) : value.toFixed(2)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-ink-700 disabled:cursor-not-allowed"
        style={{
          background: `linear-gradient(to right, var(--color-grass-500) ${pct}%, var(--color-ink-700) ${pct}%)`,
        }}
      />
      {hint ? <p className="mt-1 text-xs text-ink-400">{hint}</p> : null}
    </div>
  )
}
