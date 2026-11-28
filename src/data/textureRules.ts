import type { TextureCategory } from '../types'

/**
 * 게임 텍스처 목록을 분류·이름 붙이는 규칙.
 * (텍스처 그림 자체는 이 사이트에 들어 있지 않고, 사용자의 브라우저가 모장 공식 서버에서 받아옵니다.)
 */

export const DEFAULT_TEXTURE_ID = 'item/diamond_sword'

export const CATEGORIES: { id: TextureCategory; label: string; emoji: string }[] = [
  { id: 'tools', label: '무기·도구·방어구', emoji: '⚔️' },
  { id: 'food', label: '식량', emoji: '🍎' },
  { id: 'items', label: '기타 아이템', emoji: '🎒' },
  { id: 'blocks', label: '블록', emoji: '🧱' },
  { id: 'gui', label: 'GUI/아이콘', emoji: '❤️' },
]

/** 바이옴 틴트 미리보기 색 (평원 바이옴 기준) */
export const TINT_PREVIEW = {
  grass: '#91bd59',
  foliage: '#77ab2f',
  water: '#3f76e4',
} as const
export type TintKind = keyof typeof TINT_PREVIEW

export const TINTED: Record<string, TintKind> = {
  'block/grass_block_top': 'grass',
  'block/grass_block_side_overlay': 'grass',
  'block/short_grass': 'grass',
  'block/grass': 'grass',
  'block/tall_grass_top': 'grass',
  'block/tall_grass_bottom': 'grass',
  'block/fern': 'grass',
  'block/large_fern_top': 'grass',
  'block/large_fern_bottom': 'grass',
  'block/sugar_cane': 'grass',
  'block/bush': 'grass',
  'block/oak_leaves': 'foliage',
  'block/jungle_leaves': 'foliage',
  'block/acacia_leaves': 'foliage',
  'block/dark_oak_leaves': 'foliage',
  'block/mangrove_leaves': 'foliage',
  'block/spruce_leaves': 'foliage',
  'block/birch_leaves': 'foliage',
  'block/vine': 'foliage',
  'block/water_still': 'water',
  'block/water_flow': 'water',
  'block/water_overlay': 'water',
}

export const TOOL_ITEMS = new Set([
  'bow', 'crossbow', 'trident', 'mace', 'fishing_rod', 'shears', 'flint_and_steel', 'brush', 'spyglass',
  'shield', 'compass', 'recovery_compass', 'clock', 'lead', 'carrot_on_a_stick', 'warped_fungus_on_a_stick',
  'arrow', 'spectral_arrow', 'tipped_arrow', 'wind_charge', 'fire_charge', 'totem_of_undying', 'elytra',
  'turtle_helmet', 'wolf_armor', 'bucket', 'water_bucket', 'lava_bucket', 'powder_snow_bucket',
])
export const TOOL_PATTERN = /(^|_)(sword|pickaxe|axe|shovel|hoe|spear|helmet|chestplate|leggings|boots|horse_armor|nautilus_armor)$/

export const FOOD_ITEMS = new Set([
  'apple', 'golden_apple', 'enchanted_golden_apple', 'bread', 'beef', 'cooked_beef', 'porkchop', 'cooked_porkchop',
  'chicken', 'cooked_chicken', 'mutton', 'cooked_mutton', 'rabbit', 'cooked_rabbit', 'cod', 'cooked_cod',
  'salmon', 'cooked_salmon', 'tropical_fish', 'pufferfish', 'carrot', 'golden_carrot', 'potato', 'baked_potato',
  'poisonous_potato', 'beetroot', 'beetroot_soup', 'mushroom_stew', 'rabbit_stew', 'suspicious_stew', 'cookie',
  'melon_slice', 'pumpkin_pie', 'cake', 'sweet_berries', 'glow_berries', 'chorus_fruit', 'dried_kelp',
  'honey_bottle', 'milk_bucket', 'rotten_flesh', 'spider_eye',
])

