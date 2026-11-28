import {
  Apple,
  ArrowRight,
  Axe,
  BookOpen,
  Box,
  Brush,
  Crosshair,
  Gauge,
  Gem,
  Heart,
  Layers,
  Lock,
  MonitorSmartphone,
  PackageOpen,
  Pickaxe,
  Search,
  Shield,
  Sun,
  Sword,
  WavesHorizontal,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AdSlot } from '../components/AdSlot'
import { SITE } from '../config/site'
import { MC_VERSIONS } from '../data/versions'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

const SHOWCASE: { icon: ReactNode; label: string; tone: string }[] = [
  { icon: <Sword className="size-9" />, label: '검', tone: 'text-diamond-300' },
  { icon: <Pickaxe className="size-9" />, label: '곡괭이', tone: 'text-ink-200' },
  { icon: <Apple className="size-9" />, label: '사과', tone: 'text-redstone-400' },
  { icon: <Box className="size-9" />, label: '블록', tone: 'text-grass-400' },
  { icon: <Heart className="size-9" />, label: '하트', tone: 'text-redstone-400' },
  { icon: <Axe className="size-9" />, label: '도끼', tone: 'text-gold-400' },
  { icon: <Shield className="size-9" />, label: '방어구', tone: 'text-ink-200' },
  { icon: <Gem className="size-9" />, label: '광석', tone: 'text-diamond-300' },
  { icon: <Crosshair className="size-9" />, label: '조준점', tone: 'text-white' },
]

const FEATURES: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <Search className="size-5" />,
    title: '검색해서 바로 선택',
    body: '게임에 있는 모든 아이템·블록·HUD 아이콘 원본 텍스처(1.21.11 기준 약 2,000개)를 한글·영어·초성(ㄷㅇㅇㅁㄷ)으로 찾고, 클릭 한 번이면 캔버스에 열립니다.',
  },
  {
    icon: <Brush className="size-5" />,
    title: '실시간 도트 에디터',
    body: '연필·지우개·페인트 통·스포이드·좌우 대칭, 실행 취소/다시 실행, 격자, 확대, 16×16 ↔ 32×32 HD 전환까지.',
  },
  {
    icon: <Layers className="size-5" />,
    title: 'pack_format 자동 매핑',
    body: '1.20부터 26.x까지 버전만 고르면 pack.mcmeta를 알맞게 작성합니다. 1.21.9+ 의 새 min/max_format 방식도 자동.',
  },
  {
    icon: <Sun className="size-5" />,
    title: '쉐이더 커스터마이징',
    body: '낮·밤 하늘, 태양광, 안개, 물결 속도·반사, 풀·나뭇잎 흔들림, 감마·채도를 슬라이더로 조절해 Iris/OptiFine 팩으로.',
  },
  {
    icon: <WavesHorizontal className="size-5" />,
    title: 'WebGL 실시간 미리보기',
    body: '복셀 풍경 위에 설정값이 즉시 반영됩니다. 시간을 돌려 노을과 밤 하늘까지 미리 확인하세요.',
  },
  {
    icon: <Lock className="size-5" />,
    title: '서버 없이 100% 브라우저',
    body: '원본 텍스처는 브라우저가 모장 공식 서버에서 직접 받고, 내 그림과 설정은 브라우저 밖으로 나가지 않습니다. 회원가입·설치 없이 바로 .zip을 받으세요.',
  },
]

const STEPS = [
  { title: '항목 고르기', body: '왼쪽 검색창에서 바꾸고 싶은 아이템·블록·아이콘을 찾아 선택합니다.' },
  { title: '도트 찍기', body: '게임 원본 텍스처 위에 마우스로 점을 찍어 나만의 스타일로 고칩니다.' },
  { title: '.zip 받기', body: '팩 이름을 적고 다운로드 → resourcepacks 폴더에 넣으면 끝!' },
]

