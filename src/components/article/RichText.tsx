import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** **굵게**, `코드`, [글자](/경로) 를 지원하는 간단한 서식 */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let last = 0
  let m: RegExpExecArray | null
  let key = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={key++}>{text.slice(last, m.index)}</Fragment>)
    const tok = m[0]
    if (tok.startsWith('**')) out.push(<strong key={key++}>{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('`')) out.push(<code key={key++}>{tok.slice(1, -1)}</code>)
    else {
      const [, label, href] = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/)!
      out.push(
        href.startsWith('/') ? (
          <Link key={key++} to={href} className="text-diamond-300 underline-offset-2 hover:underline">
            {label}
          </Link>
        ) : (
          <a key={key++} href={href} target="_blank" rel="noopener noreferrer" className="text-diamond-300 underline-offset-2 hover:underline">
            {label}
          </a>
        ),
      )
    }
    last = m.index + tok.length
  }
  if (last < text.length) out.push(<Fragment key={key++}>{text.slice(last)}</Fragment>)
  return <>{out}</>
}
