/**
 * 의존성 없는 초경량 PNG 인코더.
 *
 * 캔버스(toBlob)를 쓰면 반투명 픽셀이 premultiplied alpha 때문에 미세하게 변할 수 있어서,
 * 도트 색을 1:1 로 보존하려고 직접 PNG 바이트를 만듭니다.
 * 압축은 "저장(stored)" 블록만 쓰고, 최종 .zip 을 만들 때 JSZip 이 DEFLATE 로 압축합니다.
 */

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function adler32(bytes: Uint8Array): number {
  let a = 1
  let b = 0
  const MOD = 65521
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % MOD
    b = (b + a) % MOD
  }
  return ((b << 16) | a) >>> 0
}

function writeU32(out: Uint8Array, offset: number, value: number) {
  out[offset] = (value >>> 24) & 0xff
  out[offset + 1] = (value >>> 16) & 0xff
  out[offset + 2] = (value >>> 8) & 0xff
  out[offset + 3] = value & 0xff
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length)
  writeU32(out, 0, data.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  writeU32(out, 8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}

function zlibStored(raw: Uint8Array): Uint8Array {
  const MAX = 65535
  const blockCount = Math.max(1, Math.ceil(raw.length / MAX))
  const out = new Uint8Array(2 + raw.length + blockCount * 5 + 4)
  out[0] = 0x78
  out[1] = 0x01
  let o = 2
  for (let i = 0; i < blockCount; i++) {
    const start = i * MAX
    const len = Math.min(MAX, raw.length - start)
    out[o++] = i === blockCount - 1 ? 1 : 0
    out[o++] = len & 0xff
    out[o++] = (len >>> 8) & 0xff
    out[o++] = ~len & 0xff
    out[o++] = (~len >>> 8) & 0xff
    out.set(raw.subarray(start, start + len), o)
    o += len
  }
  writeU32(out, o, adler32(raw))
  return out
}

/** 0xRRGGBBAA 픽셀 배열 → PNG 바이트 */
export function encodePng(pixels: ArrayLike<number>, width: number, height: number): Uint8Array {
  const stride = width * 4 + 1
  const raw = new Uint8Array(stride * height)
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0 // 필터 없음
    for (let x = 0; x < width; x++) {
      const c = pixels[y * width + x] >>> 0
      const o = y * stride + 1 + x * 4
      raw[o] = (c >>> 24) & 0xff
      raw[o + 1] = (c >>> 16) & 0xff
      raw[o + 2] = (c >>> 8) & 0xff
      raw[o + 3] = c & 0xff
    }
  }
  const ihdr = new Uint8Array(13)
  writeU32(ihdr, 0, width)
  writeU32(ihdr, 4, height)
  ihdr[8] = 8 // 비트 깊이
  ihdr[9] = 6 // RGBA
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibStored(raw)),
    chunk('IEND', new Uint8Array(0)),
  ]
  const total = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}

/** 썸네일 <img> 용 data URL */
export function pixelsToDataUrl(pixels: ArrayLike<number>, width: number, height: number): string {
  return `data:image/png;base64,${bytesToBase64(encodePng(pixels, width, height))}`
}
