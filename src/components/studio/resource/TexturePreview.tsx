import { Eye } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getTexture, TINT_PREVIEW } from '../../../data/textureCatalog'
import { pixelsToCanvas, setupHiDpiCanvas } from '../../../lib/canvasDraw'
import { multiplyTint, packRGBA, pixelMapToPixels, unpackRGBA } from '../../../lib/pixels'
import type { EditedTexture, RGBA, TextureDef } from '../../../types'

interface TexturePreviewProps {
  def: TextureDef
  pixels: readonly RGBA[]
  width: number
  height: number
  cart: Record<string, EditedTexture>
}

interface Img {
  pixels: readonly RGBA[]
  w: number
  h: number
}

const CSS_W = 360
const CSS_H = 150

function shade(pixels: readonly RGBA[], f: number): RGBA[] {
  return pixels.map((c) => {
    const [r, g, b, a] = unpackRGBA(c)
    return a === 0 ? c : packRGBA(Math.round(r * f), Math.round(g * f), Math.round(b * f), a)
  })
}

/** 게임 속 모습 미리보기: 블록은 입체 큐브, 아이템은 인벤토리 칸, GUI는 HUD 줄 */
export function TexturePreview({ def, pixels, width, height, cart }: TexturePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tint, setTint] = useState(true)

  const usesTint = !!def.tint || def.id === 'grass_block_side'

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupHiDpiCanvas(canvas, CSS_W, CSS_H)
    if (!ctx) return

    const other = (id: string): Img => {
      if (id === def.id) return { pixels, w: width, h: height }
      const saved = cart[id]
      if (saved) return { pixels: saved.pixels, w: saved.width, h: saved.height }
      const d = getTexture(id)!
      return { pixels: pixelMapToPixels(d.pixels), w: d.width, h: d.height }
    }
    const tinted = (img: Img, kind: 'grass' | 'foliage' | undefined): Img =>
      tint && kind ? { ...img, pixels: multiplyTint(img.pixels, TINT_PREVIEW[kind]) } : img
    const toCanvas = (img: Img, f = 1) => pixelsToCanvas(f === 1 ? img.pixels : shade(img.pixels, f), img.w, img.h)

    // 배경
    const bg = ctx.createLinearGradient(0, 0, 0, CSS_H)
    bg.addColorStop(0, '#1a2336')
    bg.addColorStop(1, '#0d121c')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, CSS_W, CSS_H)

    const self: Img = tinted({ pixels, w: width, h: height }, def.tint)

    const drawActualSizes = (img: Img, x0: number) => {
      ctx.fillStyle = '#8a97b3'
      ctx.font = '11px "Noto Sans KR", sans-serif'
      ctx.fillText('실제 크기', x0, 24)
      const c = toCanvas(img)
      const base = img.w > 16 ? 0.5 : 1
      let x = x0
      for (const s of [1, 2, 4]) {
        const w = img.w * s * base
        const h = img.h * s * base
        ctx.drawImage(c, x, 40, w, h)
        ctx.fillStyle = '#5b6884'
        ctx.fillText(`${s}x`, x, 40 + h + 14)
        x += w + 14
      }
    }

    if (def.category === 'blocks') {
      const isSide = def.id === 'grass_block_side'
      const isTop = def.id === 'grass_block_top'
      const topImg = isSide ? tinted(other('grass_block_top'), 'grass') : self
      const sideImg = isTop ? other('grass_block_side') : self
      const N = sideImg.w
      const p = 52 / N
      const cx = 92
      const top = 18
      ctx.save()
      ctx.transform(p, p / 2, -p, p / 2, cx, top)
      ctx.drawImage(toCanvas(topImg), 0, 0, N, N)
      ctx.restore()
      ctx.save()
      ctx.transform(p, p / 2, 0, p, cx - N * p, top + (N * p) / 2)
      ctx.drawImage(toCanvas(sideImg, 0.8), 0, 0, N, N)
      ctx.restore()
      ctx.save()
      ctx.transform(p, -p / 2, 0, p, cx, top + N * p)
      ctx.drawImage(toCanvas(sideImg, 0.62), 0, 0, N, N)
      ctx.restore()
      drawActualSizes(self, 200)
    } else if (def.category === 'gui') {
      if (def.id === 'crosshair') {
        // 반전 블렌딩 흉내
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
      } else {
        const unit = (2 * def.width) / width
        const iconW = width * unit
        const step = 8 * 2
        const startX = (CSS_W - (step * 9 + iconW)) / 2
        const y = CSS_H / 2 - iconW / 2
        const heartIds = ['heart_full', 'heart_half', 'heart_container']
        const isHeart = heartIds.includes(def.id)
        const container = isHeart ? toCanvas(other('heart_container')) : null
        const full = isHeart ? toCanvas(other('heart_full')) : toCanvas(self)
        const half = isHeart ? toCanvas(other('heart_half')) : null
        // 해상도(1x/2x)와 상관없이 화면에서는 원래 9칸 크기의 2배로 그림
        const displaySize = 2 * def.width
        for (let i = 0; i < 10; i++) {
          const x = startX + i * step
          if (isHeart && container) {
            ctx.drawImage(container, x, y, displaySize, displaySize)
            if (i < 7) ctx.drawImage(full, x, y, displaySize, displaySize)
            else if (i === 7 && half) ctx.drawImage(half, x, y, displaySize, displaySize)
          } else {
            ctx.drawImage(full, x, y, iconW, height * unit)
          }
        }
        ctx.fillStyle = '#8a97b3'
        ctx.font = '11px "Noto Sans KR", sans-serif'
        ctx.fillText('HUD 미리보기 (2배 확대)', 12, 20)
      }
    } else {
      // 인벤토리 칸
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
      const itemSize = 16 * 4
      ctx.drawImage(toCanvas(self), sx + 4, sy + 4, itemSize, itemSize)
      drawActualSizes(self, 170)
    }
  }, [def, pixels, width, height, cart, tint])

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
            ? '블록 세 면에 텍스처를 입힌 모습입니다. 옆면은 게임처럼 살짝 어둡게 보입니다.'
            : def.id === 'crosshair'
              ? '화면 가운데에서 뒤 배경 색을 반전시키며 그려지는 모습입니다.'
              : def.category === 'gui'
                ? '실제 화면 하단 HUD처럼 10칸을 나란히 그렸습니다.'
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