/** 파일 이름 끝 단어 → 한국어 설명 */
export const SUFFIX_KO: Record<string, string> = {
  side: '옆면', sides: '옆면', top: '윗면', bottom: '밑면', front: '앞면', back: '뒷면', end: '끝면',
  inner: '안쪽', inside: '안쪽', outside: '바깥쪽', base: '받침', tip: '끝', east: '동쪽', west: '서쪽',
  north: '북쪽', south: '남쪽', particle: '입자', overlay: '덧칠', open: '열림', closed: '닫힘', on: '켜짐',
  off: '꺼짐', lit: '켜짐', powered: '동력', still: '정지', flow: '흐름', plant: '줄기', stem: '줄기',
  emissive: '발광', model: '모델', broken: '부서짐', cast: '던짐', standby: '대기', firework: '폭죽 장전',
  arrow: '화살 장전', empty: '빔', occupied: '채워짐', corner: '모서리', crafting: '제작 중', triggered: '작동',
  honey: '꿀', bloom: '개화', awake: '깨어남', dormant: '휴면', moist: '젖음', snow: '눈', conditional: '조건부',
  inverted: '반전', vertical: '세로', dead: '시듦', sticky: '끈끈이', small: '작음', tall: '큼', markings: '표시',
  head: '촉', pivot: '축', round: '원판', saw: '톱날', middle: '중간', frustum: '몸통', merge: '합침',
  dot: '점', line: '선', lock: '잠금', load: '불러오기', save: '저장', data: '데이터', hanging: '매달림',
  tentacles: '촉수', bowtie: '나비', blinking: '깜빡임', hardcore: '하드코어',
}

/** HUD 스프라이트 이름 조각 → 한국어 */
export const HUD_KO: Record<string, string> = {
  heart: '하트', full: '가득', half: '반 칸', container: '빈 칸', hardcore: '하드코어', blinking: '깜빡임',
  poisoned: '독', withered: '시듦', frozen: '얼어붙음', absorbing: '흡수', vehicle: '탈것',
  food: '배고픔', hunger: '허기', empty: '빔', armor: '방어력', air: '산소 방울', bursting: '터짐',
  crosshair: '조준점', attack: '공격', indicator: '표시', background: '배경', progress: '진행', hotbar: '핫바',
  selection: '선택 칸', offhand: '보조손', left: '왼쪽', right: '오른쪽', experience: '경험치', bar: '바',
  jump: '점프', cooldown: '재사용 대기', effect: '효과', ambient: '은은함', locator: '위치 표시', arrow: '화살표',
  up: '위', down: '아래', dot: '점', default: '기본', bowtie: '나비', icons: 'GUI 아이콘 아틀라스',
}

/**
 * 한국어 이름 파일을 못 받았을 때를 위한 검색 사전.
 * 예) "다이아몬드 검" → diamond + sword 가 모두 들어간 파일을 찾음
 */
