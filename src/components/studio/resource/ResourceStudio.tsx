import { Check, Info, Keyboard, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ResourceStudio as Studio } from '../../../hooks/useResourceStudio'
import type { CatalogState } from '../../../hooks/useVanillaCatalog'
import { downloadBlob } from '../../../lib/download'
import { getVersion } from '../../../lib/packFormat'
import { encodePng } from '../../../lib/png'
import { VersionSelect } from '../VersionSelect'
import { CatalogStatus } from './CatalogStatus'
import { ColorPanel } from './ColorPanel'
import { EditorToolbar } from './EditorToolbar'
import { PackPanel } from './PackPanel'
import { PixelCanvas } from './PixelCanvas'
import { TextureBrowser } from './TextureBrowser'
import { TexturePreview } from './TexturePreview'

interface ResourceStudioProps {
  studio: Studio
  versionId: string
  onVersion: (id: string) => void
  catalogState: CatalogState
  onRetry: () => void
  onLoadFile: (file: File) => void
}

const ZOOM_STEPS = [4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 56]

function stepZoom(zoom: number, delta: number) {
  const idx = ZOOM_STEPS.findIndex((z) => z >= zoom)
  const i = idx === -1 ? ZOOM_STEPS.length - 1 : idx
  return ZOOM_STEPS[Math.max(0, Math.min(ZOOM_STEPS.length - 1, i + delta))]
}

