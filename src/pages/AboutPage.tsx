import { Link } from 'react-router-dom'
import { DocPage } from '../components/article/DocPage'
import { SITE } from '../config/site'
import { ARTICLES } from '../data/articles'
import { MC_VERSIONS } from '../data/versions'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { PAGES } from '../seo/pages'

export default function AboutPage() {
  useDocumentMeta(PAGES.about)
  return (
    <DocPage kicker="소개" title={`${SITE.name}를 소개합니다`}>
      <p>
        {SITE.name}는 마인크래프트 자바 에디션 플레이어가 <strong>설치나 회원가입 없이 브라우저만으로</strong> 리소스팩과 쉐이더팩을 만들 수 있도록 만든
        무료 웹 도구입니다. 도트 그림을 처음 그려 보는 사람도, 쉐이더 코드를 몰라도 원하는 분위기를 만들 수 있게 하는 것이 목표입니다.
      </p>

      <h2>무엇을 할 수 있나요?</h2>
      <ul>
        <li>
          <strong>리소스팩 만들기</strong> — 게임의 모든 아이템·블록·HUD 아이콘 원본 텍스처를 한글·영어·초성으로 검색해 고르고, 연필·채우기·스포이드·좌우 대칭 같은
          도구로 고친 뒤 올바른 폴더 구조의 .zip으로 내려받습니다. 버전({MC_VERSIONS[MC_VERSIONS.length - 1].id} ~ {MC_VERSIONS[0].id})에 맞는 pack.mcmeta가 자동으로 들어갑니다.
        </li>
        <li>
          <strong>쉐이더팩 만들기</strong> — 하늘·햇빛·안개·물결·흔들림·감마·채도를 슬라이더로 조절하고, 실시간 미리보기로 확인한 뒤 Iris·OptiFine용 쉐이더팩을 내려받습니다.
        </li>
        <li>
          <strong>가이드 읽기</strong> — 적용 방법부터 도트 요령, 문제 해결까지 직접 정리한 <Link to="/guides" className="text-diamond-300 hover:underline">가이드 {ARTICLES.length}편</Link>을 제공합니다.
        </li>
      </ul>

      <h2>어떻게 동작하나요?</h2>
      <p>
        모든 편집과 압축은 이용자의 브라우저 안에서 처리됩니다. 그린 그림이나 설정은 서버로 전송되지 않으며, 이 사이트에는 회원 정보나 작업 파일을 보관하는 서버가 없습니다.
      </p>
      <p>
        마인크래프트 원본 텍스처도 이 사이트에 들어 있지 않습니다. 이용자가 버전을 고르면 브라우저가 모장 공식 서버에서 그 버전 게임 파일 중 텍스처 부분만 직접
        받아 옵니다. 게임 런처가 게임을 설치할 때와 같은 공식 경로입니다.
      </p>

      <h2>운영</h2>
      <p>
        이 사이트는 {SITE.operator}가 개인적으로 만들고 운영합니다. 오류 제보나 제안은 <Link to="/contact" className="text-diamond-300 hover:underline">문의하기</Link> 페이지로
        보내 주세요.
      </p>

      <h2>비공식 도구 안내</h2>
      <p>{SITE.disclaimer}</p>
    </DocPage>
  )
}
