import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// 미리 만들어 둔 HTML 이 있으면 같은 화면으로 바로 교체됩니다 (하이드레이션 대신 새로 그림).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
