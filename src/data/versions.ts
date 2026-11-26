import type { McVersion } from '../types'

/**
 * 자바 에디션 정식 버전 → 리소스팩 포맷 매핑.
 *
 * 값은 각 버전 클라이언트 jar 안의 `version.json` → `pack_version` 에서 직접 확인했습니다.
 * (1.21.9 부터는 resource_major / resource_minor 로 나뉩니다.)
 * 새 버전이 나오면 이 배열 맨 앞에 한 줄만 추가하면 됩니다.
 */
export const MC_VERSIONS: McVersion[] = [
  { id: '26.3', resourcePack: { major: 97, minor: 1 }, releaseDate: '2026-09-15', java: 25 },
  { id: '26.2', resourcePack: { major: 88, minor: 0 }, releaseDate: '2026-06-16', java: 25 },
  { id: '26.1.2', resourcePack: { major: 84, minor: 0 }, releaseDate: '2026-04-09', java: 25 },
  { id: '26.1.1', resourcePack: { major: 84, minor: 0 }, releaseDate: '2026-04-01', java: 25 },
  { id: '26.1', resourcePack: { major: 84, minor: 0 }, releaseDate: '2026-03-24', java: 25 },
  { id: '1.21.11', resourcePack: { major: 75, minor: 0 }, releaseDate: '2025-12-09', java: 21 },
  { id: '1.21.10', resourcePack: { major: 69, minor: 0 }, releaseDate: '2025-10-07', java: 21 },
  { id: '1.21.9', resourcePack: { major: 69, minor: 0 }, releaseDate: '2025-09-30', java: 21 },
  { id: '1.21.8', resourcePack: { major: 64, minor: 0 }, releaseDate: '2025-07-17', java: 21 },
  { id: '1.21.7', resourcePack: { major: 64, minor: 0 }, releaseDate: '2025-06-30', java: 21 },
  { id: '1.21.6', resourcePack: { major: 63, minor: 0 }, releaseDate: '2025-06-17', java: 21 },
  { id: '1.21.5', resourcePack: { major: 55, minor: 0 }, releaseDate: '2025-03-25', java: 21 },
  { id: '1.21.4', resourcePack: { major: 46, minor: 0 }, releaseDate: '2024-12-03', java: 21 },
  { id: '1.21.3', resourcePack: { major: 42, minor: 0 }, releaseDate: '2024-10-23', java: 21 },
  { id: '1.21.2', resourcePack: { major: 42, minor: 0 }, releaseDate: '2024-10-22', java: 21 },
  { id: '1.21.1', resourcePack: { major: 34, minor: 0 }, releaseDate: '2024-08-08', java: 21 },
  { id: '1.21', resourcePack: { major: 34, minor: 0 }, releaseDate: '2024-06-13', java: 21 },
  { id: '1.20.6', resourcePack: { major: 32, minor: 0 }, releaseDate: '2024-04-29', java: 21 },
  { id: '1.20.5', resourcePack: { major: 32, minor: 0 }, releaseDate: '2024-04-23', java: 21 },
  { id: '1.20.4', resourcePack: { major: 22, minor: 0 }, releaseDate: '2023-12-07', java: 17 },
  { id: '1.20.3', resourcePack: { major: 22, minor: 0 }, releaseDate: '2023-12-04', java: 17 },
  { id: '1.20.2', resourcePack: { major: 18, minor: 0 }, releaseDate: '2023-09-20', java: 17 },
  { id: '1.20.1', resourcePack: { major: 15, minor: 0 }, releaseDate: '2023-06-12', java: 17 },
  { id: '1.20', resourcePack: { major: 15, minor: 0 }, releaseDate: '2023-06-02', java: 17 },
]

/** 기본 선택 버전: 쉐이더 로더(Iris)와 모드 생태계가 가장 안정적인 1.21.x 최신 */
export const DEFAULT_VERSION_ID = '1.21.11'

/** 드롭다운에 보여줄 묶음 (같은 대 버전끼리) */
export const VERSION_GROUPS: { label: string; ids: string[] }[] = [
  { label: '26.x (연도 표기 버전)', ids: MC_VERSIONS.filter((v) => v.id.startsWith('26.')).map((v) => v.id) },
  { label: '1.21.x', ids: MC_VERSIONS.filter((v) => v.id.startsWith('1.21')).map((v) => v.id) },
  { label: '1.20.x', ids: MC_VERSIONS.filter((v) => v.id.startsWith('1.20')).map((v) => v.id) },
]
