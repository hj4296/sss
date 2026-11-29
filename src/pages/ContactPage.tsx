import { Mail } from 'lucide-react'
import { DocPage } from '../components/article/DocPage'
import { SITE } from '../config/site'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { PAGES } from '../seo/pages'

export default function ContactPage() {
  useDocumentMeta(PAGES.contact)
  return (
    <DocPage kicker="문의" title="문의하기">
      <p>
        {SITE.name} 이용 중 궁금한 점, 오류 제보, 기능 제안, 권리 침해 신고는 아래 이메일로 보내 주세요. 보통 영업일 기준 3일 안에 답변드립니다.
      </p>
      {SITE.contactEmail ? (
        <p>
          <a href={`mailto:${SITE.contactEmail}`} className="btn-primary !no-underline">
            <Mail className="size-4" aria-hidden />
            {SITE.contactEmail}
          </a>
        </p>
      ) : (
        <p className="rounded-xl border border-gold-400/40 bg-gold-400/5 px-4 py-3 text-sm text-gold-400">문의 이메일이 아직 설정되지 않았습니다.</p>
      )}

      <h2>오류를 제보할 때 함께 알려 주세요</h2>
      <ul>
        <li>사용한 브라우저와 기기 (예: 윈도우 크롬, 아이폰 사파리)</li>
        <li>선택한 마인크래프트 버전</li>
        <li>어떤 화면에서 무엇을 했을 때 문제가 생겼는지</li>
        <li>가능하면 화면 캡처</li>
      </ul>

      <h2>답변드리기 어려운 문의</h2>
      <ul>
        <li>마인크래프트 계정·결제·게임 서버 관련 문의는 Mojang Studios 또는 해당 서버 운영자에게 문의해 주세요.</li>
        <li>다른 사람이 만든 리소스팩·쉐이더팩의 사용법은 그 제작자에게 문의해 주세요.</li>
      </ul>

      <h2>개인정보</h2>
      <p>문의로 받은 이메일 주소와 내용은 답변 목적으로만 사용하며, 처리 후 지체 없이 삭제합니다. 자세한 내용은 개인정보처리방침을 확인해 주세요.</p>
    </DocPage>
  )
}
