import { KO_SEARCH_TERMS } from '../data/textureRules'
import type { TextureDef } from '../types'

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

const normalize = (s: string) => s.toLowerCase().replace(/[\s_\-()·#/]/g, '')
const isChosungOnly = (s: string) => /^[ㄱ-ㅎ]+$/.test(s)

const TERMS_BY_LENGTH = [...KO_SEARCH_TERMS].sort((a, b) => b[0].length - a[0].length)
const TERMS_BY_CHOSUNG = (() => {
  const m = new Map<string, string[]>()
  for (const [ko, en] of KO_SEARCH_TERMS) {
    if (ko.length < 2) continue
    const key = toChosung(ko)
    m.set(key, [...new Set([...(m.get(key) ?? []), ...en])])
  }
  return [...m.entries()].sort((a, b) => b[0].length - a[0].length)
})()

/**
 * 한국어 검색어 → 영어 파일 이름 조각 묶음.
 * 한국어 이름 파일을 받지 못했을 때도 "다이아몬드 검", "ㄷㅇㅇㅁㄷ" 같은 검색이 되도록 하는 사전.
 */
function koreanToTerms(query: string): string[][] | null {
  const q = query.replace(/\s+/g, '')
  if (isChosungOnly(q)) {
    // 초성 전체가 사전 단어들로 빠짐없이 나뉠 때만 사용 (엉뚱한 결과 방지)
    const groups: string[][] = []
    let i = 0
    while (i < q.length) {
      const hit = TERMS_BY_CHOSUNG.find(([cho]) => q.startsWith(cho, i))
      if (!hit) return null
      groups.push(hit[1])
      i += hit[0].length
    }
    return groups.length ? groups : null
  }
  if (!/[가-힣]/.test(q)) return null
  let rest = q
  const groups: string[][] = []
  for (const [ko, en] of TERMS_BY_LENGTH) {
    if (rest.includes(ko)) {
      groups.push(en)
      rest = rest.replace(ko, ' ')
    }
  }
  return groups.length ? groups : null
}

function score(def: TextureDef, q: string, terms: string[][] | null): number {
  const bonus = def.primary ? 5 : 0
  const ko = normalize(def.nameKo)
  const en = normalize(def.nameEn)
  if (def.fileName === q || ko === q || en === q || normalize(def.fileName) === q) return 100 + bonus
  if (def.fileName.startsWith(q) || ko.startsWith(q) || en.startsWith(q)) return 80 + bonus
  if (def.searchText.includes(q)) return 60 + bonus
  if (terms) {
    const tokens = def.fileName.split('_')
    let s = 20
    for (const group of terms) {
      if (!group.some((t) => def.fileName.includes(t))) return 0
      if (group.some((t) => tokens.includes(t) || def.fileName === t)) s += 10
    }
    return s + bonus
  }
  return 0
}

/** 검색어에 맞는 텍스처를 관련도 순으로 (빈 검색어면 원래 순서 그대로) */
export function searchTextures(list: readonly TextureDef[], query: string): TextureDef[] {
  const q = normalize(query)
  if (!q) return list.slice()
  const terms = koreanToTerms(query)
  const scored: { def: TextureDef; s: number; i: number }[] = []
  list.forEach((def, i) => {
    const s = score(def, q, terms)
    if (s > 0) scored.push({ def, s, i })
  })
  return scored.sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.def)
}
