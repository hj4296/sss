import { Link } from 'react-router-dom'

/** 스튜디오 아래에 항상 보이는 사용 안내 (도구만 있는 빈 페이지로 보이지 않도록) */
export function StudioGuide() {
  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-6 pb-12 sm:px-5" aria-labelledby="studio-guide-title">
      <div className="panel grid gap-8 p-6 md:grid-cols-2">
        <div>
          <h2 id="studio-guide-title" className="text-xl font-black text-white">
            리소스팩 스튜디오 사용법
          </h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-300 marker:font-bold marker:text-grass-400">
            <li>왼쪽 위에서 플레이하는 마인크래프트 자바 에디션 버전을 고릅니다. 그 버전의 원본 텍스처 목록이 자동으로 준비됩니다.</li>
            <li>검색 칸에 아이템·블록 이름을 한국어, 영어 파일 이름, 초성으로 입력하고 목록에서 고릅니다.</li>
            <li>연필·지우개·페인트 통·스포이드·좌우 대칭 도구로 고칩니다. Ctrl+Z로 실행 취소, Ctrl+Y로 다시 실행할 수 있습니다.</li>
            <li>"목록에 담기"로 여러 텍스처를 모은 뒤, 팩 이름과 설명을 적고 .zip으로 내려받습니다.</li>
            <li>내려받은 파일을 압축을 풀지 않고 resourcepacks 폴더에 넣어 게임에서 켭니다.</li>
          </ol>
          <p className="mt-4 text-sm text-ink-400">
            처음이라면 <Link to="/guides/make-first-resource-pack" className="text-diamond-300 hover:underline">10분 만에 첫 리소스팩 만들기</Link>를 먼저 읽어 보세요.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-black text-white">쉐이더 스튜디오 사용법</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-300 marker:font-bold marker:text-grass-400">
            <li>위쪽 탭에서 "쉐이더 제작"을 누르고, 왼쪽 프리셋 중 원하는 분위기에 가까운 것을 고릅니다.</li>
            <li>오른쪽 슬라이더로 하늘·햇빛·안개·물·흔들림·밝기·감마·채도를 조절합니다. 가운데 미리보기에 바로 반영됩니다.</li>
            <li>미리보기 시간을 정오·노을·밤으로 바꿔 가며 확인합니다.</li>
            <li>팩 이름을 적고 쉐이더팩 .zip을 내려받아 Iris 또는 OptiFine의 shaderpacks 폴더에 넣습니다.</li>
          </ol>
          <p className="mt-4 text-sm text-ink-400">
            옵션 하나하나의 의미는 <Link to="/guides/shader-options-explained" className="text-diamond-300 hover:underline">쉐이더 옵션 하나씩 이해하기</Link>, 설치 방법은{' '}
            <Link to="/guides/install-iris-shaders" className="text-diamond-300 hover:underline">Iris로 쉐이더 적용하기</Link>에 정리했습니다.
          </p>
        </div>
        <p className="text-xs leading-relaxed text-ink-400 md:col-span-2">
          모든 편집과 압축은 이 브라우저 안에서 처리되며 작업 내용은 서버로 전송되지 않습니다. 마인크래프트 원본 텍스처는 이 사이트에 저장되어 있지 않고, 브라우저가 모장 공식
          서버(또는 직접 고른 내 게임 파일)에서 읽어 옵니다.
        </p>
      </div>
    </section>
  )
}
