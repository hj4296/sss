import { Eye } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { TINT_PREVIEW } from '../../../data/textureRules'
import { pixelsToCanvas, setupHiDpiCanvas } from '../../../lib/canvasDraw'
import { multiplyTint, packRGBA, unpackRGBA } from '../../../lib/pixels'
import type { VanillaCatalog } from '../../../lib/vanilla/catalog'
import type { EditedTexture, RGBA, TextureDef } from '../../../types'

interface TexturePreviewProps {
  def: TextureDef
  pixels: readonly RGBA[]
  width: number
  height: number
  cart: Record<string, EditedTexture>
  catalog: VanillaCatalog
}

interface Img {
  pixels: readonly RGBA[]
  w: number
  h: number
}

const CSS_W = 360
const CSS_H = 150
const HUD = 'gui/sprites/hud/'

function shade(pixels: readonly RGBA[], f: number): RGBA[] {
  return pixels.map((c) => {
    const [r, g, b, a] = unpackRGBA(c)
    return a === 0 ? c : packRGBA(Math.round(r * f), Math.round(g * f), Math.round(b * f), a)
  })
}

/** 애니메이션 텍스처(세로로 긴 그림)는 첫 프레임만 */
const firstFrame = (img: Img): Img =>
  img.h > img.w ? { pixels: img.pixels.slice(0, img.w * img.w), w: img.w, h: img.w } : img

