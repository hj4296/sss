import {
  FOOD_ITEMS,
  HUD_KO,
  SUFFIX_KO,
  TEXTURE_PREFIX,
  TINTED,
  TOOL_ITEMS,
  TOOL_PATTERN,
} from '../../data/textureRules'
import type { TextureCategory, TextureDef } from '../../types'
import { pixelsToDataUrl } from '../png'
import { decodePng, pngSize, type DecodedImage } from '../pngDecode'
import { toChosung } from '../search'

export interface VanillaCatalog {
  versionId: string
  entries: TextureDef[]
  byId: Map<string, TextureDef>
  /** 한국어 이름 파일(ko_kr)을 받았는지 */
  koreanNames: boolean
  /** 원본 PNG 를 정확한 RGBA 로 (한 번 풀면 기억) */
  getImage(id: string): DecodedImage | null
  /** 애니메이션·GUI 설정 등 원본 .png.mcmeta 내용 */
  getMcmeta(id: string): string | null
  /** 목록 썸네일 주소 */
  thumbUrl(id: string): string
  dispose(): void
}

const textDecoder = new TextDecoder()

function lookup(base: string, kinds: string[], dict: Record<string, string> | null): string | null {
  if (!dict) return null
  for (const k of kinds) {
    const v = dict[`${k}.minecraft.${base}`]
    if (v) return v
  }
  return null
}

const humanize = (s: string) => s.replace(/[_/]+/g, ' ').trim()

/** 파일 이름 → 게임 속 이름. 뒤에 붙은 _side, _top, _00 등은 한국어 설명으로 바꿔 붙임 */
function resolveName(fileName: string, kind: 'item' | 'block', en: Record<string, string> | null, ko: Record<string, string> | null) {
  const kinds = kind === 'item' ? ['item', 'block'] : ['block', 'item']
  let base = fileName
  const labels: string[] = []
  for (let i = 0; i < 4; i++) {
    const enName = lookup(base, kinds, en)
    if (enName) {
      const koName = lookup(base, kinds, ko) ?? enName
      const tail = labels.length ? ` (${labels.join(' · ')})` : ''
      return { nameKo: koName + tail, nameEn: enName + (labels.length ? ` (${fileName.slice(base.length + 1).replace(/_/g, ' ')})` : ''), base, primary: labels.length === 0 }
    }
    let m: RegExpMatchArray | null
    if ((m = base.match(/^(.+)_in_hand$/))) {
      base = m[1]
      labels.unshift('손에 든 모습')
    } else if ((m = base.match(/^(.+)_pulling_(\d+)$/))) {
      base = m[1]
      labels.unshift(`당기기 ${m[2]}`)
    } else if ((m = base.match(/^(.+?)_stage_?(\d+)$/))) {
      base = m[1]
      labels.unshift(`${Number(m[2]) + 1}단계`)
    } else if ((m = base.match(/^(.+?)_?(\d+)$/))) {
      const tail = base.slice(m[1].length).replace(/^_/, '')
      base = m[1].replace(/_$/, '')
      labels.unshift(`#${tail}`)
    } else if ((m = base.match(/^(.+)_([a-z]+)$/))) {
      base = m[1]
      labels.unshift(SUFFIX_KO[m[2]] ?? m[2])
    } else break
  }
  return { nameKo: humanize(fileName), nameEn: humanize(fileName), base: fileName, primary: false }
}

function hudName(rel: string): { nameKo: string; nameEn: string } {
  const tokens = rel.split(/[/_]/).filter(Boolean)
  const ko = tokens.map((t) => HUD_KO[t] ?? t)
  // "heart full" → "하트 (가득)"
  const head = ko[0]
  const rest = ko.slice(1)
  return { nameKo: rest.length ? `${head} (${rest.join(' · ')})` : head, nameEn: humanize(rel) }
}

function categorize(kind: string, base: string): TextureCategory {
  if (kind === 'block') return 'blocks'
  if (kind === 'gui') return 'gui'
  if (FOOD_ITEMS.has(base)) return 'food'
  if (TOOL_ITEMS.has(base) || TOOL_PATTERN.test(base)) return 'tools'
  return 'items'
}

