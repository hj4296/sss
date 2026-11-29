import { ArrowRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ARTICLE_CATEGORIES, ARTICLES } from '../data/articles'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { PAGES } from '../seo/pages'

export default function GuidesPage() {
  useDocumentMeta(PAGES.guides)
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <header>
        <p className="text-sm font-bold text-grass-400">가이드</p>
        <h1 className="mt-2 text-3xl leading-tight font-black text-white sm:text-4xl">마인크래프트 리소스팩 · 쉐이더 가이드</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-300">
          처음 리소스팩을 적용하는 방법부터 도트 그리는 요령, 애니메이션 텍스처, 쉐이더 옵션, 문제 해결까지 직접 정리한 글 {ARTICLES.length}편입니다.
          모든 내용은 자바 에디션 기준입니다.
        </p>
      </header>

      {ARTICLE_CATEGORIES.map((cat) => {
        const list = ARTICLES.filter((a) => a.category === cat)
        if (!list.length) return null
        return (
          <section key={cat} className="mt-12" aria-labelledby={`cat-${cat}`}>
            <h2 id={`cat-${cat}`} className="text-xl font-black text-white">{cat}</h2>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {list.map((a) => (
                <li key={a.slug}>
                  <Link to={`/guides/${a.slug}`} className="panel group flex h-full flex-col p-5 transition-colors hover:border-grass-500/60">
                    <span className="flex items-start gap-2 font-bold text-white">
                      <span className="flex-1">{a.title}</span>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-1 group-hover:text-grass-300" aria-hidden />
                    </span>
                    <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-300">{a.description}</span>
                    <span className="mt-3 flex items-center gap-1 text-xs text-ink-400">
                      <Clock3 className="size-3.5" aria-hidden />약 {a.minutes}분
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
