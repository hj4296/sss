import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { StudioGuide } from './components/StudioGuide'
import { SITE } from './config/site'
import AboutPage from './pages/AboutPage'
import ArticlePage from './pages/ArticlePage'
import ContactPage from './pages/ContactPage'
import GuidesPage from './pages/GuidesPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import PricingPage from './pages/PricingPage'
import PrivacyPage from './pages/PrivacyPage'
import TermsPage from './pages/TermsPage'

// 스튜디오(에디터·WebGL·JSZip)는 무거우므로 필요할 때만 불러옵니다.
const StudioPage = lazy(() => import('./pages/StudioPage'))

function StudioLoading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-ink-300" role="status">
      <div className="grid grid-cols-3 gap-1" aria-hidden>
        {Array.from({ length: 9 }).map((_, i) => (
          <span
            key={i}
            className="size-3 animate-pulse rounded-sm bg-grass-500"
            style={{ animationDelay: `${(i % 3) * 120 + Math.floor(i / 3) * 120}ms` }}
          />
        ))}
      </div>
      스튜디오를 불러오는 중…
    </div>
  )
}

/** 브라우저(BrowserRouter)와 정적 생성(StaticRouter)이 같이 쓰는 경로 정의 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route
          path="studio"
          element={
            <>
              <Suspense fallback={<StudioLoading />}>
                <StudioPage />
              </Suspense>
              <StudioGuide />
            </>
          }
        />
        <Route path="guides" element={<GuidesPage />} />
        <Route path="guides/:slug" element={<ArticlePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
        {SITE.showMembership ? <Route path="pricing" element={<PricingPage />} /> : null}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
