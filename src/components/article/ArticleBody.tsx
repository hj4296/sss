import { ArrowRight, Info, TriangleExclamationPoint } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Block } from '../../data/articles'
import { MC_VERSIONS } from '../../data/versions'
import { buildPackMcmeta, formatPackFormat } from '../../lib/packFormat'
import { RichText } from './RichText'

function PackFormatTable() {
  const groups: { versions: string[]; format: string; key: string }[] = []
  for (const v of [...MC_VERSIONS].reverse()) {
    const f = formatPackFormat(v.resourcePack)
    const last = groups[groups.length - 1]
    if (last && last.format === f) last.versions.push(v.id)
    else groups.push({ versions: [v.id], format: f, key: buildPackMcmeta(v, '').pack.pack_format != null ? 'pack_format' : 'min_format / max_format' })
  }
  groups.reverse()
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-[440px] text-left text-sm">
        <caption className="sr-only">마인크래프트 자바 에디션 버전별 리소스팩 포맷</caption>
        <thead className="border-b border-ink-700 text-xs text-ink-400">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">게임 버전</th>
            <th scope="col" className="px-4 py-3 font-semibold">리소스팩 포맷</th>
            <th scope="col" className="px-4 py-3 font-semibold">pack.mcmeta 키</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-800">
          {groups.map((g) => (
            <tr key={g.versions.join()}>
              <td className="px-4 py-2.5 text-ink-100">
                {g.versions.length > 1 ? `${g.versions[0]} ~ ${g.versions[g.versions.length - 1]}` : g.versions[0]}
              </td>
              <td className="px-4 py-2.5 font-mono font-bold text-grass-300">{g.format}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-ink-300">{g.key}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 가이드 글 본문 렌더러 (시맨틱 HTML) */
export function ArticleBody({ body }: { body: Block[] }) {
  return (
    <div className="prose-guide space-y-5 text-[15.5px] leading-[1.85] text-ink-200">
      {body.map((b, i) => {
        switch (b.t) {
          case 'p':
            return <p key={i}><RichText text={b.text} /></p>
          case 'h2':
            return <h2 key={i} className="!mt-10 text-2xl font-black text-white"><RichText text={b.text} /></h2>
          case 'h3':
            return <h3 key={i} className="!mt-7 text-lg font-bold text-white"><RichText text={b.text} /></h3>
          case 'ul':
            return (
              <ul key={i} className="list-disc space-y-1.5 pl-6 marker:text-grass-400">
                {b.items.map((it, j) => <li key={j}><RichText text={it} /></li>)}
              </ul>
            )
          case 'ol':
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-grass-400">
                {b.items.map((it, j) => <li key={j}><RichText text={it} /></li>)}
              </ol>
            )
          case 'tip':
            return (
              <p key={i} className="flex gap-3 rounded-xl border border-diamond-400/30 bg-diamond-400/5 px-4 py-3 text-sm text-ink-200">
                <Info className="mt-1 size-4 shrink-0 text-diamond-300" aria-hidden />
                <span><RichText text={b.text} /></span>
              </p>
            )
          case 'warn':
            return (
              <p key={i} className="flex gap-3 rounded-xl border border-gold-400/30 bg-gold-400/5 px-4 py-3 text-sm text-ink-200">
                <TriangleExclamationPoint className="mt-1 size-4 shrink-0 text-gold-400" aria-hidden />
                <span><RichText text={b.text} /></span>
              </p>
            )
          case 'code':
            return (
              <pre key={i} className="overflow-x-auto rounded-xl bg-ink-950 p-4 font-mono text-[13px] leading-relaxed text-grass-300">
                {b.text}
              </pre>
            )
          case 'table':
            return (
              <div key={i} className="panel overflow-x-auto">
                <table className="w-full min-w-[440px] text-left text-sm">
                  <thead className="border-b border-ink-700 text-xs text-ink-400">
                    <tr>{b.head.map((h, j) => <th key={j} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-ink-800">
                    {b.rows.map((r, j) => (
                      <tr key={j}>{r.map((c, k) => <td key={k} className="px-4 py-2.5 align-top text-ink-200"><RichText text={c} /></td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'packFormatTable':
            return <PackFormatTable key={i} />
          case 'faq':
            return (
              <div key={i} className="space-y-2">
                {b.items.map((f) => (
                  <details key={f.q} className="panel group p-0 open:border-ink-500">
                    <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-white">
                      <span className="mr-2 text-grass-400 group-open:hidden">+</span>
                      <span className="mr-2 hidden text-grass-400 group-open:inline">−</span>
                      {f.q}
                    </summary>
                    <p className="border-t border-ink-700 px-5 py-4 text-sm leading-relaxed text-ink-300">{f.a}</p>
                  </details>
                ))}
              </div>
            )
          case 'cta':
            return (
              <aside key={i} className="panel !mt-10 flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
                <p className="flex-1 font-bold text-white">{b.text}</p>
                <Link to={b.to} className="btn-primary">
                  {b.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </aside>
            )
          default:
            return null
        }
      })}
    </div>
  )
}
