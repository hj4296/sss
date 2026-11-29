import { ChevronLeft, Clock3 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ArticleBody } from '../components/article/ArticleBody'
import { SITE } from '../config/site'
import { ARTICLES, getArticle } from '../data/articles'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { articleMeta, PAGES } from '../seo/pages'
import NotFoundPage from './NotFoundPage'

export default function ArticlePage() {
  const { slug = '' } = useParams()
  const article = getArticle(slug)
  useDocumentMeta(articleMeta(slug) ?? PAGES.notFound)
  if (!article) return <NotFoundPage />

  const related = ARTICLES.filter((a) => a.category === article.category && a.slug !== article.slug).slice(0, 3)
  const faq = article.body.find((b) => b.t === 'faq')
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: article.description,
        dateModified: article.updated,
        inLanguage: 'ko',
        mainEntityOfPage: `${SITE.url}/guides/${article.slug}`,
        author: { '@type': 'Organization', name: SITE.name },
        publisher: { '@type': 'Organization', name: SITE.name },
      },
      ...(faq && faq.t === 'faq'
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
            },
          ]
        : []),
    ],
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="이동 경로" className="text-sm">
        <Link to="/guides" className="inline-flex items-center gap-1 text-ink-400 hover:text-white">
          <ChevronLeft className="size-4" aria-hidden />
          가이드 목록
        </Link>
      </nav>
      <header className="mt-5 border-b border-ink-800 pb-6">
        <p className="text-sm font-bold text-grass-400">{article.category}</p>
        <h1 className="mt-2 text-3xl leading-tight font-black text-white sm:text-4xl">{article.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-300">{article.description}</p>
        <p className="mt-4 flex items-center gap-3 text-xs text-ink-400">
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5" aria-hidden />약 {article.minutes}분
          </span>
          <span>
            최종 수정 <time dateTime={article.updated}>{article.updated}</time>
          </span>
        </p>
      </header>
      <div className="mt-8">
        <ArticleBody body={article.body} />
      </div>
      {related.length ? (
        <aside className="mt-16 border-t border-ink-800 pt-8" aria-labelledby="related-title">
          <h2 id="related-title" className="text-lg font-black text-white">같은 주제의 다른 글</h2>
          <ul className="mt-4 space-y-2">
            {related.map((a) => (
              <li key={a.slug}>
                <Link to={`/guides/${a.slug}`} className="text-diamond-300 hover:underline">{a.title}</Link>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </article>
  )
}
