import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 완전 정적 SPA 빌드 (Cloudflare Pages: 빌드 명령 `npm run build`, 출력 폴더 `dist`)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
})
