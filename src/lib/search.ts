import type { TextureCategory, TextureDef } from '../types'

const CHOSUNG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

/** 한글 문자열 → 초성 문자열 ("다이아몬드" → "ㄷㅇㅇㅁㄷ") */
export function toChosung(text: string): string {
  let out = ''
  for (const ch of text) {
    const code = ch.charCodeAt(0) - 0xac00
    if (code >= 0 && code <= 11171) out += CHOSUNG[Math.floor(code / 588)]
    else out += ch
  }
  return out
}

const normalize = (s: string) => s.toLowerCase().replace(/[\s_\-()]/g, '')
const isChosungOnly = (s: string) => /^[ㄱ-ㅎ]+$/.test(s)

/** 한국어 이름 · 영어 이름 · 파일 이름 · 키워드 · 초성으로 검색 */
export function matchesTexture(def: TextureDef, query: string): boolean {
  const q = normalize(query)
  if (!q) return true
  const fields = [def.nameKo, def.nameEn, def.id, def.path.split('/').pop() ?? '', ...def.keywords].map(normalize)
  if (fields.some((f) => f.includes(q))) return true
  if (isChosungOnly(q)) {
    return [def.nameKo, ...def.keywords].some((f) => normalize(toChosung(f)).includes(q))
  }
  return false
}

export function filterTextures(
  list: readonly TextureDef[],
  query: string,
  category: TextureCategory | 'all',
): TextureDef[] {
  return list.filter((t) => (category === 'all' || t.category === category) && matchesTexture(t, query))
}
