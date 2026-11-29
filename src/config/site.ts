/**
 * 사이트 전체 설정 — 배포 전에 여기만 채우면 됩니다.
 *
 * ⚠️ 애드센스 심사 전 꼭 채울 것
 *   - url: 실제 도메인 (정규 주소·sitemap.xml·robots.txt 에 그대로 쓰임)
 *   - contactEmail: 문의 페이지에 표시할 이메일
 *   - adsenseClient: 애드센스에서 받은 게시자 ID (예: 'ca-pub-1234567890123456')
 *     → 넣으면 모든 페이지 <head> 에 애드센스 코드가, 사이트 최상위에 ads.txt 가 자동으로 만들어집니다.
 */
export const SITE = {
  name: '픽셀포지 스튜디오',
  shortName: 'PixelForge',
  tagline: '브라우저에서 바로 만드는 마인크래프트 리소스팩 & 쉐이더',
  /** 끝에 / 없이. 예: 'https://pixelforge.kr' */
  url: 'https://pixelforgedist.xyz',
  /** 문의 페이지에 표시할 이메일 */
  contactEmail: 'gimboltz@gmail.com',
  /** 운영자 표시 이름 (소개·개인정보처리방침에 표시) */
  operator: '픽셀포지 스튜디오 운영자',
  /** 애드센스 게시자 ID ('ca-pub-…'). 비워 두면 광고 코드와 ads.txt 를 만들지 않습니다. */
  adsenseClient: 'ca-pub-1785063212907681',
  /** 검색 엔진 소유 확인 코드 (meta 태그의 content 값만) */
  naverSiteVerification: 'c8acb94305e46e00de1d4e7b81c6704c44407299',
  googleSiteVerification: '',
  /** 멤버십(유료 플랜 예정) 페이지 노출 여부 — 미완성 페이지로 보이지 않도록 심사 중에는 false 권장 */
  showMembership: false,
  /** 정책 문서 시행일 */
  policyDate: '2026-11-29',
  disclaimer:
    'Minecraft는 Mojang Studios의 상표입니다. 이 사이트는 Mojang Studios 또는 Microsoft와 제휴하거나 승인받지 않은 비공식 팬 제작 도구입니다.',
}

export const isPlaceholderUrl = () => SITE.url.includes('example.')