/** 게임 속 모습 미리보기: 블록은 입체 큐브, 아이템은 인벤토리 칸, HUD 아이콘은 체력 줄처럼 */
export function TexturePreview({ def, pixels, width, height, cart, catalog }: TexturePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tint, setTint] = useState(true)

  const isGrassSide = def.id === 'block/grass_block_side'
  const usesTint = !!def.tint || isGrassSide

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupHiDpiCanvas(canvas, CSS_W, CSS_H)
    if (!ctx) return

    const other = (id: string): Img | null => {
      if (id === def.id) return { pixels, w: width, h: height }
      const saved = cart[id]
      if (saved) return { pixels: saved.pixels, w: saved.width, h: saved.height }
      const img = catalog.getImage(id)
      return img ? { pixels: img.pixels, w: img.width, h: img.height } : null
    }
    const withTint = (img: Img, id: string): Img => {
      const kind = catalog.byId.get(id)?.tint
      return tint && kind ? { ...img, pixels: multiplyTint(img.pixels, TINT_PREVIEW[kind]) } : img
    }
    const toCanvas = (img: Img, f = 1) => pixelsToCanvas(f === 1 ? img.pixels : shade(img.pixels, f), img.w, img.h)

    const bg = ctx.createLinearGradient(0, 0, 0, CSS_H)
    bg.addColorStop(0, '#1a2336')
    bg.addColorStop(1, '#0d121c')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, CSS_W, CSS_H)

    const self = firstFrame(withTint({ pixels, w: width, h: height }, def.id))
    const label = (text: string, x: number, y: number) => {
      ctx.fillStyle = '#8a97b3'
      ctx.font = '11px "Noto Sans KR", sans-serif'
      ctx.fillText(text, x, y)
    }
    const drawActualSizes = (img: Img, x0: number) => {
      label('실제 크기', x0, 24)
      const c = toCanvas(img)
      const unit = 16 / Math.max(16, img.w) // 32x 텍스처도 게임 속 크기로
      let x = x0
      for (const s of [1, 2, 4]) {
        const w = img.w * s * unit
        const h = img.h * s * unit
        ctx.drawImage(c, x, 40, w, h)
        ctx.fillStyle = '#5b6884'
        ctx.fillText(`${s}x`, x, 40 + h + 14)
        x += w + 14
      }
    }

    if (def.category === 'blocks') {
      // 윗면·옆면 짝 찾기 (예: oak_log ↔ oak_log_top, grass_block_side ↔ grass_block_top)
      const m = def.id.match(/^(.+?)_(top|side|front|bottom|end)$/)
      const base = m ? m[1] : def.id
      const has = (id: string) => catalog.byId.has(id)
      let topId = def.id
      let sideId = def.id
      if (m?.[2] === 'top') sideId = has(`${base}_side`) ? `${base}_side` : has(base) ? base : def.id
      else if (has(`${base}_top`)) topId = `${base}_top`
      const topImg = other(topId)
      const sideImg = other(sideId)
      if (topImg && sideImg) {
        const top = firstFrame(withTint(topImg, topId))
        const side = firstFrame(sideId === def.id ? self : withTint(sideImg, sideId))
        const p = 52 / side.w
        const N = side.w
        const cx = 92
        const y0 = 18
        ctx.save()
        ctx.transform(p * (N / top.w), (p / 2) * (N / top.w), -p * (N / top.w), (p / 2) * (N / top.w), cx, y0)
        ctx.drawImage(toCanvas(top), 0, 0, top.w, top.h)
        ctx.restore()
        ctx.save()
        ctx.transform(p, p / 2, 0, p, cx - N * p, y0 + (N * p) / 2)
        ctx.drawImage(toCanvas(side, 0.8), 0, 0, N, N)
        ctx.restore()
        ctx.save()
        ctx.transform(p, -p / 2, 0, p, cx, y0 + N * p)
        ctx.drawImage(toCanvas(side, 0.62), 0, 0, N, N)
        ctx.restore()
      }
      drawActualSizes(self, 200)
    } else if (def.category === 'gui') {
      if (def.id === `${HUD}crosshair`) {
        const sky = ctx.createLinearGradient(0, 0, CSS_W, CSS_H)
        sky.addColorStop(0, '#6fa4ff')
        sky.addColorStop(0.55, '#a7c8ff')
        sky.addColorStop(0.56, '#5fa83a')
        sky.addColorStop(1, '#3f7a26')
        ctx.fillStyle = sky
        ctx.fillRect(0, 0, CSS_W, CSS_H)
        ctx.globalCompositeOperation = 'difference'
        const s = (3 * def.width) / width
        ctx.drawImage(toCanvas(self), CSS_W / 2 - (width * s) / 2, CSS_H / 2 - (height * s) / 2, width * s, height * s)
        ctx.globalCompositeOperation = 'source-over'
      } else if (def.id.startsWith(HUD) && def.width <= 10 && def.height <= 10) {
        // 하트·배고픔·방어력·산소처럼 한 줄에 10개씩 나오는 아이콘
        const size = 2 * def.width
        const step = 16
        const startX = (CSS_W - (step * 9 + size)) / 2
        const y = CSS_H / 2 - size / 2
        const isHeart = def.id.startsWith(`${HUD}heart/`)
        const draw = (id: string, x: number) => {
          const img = other(id)
          if (img) ctx.drawImage(toCanvas(img), x, y, size, size)
        }
        for (let i = 0; i < 10; i++) {
          const x = startX + i * step
          if (isHeart && def.id === `${HUD}heart/container`) {
            draw(def.id, x)
            if (i < 7) draw(`${HUD}heart/full`, x)
            else if (i === 7) draw(`${HUD}heart/half`, x)
          } else if (isHeart && !def.id.includes('container')) {
            draw(`${HUD}heart/container`, x)
            draw(def.id, x)
          } else {
            ctx.drawImage(toCanvas(self), x, y, size, (height / width) * size)
          }
        }
        label('HUD 미리보기 (2배 확대)', 12, 20)
      } else {
        const scale = Math.max(1, Math.min(Math.floor(120 / self.h), Math.floor(300 / self.w))) * (def.width / width)
        ctx.drawImage(toCanvas(self), (CSS_W - self.w * scale) / 2, (CSS_H - self.h * scale) / 2, self.w * scale, self.h * scale)
      }
    } else {
      const slot = 18 * 4
      const sx = 40
      const sy = (CSS_H - slot) / 2
      ctx.fillStyle = '#8b8b8b'
      ctx.fillRect(sx, sy, slot, slot)
      ctx.fillStyle = '#373737'
      ctx.fillRect(sx, sy, slot - 4, 4)
      ctx.fillRect(sx, sy, 4, slot - 4)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(sx + 4, sy + slot - 4, slot - 4, 4)
      ctx.fillRect(sx + slot - 4, sy + 4, 4, slot - 4)
      ctx.drawImage(toCanvas(self), sx + 4, sy + 4, 64, 64)
      drawActualSizes(self, 170)
    }
  }, [def, pixels, width, height, cart, catalog, tint])

  return (
    <section className="panel flex flex-wrap items-center gap-4 p-3" aria-label="게임 속 미리보기">
      <canvas ref={canvasRef} className="max-w-full rounded-lg" role="img" aria-label={`${def.nameKo} 게임 속 미리보기`} />
      <div className="min-w-40 flex-1 space-y-2 text-xs text-ink-300">
        <p className="panel-title">
          <Eye className="size-3.5" aria-hidden />
          게임 속 미리보기
        </p>
        <p className="leading-relaxed">
          {def.category === 'blocks'
            ? '블록 세 면에 텍스처를 입힌 모습입니다. 짝이 되는 윗면·옆면 텍스처가 있으면 함께 보여 줍니다.'
            : def.id === `${HUD}crosshair`
              ? '화면 가운데에서 뒤 배경 색을 반전시키며 그려지는 모습입니다.'
              : def.category === 'gui'
                ? '게임 화면에 표시되는 모습입니다.'
                : '인벤토리 칸 속 모습과 실제 크기입니다.'}
        </p>
        {usesTint ? (
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={tint} onChange={(e) => setTint(e.target.checked)} className="accent-grass-500" />
            바이옴 색 적용 (평원)
          </label>
        ) : null}
      </div>
    </section>
  )
}
