interface ToggleProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  description?: string
}

export function Toggle({ label, checked, onChange, description }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left"
    >
      <span>
        <span className="block text-sm text-ink-100">{label}</span>
        {description ? <span className="block text-xs text-ink-400">{description}</span> : null}
      </span>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
          checked ? 'border-grass-500 bg-grass-500/80' : 'border-ink-500 bg-ink-700'
        }`}
        aria-hidden
      >
        <span
          className={`inline-block size-4 rounded-sm bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  )
}
