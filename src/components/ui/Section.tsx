import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'

interface SectionProps {
  title: string
  icon?: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  right?: ReactNode
}

/** 접었다 펼 수 있는 패널 섹션 */
export function Section({ title, icon, children, defaultOpen = true, right }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="panel">
      <div className="flex items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-2 text-left"
          aria-expanded={open}
        >
          {icon}
          <h3 className="text-sm font-bold text-ink-100">{title}</h3>
          <ChevronDown className={`ml-auto size-4 text-ink-400 transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden />
        </button>
        {right}
      </div>
      {open ? <div className="space-y-4 border-t border-ink-700/70 px-4 pt-3 pb-4">{children}</div> : null}
    </section>
  )
}
