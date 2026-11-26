import { Megaphone } from 'lucide-react'

/**
 * 광고 자리 (추후 애드센스 등 연결용 자리 표시).
 * 실제 광고 코드를 넣을 때는 이 컴포넌트 안에서 스크립트를 불러오면 됩니다.
 */
export function AdSlot({ label = '광고 영역', className = '' }: { label?: string; className?: string }) {
  return (
    <aside
      aria-label={label}
      className={`flex min-h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-ink-600 bg-ink-850/60 px-4 py-6 text-sm text-ink-400 ${className}`}
    >
      <Megaphone className="size-4" aria-hidden />
      <span>{label} · 후원 배너가 들어갈 자리입니다</span>
    </aside>
  )
}
