import { Brush, Sun } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ResourceStudio } from '../components/studio/resource/ResourceStudio'
import { ShaderStudio } from '../components/studio/shader/ShaderStudio'
import { useToast } from '../components/ui/Toast'
import { DEFAULT_VERSION_ID, MC_VERSIONS } from '../data/versions'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { usePersistentState } from '../hooks/usePersistentState'
import { useResourceStudio } from '../hooks/useResourceStudio'
import { useShaderStudio } from '../hooks/useShaderStudio'
import { useVanillaCatalog } from '../hooks/useVanillaCatalog'

type Tab = 'resource' | 'shader'

const isVersion = (v: unknown): v is string => typeof v === 'string' && MC_VERSIONS.some((m) => m.id === v)

export default function StudioPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'shader' ? 'shader' : 'resource'
  const notify = useToast()
  const [versionId, setVersionId] = usePersistentState<string>('pf.version.v1', DEFAULT_VERSION_ID, isVersion)

  // 게임 원본 텍스처는 리소스팩 탭을 처음 열 때부터 불러옴
  const [resourceOpened, setResourceOpened] = useState(tab === 'resource')
  useEffect(() => {
    if (tab === 'resource') setResourceOpened(true)
  }, [tab])
  const vanilla = useVanillaCatalog(versionId, resourceOpened)
  const catalog = vanilla.state.status === 'ready' ? vanilla.state.catalog : null

  // 두 탭의 상태는 페이지에서 유지 → 탭을 바꿔도 작업이 사라지지 않음
  const resource = useResourceStudio(notify, catalog)
  const shader = useShaderStudio()

  const loadJar = async (file: File) => {
    try {
      const id = await vanilla.loadFromFile(file)
      if (MC_VERSIONS.some((v) => v.id === id)) {
        setVersionId(id)
        notify(`내 게임 파일(${id})에서 텍스처를 불러왔습니다.`, 'success')
      } else {
        notify(`${id} 버전 파일을 불러왔습니다. 목록에 없는 버전이라 pack.mcmeta 는 선택한 ${versionId} 기준으로 만들어집니다.`, 'warning')
      }
    } catch {
      notify('이 파일에서 텍스처를 읽지 못했습니다. .minecraft/versions 폴더의 버전 .jar 파일인지 확인해 주세요.', 'warning')
    }
  }

  useDocumentMeta({
    title: tab === 'resource' ? '리소스팩 제작 스튜디오' : '쉐이더 제작 스튜디오',
    description:
      tab === 'resource'
        ? '검색해서 고른 마인크래프트 아이템·블록·GUI 텍스처를 도트로 수정하고 pack.mcmeta까지 자동으로 만든 리소스팩 .zip을 내려받으세요.'
        : '하늘·햇빛·안개·물결·흔들림·감마·채도를 슬라이더로 조절하고 실시간 미리보기로 확인한 뒤 Iris/OptiFine 쉐이더팩 .zip을 내려받으세요.',
    path: '/studio',
  })

  const setTab = (t: Tab) => {
    const next = new URLSearchParams(params)
    if (t === 'resource') next.delete('tab')
    else next.set('tab', t)
    setParams(next, { replace: true })
  }

  const tabs: { id: Tab; label: string; icon: ReactNode; hint: string }[] = [
    { id: 'resource', label: '리소스팩 제작', icon: <Brush className="size-4" aria-hidden />, hint: '도트 텍스처' },
    { id: 'shader', label: '쉐이더 제작', icon: <Sun className="size-4" aria-hidden />, hint: '빛 · 안개 · 물' },
  ]

  return (
    <div className="mx-auto max-w-[1600px] px-3 py-4 sm:px-5">
      <h1 className="sr-only">마인크래프트 리소스팩 & 쉐이더 제작 스튜디오</h1>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-ink-700 bg-ink-850 p-1" role="tablist" aria-label="스튜디오 모드">
          {tabs.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={active}
                aria-controls={`panel-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                  active ? 'bg-grass-500 text-ink-950 shadow' : 'text-ink-300 hover:bg-ink-700 hover:text-white'
                }`}
              >
                {t.icon}
                {t.label}
                <span className={`hidden text-[11px] font-medium sm:inline ${active ? 'text-ink-900/70' : 'text-ink-500'}`}>{t.hint}</span>
              </button>
            )
          })}
        </div>
        <p className="text-xs text-ink-400">
          🔒 모든 작업은 이 브라우저 안에서만 처리되며 서버로 전송되지 않습니다.
        </p>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'resource' ? (
          <ResourceStudio
            studio={resource}
            versionId={versionId}
            onVersion={setVersionId}
            catalogState={vanilla.state}
            onRetry={vanilla.retry}
            onLoadFile={loadJar}
          />
        ) : (
          <ShaderStudio studio={shader} versionId={versionId} onVersion={setVersionId} />
        )}
      </div>
    </div>
  )
}
