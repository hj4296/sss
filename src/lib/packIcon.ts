import type { RGBA } from '../types'
import { blendOver, packRGBA } from './pixels'

export interface IconSource {
  pixels: readonly RGBA[]
  width: number
  height: number
}

/**
 * pack.png (128x128) 자동 생성.
 * 어두운 그라데이션 배경 위에 텍스처 1개(크게) 또는 최대 4개(2x2)를 정수 배율로 얹습니다.
 */
export function makePackIcon(sources: IconSource[], size = 128): RGBA[] {
  const out = new Array<RGBA>(size * size)
  // 배경: 남색 → 보라 대각선 그라데이션 + 은은한 체크무늬
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size)
      const checker = ((x >> 3) + (y >> 3)) % 2 === 0 ? 6 : 0
      const r = Math.round(18 + 40 * t) + checker
      const g = Math.round(22 + 12 * t) + checker
      const b = Math.round(42 + 50 * t) + checker
      out[y * size + x] = packRGBA(r, g, b, 255)
    }
  }
  // 테두리
  const frame = packRGBA(74, 222, 128, 255)
  for (let i = 0; i < size; i++) {
    for (const [x, y] of [[i, 0], [i, 1], [i, size - 1], [i, size - 2], [0, i], [1, i], [size - 1, i], [size - 2, i]]) {
      out[y * size + x] = frame
    }
  }

  const list = sources.slice(0, 4)
  if (list.length === 0) return out
  const cells = list.length === 1 ? [{ x: 12, y: 12, s: size - 24 }] : [
    { x: 10, y: 10, s: 52 },
    { x: 66, y: 10, s: 52 },
    { x: 10, y: 66, s: 52 },
    { x: 66, y: 66, s: 52 },
  ]
  list.forEach((src, i) => {
    const cell = cells[i]
    const scale = Math.max(1, Math.floor(cell.s / Math.max(src.width, src.height)))
    const w = src.width * scale
    const h = src.height * scale
    const ox = cell.x + Math.floor((cell.s - w) / 2)
    const oy = cell.y + Math.floor((cell.s - h) / 2)
    const shadow = packRGBA(0, 0, 0, 110)
    // 그림자 → 본체 순으로 합성
    for (const [dx, dy, useShadow] of [[3, 3, true], [0, 0, false]] as const) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const c = src.pixels[Math.floor(y / scale) * src.width + Math.floor(x / scale)]
          if ((c & 0xff) === 0) continue
          const px = ox + x + dx
          const py = oy + y + dy
          if (px < 0 || py < 0 || px >= size || py >= size) continue
          out[py * size + px] = blendOver(out[py * size + px], useShadow ? shadow : c)
        }
      }
    }
  })
  return out
}
