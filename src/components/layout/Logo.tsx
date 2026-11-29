import { SITE } from '../../config/site'

/** 픽셀 모루 + 초록 불꽃 로고 (public/favicon.* 과 같은 그림) */
const LOGO_ROWS = [
  'xx............xx',
  'x..............x',
  '........g.......',
  '.......gG.......',
  '......gGHg..c...',
  '......gHHG......',
  '.......GG.......',
  '..LLLLLLLLLLL...',
  '.LMMMMMMMMMMMD..',
  '..DDMMMMMMMMD...',
  '.....MMMMMD.....',
  '.....DMMMDD.....',
  '....LMMMMMMD....',
  '...LMMMMMMMMD...',
  'x..DDDDDDDDDD..x',
  'xx............xx',
]
const LOGO_PAL: Record<string, string> = { 'L': '#d6deeb', 'M': '#96a2b8', 'D': '#566178', 'g': '#22c55e', 'G': '#4ade80', 'H': '#dcfce7', 'c': '#67e8f9' }

export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden>
      <path fill="#131a28" d="M2 0h12v1h1v1h1v12h-1v1h-1v1H2v-1H1v-1H0V2h1V1h1z" />
      {LOGO_ROWS.flatMap((row, y) =>
        [...row].map((c, x) => (LOGO_PAL[c] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={LOGO_PAL[c]} /> : null)),
      )}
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