/** 리소스팩 제작 탭: 좌(검색·선택) / 중앙(픽셀 에디터) / 우(팔레트·목록·다운로드) */
export function ResourceStudio({ studio, versionId, onVersion, catalogState, onRetry, onLoadFile }: ResourceStudioProps) {
  const version = getVersion(versionId)
  const { current, def, prefs } = studio
  const catalog = catalogState.status === 'ready' ? catalogState.catalog : null

  // 캔버스 영역 크기에 맞춰 자동 확대 (사용자가 직접 확대/축소하면 그 값을 유지)
  const areaRef = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState({ w: 0, h: 0 })
  const [autoFit, setAutoFit] = useState(true)
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setArea({ w: Math.floor(width), h: Math.floor(height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [studio.ready])
  useEffect(() => {
    setAutoFit(true)
  }, [current.textureId, current.scale])
  const { setZoom } = studio
  useEffect(() => {
    if (!autoFit || area.w === 0) return
    const avail = Math.min(area.w, area.h)
    const fit = Math.floor(avail / Math.max(current.width, current.height))
    setZoom(Math.max(4, Math.min(56, fit)))
  }, [autoFit, area, current.width, current.height, setZoom])
  const manualZoom = (delta: number) => {
    setAutoFit(false)
    studio.setZoom(stepZoom(studio.zoom, delta))
  }

  // 단축키 (한글 자판에서도 동작하도록 e.code 사용)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.code === 'KeyZ') {
        e.preventDefault()
        if (e.shiftKey) studio.redo()
        else studio.undo()
        return
      }
      if (mod && e.code === 'KeyY') {
        e.preventDefault()
        studio.redo()
        return
      }
      if (mod || e.altKey) return
      switch (e.code) {
        case 'KeyB':
        case 'KeyP':
          studio.setTool('pencil')
          break
        case 'KeyE':
          studio.setTool('eraser')
          break
        case 'KeyG':
        case 'KeyF':
          studio.setTool('fill')
          break
        case 'KeyI':
          studio.setTool('eyedropper')
          break
        case 'KeyM':
          studio.setMirror(!prefs.mirror)
          break
        case 'KeyH':
          studio.setGrid(!prefs.grid)
          break
        case 'Digit3':
          if (e.shiftKey) studio.setGrid(!prefs.grid)
          break
        case 'Equal':
        case 'NumpadAdd':
          setAutoFit(false)
          studio.setZoom(stepZoom(studio.zoom, 1))
          break
        case 'Minus':
        case 'NumpadSubtract':
          setAutoFit(false)
          studio.setZoom(stepZoom(studio.zoom, -1))
          break
        default:
          return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [studio, prefs.mirror, prefs.grid])

  const exportPng = () => {
    const bytes = encodePng(current.pixels, current.width, current.height)
    downloadBlob(new Blob([bytes as BlobPart], { type: 'image/png' }), `${current.textureId.split('/').pop()}.png`)
  }

  return (
    <div className="grid gap-4 lg:h-[calc(100dvh-9.5rem)] lg:min-h-[640px] lg:grid-cols-[280px_minmax(0,1fr)_320px] xl:grid-cols-[320px_minmax(0,1fr)_340px]">
      {/* ── 좌측 ── */}
      <aside className="panel flex max-h-[520px] flex-col gap-4 p-4 lg:max-h-none lg:min-h-0" aria-label="버전 및 텍스처 선택">
        <VersionSelect value={versionId} onChange={onVersion} mode="resource" />
        <CatalogStatus state={catalogState} versionId={versionId} onRetry={onRetry} onFile={onLoadFile} />
        {catalog ? (
          <TextureBrowser
            catalog={catalog}
            activeId={current.textureId}
            cart={studio.cart}
            dirtyId={studio.isDirty ? current.textureId : null}
            onSelect={studio.selectTexture}
          />
        ) : null}
      </aside>

      {/* ── 중앙 ── */}
      {!studio.ready || !def || !catalog ? (
        <section className="panel flex min-h-[360px] flex-col items-center justify-center gap-3 p-8 text-center lg:col-span-2" aria-live="polite">
          <div className="grid grid-cols-4 gap-1" aria-hidden>
            {Array.from({ length: 16 }).map((_, i) => (
              <span key={i} className="size-3 animate-pulse rounded-sm bg-ink-600" style={{ animationDelay: `${(i % 4) * 90 + Math.floor(i / 4) * 90}ms` }} />
            ))}
          </div>
          <p className="text-sm font-semibold text-ink-200">
            {catalogState.status === 'error' ? '게임 텍스처가 준비되면 여기에서 편집할 수 있습니다.' : `${versionId} 게임 텍스처를 준비하는 중…`}
          </p>
          <p className="max-w-md text-xs leading-relaxed text-ink-400">
            이 사이트는 마인크래프트 파일을 보관하지 않습니다. 사용자의 브라우저가 모장 공식 서버(또는 직접 고른 내 게임 파일)에서 원본 텍스처를 읽어 옵니다.
          </p>
        </section>
      ) : (
      <>
      <section className="scrollbar-thin flex min-w-0 flex-col gap-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1" aria-label="픽셀 아트 에디터">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-lg font-black text-white">
              {def.nameKo}
              {def.nameEn !== def.nameKo ? <span className="text-sm font-medium text-ink-400">{def.nameEn}</span> : null}
              {studio.isDirty ? (
                <span className="rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] font-bold text-gold-400">저장 안 됨</span>
              ) : studio.isInCart ? (
                <span className="rounded-full bg-grass-500/15 px-2 py-0.5 text-[10px] font-bold text-grass-300">목록에 있음</span>
              ) : null}
            </h2>
            <p className="truncate font-mono text-[11px] text-ink-400" title={def.path}>
              {def.path} · {current.width}×{current.height}
            </p>
          </div>
          <button
            type="button"
            className={studio.isDirty ? 'btn-primary' : 'btn-secondary'}
            onClick={() => studio.commitToCart()}
            disabled={!studio.isDirty && studio.isInCart}
          >
            {studio.isInCart && !studio.isDirty ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {studio.isInCart ? (studio.isDirty ? '목록 업데이트' : '담김') : '목록에 담기'}
          </button>
        </div>

        <EditorToolbar
          tool={studio.tool}
          onTool={studio.setTool}
          mirror={prefs.mirror}
          onMirror={studio.setMirror}
          grid={prefs.grid}
          onGrid={studio.setGrid}
          canUndo={studio.canUndo}
          canRedo={studio.canRedo}
          onUndo={studio.undo}
          onRedo={studio.redo}
          zoom={studio.zoom}
          onZoom={manualZoom}
          scale={current.scale}
          baseSize={`${def.width}×${def.height}`}
          onScale={studio.setScale}
          onImport={studio.importImage}
          onReset={studio.resetToStarter}
          onClear={studio.clearCanvas}
          onFlip={studio.flipHorizontal}
          onExportPng={exportPng}
        />

        <div className="panel relative flex min-h-[320px] flex-1 shrink-0 overflow-auto p-4 sm:p-6 lg:min-h-[380px]">
          <div ref={areaRef} className="pointer-events-none absolute inset-4 sm:inset-6" aria-hidden />
          <div className="m-auto">
            <PixelCanvas
              width={current.width}
              height={current.height}
              pixels={current.pixels}
              zoom={studio.zoom}
              grid={prefs.grid}
              mirror={prefs.mirror}
              tool={studio.tool}
              onPointerDown={studio.pointerDown}
              onPointerMove={studio.pointerMove}
              onPointerUp={studio.pointerUp}
              onZoom={manualZoom}
            />
          </div>
        </div>

        <p className="hidden items-center gap-2 text-[11px] text-ink-400 md:flex">
          <Keyboard className="size-3.5 shrink-0" aria-hidden />
          B 연필 · E 지우개 · G 채우기 · I 스포이드 · M 대칭 · H 격자 · Ctrl+Z / Ctrl+Y · 마우스 오른쪽 버튼 = 지우기 · Ctrl+휠 확대
        </p>

        {def.note ? (
          <p className="flex items-start gap-2 rounded-lg border border-diamond-400/30 bg-diamond-400/5 px-3 py-2 text-xs leading-relaxed text-diamond-300">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {def.note}
          </p>
        ) : null}

        <TexturePreview def={def} pixels={current.pixels} width={current.width} height={current.height} cart={studio.cart} catalog={catalog} />
      </section>

      {/* ── 우측 ── */}
      <aside className="scrollbar-thin flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1" aria-label="색상 및 다운로드">
        <ColorPanel color={prefs.color} onColor={studio.setColor} pixels={current.pixels} recent={prefs.recent} />
        <PackPanel studio={studio} version={version} catalog={catalog} />
      </aside>
      </>
      )}
    </div>
  )
}
