import { DEFAULT_VERSION_ID, MC_VERSIONS } from '../data/versions'
import type { McVersion, PackFormat } from '../types'

/** 리소스팩이 min_format / max_format 방식으로 바뀐 첫 포맷 (25w31a, 정식은 1.21.9 = 69) */
export const RESOURCE_MINMAX_THRESHOLD = 65

export function getVersion(id: string): McVersion {
  return MC_VERSIONS.find((v) => v.id === id) ?? MC_VERSIONS.find((v) => v.id === DEFAULT_VERSION_ID)!
}

/** '1.20.2' / '26.1' 같은 버전 문자열 비교 (a<b 면 음수) */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  // 26.x 는 1.x 보다 새 버전 → 첫 자리가 그대로 대소 비교되므로 일반 비교로 충분
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

export function isAtLeast(versionId: string, minVersion: string | undefined): boolean {
  if (!minVersion) return true
  return compareVersions(versionId, minVersion) >= 0
}

export function formatPackFormat(f: PackFormat): string {
  return f.major >= RESOURCE_MINMAX_THRESHOLD ? `${f.major}.${f.minor}` : String(f.major)
}

/** 같은 포맷을 쓰는 버전 범위 표시용. 예: '1.21 – 1.21.1' */
export function versionsSharingFormat(f: PackFormat): string[] {
  return MC_VERSIONS.filter((v) => v.resourcePack.major === f.major && v.resourcePack.minor === f.minor)
    .map((v) => v.id)
    .sort(compareVersions)
}

export interface PackMcmeta {
  pack: {
    description: string
    pack_format?: number
    min_format?: number | [number, number]
    max_format?: number | [number, number]
  }
}

/**
 * 버전에 맞는 pack.mcmeta 객체를 만듭니다.
 *
 * - 포맷 64 이하(1.20 ~ 1.21.8): `pack_format` 정수 하나
 * - 포맷 65 이상(1.21.9 ~): `min_format` / `max_format`
 *   (게임 jar 에 들어 있는 공식 내장 팩과 같은 모양: minor 가 0 이 아니면 [major, minor])
 */
export function buildPackMcmeta(version: McVersion, description: string): PackMcmeta {
  const f = version.resourcePack
  if (f.major < RESOURCE_MINMAX_THRESHOLD) {
    return { pack: { pack_format: f.major, description } }
  }
  return {
    pack: {
      description,
      min_format: f.minor > 0 ? [f.major, f.minor] : f.major,
      max_format: f.major,
    },
  }
}
