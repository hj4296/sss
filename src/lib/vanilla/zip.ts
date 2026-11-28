import { inflateSync } from 'fflate'
import type { ByteSource } from './byteSource'

/** zip(jar) 중앙 디렉터리의 한 항목 */
export interface ZipEntry {
  name: string
  method: number
  compressedSize: number
  size: number
  /** 로컬 파일 헤더 위치 */
  offset: number
}

const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8)
const u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0
const u64 = (b: Uint8Array, o: number) => u32(b, o) + u32(b, o + 4) * 2 ** 32

const textDecoder = new TextDecoder()

/** 파일 끝의 EOCD → 중앙 디렉터리만 읽어서 전체 파일 목록 생성 (ZIP64 지원) */
export async function readZipIndex(src: ByteSource): Promise<ZipEntry[]> {
  const tailLen = Math.min(src.size, 65_557 + 22)
  const tailStart = src.size - tailLen
  const tail = await src.read(tailStart, tailLen)
  let e = -1
  for (let i = tail.length - 22; i >= 0; i--) {
    if (u32(tail, i) === 0x06054b50) {
      e = i
      break
    }
  }
  if (e < 0) throw new Error('zip(jar) 파일 형식이 아닙니다.')
  let count = u16(tail, e + 10)
  let cdSize = u32(tail, e + 12)
  let cdOffset = u32(tail, e + 16)

  if (cdOffset === 0xffffffff || count === 0xffff || cdSize === 0xffffffff) {
    // ZIP64: EOCD 바로 앞의 locator → ZIP64 EOCD 레코드
    const loc = e - 20
    if (loc < 0 || u32(tail, loc) !== 0x07064b50) throw new Error('ZIP64 정보를 찾지 못했습니다.')
    const z64 = await src.read(u64(tail, loc + 8), 56)
    if (u32(z64, 0) !== 0x06064b50) throw new Error('ZIP64 레코드가 올바르지 않습니다.')
    count = u64(z64, 32)
    cdSize = u64(z64, 40)
    cdOffset = u64(z64, 48)
  }

  const cd = await src.read(cdOffset, cdSize)
  const entries: ZipEntry[] = []
  let p = 0
  for (let i = 0; i < count && p + 46 <= cd.length; i++) {
    if (u32(cd, p) !== 0x02014b50) break
    const method = u16(cd, p + 10)
    let compressedSize = u32(cd, p + 20)
    let size = u32(cd, p + 24)
    const nameLen = u16(cd, p + 28)
    const extraLen = u16(cd, p + 30)
    const commentLen = u16(cd, p + 32)
    let offset = u32(cd, p + 42)
    const name = textDecoder.decode(cd.subarray(p + 46, p + 46 + nameLen))
    if (size === 0xffffffff || compressedSize === 0xffffffff || offset === 0xffffffff) {
      let x = p + 46 + nameLen
      const end = x + extraLen
      while (x + 4 <= end) {
        const id = u16(cd, x)
        const len = u16(cd, x + 2)
        if (id === 0x0001) {
          let q = x + 4
          if (size === 0xffffffff) {
            size = u64(cd, q)
            q += 8
          }
          if (compressedSize === 0xffffffff) {
            compressedSize = u64(cd, q)
            q += 8
          }
          if (offset === 0xffffffff) offset = u64(cd, q)
          break
        }
        x += 4 + len
      }
    }
    entries.push({ name, method, compressedSize, size, offset })
    p += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

/**
 * 원하는 항목들만 압축 해제.
 * 위치가 가까운 항목끼리 한 번의 요청으로 묶어서 읽기 때문에 요청 수가 아주 적습니다.
 */
export async function extractEntries(
  src: ByteSource,
  wanted: ZipEntry[],
  onSpanPlanned?: (totalBytes: number) => void,
): Promise<Map<string, Uint8Array>> {
  const sorted = [...wanted].sort((a, b) => a.offset - b.offset)
  const GAP = 64 * 1024
  const HEADER_MARGIN = 30 + 1024
  const spans: { start: number; end: number; items: ZipEntry[] }[] = []
  for (const en of sorted) {
    const end = Math.min(src.size, en.offset + HEADER_MARGIN + en.name.length * 3 + en.compressedSize)
    const last = spans[spans.length - 1]
    if (last && en.offset - last.end < GAP) {
      last.end = Math.max(last.end, end)
      last.items.push(en)
    } else {
      spans.push({ start: en.offset, end, items: [en] })
    }
  }
  onSpanPlanned?.(spans.reduce((n, s) => n + (s.end - s.start), 0))

  const out = new Map<string, Uint8Array>()
  for (const span of spans) {
    const buf = await src.read(span.start, span.end - span.start)
    for (const en of span.items) {
      const h = en.offset - span.start
      if (u32(buf, h) !== 0x04034b50) continue
      const dataStart = h + 30 + u16(buf, h + 26) + u16(buf, h + 28)
      const raw = buf.subarray(dataStart, dataStart + en.compressedSize)
      if (en.method === 0) out.set(en.name, raw.slice())
      else if (en.method === 8) out.set(en.name, inflateSync(raw, { out: new Uint8Array(en.size) }))
    }
  }
  return out
}
