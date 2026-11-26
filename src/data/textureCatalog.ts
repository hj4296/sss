import type { CompanionFile, TextureCategory, TextureDef } from '../types'
import { PIXEL_MAPS, type PixelMapId } from './pixelMaps'

/**
 * 검색·선택 가능한 내장 텍스처 카탈로그.
 *
 * path 는 실제 리소스팩 안의 경로이며, 1.20 / 1.20.2 / 1.21.4 / 1.21.11 / 26.1 / 26.3
 * 클라이언트 jar 에서 같은 경로·크기로 존재하는지 확인했습니다.
 * (GUI 스프라이트는 1.20.2 에서 icons.png 아틀라스가 개별 파일로 쪼개졌기 때문에 1.20.2 이상 전용)
 */

export const CATEGORIES: { id: TextureCategory; label: string; emoji: string }[] = [
  { id: 'tools', label: '무기/도구', emoji: '⚔️' },
  { id: 'blocks', label: '블록', emoji: '🧱' },
  { id: 'food', label: '식량', emoji: '🍎' },
  { id: 'gui', label: 'GUI/아이콘', emoji: '❤️' },
]

/** 바이옴 틴트 미리보기 색 (평원 바이옴 기준) */
export const TINT_PREVIEW = {
  grass: '#91bd59',
  foliage: '#77ab2f',
} as const

const ITEM = 'assets/minecraft/textures/item/'
const BLOCK = 'assets/minecraft/textures/block/'
const HUD = 'assets/minecraft/textures/gui/sprites/hud/'

interface Entry {
  map: PixelMapId
  id?: string
  nameKo: string
  nameEn: string
  category: TextureCategory
  path: string
  keywords?: string[]
  tint?: 'grass' | 'foliage'
  minVersion?: string
  note?: string
  companions?: CompanionFile[]
}

const GUI_MIN = '1.20.2'
const GUI_NOTE = 'GUI 스프라이트는 1.20.2 이상에서만 개별 파일로 교체할 수 있습니다.'

