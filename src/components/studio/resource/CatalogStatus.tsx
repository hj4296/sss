import { CloudDownload, Database, FileUp, RefreshCw, TriangleExclamationPoint } from 'lucide-react'
import { useRef } from 'react'
import type { CatalogState } from '../../../hooks/useVanillaCatalog'

interface CatalogStatusProps {
  state: CatalogState
  versionId: string
  onRetry: () => void
  onFile: (file: File) => void
}

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)}MB`

/** 게임 텍스처 불러오기 상태 (진행률 · 오류 · 내 jar 파일로 불러오기) */
export function CatalogStatus({ state, versionId, onRetry, onFile }: CatalogStatusProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const filePicker = (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".jar,.zip,application/java-archive,application/zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ''
        }}
      />
    </>
  )

  if (state.status === 'ready') {
    const c = state.catalog
    return (
      <div className="rounded-lg border border-ink-700 bg-ink-900/70 px-3 py-2 text-[11px] leading-relaxed text-ink-300">
        {filePicker}
        <p className="flex items-center gap-1.5">
          <Database className="size-3.5 text-grass-400" aria-hidden />
          게임 원본 텍스처 <strong className="text-ink-100">{c.entries.length.toLocaleString('ko-KR')}개</strong> · {c.versionId}
        </p>
        <p className="mt-0.5 text-ink-400">
          {c.koreanNames ? '한국어 이름: 게임 번역 사용' : '한국어 이름 파일을 받지 못해 영어 이름으로 표시 (한국어 검색은 가능)'} ·{' '}
          <button type="button" className="text-diamond-300 underline-offset-2 hover:underline" onClick={() => fileRef.current?.click()}>
            내 게임 파일로 불러오기
          </button>
        </p>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="space-y-3 rounded-lg border border-gold-400/40 bg-gold-400/5 p-3 text-xs leading-relaxed text-ink-200">
        {filePicker}
        <p className="flex items-start gap-2 font-semibold text-gold-400">
          <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden />
          게임 텍스처를 불러오지 못했습니다.
        </p>
        <p className="text-ink-300">{state.message}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={onRetry}>
            <RefreshCw className="size-3.5" aria-hidden />
            다시 시도
          </button>
          <button type="button" className="btn-primary px-3 py-1.5 text-xs" onClick={() => fileRef.current?.click()}>
            <FileUp className="size-3.5" aria-hidden />
            내 게임 파일(.jar) 선택
          </button>
        </div>
        <p className="text-[11px] text-ink-400">
          게임 파일 위치: <code className="text-ink-300">.minecraft/versions/{versionId}/{versionId}.jar</code> — 한 번이라도 그 버전을 실행했다면
          있습니다. 파일은 이 브라우저 안에서만 읽습니다.
        </p>
      </div>
    )
  }

  const p = state.status === 'loading' ? state.progress : { stage: '준비 중', loadedBytes: 0, totalBytes: 0 }
  const pct = p.totalBytes > 0 ? Math.min(100, Math.round((p.loadedBytes / p.totalBytes) * 100)) : null
  return (
    <div className="space-y-2 rounded-lg border border-ink-700 bg-ink-900/70 p-3 text-xs text-ink-300" role="status" aria-live="polite">
      {filePicker}
      <p className="flex items-center gap-2 font-semibold text-ink-100">
        <CloudDownload className="size-4 animate-pulse text-diamond-300" aria-hidden />
        {p.stage}…
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
        <div
          className={`h-full rounded-full bg-diamond-400 transition-[width] ${pct == null ? 'w-1/3 animate-pulse' : ''}`}
          style={pct == null ? undefined : { width: `${pct}%` }}
        />
      </div>
      <p className="text-[11px] text-ink-400">
        {p.loadedBytes > 0 ? `${mb(p.loadedBytes)}${p.totalBytes ? ` / ${mb(p.totalBytes)}` : ''} · ` : ''}
        모장 공식 서버에서 {versionId} 게임 파일 중 텍스처 부분만 받습니다. 한 번 받으면 이 브라우저에 보관됩니다.
      </p>
    </div>
  )
}
