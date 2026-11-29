/**
 * 빌드할 때만 쓰는 정적 페이지 생성 진입점 (scripts/prerender.mjs 가 사용).
 * 각 주소의 화면을 HTML 로 미리 만들어, 자바스크립트를 실행하지 않는 검색·심사 로봇도 본문을 읽을 수 있게 합니다.
 */
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { AppRoutes } from './AppRoutes'
import { ToastProvider } from './components/ui/Toast'
import { SITE } from './config/site'
import { allRoutes, PAGES } from './seo/pages'

export function render(url: string): string {
  return renderToString(
    <StaticRouter location={url}>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </StaticRouter>,
  )
}

export { allRoutes, PAGES, SITE }
