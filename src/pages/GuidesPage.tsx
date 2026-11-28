import { ArrowRight, FolderOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdSlot } from '../components/AdSlot'
import { MC_VERSIONS } from '../data/versions'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { buildPackMcmeta, formatPackFormat } from '../lib/packFormat'

const FAQ: { q: string; a: string }[] = [
  {
    q: '리소스팩 목록에 빨간 글씨로 "호환되지 않음"이 떠요.',
    a: '팩을 만들 때 고른 버전과 실제 게임 버전이 달라서 pack.mcmeta의 포맷 번호가 맞지 않는 경우입니다. 스튜디오 왼쪽 위에서 지금 플레이하는 버전을 고른 뒤 다시 다운로드하세요. 경고를 무시하고 적용해도 대부분의 텍스처는 동작합니다.',
  },
  {
    q: '팩이 목록에 아예 보이지 않아요.',
    a: '.zip을 압축 해제한 뒤 다시 압축하면 폴더가 한 단계 더 들어가 pack.mcmeta가 맨 위에 없게 됩니다. 내려받은 .zip을 그대로 resourcepacks 폴더에 넣어 주세요.',
  },
  {
    q: '텍스처가 보라색·검은색 체크무늬로 보여요.',
    a: 'PNG 파일 경로나 이름이 게임이 찾는 것과 다를 때 생깁니다. 스튜디오가 만든 파일은 버전별 실제 경로로 저장되므로, 직접 파일 이름을 바꾸지 않았는지 확인해 주세요.',
  },
  {
    q: '잔디 윗면과 나뭇잎 색이 그린 것과 달라요.',
    a: '잔디 윗면과 나뭇잎은 회색 텍스처에 바이옴 색을 곱해서 표시하는 "틴트" 텍스처입니다. 회색 명암으로 그리면 바이옴마다 자연스러운 색이 나옵니다. 스튜디오 미리보기의 "바이옴 색 적용"으로 확인할 수 있습니다.',
  },
  {
    q: '하트·조준점 아이콘이 바뀌지 않아요.',
    a: 'GUI 아이콘을 개별 파일로 바꾸는 기능은 1.20.2부터 지원됩니다. 1.20 · 1.20.1에서는 GUI 항목이 자동으로 제외됩니다.',
  },
  {
    q: '쉐이더팩이 목록에 보이지 않아요.',
    a: 'Iris 또는 OptiFine이 설치된 프로필로 실행했는지 확인하세요. 그리고 .zip을 풀지 말고 shaderpacks 폴더에 그대로 넣어야 합니다(zip 안에 shaders 폴더가 바로 있어야 인식됩니다).',
  },
  {
    q: '쉐이더를 켰더니 화면이 검거나 하얘요.',
    a: '그래픽 드라이버를 최신으로 업데이트하고, 다른 쉐이더 관련 모드와 충돌하지 않는지 확인해 주세요. 게임 안 "쉐이더 옵션"에서 밝기·감마를 기본값(1.00)으로 되돌려 보는 것도 방법입니다. 문제가 계속되면 .minecraft/logs/latest.log의 오류 메시지를 확인하세요.',
  },
  {
    q: '스튜디오에서 게임 텍스처를 불러오지 못했어요.',
    a: '스튜디오는 고른 버전의 원본 텍스처를 모장 공식 서버에서 브라우저로 직접 받아 옵니다. 회사·학교 네트워크에서 막혀 있다면 왼쪽의 "내 게임 파일(.jar) 선택"으로 .minecraft/versions/버전/버전.jar 파일을 고르면 인터넷 없이도 불러올 수 있습니다.',
  },
  {
    q: '만든 팩을 친구에게 공유하거나 배포해도 되나요?',
    a: '원본 텍스처는 Mojang Studios의 저작물이므로, 원본을 고친 리소스팩을 공개 배포할 때는 Minecraft 이용 약관과 브랜드 가이드라인을 확인해 주세요. 개인적으로 쓰거나 친구와 함께 쓰는 것은 일반적으로 문제 되지 않습니다. 팩 이름이나 설명에 공식 제품처럼 보이는 표현은 피해 주세요.',
  },
]

