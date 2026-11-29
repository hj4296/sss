import { Link } from 'react-router-dom'
import { SITE } from '../../config/site'
import { LogoMark } from './Logo'

export function Footer({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <footer className="border-t border-ink-800 px-4 py-3 text-center text-[11px] text-ink-400">
        {SITE.disclaimer}{' '}
        <Link to="/privacy" className="underline-offset-2 hover:underline">개인정보처리방침</Link> ·{' '}
        <Link to="/terms" className="underline-offset-2 hover:underline">이용약관</Link> ·{' '}
        <Link to="/contact" className="underline-offset-2 hover:underline">문의</Link>
      </footer>
    )
  }
  return (
    <footer className="border-t border-ink-800 bg-ink-950/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.5fr_1fr_1fr] sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark className="size-7" />
            <span className="font-black text-white">{SITE.name}</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-300">
            {SITE.tagline}. 모든 작업은 내 브라우저 안에서만 처리되며 어떤 파일도 서버로 전송되지 않습니다. 게임 원본 텍스처는 이 사이트에 저장되어 있지 않고,
            브라우저가 모장 공식 서버에서 직접 받아 옵니다.
          </p>
        </div>
        <nav aria-label="바로가기">
          <h2 className="text-xs font-bold tracking-wider text-ink-400 uppercase">바로가기</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-ink-200 hover:text-white" to="/studio">제작 스튜디오</Link></li>
            <li><Link className="text-ink-200 hover:text-white" to="/guides">리소스팩·쉐이더 가이드</Link></li>
            <li><Link className="text-ink-200 hover:text-white" to="/guides/apply-resource-pack">리소스팩 적용 방법</Link></li>
            {SITE.showMembership ? <li><Link className="text-ink-200 hover:text-white" to="/pricing">멤버십 안내</Link></li> : null}
          </ul>
        </nav>
        <nav aria-label="사이트 정보">
          <h2 className="text-xs font-bold tracking-wider text-ink-400 uppercase">사이트 정보</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-ink-200 hover:text-white" to="/about">소개</Link></li>
            <li><Link className="text-ink-200 hover:text-white" to="/contact">문의하기</Link></li>
            <li><Link className="text-ink-200 hover:text-white" to="/privacy">개인정보처리방침</Link></li>
            <li><Link className="text-ink-200 hover:text-white" to="/terms">이용약관</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-ink-800 px-4 py-4 text-center text-xs leading-relaxed text-ink-400">
        © {new Date().getFullYear()} {SITE.name}. {SITE.disclaimer}
      </div>
    </footer>
  )
}
