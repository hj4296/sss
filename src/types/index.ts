/* ──────────────────────────────────────────────────────────
 * 핵심 타입 정의
 * ────────────────────────────────────────────────────────── */

/** 텍스처 카테고리 (좌측 필터 칩과 1:1) */
export type TextureCategory = 'tools' | 'food' | 'items' | 'blocks' | 'gui'

/** 리소스팩 포맷 번호. 1.21.9부터는 major.minor 형식을 씁니다. */
export interface PackFormat {
  major: number
  minor: number
}

/** 지원하는 마인크래프트 자바 에디션 정식 버전 */
export interface McVersion {
  /** 예: '1.21.4', '26.1' */
  id: string
  /** 리소스팩 포맷 (클라이언트 jar 안 version.json 의 pack_version 값) */
  resourcePack: PackFormat
  /** 출시일 (YYYY-MM-DD) */
  releaseDate: string
  /** 게임이 요구하는 자바 버전 */
  java: number
}

/** 함께 내보내야 하는 보조 파일 (예: 잔디 측면 오버레이를 투명하게) */
export interface CompanionFile {
  path: string
  kind: 'transparent'
  reason: string
}

/** 게임 파일에서 읽어 만든 텍스처 항목 */
export interface TextureDef {
  /** 'item/diamond_sword', 'block/stone', 'gui/sprites/hud/heart/full' */
  id: string
  /** zip 안 실제 경로. 예: assets/minecraft/textures/item/diamond_sword.png */
  path: string
  /** 'diamond_sword' */
  fileName: string
  /** 게임의 한국어 이름 (한국어 파일을 못 받으면 영어 이름) */
  nameKo: string
  nameEn: string
  category: TextureCategory
  /** 원본 크기 */
  width: number
  height: number
  /** 여러 프레임이 세로로 이어진 애니메이션 텍스처 */
  animated: boolean
  /** 파일 이름이 그대로 아이템/블록 이름인 대표 텍스처 (목록에서 먼저 보여줌) */
  primary: boolean
  /** 바이옴 색이 곱해지는 회색 텍스처 */
  tint?: 'grass' | 'foliage' | 'water'
  /** 에디터에 표시할 안내 문구 */
  note?: string
  companions?: CompanionFile[]
  /** 검색용 문자열 (이름·파일명·초성) */
  searchText: string
}

/** 0xRRGGBBAA 로 묶은 색상. 0 은 완전 투명 */
export type RGBA = number

/** 장바구니(수정된 텍스처 목록)에 담기는 항목 */
export interface EditedTexture {
  textureId: string
  /** 해상도 배율 (1 = 16x16, 2 = 32x32) */
  scale: 1 | 2
  width: number
  height: number
  pixels: RGBA[]
  updatedAt: number
}

export type PixelTool = 'pencil' | 'eraser' | 'fill' | 'eyedropper'

/** 쉐이더 커스터마이징 값 (UI 슬라이더 ↔ 미리보기 ↔ GLSL 매크로 공통) */
export interface ShaderSettings {
  skyDayColor: string
  skyNightColor: string
  sunColor: string
  sunIntensity: number
  fogEnabled: boolean
  fogDensity: number
  fogColor: string
  waterColor: string
  waterSpeed: number
  waterReflection: number
  wavingEnabled: boolean
  wavingStrength: number
  brightness: number
  gamma: number
  saturation: number
}

export interface ShaderPreset {
  id: string
  name: string
  description: string
  settings: ShaderSettings
}

/** 미리보기 전용 옵션 (팩에는 들어가지 않음) */
export interface PreviewOptions {
  /** 0 = 해 뜰 무렵, 0.25 = 정오, 0.5 = 해 질 무렵, 0.75 = 자정 */
  timeOfDay: number
  autoTime: boolean
  autoCamera: boolean
  quality: 'low' | 'high'
}