export const KO_SEARCH_TERMS: [string, string[]][] = [
  ['다이아몬드', ['diamond']], ['다이아', ['diamond']], ['네더라이트', ['netherite']], ['황금', ['gold']],
  ['금', ['gold']], ['철', ['iron']], ['구리', ['copper']], ['사슬', ['chainmail', 'chain']], ['가죽', ['leather']],
  ['나무', ['wood', 'oak', 'log', 'planks']], ['돌', ['stone']], ['검', ['sword']], ['칼', ['sword']],
  ['곡괭이', ['pickaxe']], ['도끼', ['axe']], ['삽', ['shovel']], ['괭이', ['hoe']], ['창', ['spear']],
  ['석궁', ['crossbow']], ['활', ['bow']], ['삼지창', ['trident']], ['철퇴', ['mace']], ['낚싯대', ['fishing_rod']],
  ['가위', ['shears']], ['방패', ['shield']], ['화살', ['arrow']], ['투구', ['helmet']], ['헬멧', ['helmet']],
  ['흉갑', ['chestplate']], ['갑옷', ['chestplate', 'armor']], ['레깅스', ['leggings']], ['바지', ['leggings']],
  ['부츠', ['boots']], ['신발', ['boots']], ['겉날개', ['elytra']], ['사과', ['apple']], ['빵', ['bread']],
  ['당근', ['carrot']], ['감자', ['potato']], ['쿠키', ['cookie']], ['수박', ['melon']], ['소고기', ['beef']],
  ['스테이크', ['cooked_beef']], ['돼지고기', ['porkchop']], ['닭고기', ['chicken']], ['양고기', ['mutton']],
  ['토끼', ['rabbit']], ['대구', ['cod']], ['연어', ['salmon']], ['케이크', ['cake']], ['호박', ['pumpkin']],
  ['구운', ['cooked', 'baked']], ['잔디블록', ['grass_block']], ['잔디', ['grass']], ['블록', ['block']], ['풀', ['grass']], ['흙', ['dirt']], ['모래', ['sand']],
  ['자갈', ['gravel']], ['조약돌', ['cobblestone']], ['원목', ['log']], ['통나무', ['log']], ['판자', ['planks']],
  ['나뭇잎', ['leaves']], ['잎', ['leaves']], ['유리', ['glass']], ['벽돌', ['brick']], ['광석', ['ore']],
  ['석탄', ['coal']], ['레드스톤', ['redstone']], ['청금석', ['lapis']], ['에메랄드', ['emerald']], ['석영', ['quartz']],
  ['양털', ['wool']], ['침대', ['bed']], ['문', ['door']], ['상자', ['chest']], ['화로', ['furnace']],
  ['제작대', ['crafting_table']], ['티엔티', ['tnt']], ['참나무', ['oak']], ['가문비', ['spruce']], ['자작', ['birch']],
  ['정글', ['jungle']], ['아카시아', ['acacia']], ['벚나무', ['cherry']], ['맹그로브', ['mangrove']], ['하트', ['heart']],
  ['체력', ['heart']], ['조준점', ['crosshair']], ['크로스헤어', ['crosshair']], ['배고픔', ['food']], ['허기', ['food']],
  ['방어', ['armor']], ['산소', ['air']], ['핫바', ['hotbar']], ['경험치', ['experience']], ['나침반', ['compass']],
  ['시계', ['clock']], ['지도', ['map']], ['책', ['book']], ['물약', ['potion']], ['양동이', ['bucket']],
  ['물', ['water']], ['용암', ['lava']], ['불', ['fire']], ['눈', ['snow']], ['얼음', ['ice']], ['선인장', ['cactus']],
  ['꽃', ['flower', 'tulip', 'poppy', 'dandelion']], ['버섯', ['mushroom']], ['엔더', ['ender']], ['진주', ['pearl']],
  ['막대기', ['stick']], ['뼈', ['bone']], ['실', ['string']], ['깃털', ['feather']], ['화약', ['gunpowder']],
  ['슬라임', ['slime']], ['토템', ['totem']], ['꾸러미', ['bundle']], ['횃불', ['torch']], ['레일', ['rail']],
  ['네더', ['nether']], ['엔드', ['end']], ['양모', ['wool']], ['카펫', ['carpet']], ['색유리', ['stained_glass']],
]

export const TEXTURE_PREFIX = 'assets/minecraft/textures/'

/** 불러올 jar 안 텍스처 위치 */
export function isWantedTexture(path: string): boolean {
  if (!path.startsWith(TEXTURE_PREFIX)) return false
  const rel = path.slice(TEXTURE_PREFIX.length)
  if (!(rel.endsWith('.png') || rel.endsWith('.png.mcmeta'))) return false
  return (
    /^item\/[^/]+$/.test(rel.replace('.mcmeta', '')) ||
    /^block\/[^/]+$/.test(rel.replace('.mcmeta', '')) ||
    rel.startsWith('gui/sprites/hud/') ||
    rel === 'gui/icons.png'
  )
}