export default function GuidesPage() {
  useDocumentMeta({
    title: '마인크래프트 리소스팩·쉐이더 적용 가이드',
    description:
      '마인크래프트 자바 에디션에 리소스팩(.zip)을 넣는 방법, Iris·OptiFine으로 쉐이더팩을 켜는 방법, 버전별 pack_format 표와 자주 묻는 문제 해결 방법을 정리했습니다.',
    path: '/guides',
  })

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: '마인크래프트 자바 에디션에 리소스팩 적용하기',
        step: [
          '내려받은 .zip 파일을 압축 해제하지 않고 그대로 둡니다.',
          '게임에서 옵션 → 리소스 팩 → "팩 폴더 열기"를 누릅니다.',
          '열린 resourcepacks 폴더에 .zip 파일을 넣습니다.',
          '사용 가능 목록에 나타난 팩을 오른쪽 "선택됨" 목록으로 옮기고 완료를 누릅니다.',
        ].map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  }

  const groups = (() => {
    const out: { versions: string[]; format: string; key: string }[] = []
    for (const v of [...MC_VERSIONS].reverse()) {
      const f = formatPackFormat(v.resourcePack)
      const last = out[out.length - 1]
      if (last && last.format === f) last.versions.push(v.id)
      else {
        const m = buildPackMcmeta(v, '').pack
        out.push({ versions: [v.id], format: f, key: m.pack_format != null ? 'pack_format' : 'min_format / max_format' })
      }
    }
    return out.reverse()
  })()

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header>
        <p className="text-sm font-bold text-grass-400">초보자 가이드</p>
        <h1 className="mt-2 text-3xl leading-tight font-black text-white sm:text-4xl">
          마인크래프트 리소스팩 · 쉐이더 적용 방법 총정리
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-300">
          스튜디오에서 만든 .zip 파일을 게임에 넣는 방법부터 Iris · OptiFine 쉐이더 설정, 자주 생기는 문제 해결까지 순서대로 안내합니다.
          모든 내용은 <strong className="text-ink-100">자바 에디션(Java Edition)</strong> 기준입니다.
        </p>
      </header>

      <nav aria-label="목차" className="panel mt-8 p-5">
        <h2 className="text-sm font-bold text-ink-200">목차</h2>
        <ol className="mt-3 grid list-decimal gap-1.5 pl-5 text-sm text-diamond-300 sm:grid-cols-2">
          <li><a className="hover:underline" href="#resource-pack">리소스팩 적용 방법</a></li>
          <li><a className="hover:underline" href="#minecraft-folder">.minecraft 폴더 위치</a></li>
          <li><a className="hover:underline" href="#pack-format">버전별 pack_format 표</a></li>
          <li><a className="hover:underline" href="#iris">Iris로 쉐이더 적용</a></li>
          <li><a className="hover:underline" href="#optifine">OptiFine으로 쉐이더 적용</a></li>
          <li><a className="hover:underline" href="#shader-options">게임 안에서 쉐이더 옵션 바꾸기</a></li>
          <li><a className="hover:underline" href="#troubleshooting">문제 해결 FAQ</a></li>
        </ol>
      </nav>

      <div className="prose-guide mt-12 space-y-14">
        <section id="resource-pack" className="scroll-mt-20">
          <h2 className="text-2xl font-black text-white">1. 리소스팩 적용 방법</h2>
          <p className="mt-3 text-ink-300">
            리소스팩은 블록·아이템·아이콘의 그림(텍스처)을 바꾸는 파일입니다. 모드 없이 바닐라 게임에서 바로 쓸 수 있습니다. 스튜디오는 고른 버전의
            원본 텍스처를 모장 공식 서버에서 브라우저로 직접 불러오므로, 게임과 똑같은 그림에서 편집을 시작할 수 있습니다.
          </p>
          <ol className="mt-5 space-y-3">
            {[
              <>스튜디오에서 <strong>게임 버전을 고른 뒤</strong> 텍스처를 수정하고 <strong>.zip 다운로드</strong>를 누릅니다.</>,
              <>내려받은 .zip은 <strong>압축을 풀지 않습니다.</strong></>,
              <>게임을 켜고 <strong>옵션 → 리소스 팩 → "팩 폴더 열기"</strong>를 누릅니다.</>,
              <>열린 <code>resourcepacks</code> 폴더에 .zip 파일을 끌어다 놓습니다.</>,
              <>왼쪽 "사용 가능" 목록에 나타난 팩 위로 마우스를 올려 <strong>▶ 화살표</strong>를 눌러 오른쪽 "선택됨"으로 옮깁니다.</>,
              <><strong>완료</strong>를 누르면 적용됩니다. 여러 팩을 쓸 때는 위에 있는 팩이 우선합니다.</>,
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-grass-500/15 font-pixel text-[10px] text-grass-300">{i + 1}</span>
                <p className="pt-0.5 leading-relaxed text-ink-200">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="minecraft-folder" className="scroll-mt-20">
          <h2 className="flex items-center gap-2 text-2xl font-black text-white">
            <FolderOpen className="size-6 text-gold-400" aria-hidden />
            2. .minecraft 폴더 위치
          </h2>
          <p className="mt-3 text-ink-300">게임 안 "팩 폴더 열기" 버튼이 가장 쉽지만, 직접 찾아가려면 아래 경로를 사용하세요.</p>
          <dl className="panel mt-5 divide-y divide-ink-700">
            {[
              { os: 'Windows', path: '%appdata%\\.minecraft', tip: 'Win + R 을 누르고 %appdata% 입력 → .minecraft' },
              { os: 'macOS', path: '~/Library/Application Support/minecraft', tip: 'Finder → 이동 → 폴더로 이동(⇧⌘G)' },
              { os: 'Linux', path: '~/.minecraft', tip: '숨김 폴더 보기(Ctrl + H)' },
            ].map((r) => (
              <div key={r.os} className="grid gap-1 px-5 py-4 sm:grid-cols-[110px_1fr]">
                <dt className="font-bold text-white">{r.os}</dt>
                <dd>
                  <code className="rounded bg-ink-950 px-2 py-1 font-mono text-sm text-grass-300">{r.path}</code>
                  <p className="mt-1 text-xs text-ink-400">{r.tip}</p>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-ink-400">리소스팩은 <code>resourcepacks</code>, 쉐이더팩은 <code>shaderpacks</code> 폴더에 넣습니다.</p>
        </section>

        <section id="pack-format" className="scroll-mt-20">
          <h2 className="text-2xl font-black text-white">3. 버전별 리소스팩 포맷(pack_format) 표</h2>
          <p className="mt-3 text-ink-300">
            pack.mcmeta 안의 숫자가 게임 버전과 맞아야 "호환됨"으로 표시됩니다. 1.21.9부터는 <code>pack_format</code> 대신
            <code> min_format</code> / <code>max_format</code>을 씁니다. 스튜디오는 버전만 고르면 자동으로 맞춰 줍니다.
          </p>
          <div className="panel mt-5 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <caption className="sr-only">마인크래프트 자바 에디션 버전별 리소스팩 포맷</caption>
              <thead className="border-b border-ink-700 text-xs text-ink-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">게임 버전</th>
                  <th scope="col" className="px-4 py-3 font-semibold">리소스팩 포맷</th>
                  <th scope="col" className="px-4 py-3 font-semibold">pack.mcmeta 키</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {groups.map((g) => (
                  <tr key={g.versions.join()}>
                    <td className="px-4 py-2.5 text-ink-100">
                      {g.versions.length > 1 ? `${g.versions[g.versions.length - 1]} ~ ${g.versions[0]}` : g.versions[0]}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-grass-300">{g.format}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-300">{g.key}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <AdSlot />

        <section id="iris" className="scroll-mt-20">
          <h2 className="text-2xl font-black text-white">4. Iris로 쉐이더 적용하기 (추천)</h2>
          <p className="mt-3 text-ink-300">
            Iris는 성능 모드 Sodium과 함께 쓰는 쉐이더 로더로, 최신 버전 지원이 빠르고 OptiFine용 쉐이더팩 대부분을 그대로 읽을 수 있습니다.
          </p>
          <ol className="mt-5 list-decimal space-y-2.5 pl-6 leading-relaxed text-ink-200 marker:font-bold marker:text-grass-400">
            <li>Fabric 로더 설치 프로그램으로 플레이할 버전의 <strong>Fabric</strong> 프로필을 만듭니다. (Iris 공식 설치 프로그램을 쓰면 이 과정이 자동입니다.)</li>
            <li>Modrinth 등 공식 배포처에서 같은 버전용 <strong>Iris</strong>와 <strong>Sodium</strong>을 내려받아 <code>mods</code> 폴더에 넣습니다.</li>
            <li>런처에서 Fabric 프로필로 게임을 실행합니다.</li>
            <li><strong>옵션 → 비디오 설정 → 쉐이더 팩</strong>을 누르고 "쉐이더 팩 폴더 열기"로 <code>shaderpacks</code> 폴더를 엽니다.</li>
            <li>스튜디오에서 받은 쉐이더팩 .zip을 압축을 풀지 않고 넣습니다.</li>
            <li>목록에서 팩을 선택하고 <strong>적용</strong>을 누릅니다.</li>
          </ol>
        </section>

        <section id="optifine" className="scroll-mt-20">
          <h2 className="text-2xl font-black text-white">5. OptiFine으로 쉐이더 적용하기</h2>
          <ol className="mt-5 list-decimal space-y-2.5 pl-6 leading-relaxed text-ink-200 marker:font-bold marker:text-grass-400">
            <li>OptiFine 공식 사이트에서 플레이할 버전용 설치 파일을 받아 실행하고 <strong>Install</strong>을 누릅니다.</li>
            <li>런처에서 OptiFine 프로필을 선택해 실행합니다.</li>
            <li><strong>옵션 → 비디오 설정 → 쉐이더</strong>를 누르고 왼쪽 아래 <strong>"쉐이더 폴더"</strong>를 엽니다.</li>
            <li>쉐이더팩 .zip을 넣고 목록에서 선택합니다.</li>
          </ol>
          <p className="mt-4 rounded-lg border border-gold-400/30 bg-gold-400/5 px-4 py-3 text-sm text-gold-400">
            OptiFine은 새 버전 대응이 늦을 수 있습니다. 최신 버전을 플레이한다면 Iris를 추천합니다.
          </p>
        </section>

        <section id="shader-options" className="scroll-mt-20">
          <h2 className="text-2xl font-black text-white">6. 게임 안에서 쉐이더 옵션 바꾸기</h2>
          <p className="mt-3 leading-relaxed text-ink-300">
            스튜디오에서 만든 쉐이더팩은 하늘 색, 안개 농도, 물결 속도, 흔들림 세기, 밝기·감마·채도를 모두 게임 안 옵션으로도 노출합니다.
            쉐이더 목록에서 팩을 고른 뒤 <strong className="text-ink-100">쉐이더 옵션(Shader Options)</strong> 버튼을 누르면 한국어 이름으로 된 메뉴에서 바로 조절할 수 있어,
            다시 다운로드하지 않아도 미세 조정이 가능합니다.
          </p>
        </section>

        <section id="troubleshooting" className="scroll-mt-20">
          <h2 className="text-2xl font-black text-white">7. 문제 해결 FAQ</h2>
          <div className="mt-5 space-y-2">
            {FAQ.map((f) => (
              <details key={f.q} className="panel group p-0 open:border-ink-500">
                <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-white marker:hidden">
                  <span className="mr-2 text-grass-400 group-open:hidden">+</span>
                  <span className="mr-2 hidden text-grass-400 group-open:inline">−</span>
                  {f.q}
                </summary>
                <p className="border-t border-ink-700 px-5 py-4 text-sm leading-relaxed text-ink-300">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <aside className="panel mt-16 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 className="text-xl font-black text-white">준비됐나요? 첫 팩을 만들어 보세요</h2>
          <p className="mt-1 text-sm text-ink-300">설치 없이 브라우저에서 바로 시작합니다.</p>
        </div>
        <Link to="/studio" className="btn-primary">
          스튜디오 열기
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </aside>
    </article>
  )
}
