import { Palette } from 'lucide-react'
import { useEffect, useState } from 'react'
import { DEFAULT_PALETTE } from '../../../data/palettes'
import { alphaOf, hexToRgba, packRGBA, rgbaToCss, rgbaToHex, unpackRGBA, uniqueColors } from '../../../lib/pixels'
import type { RGBA } from '../../../types'

interface ColorPanelProps {
  color: RGBA
  onColor: (c: RGBA) => void
  pixels: readonly RGBA[]
  recent: RGBA[]
}

function Swatch({ color, active, onClick }: { color: RGBA; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={rgbaToHex(color, alphaOf(color) < 255)}
      aria-label={`색상 ${rgbaToHex(color, alphaOf(color) < 255)}`}
      aria-pressed={active}
      className={`checkerboard relative aspect-square w-full overflow-hidden rounded-md ring-offset-2 ring-offset-ink-850 transition-transform hover:scale-110 ${
        active ? 'ring-2 ring-white' : 'ring-1 ring-black/40'
      }`}
    >
      <span className="absolute inset-0" style={{ background: rgbaToCss(color) }} />
    </button>
  )
}

/** 우측: 현재 색 · 컬러 피커 · 팔레트 */
export function ColorPanel({ color, onColor, pixels, recent }: ColorPanelProps) {
  const [hexText, setHexText] = useState(rgbaToHex(color))
  useEffect(() => setHexText(rgbaToHex(color)), [color])
  const [r, g, b, a] = unpackRGBA(color)
  const textureColors = uniqueColors(pixels, 24)

  const commitHex = (raw: string) => {
    const c = hexToRgba(raw)
    if (c == null) return setHexText(rgbaToHex(color))
    const [nr, ng, nb] = unpackRGBA(c)
    onColor(packRGBA(nr, ng, nb, raw.replace('#', '').length === 8 ? alphaOf(c) : a))
  }

  return (
    <section className="panel space-y-4 p-4" aria-labelledby="color-panel-title">
      <h2 id="color-panel-title" className="panel-title">
        <Palette className="size-3.5" aria-hidden />
        색상
      </h2>

      <div className="flex items-center gap-3">
        <span className="checkerboard relative size-14 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10">
          <span className="absolute inset-0" style={{ background: rgbaToCss(color) }} />
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={hexText}
              onChange={(e) => setHexText(e.target.value)}
              onBlur={(e) => commitHex(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && commitHex((e.target as HTMLInputElement).value)}
              className="input py-1.5 font-mono text-xs uppercase"
              aria-label="HEX 색상 코드"
              spellCheck={false}
            />
            <input
              type="color"
              value={rgbaToHex(color)}
              onChange={(e) => {
                const c = hexToRgba(e.target.value)
                if (c != null) {
                  const [nr, ng, nb] = unpackRGBA(c)
                  onColor(packRGBA(nr, ng, nb, a === 0 ? 255 : a))
                }
              }}
              className="h-8 w-11 shrink-0 cursor-pointer rounded-md border border-ink-600 bg-ink-900 p-0.5"
              aria-label="컬러 피커"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-ink-300">
            <span className="w-10 shrink-0">불투명</span>
            <input
              type="range"
              min={0}
              max={255}
              value={a}
              onChange={(e) => onColor(packRGBA(r, g, b, Number(e.target.value)))}
              className="flex-1"
              aria-label="불투명도"
            />
            <span className="w-9 text-right font-mono tabular-nums">{Math.round((a / 255) * 100)}%</span>
          </label>
        </div>
      </div>

      {textureColors.length ? (
        <div>
          <h3 className="mb-1.5 text-xs font-semibold text-ink-400">이 텍스처에 쓰인 색</h3>
          <div className="grid grid-cols-8 gap-1.5">
            {textureColors.map((c) => (
              <Swatch key={`t${c}`} color={c} active={c === color} onClick={() => onColor(c)} />
            ))}
          </div>
        </div>
      ) : null}

      {recent.length ? (
        <div>
          <h3 className="mb-1.5 text-xs font-semibold text-ink-400">최근 사용</h3>
          <div className="grid grid-cols-8 gap-1.5">
            {recent.map((c) => (
              <Swatch key={`r${c}`} color={c} active={c === color} onClick={() => onColor(c)} />
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <h3 className="mb-1.5 text-xs font-semibold text-ink-400">기본 팔레트</h3>
        <div className="grid grid-cols-8 gap-1.5">
          {DEFAULT_PALETTE.map((hex) => {
            const c = hexToRgba(hex)!
            return <Swatch key={hex} color={c} active={c === color} onClick={() => onColor(c)} />
          })}
        </div>
      </div>
    </section>
  )
}
