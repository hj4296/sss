import type { PixelMap, RGBA } from '../types'

export const TRANSPARENT: RGBA = 0

export function packRGBA(r: number, g: number, b: number, a = 255): RGBA {
  return (((r & 0xff) << 24) | ((g & 0xff) << 16) | ((b & 0xff) << 8) | (a & 0xff)) >>> 0
}

export function unpackRGBA(c: RGBA): [number, number, number, number] {
  return [(c >>> 24) & 0xff, (c >>> 16) & 0xff, (c >>> 8) & 0xff, c & 0xff]
}

export function alphaOf(c: RGBA): number {
  return c & 0xff
}

/** '#rgb' · '#rrggbb' · '#rrggbbaa' → RGBA. 잘못된 값이면 null */
export function hexToRgba(hex: string): RGBA | null {
  let h = hex.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((ch) => ch + ch).join('')
  if (/^[0-9a-f]{6}$/i.test(h)) h += 'ff'
  if (!/^[0-9a-f]{8}$/i.test(h)) return null
  return parseInt(h, 16) >>> 0
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0')

export function rgbaToHex(c: RGBA, withAlpha = false): string {
  const [r, g, b, a] = unpackRGBA(c)
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${withAlpha ? hex2(a) : ''}`
}

export function rgbaToCss(c: RGBA): string {
  const [r, g, b, a] = unpackRGBA(c)
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`
}

/** '#rrggbb' → [0..1, 0..1, 0..1] (쉐이더 유니폼/매크로 용) */
export function hexToVec3(hex: string): [number, number, number] {
  const c = hexToRgba(hex) ?? 0xffffffff
  const [r, g, b] = unpackRGBA(c)
  return [r / 255, g / 255, b / 255]
}

/** 글자 픽셀맵 → RGBA 배열 */
export function pixelMapToPixels(map: PixelMap): RGBA[] {
  const out: RGBA[] = []
  for (const row of map.rows) {
    for (const ch of row) {
      if (ch === '.') out.push(TRANSPARENT)
      else out.push(hexToRgba(map.legend[ch] ?? '#ff00ff') ?? TRANSPARENT)
    }
  }
  return out
}

/** 최근접 이웃 확대 (16x16 → 32x32 등) */
export function upscale(pixels: readonly RGBA[], w: number, h: number, factor: number): RGBA[] {
  if (factor === 1) return pixels.slice()
  const W = w * factor
  const out = new Array<RGBA>(W * h * factor)
  for (let y = 0; y < h * factor; y++) {
    const sy = Math.floor(y / factor)
    for (let x = 0; x < W; x++) out[y * W + x] = pixels[sy * w + Math.floor(x / factor)]
  }
  return out
}

/** 단순 축소 (각 블록의 좌상단 픽셀 사용) */
export function downscale(pixels: readonly RGBA[], w: number, h: number, factor: number): RGBA[] {
  if (factor === 1) return pixels.slice()
  const W = Math.floor(w / factor)
  const H = Math.floor(h / factor)
  const out = new Array<RGBA>(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = pixels[y * factor * w + x * factor]
  return out
}

/** 4방향 페인트 통 채우기. 바뀐 게 없으면 null */
export function floodFill(
  pixels: readonly RGBA[],
  w: number,
  h: number,
  sx: number,
  sy: number,
  color: RGBA,
): RGBA[] | null {
  const target = pixels[sy * w + sx]
  if (target === color) return null
  const out = pixels.slice()
  const stack: number[] = [sy * w + sx]
  while (stack.length) {
    const i = stack.pop()!
    if (out[i] !== target) continue
    out[i] = color
    const x = i % w
    const y = (i - x) / w
    if (x > 0) stack.push(i - 1)
    if (x < w - 1) stack.push(i + 1)
    if (y > 0) stack.push(i - w)
    if (y < h - 1) stack.push(i + w)
  }
  return out
}

/** 브레즌햄 직선 (빠르게 드래그해도 점이 끊기지 않게) */
export function linePoints(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const pts: [number, number][] = []
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  let x = x0
  let y = y0
  for (;;) {
    pts.push([x, y])
    if (x === x1 && y === y1) break
    const e2 = 2 * err
    if (e2 >= dy) {
      err += dy
      x += sx
    }
    if (e2 <= dx) {
      err += dx
      y += sy
    }
  }
  return pts
}

/** 사용 빈도순 고유 색 (투명 제외) */
export function uniqueColors(pixels: readonly RGBA[], limit = 24): RGBA[] {
  const counts = new Map<RGBA, number>()
  for (const c of pixels) if (alphaOf(c) > 0) counts.set(c, (counts.get(c) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([c]) => c)
}

/** 바이옴 틴트 미리보기용 곱하기 */
export function multiplyTint(pixels: readonly RGBA[], tintHex: string): RGBA[] {
  const t = hexToRgba(tintHex)
  if (t == null) return pixels.slice()
  const [tr, tg, tb] = unpackRGBA(t)
  return pixels.map((c) => {
    const [r, g, b, a] = unpackRGBA(c)
    if (a === 0) return c
    return packRGBA(Math.round((r * tr) / 255), Math.round((g * tg) / 255), Math.round((b * tb) / 255), a)
  })
}

export function pixelsEqual(a: readonly RGBA[], b: readonly RGBA[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

/** 알파 합성 (dst 위에 src) */
export function blendOver(dst: RGBA, src: RGBA): RGBA {
  const [sr, sg, sb, sa] = unpackRGBA(src)
  if (sa === 255) return src
  if (sa === 0) return dst
  const [dr, dg, db, da] = unpackRGBA(dst)
  const a = sa / 255
  const outA = a + (da / 255) * (1 - a)
  if (outA <= 0) return TRANSPARENT
  const mix = (s: number, d: number) => Math.round((s * a + (d * (da / 255) * (1 - a))) / outA)
  return packRGBA(mix(sr, dr), mix(sg, dg), mix(sb, db), Math.round(outA * 255))
}

/** 외부 이미지 → 지정 크기 RGBA (가장 가까운 픽셀로 축소/확대) */
export async function imageFileToPixels(file: File, width: number, height: number): Promise<RGBA[]> {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('캔버스를 만들 수 없습니다.')
    ctx.imageSmoothingEnabled = false
    // 비율 유지하며 가운데 맞춤
    const ratio = Math.min(width / bitmap.width, height / bitmap.height)
    const dw = Math.max(1, Math.round(bitmap.width * ratio))
    const dh = Math.max(1, Math.round(bitmap.height * ratio))
    ctx.drawImage(bitmap, Math.floor((width - dw) / 2), Math.floor((height - dh) / 2), dw, dh)
    const data = ctx.getImageData(0, 0, width, height).data
    const out: RGBA[] = []
    for (let i = 0; i < data.length; i += 4) {
      out.push(data[i + 3] === 0 ? TRANSPARENT : packRGBA(data[i], data[i + 1], data[i + 2], data[i + 3]))
    }
    return out
  } finally {
    bitmap.close()
  }
}
