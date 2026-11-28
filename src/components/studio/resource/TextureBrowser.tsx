import { Film, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES } from '../../../data/textureRules'
import { pixelsToDataUrl } from '../../../lib/png'
import { searchTextures } from '../../../lib/search'
import type { VanillaCatalog } from '../../../lib/vanilla/catalog'
import type { EditedTexture, TextureCategory } from '../../../types'

interface TextureBrowserProps {
  catalog: VanillaCatalog
  activeId: string
  cart: Record<string, EditedTexture>
  dirtyId: string | null
  onSelect: (id: string) => void
}

const PAGE = 120

/** 좌측: 게임의 모든 아이템·블록·GUI 텍스처 검색 + 카테고리 필터 */
export function TextureBrowser({ catalog, activeId, cart, dirtyId, onSelect }: TextureBrowserProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<TextureCategory | 'all'>('all')
  const [primaryOnly, setPrimaryOnly] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const matched = useMemo(() => searchTextures(catalog.entries, query), [catalog, query])
  const list = useMemo(
    () => matched.filter((t) => (category === 'all' || t.category === category) && (!primaryOnly || t.primary)),
    [matched, category, primaryOnly],
  )
  useEffect(() => setLimit(PAGE), [query, category, primaryOnly, catalog])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0 }
    for (const t of matched) {
      if (primaryOnly && !t.primary) continue
      c.all++
      c[t.category] = (c[t.category] ?? 0) + 1
    }
    return c
  }, [matched, primaryOnly])

  const cartThumbs = useMemo(() => {
    const m = new Map<string, string>()
    for (const t of Object.values(cart)) {
      const h = Math.min(t.height, t.width)
      m.set(t.textureId, pixelsToDataUrl(t.pixels.slice(0, t.width * h), t.width, h))
    }
    return m
  }, [cart])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="검색: 다이아몬드 검, ㄷㅇㅇㅁㄷ, apple…"
          className="input pr-9 pl-9"
          aria-label="텍스처 검색"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-white"
            aria-label="검색어 지우기"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="카테고리">
        {[{ id: 'all' as const, label: '전체', emoji: '✨' }, ...CATEGORIES].map((c) => {
          const active = category === c.id
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(c.id)}
              className={`chip ${
                active ? 'border-grass-500 bg-grass-500/15 text-grass-300' : 'border-ink-600 text-ink-300 hover:border-ink-500 hover:text-white'
              }`}
            >
              <span aria-hidden>{c.emoji}</span>
              {c.label}
              <span className="text-[10px] opacity-70">{(counts[c.id] ?? 0).toLocaleString('ko-KR')}</span>
            </button>
          )
        })}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-300">
        <input type="checkbox" checked={primaryOnly} onChange={(e) => setPrimaryOnly(e.target.checked)} className="accent-grass-500" />
        대표 텍스처만 (애니메이션 프레임·옆면 같은 변형 숨기기)
      </label>

      <ul
        className="scrollbar-thin -mr-2 grid min-h-0 flex-1 grid-cols-1 content-start gap-1.5 overflow-y-auto pr-2 sm:grid-cols-2 lg:grid-cols-1"
        aria-label={`텍스처 ${list.length}개`}
      >
        {list.slice(0, limit).map((t) => {
          const active = t.id === activeId
          const edited = t.id in cart || t.id === dirtyId
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onSelect(t.id)}
                className={`group relative flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                  active ? 'border-grass-500 bg-grass-500/10' : 'border-ink-700 bg-ink-900/60 hover:border-ink-500 hover:bg-ink-800'
                }`}
                title={t.path}
              >
                <span className="checkerboard flex size-10 shrink-0 items-center justify-center rounded-md">
                  <img
                    src={cartThumbs.get(t.id) ?? catalog.thumbUrl(t.id)}
                    alt=""
                    loading="lazy"
                    width={32}
                    height={32}
                    className="pixelated size-8 object-contain"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-100">{t.nameKo}</span>
                  <span className="block truncate font-mono text-[10.5px] text-ink-400">{t.fileName}</span>
                </span>
                {t.animated ? <Film className="size-3.5 shrink-0 text-diamond-300" aria-label="애니메이션 텍스처" /> : null}
                {edited ? (
                  <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-grass-400 shadow-[0_0_8px_var(--color-grass-400)]" aria-label="수정됨" />
                ) : null}
              </button>
            </li>
          )
        })}
        {list.length > limit ? (
          <li className="col-span-full">
            <button type="button" className="btn-secondary w-full py-2 text-xs" onClick={() => setLimit((l) => l + PAGE)}>
              더 보기 ({(list.length - limit).toLocaleString('ko-KR')}개 남음)
            </button>
          </li>
        ) : null}
        {list.length === 0 ? (
          <li className="col-span-full rounded-lg border border-dashed border-ink-600 p-6 text-center text-sm text-ink-400">
            "{query}"에 맞는 항목이 없습니다.
            <br />
            다른 이름, 영어 파일 이름(예: diamond_sword), 초성으로 검색해 보세요.
          </li>
        ) : null}
      </ul>
    </div>
  )
}
