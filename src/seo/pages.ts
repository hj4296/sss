import { SITE } from '../config/site'
import { ARTICLES } from '../data/articles'

export interface PageMeta {
  path: string
  title: string
  description: string
}

/** 페이지별 제목·설명. 화면(useDocumentMeta)과 정적 페이지 생성(prerender)이 같이 씁니다. */
export const PAGES = {
  home: {
    path: '/',
    title: '마인크래프트 리소스팩 & 쉐이더 만들기',
    description:
      '설치 없이 브라우저에서 마인크래프트 원본 텍스처를 도트로 고쳐 리소스팩을 만들고, 슬라이더로 Iris/OptiFine 쉐이더팩을 만들어 .zip으로 바로 내려받는 무료 웹 스튜디오.',
  },
  studio: {
    path: '/studio',
    title: '리소스팩 · 쉐이더 제작 스튜디오',
    description:
      '마인크래프트의 모든 아이템·블록·HUD 원본 텍스처를 검색해 도트로 수정하고, 쉐이더 색감을 실시간 미리보기로 조절해 .zip으로 내려받으세요.',
  },
  guides: {
    path: '/guides',
    title: '마인크래프트 리소스팩·쉐이더 가이드',
    description: '리소스팩 적용 방법, 버전별 pack_format, 도트 그리는 요령, 애니메이션 텍스처, Iris·OptiFine 쉐이더 설정과 문제 해결까지 한곳에 정리한 가이드 모음.',
  },
  about: {
    path: '/about',
    title: '소개',
    description: `${SITE.name}가 어떤 서비스인지, 어떻게 동작하는지, 누가 운영하는지 소개합니다.`,
  },
  contact: {
    path: '/contact',
    title: '문의하기',
    description: `${SITE.name} 이용 중 궁금한 점, 오류 제보, 제안을 보내는 방법을 안내합니다.`,
  },
  privacy: {
    path: '/privacy',
    title: '개인정보처리방침',
    description: `${SITE.name}의 개인정보 처리, 브라우저 저장소 사용, 광고 쿠키에 관한 방침입니다.`,
  },
  terms: {
    path: '/terms',
    title: '이용약관',
    description: `${SITE.name} 서비스 이용 조건과 책임 범위에 관한 약관입니다.`,
  },
  pricing: {
    path: '/pricing',
    title: '멤버십 안내',
    description: '무료 플랜으로 리소스팩·쉐이더팩을 제한 없이 만들고, 준비 중인 프로 멤버십 기능을 확인하세요.',
  },
  notFound: {
    path: '/404',
    title: '페이지를 찾을 수 없습니다',
    description: '요청한 페이지가 없습니다.',
  },
} satisfies Record<string, PageMeta>

export const articleMeta = (slug: string): PageMeta | undefined => {
  const a = ARTICLES.find((x) => x.slug === slug)
  return a ? { path: `/guides/${a.slug}`, title: a.title, description: a.description } : undefined
}

/** 정적으로 미리 만들 모든 주소 */
export function allRoutes(): PageMeta[] {
  const list: PageMeta[] = [PAGES.home, PAGES.studio, PAGES.guides, PAGES.about, PAGES.contact, PAGES.privacy, PAGES.terms]
  if (SITE.showMembership) list.push(PAGES.pricing)
  for (const a of ARTICLES) list.push(articleMeta(a.slug)!)
  return list
}
