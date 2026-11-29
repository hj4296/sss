import { Link } from 'react-router-dom'
import { DocPage } from '../components/article/DocPage'
import { SITE } from '../config/site'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { PAGES } from '../seo/pages'

export default function TermsPage() {
  useDocumentMeta(PAGES.terms)
  return (
    <DocPage kicker="정책" title="이용약관" updated={SITE.policyDate}>
      <h2>1. 목적</h2>
      <p>이 약관은 {SITE.name}(이하 "사이트")가 제공하는 리소스팩·쉐이더팩 제작 도구와 가이드(이하 "서비스")의 이용 조건을 정합니다.</p>

      <h2>2. 서비스 내용</h2>
      <ul>
        <li>브라우저에서 마인크래프트 자바 에디션용 리소스팩 텍스처를 편집하고 .zip 파일로 내려받는 기능</li>
        <li>쉐이더 설정을 조절하고 쉐이더팩 .zip 파일을 내려받는 기능</li>
        <li>리소스팩·쉐이더 관련 안내 글</li>
      </ul>
      <p>서비스는 무료로 제공되며 회원가입이 필요하지 않습니다. 사이트는 운영상 필요에 따라 서비스의 일부를 바꾸거나 중단할 수 있습니다.</p>

      <h2>3. 게임 원본 파일과 저작권</h2>
      <p>
        마인크래프트 원본 텍스처와 게임 파일의 권리는 Mojang Studios에 있습니다. 사이트는 이 파일을 보관하거나 배포하지 않으며, 이용자의 브라우저가 Mojang Studios 공식
        서버 또는 이용자가 직접 고른 게임 파일에서 읽어 옵니다. 원본을 고쳐 만든 결과물을 공개 배포하거나 상업적으로 이용하려는 경우, 이용자는 Minecraft 이용 약관(EULA)과
        사용 가이드라인을 직접 확인하고 따라야 합니다.
      </p>
      <p>사이트의 디자인, 프로그램 코드, 가이드 글의 권리는 사이트 운영자에게 있습니다.</p>

      <h2>4. 이용자의 의무</h2>
      <ul>
        <li>서비스를 법령이나 타인의 권리를 침해하는 목적으로 이용해서는 안 됩니다.</li>
        <li>서비스에 과도한 부하를 주거나 정상적인 운영을 방해해서는 안 됩니다.</li>
      </ul>

      <h2>5. 작업 데이터</h2>
      <p>
        작업 내용은 이용자의 브라우저에만 저장됩니다. 브라우저 데이터 삭제, 기기 변경 등으로 작업이 사라질 수 있으므로 완성한 결과물은 직접 내려받아 보관해 주세요.
      </p>

      <h2>6. 책임의 제한</h2>
      <p>
        서비스는 있는 그대로 제공됩니다. 사이트는 서비스로 만든 파일이 모든 게임 버전·모드·기기에서 동작함을 보증하지 않으며, 서비스 이용 과정에서 생긴 데이터 손실이나
        게임 오류에 대해 고의 또는 중대한 과실이 없는 한 책임지지 않습니다.
      </p>

      <h2>7. 광고</h2>
      <p>사이트는 서비스 운영을 위해 광고를 게재할 수 있습니다. 광고 쿠키에 관한 내용은 <Link to="/privacy" className="text-diamond-300 hover:underline">개인정보처리방침</Link>을 확인해 주세요.</p>

      <h2>8. 비공식 서비스</h2>
      <p>{SITE.disclaimer}</p>

      <h2>9. 약관의 변경과 문의</h2>
      <p>
        약관이 바뀌면 시행일과 함께 이 페이지에 알립니다. 문의는 <Link to="/contact" className="text-diamond-300 hover:underline">문의하기</Link> 페이지를 이용해 주세요.
      </p>
    </DocPage>
  )
}
