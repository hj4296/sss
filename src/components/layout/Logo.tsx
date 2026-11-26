import { SITE } from '../../config/site'

/** 픽셀 잔디 블록 로고 */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden>
      <rect width="16" height="16" rx="3" fill="#131a28" />
      <rect x="3" y="3" width="10" height="4" fill="#4ade80" />
      <rect x="3" y="7" width="10" height="6" fill="#8b5a2b" />
      <rect x="4" y="8" width="2" height="2" fill="#6b4220" />
      <rect x="9" y="10" width="2" height="2" fill="#6b4220" />
      <rect x="5" y="3" width="2" height="2" fill="#86efac" />
      <rect x="10" y="5" width="2" height="2" fill="#22c55e" />
      <rect x="3" y="7" width="2" height="1" fill="#22c55e" />
      <rect x="8" y="7" width="1" height="2" fill="#22c55e" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-none">
        <span className="block text-[15px] font-black tracking-tight text-white">{SITE.name}</span>
        <span className="block font-pixel text-[8px] tracking-wider text-grass-400">{SITE.shortName}</span>
      </span>
    </span>
  )
}
