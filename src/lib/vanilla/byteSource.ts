/**
 * 큰 파일(마인크래프트 클라이언트 jar)에서 필요한 부분만 읽기 위한 추상화.
 * - HttpByteSource: 모장 공식 서버에서 HTTP Range 요청으로 일부만 받음 (실패 시 전체 다운로드로 자동 전환)
 * - FileByteSource: 사용자가 고른 내 컴퓨터의 .jar 파일
 */

export interface ByteSource {
  readonly size: number
  read(offset: number, length: number): Promise<Uint8Array>
}

export type ProgressFn = (loadedBytes: number) => void

export class FileByteSource implements ByteSource {
  readonly size: number
  private readonly file: Blob
  constructor(file: Blob) {
    this.file = file
    this.size = file.size
  }
  async read(offset: number, length: number): Promise<Uint8Array> {
    return new Uint8Array(await this.file.slice(offset, offset + length).arrayBuffer())
  }
}

export class HttpByteSource implements ByteSource {
  readonly size: number
  private readonly url: string
  private readonly onBytes: ProgressFn
  private full: Uint8Array | null = null
  private fullPromise: Promise<Uint8Array> | null = null
  private loaded = 0

  constructor(url: string, size: number, onBytes: ProgressFn) {
    this.url = url
    this.size = size
    this.onBytes = onBytes
  }

  /** Range 를 못 쓰는 브라우저/네트워크용: 파일 전체를 진행률과 함께 받음 */
  private downloadFull(): Promise<Uint8Array> {
    this.fullPromise ??= (async () => {
      const res = await fetch(this.url)
      if (!res.ok || !res.body) throw new Error(`게임 파일 다운로드 실패 (HTTP ${res.status})`)
      const out = new Uint8Array(this.size)
      const reader = res.body.getReader()
      let pos = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (pos + value.length > out.length) throw new Error('예상보다 큰 파일입니다.')
        out.set(value, pos)
        pos += value.length
        this.loaded += value.length
        this.onBytes(this.loaded)
      }
      if (pos !== this.size) throw new Error('파일을 끝까지 받지 못했습니다.')
      this.full = out
      return out
    })()
    return this.fullPromise
  }

  async read(offset: number, length: number): Promise<Uint8Array> {
    if (this.full) return this.full.subarray(offset, offset + length)
    if (this.fullPromise) return (await this.fullPromise).subarray(offset, offset + length)
    try {
      // bytes=a-b 하나짜리 Range 는 CORS 사전 요청 없이 보낼 수 있는 안전 헤더입니다.
      const res = await fetch(this.url, { headers: { Range: `bytes=${offset}-${offset + length - 1}` } })
      if (res.status === 206) {
        const buf = new Uint8Array(await res.arrayBuffer())
        if (buf.length === length) {
          this.loaded += length
          this.onBytes(this.loaded)
          return buf
        }
      }
      if (res.status === 200) {
        // 서버가 Range 를 무시하고 전체를 보낸 경우
        void res.body?.cancel()
      }
    } catch {
      /* Range 요청이 막힌 환경 → 전체 다운로드로 전환 */
    }
    return (await this.downloadFull()).subarray(offset, offset + length)
  }
}
