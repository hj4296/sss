import { unzlibSync } from 'fflate'
import type { RGBA } from '../types'

/**
 * 순수 자바스크립트 PNG 디코더 (게임 텍스처 → 정확한 RGBA 값).
 * 캔버스를 거치지 않으므로 반투명 픽셀 값이 바뀌지 않습니다.
 * 색 형식: 회색 / RGB / 팔레트 / 회색+알파 / RGBA, 비트 깊이 1·2·4·8·16, 인터레이스(Adam7) 지원.
 */

export interface DecodedImage {
  width: number
  height: number
  pixels: RGBA[]
}

const u32 = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0

/** IHDR 만 읽어서 크기 확인 (목록용, 빠름) */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24 || bytes[0] !== 0x89 || bytes[1] !== 0x50) return null
  return { width: u32(bytes, 16), height: u32(bytes, 20) }
}

function paeth(a: number, b: number, c: number) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  return pb <= pc ? b : c
}

/** 필터 해제: data[pos..] 에서 w×h 픽셀 분량을 읽어 행 배열로 반환, 다음 위치 반환 */
function unfilter(data: Uint8Array, pos: number, w: number, h: number, bitsPerPixel: number) {
  const stride = Math.ceil((w * bitsPerPixel) / 8)
  const bpp = Math.max(1, bitsPerPixel >> 3)
  const out = new Uint8Array(stride * h)
  for (let y = 0; y < h; y++) {
    const filter = data[pos++]
    const row = y * stride
    const prev = row - stride
    for (let x = 0; x < stride; x++) {
      const raw = data[pos++]
      const a = x >= bpp ? out[row + x - bpp] : 0
      const b = y > 0 ? out[prev + x] : 0
      const c = y > 0 && x >= bpp ? out[prev + x - bpp] : 0
      let v: number
      switch (filter) {
        case 1: v = raw + a; break
        case 2: v = raw + b; break
        case 3: v = raw + ((a + b) >> 1); break
        case 4: v = raw + paeth(a, b, c); break
        default: v = raw
      }
      out[row + x] = v & 0xff
    }
  }
  return { rows: out, stride, next: pos }
}

export function decodePng(bytes: Uint8Array): DecodedImage {
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) throw new Error('PNG 파일이 아닙니다.')
  let pos = 8
  let width = 0
  let height = 0
  let depth = 8
  let colorType = 6
  let interlace = 0
  let palette: Uint8Array | null = null
  let trns: Uint8Array | null = null
  const idat: Uint8Array[] = []
  while (pos + 8 <= bytes.length) {
    const len = u32(bytes, pos)
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7])
    const data = bytes.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = u32(data, 0)
      height = u32(data, 4)
      depth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'PLTE') palette = data
    else if (type === 'tRNS') trns = data
    else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    pos += 12 + len
  }
  const total = idat.reduce((n, d) => n + d.length, 0)
  const joined = new Uint8Array(total)
  let o = 0
  for (const d of idat) {
    joined.set(d, o)
    o += d.length
  }
  const data = unzlibSync(joined)

  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4
  const bitsPerPixel = channels * depth
  const maxV = (1 << depth) - 1
  const pixels = new Array<RGBA>(width * height).fill(0)

  const sample = (rows: Uint8Array, stride: number, x: number, y: number, ch: number): number => {
    if (depth === 8) return rows[y * stride + x * channels + ch]
    if (depth === 16) return rows[y * stride + (x * channels + ch) * 2]
    const bitPos = x * depth
    const byte = rows[y * stride + (bitPos >> 3)]
    const shift = 8 - depth - (bitPos & 7)
    return (byte >> shift) & maxV
  }
  const to8 = (v: number) => (depth >= 8 ? v : Math.round((v * 255) / maxV))
  const trnsKey = (i: number) => (trns && trns.length >= i * 2 + 2 ? (trns[i * 2] << 8) | trns[i * 2 + 1] : -1)
  const rawSample16 = (rows: Uint8Array, stride: number, x: number, y: number, ch: number) =>
    depth === 16 ? (rows[y * stride + (x * channels + ch) * 2] << 8) | rows[y * stride + (x * channels + ch) * 2 + 1] : sample(rows, stride, x, y, ch)

  const put = (rows: Uint8Array, stride: number, px: number, py: number, dx: number, dy: number) => {
    let r: number, g: number, b: number, a: number
    switch (colorType) {
      case 0: {
        const v = sample(rows, stride, px, py, 0)
        r = g = b = to8(v)
        a = rawSample16(rows, stride, px, py, 0) === trnsKey(0) ? 0 : 255
        break
      }
      case 2: {
        r = to8(sample(rows, stride, px, py, 0))
        g = to8(sample(rows, stride, px, py, 1))
        b = to8(sample(rows, stride, px, py, 2))
        a =
          trns &&
          rawSample16(rows, stride, px, py, 0) === trnsKey(0) &&
          rawSample16(rows, stride, px, py, 1) === trnsKey(1) &&
          rawSample16(rows, stride, px, py, 2) === trnsKey(2)
            ? 0
            : 255
        break
      }
      case 3: {
        const i = sample(rows, stride, px, py, 0)
        r = palette ? palette[i * 3] : 0
        g = palette ? palette[i * 3 + 1] : 0
        b = palette ? palette[i * 3 + 2] : 0
        a = trns && i < trns.length ? trns[i] : 255
        break
      }
      case 4: {
        r = g = b = to8(sample(rows, stride, px, py, 0))
        a = to8(sample(rows, stride, px, py, 1))
        break
      }
      default: {
        r = to8(sample(rows, stride, px, py, 0))
        g = to8(sample(rows, stride, px, py, 1))
        b = to8(sample(rows, stride, px, py, 2))
        a = to8(sample(rows, stride, px, py, 3))
      }
    }
    pixels[dy * width + dx] = a === 0 ? 0 : (((r << 24) | (g << 16) | (b << 8) | a) >>> 0)
  }

  if (interlace === 0) {
    const { rows, stride } = unfilter(data, 0, width, height, bitsPerPixel)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) put(rows, stride, x, y, x, y)
  } else {
    // Adam7
    const passes = [
      [0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2],
    ]
    let p = 0
    for (const [x0, y0, dx, dy] of passes) {
      const pw = Math.ceil((width - x0) / dx)
      const ph = Math.ceil((height - y0) / dy)
      if (pw <= 0 || ph <= 0) continue
      const { rows, stride, next } = unfilter(data, p, pw, ph, bitsPerPixel)
      p = next
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) put(rows, stride, x, y, x0 + x * dx, y0 + y * dy)
    }
  }
  return { width, height, pixels }
}
