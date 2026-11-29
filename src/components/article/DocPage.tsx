import type { ReactNode } from 'react'

/** 소개·문의·정책 문서 공통 틀 */
export function DocPage({ kicker, title, updated, children }: { kicker: string; title: string; updated?: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <header className="border-b border-ink-800 pb-6">
        <p className="text-sm font-bold text-grass-400">{kicker}</p>
        <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">{title}</h1>
        {updated ? (
          <p className="mt-3 text-xs text-ink-400">
            시행일 <time dateTime={updated}>{updated}</time>
          </p>
        ) : null}
      </header>
      <div className="prose-guide mt-8 space-y-5 text-[15px] leading-[1.85] text-ink-200 [&_h2]:!mt-10 [&_h2]:text-xl [&_h2]:font-black [&_h2]:text-white [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6">
        {children}
      </div>
    </article>
  )
}
