import { Link } from 'react-router-dom'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

export default function NotFoundPage() {
  useDocumentMeta({ title: '페이지를 찾을 수 없습니다', description: '요청한 페이지가 없습니다.', path: '/404' })
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-pixel text-4xl text-grass-400">404</p>
      <h1 className="mt-6 text-2xl font-black text-white">이 청크는 아직 생성되지 않았어요</h1>
      <p className="mt-3 text-ink-300">주소를 다시 확인하거나 아래 버튼으로 이동해 주세요.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-secondary">홈으로</Link>
        <Link to="/studio" className="btn-primary">스튜디오 열기</Link>
      </div>
    </div>
  )
}