const ENTRIES: Entry[] = [
  // ── 무기/도구 ─────────────────────────────
  { map: 'diamond_sword', nameKo: '다이아몬드 검', nameEn: 'Diamond Sword', category: 'tools', path: `${ITEM}diamond_sword.png`, keywords: ['칼', '무기', '다야검'] },
  { map: 'iron_sword', nameKo: '철 검', nameEn: 'Iron Sword', category: 'tools', path: `${ITEM}iron_sword.png`, keywords: ['칼', '무기', '철검'] },
  { map: 'golden_sword', nameKo: '금 검', nameEn: 'Golden Sword', category: 'tools', path: `${ITEM}golden_sword.png`, keywords: ['칼', '무기', '황금검', '금검'] },
  { map: 'netherite_sword', nameKo: '네더라이트 검', nameEn: 'Netherite Sword', category: 'tools', path: `${ITEM}netherite_sword.png`, keywords: ['칼', '무기', '네더검'] },
  { map: 'diamond_pickaxe', nameKo: '다이아몬드 곡괭이', nameEn: 'Diamond Pickaxe', category: 'tools', path: `${ITEM}diamond_pickaxe.png`, keywords: ['곡괭이', '도구', '채굴'] },
  { map: 'iron_pickaxe', nameKo: '철 곡괭이', nameEn: 'Iron Pickaxe', category: 'tools', path: `${ITEM}iron_pickaxe.png`, keywords: ['곡괭이', '도구', '채굴'] },
  { map: 'diamond_axe', nameKo: '다이아몬드 도끼', nameEn: 'Diamond Axe', category: 'tools', path: `${ITEM}diamond_axe.png`, keywords: ['도끼', '도구', '무기'] },
  { map: 'diamond_shovel', nameKo: '다이아몬드 삽', nameEn: 'Diamond Shovel', category: 'tools', path: `${ITEM}diamond_shovel.png`, keywords: ['삽', '도구'] },
  { map: 'bow', nameKo: '활', nameEn: 'Bow', category: 'tools', path: `${ITEM}bow.png`, keywords: ['원거리', '무기', '화살'], note: '당기는 모션(bow_pulling_0~2)은 원래 텍스처가 그대로 쓰입니다.' },

  // ── 블록 ─────────────────────────────────
  {
    map: 'grass_block_side', nameKo: '잔디 블록 (옆면)', nameEn: 'Grass Block Side', category: 'blocks', path: `${BLOCK}grass_block_side.png`,
    keywords: ['잔디', '풀', '흙'],
    note: '게임은 옆면 위에 바이옴 색 오버레이를 한 겹 더 그립니다. 그린 그대로 보이도록 투명 오버레이를 함께 넣어 줍니다.',
    companions: [{ path: `${BLOCK}grass_block_side_overlay.png`, kind: 'transparent', reason: '옆면 그림이 그대로 보이도록 바이옴 오버레이를 비움' }],
  },
  { map: 'grass_block_top', nameKo: '잔디 블록 (윗면)', nameEn: 'Grass Block Top', category: 'blocks', path: `${BLOCK}grass_block_top.png`, keywords: ['잔디', '풀'], tint: 'grass', note: '회색으로 그리면 게임에서 바이옴 초록색이 곱해집니다. (오른쪽 미리보기의 "바이옴 색"으로 확인)' },
  { map: 'dirt', nameKo: '흙', nameEn: 'Dirt', category: 'blocks', path: `${BLOCK}dirt.png`, keywords: ['땅', '흙블록'] },
  { map: 'stone', nameKo: '돌', nameEn: 'Stone', category: 'blocks', path: `${BLOCK}stone.png`, keywords: ['바위', '돌블록'] },
  { map: 'cobblestone', nameKo: '조약돌', nameEn: 'Cobblestone', category: 'blocks', path: `${BLOCK}cobblestone.png`, keywords: ['코블', '돌'] },
  { map: 'oak_planks', nameKo: '참나무 판자', nameEn: 'Oak Planks', category: 'blocks', path: `${BLOCK}oak_planks.png`, keywords: ['나무', '판자', '목재'] },
  { map: 'oak_log', nameKo: '참나무 원목 (옆면)', nameEn: 'Oak Log', category: 'blocks', path: `${BLOCK}oak_log.png`, keywords: ['나무', '원목', '통나무'] },
  { map: 'diamond_ore', nameKo: '다이아몬드 광석', nameEn: 'Diamond Ore', category: 'blocks', path: `${BLOCK}diamond_ore.png`, keywords: ['광석', '다이아', '광물'] },
  { map: 'bricks', nameKo: '벽돌', nameEn: 'Bricks', category: 'blocks', path: `${BLOCK}bricks.png`, keywords: ['벽돌블록', '건축'] },
  { map: 'glass', nameKo: '유리', nameEn: 'Glass', category: 'blocks', path: `${BLOCK}glass.png`, keywords: ['창문', '투명'], note: '유리는 반투명이 아니라 "완전 투명 / 불투명" 두 가지만 표현됩니다.' },
  { map: 'tnt_side', nameKo: 'TNT (옆면)', nameEn: 'TNT Side', category: 'blocks', path: `${BLOCK}tnt_side.png`, keywords: ['티엔티', '폭탄', '폭발'] },
  { map: 'oak_leaves', nameKo: '참나무 잎', nameEn: 'Oak Leaves', category: 'blocks', path: `${BLOCK}oak_leaves.png`, keywords: ['나뭇잎', '잎'], tint: 'foliage', note: '회색으로 그리면 게임에서 바이옴 잎 색이 곱해집니다. 투명한 칸은 "화려하게" 그래픽에서 뚫려 보입니다.' },
  { map: 'sand', nameKo: '모래', nameEn: 'Sand', category: 'blocks', path: `${BLOCK}sand.png`, keywords: ['사막', '해변'] },

  // ── 식량 ─────────────────────────────────
  { map: 'apple', nameKo: '사과', nameEn: 'Apple', category: 'food', path: `${ITEM}apple.png`, keywords: ['과일', '음식'] },
  { map: 'golden_apple', nameKo: '황금 사과', nameEn: 'Golden Apple', category: 'food', path: `${ITEM}golden_apple.png`, keywords: ['황사', '금사과', '과일'], note: '마법이 부여된 황금 사과도 같은 텍스처를 씁니다(반짝임 효과만 추가).' },
  { map: 'bread', nameKo: '빵', nameEn: 'Bread', category: 'food', path: `${ITEM}bread.png`, keywords: ['음식', '밀'] },
  { map: 'cooked_beef', nameKo: '스테이크', nameEn: 'Steak (Cooked Beef)', category: 'food', path: `${ITEM}cooked_beef.png`, keywords: ['구운 소고기', '고기', '음식'] },
  { map: 'carrot', nameKo: '당근', nameEn: 'Carrot', category: 'food', path: `${ITEM}carrot.png`, keywords: ['채소', '음식'] },
  { map: 'cookie', nameKo: '쿠키', nameEn: 'Cookie', category: 'food', path: `${ITEM}cookie.png`, keywords: ['과자', '음식'] },
  { map: 'melon_slice', nameKo: '수박 조각', nameEn: 'Melon Slice', category: 'food', path: `${ITEM}melon_slice.png`, keywords: ['수박', '과일', '음식'] },

  // ── GUI / 아이콘 ──────────────────────────
  { map: 'heart_full', nameKo: '하트 (가득)', nameEn: 'Heart (Full)', category: 'gui', path: `${HUD}heart/full.png`, keywords: ['체력', 'HP', '생명'], minVersion: GUI_MIN },
  { map: 'heart_half', nameKo: '하트 (반 칸)', nameEn: 'Heart (Half)', category: 'gui', path: `${HUD}heart/half.png`, keywords: ['체력', 'HP', '생명'], minVersion: GUI_MIN },
  { map: 'heart_container', nameKo: '하트 빈 칸 (테두리)', nameEn: 'Heart Container', category: 'gui', path: `${HUD}heart/container.png`, keywords: ['체력', '테두리', '생명'], minVersion: GUI_MIN, note: '하트 뒤에 항상 먼저 그려지는 바탕입니다.' },
  { map: 'crosshair', nameKo: '조준점', nameEn: 'Crosshair', category: 'gui', path: `${HUD}crosshair.png`, keywords: ['크로스헤어', '에임', '십자선'], minVersion: GUI_MIN, note: '조준점은 화면 색을 반전시키는 방식으로 그려지므로 흰색으로 그리는 것이 가장 잘 보입니다.' },
  { map: 'food_full', nameKo: '배고픔 (가득)', nameEn: 'Hunger (Full)', category: 'gui', path: `${HUD}food_full.png`, keywords: ['허기', '음식', '배고픔바'], minVersion: GUI_MIN },
  { map: 'armor_full', nameKo: '방어력 (가득)', nameEn: 'Armor (Full)', category: 'gui', path: `${HUD}armor_full.png`, keywords: ['갑옷', '방어'], minVersion: GUI_MIN },
  { map: 'air', nameKo: '산소 방울', nameEn: 'Air Bubble', category: 'gui', path: `${HUD}air.png`, keywords: ['물속', '숨', '산소'], minVersion: GUI_MIN },
]

export const TEXTURES: TextureDef[] = ENTRIES.map((e) => {
  const pixels = PIXEL_MAPS[e.map]
  return {
    id: e.id ?? e.map,
    nameKo: e.nameKo,
    nameEn: e.nameEn,
    category: e.category,
    path: e.path,
    width: pixels.rows[0].length,
    height: pixels.rows.length,
    keywords: e.keywords ?? [],
    pixels,
    tint: e.tint,
    minVersion: e.minVersion,
    note: e.note ?? (e.minVersion === GUI_MIN ? GUI_NOTE : undefined),
    companions: e.companions,
  }
})

const BY_ID = new Map(TEXTURES.map((t) => [t.id, t]))

export function getTexture(id: string): TextureDef | undefined {
  return BY_ID.get(id)
}

export const DEFAULT_TEXTURE_ID = 'diamond_sword'
