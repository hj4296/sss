import { Clock3, Download, LoaderCircle, PackageOpen, RotateCcw, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { SHADER_PRESETS } from '../../../data/shaderPresets'
import type { ShaderStudio as Studio } from '../../../hooks/useShaderStudio'
import { downloadBlob, safeFileName } from '../../../lib/download'
import { getVersion } from '../../../lib/packFormat'
import { Slider } from '../../ui/Slider'
import { useToast } from '../../ui/Toast'
import { Toggle } from '../../ui/Toggle'
import { VersionSelect } from '../VersionSelect'
import { ShaderControls } from './ShaderControls'
import { formatClock, ShaderPreview } from './ShaderPreview'

interface ShaderStudioProps {
  studio: Studio
  versionId: string
  onVersion: (id: string) => void
}

/** 쉐이더 제작 탭: 좌(버전·프리셋·미리보기 옵션) / 중앙(WebGL 미리보기) / 우(세부 옵션·다운로드) */
export function ShaderStudio({ studio, versionId, onVersion }: ShaderStudioProps) {
  const notify = useToast()
  const [busy, setBusy] = useState(false)
  const version = getVersion(versionId)
  const { preview, setPreview, meta, setMeta } = studio

  const download = async () => {
    if (busy) return
    setBusy(true)
    try {
      const { buildShaderPack } = await import('../../../lib/shaderPackBuilder')
      const { blob, files } = await buildShaderPack({
        name: meta.name.trim() || '나의 쉐이더',
        description: meta.description,
        version,
        settings: studio.settings,
      })
      downloadBlob(blob, `${safeFileName(meta.name, 'shaderpack')}.zip`)
      notify(`쉐이더팩 완성! 파일 ${files.length}개 · shaderpacks 폴더에 넣고 Iris/OptiFine에서 선택하세요.`, 'success')
    } catch (err) {
      console.error(err)
      notify('쉐이더팩을 만드는 중 문제가 생겼습니다. 다시 시도해 주세요.', 'warning')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 lg:h-[calc(100dvh-9.5rem)] lg:min-h-[640px] lg:grid-cols-[280px_minmax(0,1fr)_320px] xl:grid-cols-[300px_minmax(0,1fr)_340px]">
      {/* ── 좌측 ── */}
      <aside className="scrollbar-thin flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1" aria-label="버전 · 프리셋 · 미리보기 설정">
        <div className="panel p-4">
          <VersionSelect value={versionId} onChange={onVersion} mode="shader" />
        </div>

        <section className="panel p-4" aria-labelledby="preset-title">
          <h2 id="preset-title" className="panel-title mb-3">
            <Sparkles className="size-3.5" aria-hidden />
            프리셋
          </h2>
          <ul className="space-y-1.5">
            {SHADER_PRESETS.map((p) => {
              const active = studio.presetId === p.id
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => studio.applyPreset(p.id)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left transition-colors ${
                      active ? 'border-grass-500 bg-grass-500/10' : 'border-ink-700 bg-ink-900/60 hover:border-ink-500'
                    }`}
                  >
                    <span
                      className="size-9 shrink-0 rounded-md ring-1 ring-white/10"
                      style={{
                        background: `linear-gradient(160deg, ${p.settings.skyDayColor} 0%, ${p.settings.fogColor} 55%, ${p.settings.waterColor} 100%)`,
                      }}
                      aria-hidden
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-100">{p.name}</span>
                      <span className="block truncate text-[11px] text-ink-400">{p.description}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {studio.presetId === 'custom' ? (
            <p className="mt-2 text-[11px] text-gold-400">직접 조절한 사용자 설정이 적용 중입니다.</p>
          ) : null}
        </section>

        <section className="panel space-y-4 p-4" aria-labelledby="preview-opt-title">
          <h2 id="preview-opt-title" className="panel-title">
            <Clock3 className="size-3.5" aria-hidden />
            미리보기 설정
          </h2>
          <Slider
            label="시간"
            value={preview.timeOfDay}
            min={0}
            max={1}
            step={0.005}
            format={formatClock}
            disabled={preview.autoTime}
            onChange={(v) => setPreview((p) => ({ ...p, timeOfDay: v }))}
          />
          <Toggle
            label="시간 자동 흐름"
            description="약 90초에 하루가 지나갑니다"
            checked={preview.autoTime}
            onChange={(v) => setPreview((p) => ({ ...p, autoTime: v }))}
          />
          <Toggle
            label="카메라 자동 이동"
            checked={preview.autoCamera}
            onChange={(v) => setPreview((p) => ({ ...p, autoCamera: v }))}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-ink-200">화질</span>
            <div className="flex rounded-lg border border-ink-600 p-0.5" role="radiogroup" aria-label="미리보기 화질">
              {(['low', 'high'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  role="radio"
                  aria-checked={preview.quality === q}
                  onClick={() => setPreview((p) => ({ ...p, quality: q }))}
                  className={`rounded-md px-3 py-1 text-xs font-bold ${
                    preview.quality === q ? 'bg-ink-600 text-white' : 'text-ink-300 hover:text-white'
                  }`}
                >
                  {q === 'low' ? '빠르게' : '고화질 + 그림자'}
                </button>
              ))}
            </div>
          </div>
        </section>
      </aside>

      {/* ── 중앙 ── */}
      <section className="flex min-h-[360px] min-w-0 flex-col gap-3 lg:min-h-0" aria-label="쉐이더 미리보기">
        <div className="aspect-video w-full lg:aspect-auto lg:flex-1">
          <ShaderPreview
            settings={studio.settings}
            options={preview}
            onTimeOfDay={(t) => setPreview((p) => ({ ...p, timeOfDay: t }))}
            paused={busy}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: '정오', t: 0.25 },
            { label: '노을', t: 0.47 },
            { label: '밤', t: 0.75 },
            { label: '새벽', t: 0.02 },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              className="btn-secondary py-1.5 text-xs"
              onClick={() => setPreview((p) => ({ ...p, autoTime: false, timeOfDay: b.t }))}
            >
              {b.label} ({formatClock(b.t)})
            </button>
          ))}
        </div>
      </section>

      {/* ── 우측 ── */}
      <aside className="scrollbar-thin flex flex-col gap-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1" aria-label="쉐이더 옵션 및 다운로드">
        <ShaderControls studio={studio} />

        <section className="panel space-y-3 p-4" aria-labelledby="shader-pack-title">
          <h2 id="shader-pack-title" className="panel-title">
            <PackageOpen className="size-3.5" aria-hidden />
            쉐이더팩 정보
          </h2>
          <label className="block space-y-1">
            <span className="text-xs text-ink-300">팩 이름 (파일 이름)</span>
            <input
              className="input"
              value={meta.name}
              maxLength={48}
              onChange={(e) => setMeta({ ...meta, name: e.target.value })}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-ink-300">메모 (README에 기록)</span>
            <textarea
              className="input min-h-14 resize-none"
              value={meta.description}
              maxLength={160}
              onChange={(e) => setMeta({ ...meta, description: e.target.value })}
              placeholder="예: 저녁 건축 스크린샷용"
            />
          </label>
          <button type="button" className="btn-primary w-full py-3 text-base" onClick={download} disabled={busy}>
            {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
            {busy ? '압축하는 중…' : '쉐이더팩 .zip 다운로드'}
          </button>
          <button type="button" className="btn-ghost w-full text-xs" onClick={studio.reset}>
            <RotateCcw className="size-3.5" aria-hidden />
            기본값으로 초기화
          </button>
          <p className="text-[11px] leading-relaxed text-ink-400">
            zip 안에 <code className="text-ink-300">shaders/</code> 폴더(final.fsh, gbuffers_terrain.vsh 등)가 들어 있으며, 모든 값은 게임 안
            <strong className="text-ink-300"> 쉐이더 옵션</strong> 화면에서도 다시 조절할 수 있습니다.
          </p>
        </section>
      </aside>
    </div>
  )
}
