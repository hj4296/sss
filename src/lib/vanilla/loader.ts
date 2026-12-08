import { isWantedTexture } from '../../data/textureRules'
import { FileByteSource, HttpByteSource, type ByteSource } from './byteSource'
import { cacheKey, loadCached, saveCached } from './cache'
import { buildCatalog, type VanillaCatalog } from './catalog'
import { fetchKoreanLang, getVersionInfo } from './mojang'
import { extractEntries, readZipIndex } from './zip'

export interface LoadProgress {
  stage: string
  loadedBytes: number
  /** 알 수 있을 때만 (0이면 진행률 막대 대신 움직이는 표시) */
  totalBytes: number
}

type OnProgress = (p: LoadProgress) => void

const LANG_EN = 'assets/minecraft/lang/en_us.json'

async function extractFromJar(src: ByteSource, onProgress: OnProgress, base: { loaded: () => number }) {
  onProgress({ stage: '게임 파일 목록 읽는 중', loadedBytes: base.loaded(), totalBytes: 0 })
  const index = await readZipIndex(src)
  const wanted = index.filter((e) => isWantedTexture(e.name) || e.name === LANG_EN || e.name === 'version.json')
  if (!wanted.some((e) => e.name.endsWith('.png'))) throw new Error('이 파일 안에서 마인크래프트 텍스처를 찾지 못했습니다.')
  const before = base.loaded()
  const files = await extractEntries(src, wanted, (total) =>
    onProgress({ stage: '텍스처 받는 중', loadedBytes: base.loaded(), totalBytes: before + total }),
  )
  return files
}

/** 선택한 버전의 게임 텍스처 불러오기: 브라우저 캐시 → 없으면 모장 공식 서버 */
export async function loadVanillaVersion(versionId: string, onProgress: OnProgress): Promise<VanillaCatalog> {
  const cached = await loadCached(versionId)
  if (cached) {
    // 예전에 한국어 이름 없이 저장된 경우, 이름 파일만 다시 받아 채움
    if (!cached.ko) {
      onProgress({ stage: '한국어 이름 받는 중', loadedBytes: 0, totalBytes: 0 })
      try {
        const ko = await fetchKoreanLang((await getVersionInfo(versionId)).assetIndexUrl)
        if (ko) {
          cached.ko = ko
          void saveCached({ ...cached, savedAt: Date.now() })
        }
      } catch {
        /* 오프라인 등 → 영어 이름으로 표시 */
      }
    }
    return buildCatalog(versionId, new Map(cached.files), cached.ko)
  }

  onProgress({ stage: '모장 서버에서 버전 정보 확인 중', loadedBytes: 0, totalBytes: 0 })
  const info = await getVersionInfo(versionId)
  const koPromise = fetchKoreanLang(info.assetIndexUrl)
  let loaded = 0
  let total = 0
  const src = new HttpByteSource(info.jarUrl, info.jarSize, (bytes) => {
    loaded = bytes
    onProgress({ stage: total ? '텍스처 받는 중' : '게임 파일 받는 중', loadedBytes: loaded, totalBytes: total || info.jarSize })
  })
  const files = await extractFromJar(
    src,
    (p) => {
      total = p.totalBytes
      onProgress(p)
    },
    { loaded: () => loaded },
  )
  onProgress({ stage: '한국어 이름 받는 중', loadedBytes: loaded, totalBytes: 0 })
  const ko = await koPromise
  void saveCached({ key: cacheKey(versionId), savedAt: Date.now(), versionId, files: [...files], ko })
  return buildCatalog(versionId, files, ko)
}

/** 사용자가 고른 내 컴퓨터의 클라이언트 jar 에서 불러오기 (인터넷 없이도 가능) */
export async function loadVanillaFromFile(file: File, onProgress: OnProgress): Promise<VanillaCatalog> {
  const src = new FileByteSource(file)
  const files = await extractFromJar(src, onProgress, { loaded: () => 0 })
  let versionId = file.name.replace(/\.jar$/i, '')
  const vj = files.get('version.json')
  if (vj) {
    try {
      versionId = (JSON.parse(new TextDecoder().decode(vj)) as { id?: string }).id ?? versionId
    } catch {
      /* 파일 이름 사용 */
    }
  }
  onProgress({ stage: '한국어 이름 받는 중', loadedBytes: 0, totalBytes: 0 })
  let ko: Record<string, string> | null = null
  try {
    ko = await fetchKoreanLang((await getVersionInfo(versionId)).assetIndexUrl)
  } catch {
    ko = null
  }
  void saveCached({ key: cacheKey(versionId), savedAt: Date.now(), versionId, files: [...files], ko })
  return buildCatalog(versionId, files, ko)
}