export default function HomePage() {
  useDocumentMeta({
    title: '마인크래프트 리소스팩 & 쉐이더 만들기',
    description:
      '설치 없이 브라우저에서 마인크래프트 리소스팩(텍스처 도트)과 Iris/OptiFine 쉐이더팩을 만들고 .zip으로 바로 내려받는 무료 웹 스튜디오.',
    path: '/',
  })

  const newest = MC_VERSIONS[0].id
  const oldest = MC_VERSIONS[MC_VERSIONS.length - 1].id

  return (
    <div>
      {/* ── 히어로 ── */}
      <section className="relative overflow-hidden border-b border-ink-800">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(60% 60% at 15% 10%, rgba(34,197,94,0.18), transparent 60%), radial-gradient(50% 50% at 90% 30%, rgba(34,211,238,0.14), transparent 60%)',
          }}
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-grass-500/40 bg-grass-500/10 px-3 py-1 text-xs font-bold text-grass-300">
              <MonitorSmartphone className="size-3.5" aria-hidden />
              설치 없이 · 회원가입 없이 · 100% 브라우저
            </p>
            <h1 className="mt-5 text-4xl leading-tight font-black tracking-tight text-white sm:text-5xl">
              도트 몇 번으로 완성하는
              <br />
              <span className="bg-gradient-to-r from-grass-300 via-grass-400 to-diamond-300 bg-clip-text text-transparent">
                나만의 리소스팩 & 쉐이더
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-300">
              검색해서 고른 아이템을 픽셀 에디터로 고치고, 슬라이더로 하늘과 물빛을 바꾸세요. {SITE.name}가 올바른 폴더 구조와
              <code className="mx-1 rounded bg-ink-800 px-1.5 py-0.5 text-sm text-grass-300">pack.mcmeta</code>를 갖춘 .zip을 즉시 만들어 드립니다.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/studio" className="btn-primary px-6 py-3 text-base">
                스튜디오 바로 시작하기
                <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link to="/guides" className="btn-secondary px-6 py-3 text-base">
                <BookOpen className="size-5" aria-hidden />
                적용 방법 보기
              </Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                { k: '편집 가능 텍스처', v: '2,000+' },
                { k: '지원 버전', v: `${MC_VERSIONS.length}개` },
                { k: '쉐이더 프리셋', v: '6종' },
              ].map((s) => (
                <div key={s.k} className="rounded-xl border border-ink-700 bg-ink-850/70 px-3 py-3">
                  <dt className="text-[11px] text-ink-400">{s.k}</dt>
                  <dd className="mt-1 text-xl font-black text-white">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-md" aria-hidden>
            <div className="panel rotate-[-2deg] p-4">
              <div className="mb-3 flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-redstone-400" />
                <span className="size-2.5 rounded-full bg-gold-400" />
                <span className="size-2.5 rounded-full bg-grass-400" />
                <span className="ml-2 font-mono text-[11px] text-ink-400">assets/minecraft/textures/item/…</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {SHOWCASE.map((t, i) => (
                  <div
                    key={t.label}
                    className={`checkerboard flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg ring-1 ring-white/5 ${t.tone}`}
                    style={{ animation: `float 4s ease-in-out ${i * 0.25}s infinite` }}
                  >
                    {t.icon}
                    <span className="text-[11px] font-semibold text-ink-300">{t.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel absolute -right-3 -bottom-6 rotate-[3deg] px-4 py-3 text-xs">
              <span className="font-mono text-grass-300">pack.mcmeta ✓</span>
              <span className="mx-2 text-ink-500">|</span>
              <span className="font-mono text-diamond-300">shaders/final.fsh ✓</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 주요 기능 ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="features-title">
        <h2 id="features-title" className="text-center text-3xl font-black text-white">
          리소스팩과 쉐이더, 한곳에서
        </h2>
        <p className="mt-3 text-center text-ink-300">초보자도 10분이면 첫 팩을 만들 수 있도록 설계했습니다.</p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="panel p-5 transition-colors hover:border-ink-500">
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-grass-500/15 text-grass-300">{f.icon}</span>
              <h3 className="mt-4 text-lg font-bold text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── 사용 순서 ── */}
      <section className="border-y border-ink-800 bg-ink-950/40" aria-labelledby="steps-title">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="steps-title" className="text-3xl font-black text-white">
            3단계면 끝
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="panel relative p-5">
                <span className="font-pixel text-xs text-grass-400">STEP {i + 1}</span>
                <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-300">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/studio" className="btn-primary">
              <Brush className="size-4" aria-hidden />
              리소스팩 만들기
            </Link>
            <Link to="/studio?tab=shader" className="btn-secondary">
              <Sun className="size-4" aria-hidden />
              쉐이더 만들기
            </Link>
          </div>
        </div>
      </section>

      {/* ── 버전 지원 ── */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="versions-title">
        <div className="panel flex flex-col gap-4 p-6 md:flex-row md:items-center">
          <Gauge className="size-10 shrink-0 text-diamond-300" aria-hidden />
          <div className="flex-1">
            <h2 id="versions-title" className="text-xl font-black text-white">
              Java Edition {oldest} ~ {newest} 지원
            </h2>
            <p className="mt-1 text-sm text-ink-300">
              각 버전의 리소스팩 포맷 번호는 게임 파일(version.json)에서 직접 확인한 값입니다. 버전만 고르면 나머지는 자동입니다.
            </p>
          </div>
          <Link to="/guides#pack-format" className="btn-secondary shrink-0">
            버전별 포맷 표 보기
          </Link>
        </div>
      </section>

      {/* ── 광고 · 가이드 연결 ── */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6" aria-labelledby="guide-links-title">
        <AdSlot className="mb-8" />
        <h2 id="guide-links-title" className="text-2xl font-black text-white">
          처음이라면 가이드부터
        </h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { to: '/guides#resource-pack', title: '리소스팩 적용 방법', body: '다운로드한 .zip을 게임에 넣고 켜는 방법', icon: <PackageOpen className="size-5" /> },
            { to: '/guides#iris', title: 'Iris로 쉐이더 켜기', body: 'Fabric + Iris 설치부터 쉐이더 선택까지', icon: <Sun className="size-5" /> },
            { to: '/guides#troubleshooting', title: '문제 해결 FAQ', body: '"호환되지 않음", 보라색 체크무늬 등', icon: <BookOpen className="size-5" /> },
          ].map((g) => (
            <li key={g.to}>
              <Link to={g.to} className="panel group flex h-full items-start gap-4 p-5 transition-colors hover:border-grass-500/60">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-diamond-400/10 text-diamond-300">{g.icon}</span>
                <span>
                  <span className="flex items-center gap-1 font-bold text-white">
                    {g.title}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                  <span className="mt-1 block text-sm text-ink-300">{g.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
