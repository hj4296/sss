import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { ToastProvider } from './components/ui/Toast'
import GuidesPage from './pages/GuidesPage'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import PricingPage from './pages/PricingPage'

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

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route
              path="studio"
              element={
                <Suspense fallback={<StudioLoading />}>
                  <StudioPage />
                </Suspense>
              }
            />
            <Route path="guides" element={<GuidesPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  )
}
