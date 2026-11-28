import { Check, Crown, Minus, Sparkles, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useToast } from '../components/ui/Toast'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

const FREE = [
  '게임의 모든 아이템·블록·HUD 원본 텍스처 검색·편집',
  '16×16 / 32×32 도트 에디터 전체 기능',
  '리소스팩 · 쉐이더팩 무제한 다운로드',
  '쉐이더 프리셋 6종 + 실시간 미리보기',
  '1.20 ~ 26.x 버전 자동 대응',
]

const PRO = [
  '무료 플랜의 모든 기능',
  '모드·다른 리소스팩 텍스처 불러와서 편집',
  '64×64 · 128×128 초고해상도 캔버스',
  '애니메이션 텍스처(.mcmeta) 타임라인 편집',
  '그림자 · 볼류메트릭 빛 등 고급 쉐이더 모듈',
  '클라우드 저장 & 공유 링크',
  '광고 없는 화면',
]

const TABLE: { feature: string; free: boolean | string; pro: boolean | string }[] = [
  { feature: '도트 에디터 (연필·채우기·대칭·실행 취소)', free: true, pro: true },
  { feature: '게임 원본 텍스처 (아이템·블록·HUD 전체)', free: true, pro: true },
  { feature: '모드·다른 리소스팩 텍스처 불러오기', free: false, pro: true },
  { feature: '최대 해상도', free: '32×32', pro: '128×128' },
  { feature: '애니메이션 텍스처', free: false, pro: true },
  { feature: '쉐이더 기본 옵션 (하늘·안개·물·흔들림·보정)', free: true, pro: true },
  { feature: '고급 쉐이더 (그림자·볼류메트릭)', free: false, pro: true },
  { feature: '클라우드 저장 / 공유 링크', free: false, pro: true },
  { feature: '광고', free: '있음', pro: '없음' },
]

function Cell({ v }: { v: boolean | string }) {
  if (v === true) return <Check className="mx-auto size-5 text-grass-400" aria-label="포함" />
  if (v === false) return <Minus className="mx-auto size-5 text-ink-500" aria-label="미포함" />
  return <span className="text-ink-200">{v}</span>
}

export default function PricingPage() {
  const notify = useToast()
  useDocumentMeta({
    title: '멤버십 안내',
    description: '무료 플랜으로 리소스팩·쉐이더팩을 제한 없이 만들고, 출시 예정인 프로 멤버십의 고급 기능을 확인하세요.',
    path: '/pricing',
  })

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <header className="text-center">
        <p className="text-sm font-bold text-grass-400">멤버십</p>
        <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">지금은 모든 핵심 기능이 무료</h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-300">
          리소스팩과 쉐이더팩 제작은 앞으로도 무료로 제공합니다. 더 큰 작업을 위한 프로 멤버십을 준비하고 있어요.
        </p>
      </header>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <section className="panel flex flex-col p-7" aria-labelledby="plan-free">
          <div className="flex items-center gap-2 text-ink-200">
            <Zap className="size-5 text-diamond-300" aria-hidden />
            <h2 id="plan-free" className="text-lg font-bold">무료</h2>
          </div>
          <p className="mt-4 text-4xl font-black text-white">
            ₩0 <span className="text-base font-medium text-ink-400">/ 영구</span>
          </p>
          <ul className="mt-6 flex-1 space-y-3">
            {FREE.map((f) => (
              <li key={f} className="flex gap-2.5 text-sm text-ink-200">
                <Check className="mt-0.5 size-4 shrink-0 text-grass-400" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <Link to="/studio" className="btn-secondary mt-8 w-full py-3">
            무료로 시작하기
          </Link>
        </section>

        <section className="relative flex flex-col rounded-xl border-2 border-grass-500/70 bg-gradient-to-b from-grass-500/10 to-ink-850 p-7 shadow-xl shadow-grass-500/10" aria-labelledby="plan-pro">
          <span className="absolute -top-3 right-6 rounded-full bg-grass-500 px-3 py-1 text-xs font-black text-ink-950">출시 예정</span>
          <div className="flex items-center gap-2 text-ink-100">
            <Crown className="size-5 text-gold-400" aria-hidden />
            <h2 id="plan-pro" className="text-lg font-bold">프로</h2>
          </div>
          <p className="mt-4 text-4xl font-black text-white">
            ₩3,900 <span className="text-base font-medium text-ink-400">/ 월 (예정가)</span>
          </p>
          <ul className="mt-6 flex-1 space-y-3">
            {PRO.map((f) => (
              <li key={f} className="flex gap-2.5 text-sm text-ink-100">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn-primary mt-8 w-full py-3"
            onClick={() => notify('프로 멤버십은 준비 중입니다. 출시되면 이 페이지에서 가장 먼저 안내할게요!', 'info')}
          >
            출시 소식 받기
          </button>
          <p className="mt-2 text-center text-[11px] text-ink-400">결제 기능은 아직 연결되어 있지 않은 화면 예시입니다.</p>
        </section>
      </div>

      <section className="mt-16" aria-labelledby="compare-title">
        <h2 id="compare-title" className="text-2xl font-black text-white">기능 비교</h2>
        <div className="panel mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-ink-700 text-xs text-ink-400">
              <tr>
                <th scope="col" className="px-5 py-3 text-left font-semibold">기능</th>
                <th scope="col" className="w-32 px-5 py-3 text-center font-semibold">무료</th>
                <th scope="col" className="w-32 px-5 py-3 text-center font-semibold text-grass-300">프로</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-800">
              {TABLE.map((r) => (
                <tr key={r.feature}>
                  <th scope="row" className="px-5 py-3 text-left font-medium text-ink-100">{r.feature}</th>
                  <td className="px-5 py-3 text-center"><Cell v={r.free} /></td>
                  <td className="px-5 py-3 text-center"><Cell v={r.pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-3" aria-label="멤버십 자주 묻는 질문">
        {[
          { q: '무료 기능이 줄어드나요?', a: '아니요. 지금 제공하는 제작·다운로드 기능은 계속 무료입니다.' },
          { q: '내 작업은 어디에 저장되나요?', a: '지금은 이 브라우저(로컬 저장소)에만 저장됩니다. 프로의 클라우드 저장은 선택 기능입니다.' },
          { q: '학교·단체에서 써도 되나요?', a: '네. 설치가 필요 없어 수업용 도트 실습 도구로도 활용할 수 있습니다.' },
        ].map((f) => (
          <div key={f.q} className="panel p-5">
            <h3 className="font-bold text-white">{f.q}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-300">{f.a}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
