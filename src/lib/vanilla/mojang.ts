/**
 * 모장 공식 서버 접근 (모두 교차 출처 허용되어 브라우저에서 바로 호출 가능).
 * 이 사이트는 게임 파일을 보관·배포하지 않고, 사용자의 브라우저가 공식 서버에서 직접 받습니다.
 * (런처가 게임을 설치할 때와 같은 경로)
 */

const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json'

interface ManifestVersion {
  id: string
  type: string
  url: string
}

export interface VersionInfo {
  id: string
  jarUrl: string
  jarSize: number
  assetIndexUrl: string
}

let manifestPromise: Promise<ManifestVersion[]> | null = null

async function getManifest(): Promise<ManifestVersion[]> {
  manifestPromise ??= fetch(MANIFEST_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`버전 목록을 받지 못했습니다 (HTTP ${r.status})`)
      return r.json() as Promise<{ versions: ManifestVersion[] }>
    })
    .then((m) => m.versions)
    .catch((e: unknown) => {
      manifestPromise = null
      throw e
    })
  return manifestPromise
}

export async function getVersionInfo(id: string): Promise<VersionInfo> {
  const v = (await getManifest()).find((x) => x.id === id)
  if (!v) throw new Error(`모장 버전 목록에서 ${id} 버전을 찾지 못했습니다.`)
  const res = await fetch(v.url)
  if (!res.ok) throw new Error(`버전 정보를 받지 못했습니다 (HTTP ${res.status})`)
  const json = (await res.json()) as {
    downloads: { client: { url: string; size: number } }
    assetIndex: { url: string }
  }
  return {
    id,
    jarUrl: json.downloads.client.url,
    jarSize: json.downloads.client.size,
    assetIndexUrl: json.assetIndex.url,
  }
}

/**
 * 한국어 이름(ko_kr.json)은 jar 가 아니라 에셋 서버에 따로 있습니다.
 * 네트워크·브라우저 정책 때문에 못 받으면 null (영어 이름 + 내장 한국어 검색어로 대체)
 */
export async function fetchKoreanLang(assetIndexUrl: string): Promise<Record<string, string> | null> {
  try {
    const idx = (await (await fetch(assetIndexUrl)).json()) as { objects: Record<string, { hash: string }> }
    const obj = idx.objects['minecraft/lang/ko_kr.json']
    if (!obj) return null
    const res = await fetch(`https://resources.download.minecraft.net/${obj.hash.slice(0, 2)}/${obj.hash}`)
    if (!res.ok) return null
    return (await res.json()) as Record<string, string>
  } catch {
    return null
  }
}
