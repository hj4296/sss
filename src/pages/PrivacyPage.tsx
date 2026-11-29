import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DocPage } from '../components/article/DocPage'
import { SITE } from '../config/site'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { PAGES } from '../seo/pages'

/** 이 사이트가 브라우저에 저장한 작업 데이터 지우기 */
async function clearLocalData(): Promise<void> {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith('pf.')) window.localStorage.removeItem(key)
  } catch {
    /* 저장소 접근 불가 */
  }
  await new Promise<void>((resolve) => {
    try {
      const req = indexedDB.deleteDatabase('pixelforge')
      req.onsuccess = req.onerror = req.onblocked = () => resolve()
    } catch {
      resolve()
    }
  })
}

export default function PrivacyPage() {
  useDocumentMeta(PAGES.privacy)
  const [cleared, setCleared] = useState(false)
  return (
    <DocPage kicker="정책" title="개인정보처리방침" updated={SITE.policyDate}>
      <p>
        {SITE.name}(이하 "사이트")는 이용자의 개인정보를 소중히 여기며 「개인정보 보호법」 등 관련 법령을 지킵니다. 이 방침은 사이트가 어떤 정보를 어떻게
        다루는지 설명합니다.
      </p>

      <h2>1. 수집하는 개인정보</h2>
      <p>
        사이트는 회원가입이 없으며, 이용자가 직접 입력하는 이름·연락처 등의 개인정보를 수집하지 않습니다. 이용자가 만든 그림, 팩 이름, 쉐이더 설정은 서버로 전송되지
        않고 이용자의 기기 안에서만 처리됩니다.
      </p>
      <p>이용자가 이메일로 문의하는 경우, 답변을 위해 보낸 이메일 주소와 문의 내용을 받게 되며 답변 후 지체 없이 삭제합니다.</p>

      <h2>2. 자동으로 생성되는 정보</h2>
      <p>
        사이트는 Cloudflare Pages를 통해 제공됩니다. 웹사이트 운영 과정에서 접속 IP 주소, 브라우저 종류, 접속 시각 등의 기술 정보가 호스팅 업체의 서버 기록에 남을 수
        있으며, 이는 보안과 서비스 안정성 목적으로 호스팅 업체의 정책에 따라 처리됩니다.
      </p>

      <h2>3. 브라우저 저장소 사용</h2>
      <p>편의를 위해 다음 정보를 이용자의 브라우저(로컬 저장소, IndexedDB)에만 저장합니다. 이 정보는 사이트 운영자에게 전송되지 않습니다.</p>
      <ul>
        <li>작업 중인 텍스처, 수정 목록, 팩 이름·설명, 쉐이더 설정, 마지막으로 고른 게임 버전</li>
        <li>다시 받지 않도록 보관하는 게임 텍스처 사본 (최근 3개 버전)</li>
      </ul>
      <p>아래 버튼을 누르거나 브라우저 설정에서 사이트 데이터를 삭제하면 언제든 지울 수 있습니다.</p>
      <p>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            await clearLocalData()
            setCleared(true)
          }}
        >
          이 브라우저에 저장된 작업 지우기
        </button>
        {cleared ? <span className="ml-3 text-sm text-grass-300">삭제했습니다.</span> : null}
      </p>

      <h2>4. 외부 서버와의 통신</h2>
      <ul>
        <li>
          <strong>Mojang Studios 공식 서버</strong> (piston-meta.mojang.com, piston-data.mojang.com, resources.download.minecraft.net): 이용자가 리소스팩 스튜디오를 열면
          선택한 버전의 게임 텍스처와 아이템 이름을 받아 옵니다. 이 과정에서 이용자의 IP 주소 등 일반적인 접속 정보가 해당 서버에 전달됩니다.
        </li>
        <li>
          <strong>Google Fonts</strong> (fonts.googleapis.com, fonts.gstatic.com): 글꼴을 불러옵니다.
        </li>
      </ul>

      <h2>5. 광고와 쿠키</h2>
      <p>
        사이트는 운영비 마련을 위해 Google 애드센스 광고를 게재할 수 있습니다. Google을 포함한 제3자 광고 업체는 쿠키를 사용해 이용자가 이 사이트나 다른 웹사이트를
        방문한 기록을 바탕으로 광고를 표시할 수 있습니다. Google의 광고 쿠키 사용으로 Google과 파트너는 이용자의 사이트 방문 기록을 바탕으로 적절한 광고를 제공할 수
        있습니다.
      </p>
      <ul>
        <li>
          맞춤 광고는{' '}
          <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-diamond-300 hover:underline">
            Google 광고 설정
          </a>
          에서 끌 수 있습니다.
        </li>
        <li>
          Google이 파트너 사이트에서 정보를 사용하는 방식은{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="text-diamond-300 hover:underline">
            Google 정책 안내
          </a>
          에서 확인할 수 있습니다.
        </li>
        <li>브라우저 설정에서 쿠키를 거부할 수 있으며, 이 경우에도 사이트의 제작 기능은 그대로 이용할 수 있습니다.</li>
      </ul>

      <h2>6. 아동의 개인정보</h2>
      <p>사이트는 아동을 포함한 누구에게서도 개인정보를 직접 수집하지 않습니다. 보호자는 문의하기를 통해 관련 문의를 하실 수 있습니다.</p>

      <h2>7. 이용자의 권리</h2>
      <p>
        이용자는 브라우저에 저장된 정보를 언제든 직접 삭제할 수 있고, 문의 과정에서 제공한 정보의 열람·삭제를 요청할 수 있습니다.
      </p>

      <h2>8. 개인정보 보호 책임자 및 문의</h2>
      <p>
        책임자: {SITE.operator}
        {SITE.contactEmail ? ` · 이메일: ${SITE.contactEmail}` : ''} — <Link to="/contact" className="text-diamond-300 hover:underline">문의하기</Link>
      </p>

      <h2>9. 방침의 변경</h2>
      <p>이 방침이 바뀌면 시행일과 함께 이 페이지에 알립니다.</p>
    </DocPage>
  )
}