const normalize = (s: string) => s.toLowerCase().replace(/[\s_\-()·#/]/g, '')

const CATEGORY_ORDER: Record<TextureCategory, number> = { tools: 0, food: 1, items: 2, blocks: 3, gui: 4 }

/** jar 에서 꺼낸 파일들 → 검색 가능한 전체 텍스처 목록 */
export function buildCatalog(
  versionId: string,
  files: Map<string, Uint8Array>,
  ko: Record<string, string> | null,
): VanillaCatalog {
  const enBytes = files.get('assets/minecraft/lang/en_us.json')
  let en: Record<string, string> | null = null
  try {
    en = enBytes ? (JSON.parse(textDecoder.decode(enBytes)) as Record<string, string>) : null
  } catch {
    en = null
  }

  const entries: TextureDef[] = []
  for (const [path, bytes] of files) {
    if (!path.startsWith(TEXTURE_PREFIX) || !path.endsWith('.png')) continue
    const size = pngSize(bytes)
    if (!size) continue
    const id = path.slice(TEXTURE_PREFIX.length, -4)
    const kind = id.startsWith('item/') ? 'item' : id.startsWith('block/') ? 'block' : 'gui'
    const fileName = id.split('/').pop()!
    let nameKo: string
    let nameEn: string
    let base = fileName
    let primary = true
    if (kind === 'gui') {
      const rel = id.startsWith('gui/sprites/hud/') ? id.slice('gui/sprites/hud/'.length) : fileName
      ;({ nameKo, nameEn } = hudName(rel))
      primary = !/blinking|hardcore|absorbing|frozen|poisoned|withered|vehicle/.test(rel)
    } else {
      const r = resolveName(fileName, kind, en, ko)
      nameKo = r.nameKo
      nameEn = r.nameEn
      base = r.base
      primary = r.primary
    }
    const mcmetaBytes = files.get(`${path}.mcmeta`)
    const mcmeta = mcmetaBytes ? textDecoder.decode(mcmetaBytes) : ''
    const animated = mcmeta.includes('"animation"')
    const tint = TINTED[id]
    const notes: string[] = []
    if (tint) notes.push('게임에서 바이옴 색이 곱해지는 회색 텍스처입니다. 회색 명암으로 그리면 자연스럽습니다 (미리보기의 "바이옴 색 적용"으로 확인).')
    if (animated) notes.push('애니메이션 텍스처입니다. 세로로 이어 붙은 프레임 전체를 편집하며, 원래 애니메이션 설정(.mcmeta)도 함께 넣어 줍니다.')
    if (id === 'block/grass_block_side')
      notes.push('게임은 옆면 위에 바이옴 색 오버레이를 한 겹 더 그립니다. 그린 그대로 보이도록 투명 오버레이를 함께 넣어 줍니다.')
    if (id === 'gui/sprites/hud/crosshair') notes.push('조준점은 화면 색을 반전시키는 방식으로 그려지므로 흰색으로 그리는 것이 가장 잘 보입니다.')
    if (id === 'gui/icons') notes.push('1.20.1 이하에서는 하트·배고픔·조준점 등이 이 한 장(256×256)에 모여 있습니다.')

    entries.push({
      id,
      path,
      fileName,
      nameKo,
      nameEn,
      category: categorize(kind, base),
      width: size.width,
      height: size.height,
      animated,
      primary,
      tint,
      note: notes.length ? notes.join(' ') : undefined,
      companions:
        id === 'block/grass_block_side'
          ? [{ path: `${TEXTURE_PREFIX}block/grass_block_side_overlay.png`, kind: 'transparent', reason: '옆면 그림이 그대로 보이도록 바이옴 오버레이를 비움' }]
          : undefined,
      searchText: [nameKo, nameEn, fileName, id, toChosung(nameKo)].map(normalize).join('|'),
    })
  }

  entries.sort(
    (a, b) =>
      CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] ||
      Number(b.primary) - Number(a.primary) ||
      a.nameKo.localeCompare(b.nameKo, 'ko'),
  )

  const byId = new Map(entries.map((e) => [e.id, e]))
  const images = new Map<string, DecodedImage | null>()
  const thumbs = new Map<string, string>()

  return {
    versionId,
    entries,
    byId,
    koreanNames: !!ko,
    getImage(id) {
      if (images.has(id)) return images.get(id)!
      const def = byId.get(id)
      const bytes = def ? files.get(def.path) : undefined
      let img: DecodedImage | null = null
      try {
        img = bytes ? decodePng(bytes) : null
      } catch {
        img = null
      }
      images.set(id, img)
      return img
    },
    getMcmeta(id) {
      const def = byId.get(id)
      const b = def ? files.get(`${def.path}.mcmeta`) : undefined
      return b ? textDecoder.decode(b) : null
    },
    thumbUrl(id) {
      let url = thumbs.get(id)
      if (url) return url
      const def = byId.get(id)
      const bytes = def ? files.get(def.path) : undefined
      if (!def || !bytes) return ''
      if (def.animated || def.height > def.width) {
        // 애니메이션은 첫 프레임만 썸네일로
        const img = this.getImage(id)
        url = img ? pixelsToDataUrl(img.pixels.slice(0, img.width * img.width), img.width, Math.min(img.width, img.height)) : ''
      } else {
        url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/png' }))
      }
      thumbs.set(id, url)
      return url
    },
    dispose() {
      for (const u of thumbs.values()) if (u.startsWith('blob:')) URL.revokeObjectURL(u)
      thumbs.clear()
      images.clear()
    },
  }
}
