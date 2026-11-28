import { Download, FolderTree, LoaderCircle, PackageOpen, Pencil, ShoppingBasket, Trash, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ResourceStudio } from '../../../hooks/useResourceStudio'
import { downloadBlob, safeFileName } from '../../../lib/download'
import { buildPackMcmeta, formatPackFormat } from '../../../lib/packFormat'
import { pixelsToDataUrl } from '../../../lib/png'
import type { VanillaCatalog } from '../../../lib/vanilla/catalog'
import type { McVersion } from '../../../types'
import { useToast } from '../../ui/Toast'

interface PackPanelProps {
  studio: ResourceStudio
  version: McVersion
  catalog: VanillaCatalog
}

/** 우측: 수정된 텍스처 목록(장바구니) + 팩 정보 + .zip 다운로드 */
export function PackPanel({ studio, version, catalog }: PackPanelProps) {
  const notify = useToast()
  const [busy, setBusy] = useState(false)
  const [showTree, setShowTree] = useState(false)
  const { cart, meta, setMeta, current, isDirty } = studio

  const items = useMemo(
    () =>
      Object.values(cart)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((t) => {
          const h = Math.min(t.height, t.width)
          return {
            tex: t,
            def: catalog.byId.get(t.textureId),
            name: catalog.byId.get(t.textureId)?.nameKo ?? t.textureId,
            url: pixelsToDataUrl(t.pixels.slice(0, t.width * h), t.width, h),
          }
        }),
    [cart, catalog],
  )
  const pendingCurrent = isDirty && !(current.textureId in cart)
  const totalCount = items.length + (pendingCurrent ? 1 : 0)

  const treeFiles = useMemo(() => {
    const ids = new Set(Object.keys(cart))
    if (isDirty) ids.add(current.textureId)
    const files: string[] = []
    for (const id of ids) {
      const d = catalog.byId.get(id)
      if (!d) continue
      files.push(d.path)
      if (catalog.getMcmeta(id)) files.push(`${d.path}.mcmeta`)
      for (const c of d.companions ?? []) files.push(c.path)
    }
    return files.sort()
  }, [cart, isDirty, current.textureId, catalog])

  const handleDownload = async () => {
    if (busy) return
    setBusy(true)
    try {
      const textures = studio.collectForDownload()
      if (textures.length === 0) {
        notify('먼저 텍스처를 하나 이상 수정하거나 목록에 담아 주세요.', 'warning')
        return
      }
      const { buildResourcePack } = await import('../../../lib/resourcePackBuilder')
      const { blob, report } = await buildResourcePack({
        name: meta.name.trim() || '나의 리소스팩',
        description: meta.description,
        version,
        textures,
        icon: meta.icon,
        lookup: (id) => catalog.byId.get(id),
        mcmeta: (id) => catalog.getMcmeta(id),
      })
      downloadBlob(blob, `${safeFileName(meta.name, 'resourcepack')}.zip`)
      const included = textures.length - report.skipped.length
      if (report.skipped.length) {
        notify(
          `${included}개 텍스처로 팩을 만들었습니다. ${report.skipped.length}개는 ${version.id}에 없는 텍스처라 제외했어요: ${report.skipped
            .map((s) => s.textureId)
            .join(', ')}`,
          'warning',
        )
      } else {
        notify(`리소스팩 완성! 텍스처 ${included}개 · ${version.id} (포맷 ${formatPackFormat(version.resourcePack)})`, 'success')
      }
    } catch (err) {
      console.error(err)
      notify('압축 파일을 만드는 중 문제가 생겼습니다. 다시 시도해 주세요.', 'warning')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="panel p-4" aria-labelledby="cart-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="cart-title" className="panel-title">
            <ShoppingBasket className="size-3.5" aria-hidden />
            수정된 텍스처 목록
            <span className="rounded-full bg-grass-500/20 px-2 py-0.5 text-[10px] text-grass-300">{totalCount}</span>
          </h2>
          {items.length ? (
            <button
              type="button"
              className="text-xs text-ink-400 hover:text-redstone-400"
              onClick={() => {
                if (window.confirm('수정 목록을 모두 비울까요? (지금 편집 중인 그림은 남습니다)')) studio.clearCart()
              }}
            >
              모두 비우기
            </button>
          ) : null}
        </div>

        {totalCount === 0 ? (
          <p className="rounded-lg border border-dashed border-ink-600 px-3 py-5 text-center text-xs leading-relaxed text-ink-400">
            아직 담은 텍스처가 없습니다.
            <br />
            캔버스에 그린 뒤 <strong className="text-ink-200">"목록에 담기"</strong>를 누르거나
            <br />
            다른 항목을 고르면 자동으로 담깁니다.
          </p>
        ) : (
          <ul className="scrollbar-thin max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {pendingCurrent ? (
              <li className="flex items-center gap-2 rounded-lg border border-dashed border-gold-400/50 bg-gold-400/5 px-2 py-1.5 text-xs text-gold-400">
                <Pencil className="size-3.5 shrink-0" aria-hidden />
                <span className="flex-1 truncate">편집 중: {catalog.byId.get(current.textureId)?.nameKo ?? current.textureId} (다운로드 시 자동 포함)</span>
              </li>
            ) : null}
            {items.map(({ tex, def, name, url }) => {
              const locked = !def
              return (
                <li
                  key={tex.textureId}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                    tex.textureId === current.textureId ? 'border-grass-500/60 bg-grass-500/5' : 'border-ink-700 bg-ink-900/60'
                  }`}
                >
                  <span className="checkerboard flex size-8 shrink-0 items-center justify-center rounded">
                    <img src={url} alt="" className="pixelated size-6 object-contain" />
                  </span>
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => studio.selectTexture(tex.textureId)}>
                    <span className="block truncate text-sm text-ink-100">{name}</span>
                    <span className={`block text-[10px] ${locked ? 'text-gold-400' : 'text-ink-400'}`}>
                      {tex.width}×{tex.height}
                      {locked ? ` · ${version.id}에 없음(제외됨)` : ''}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => studio.removeFromCart(tex.textureId)}
                    className="rounded p-1 text-ink-400 hover:bg-ink-700 hover:text-redstone-400"
                    aria-label={`${name} 목록에서 빼기`}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="panel space-y-3 p-4" aria-labelledby="pack-info-title">
        <h2 id="pack-info-title" className="panel-title">
          <PackageOpen className="size-3.5" aria-hidden />
          팩 정보
        </h2>
        <label className="block space-y-1">
          <span className="text-xs text-ink-300">팩 이름 (파일 이름)</span>
          <input
            className="input"
            value={meta.name}
            maxLength={48}
            onChange={(e) => setMeta({ ...meta, name: e.target.value })}
            placeholder="나의 리소스팩"
          />
        </label>
        <label className="block space-y-1">
          <span className="flex justify-between text-xs text-ink-300">
            설명 (게임 팩 목록에 표시)
            <span className="text-ink-500">{meta.description.length}/120</span>
          </span>
          <textarea
            className="input min-h-16 resize-none"
            value={meta.description}
            maxLength={120}
            onChange={(e) => setMeta({ ...meta, description: e.target.value })}
            placeholder="예: 반짝이는 다이아 무기 팩"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-ink-300">팩 아이콘 (pack.png)</span>
          <select className="input cursor-pointer" value={meta.icon} onChange={(e) => setMeta({ ...meta, icon: e.target.value })}>
            <option value="auto">자동 — 수정한 텍스처 최대 4개 콜라주</option>
            {items.map(({ tex, name }) => (
              <option key={tex.textureId} value={tex.textureId}>
                {name} 하나로
              </option>
            ))}
          </select>
        </label>

        <div className="rounded-lg bg-ink-900/70 px-3 py-2 text-xs text-ink-300">
          대상: <strong className="text-ink-100">Java {version.id}</strong> · 포맷{' '}
          <strong className="text-grass-300">{formatPackFormat(version.resourcePack)}</strong>
        </div>

        <button type="button" className="btn-primary w-full py-3 text-base" onClick={handleDownload} disabled={busy}>
          {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
          {busy ? '압축하는 중…' : '.zip 다운로드'}
        </button>

        <button
          type="button"
          onClick={() => setShowTree((s) => !s)}
          className="flex w-full items-center gap-1.5 text-xs text-ink-400 hover:text-ink-200"
          aria-expanded={showTree}
        >
          <FolderTree className="size-3.5" aria-hidden />
          zip 안 폴더 구조 {showTree ? '숨기기' : '보기'}
        </button>
        {showTree ? (
          <pre className="scrollbar-thin max-h-48 overflow-auto rounded-lg bg-ink-950 p-3 font-mono text-[10.5px] leading-relaxed text-ink-300">
            {[
              `${safeFileName(meta.name, 'resourcepack')}.zip`,
              '├─ pack.mcmeta',
              `│   ${JSON.stringify(buildPackMcmeta(version, '…').pack).replace('"description":"…",', '')}`,
              '├─ pack.png  (128×128)',
              '├─ README.txt',
              ...treeFiles.map((f, i) => `${i === treeFiles.length - 1 ? '└─' : '├─'} ${f}`),
            ].join('\n')}
          </pre>
        ) : null}
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-400">
          <Trash className="mt-0.5 size-3 shrink-0" aria-hidden />
          작업 내용은 이 브라우저에만 자동 저장됩니다. 브라우저 데이터를 지우면 사라지니 완성본은 꼭 내려받아 두세요.
        </p>
      </section>
    </>
  )
}
