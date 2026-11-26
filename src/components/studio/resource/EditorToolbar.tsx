import {
  ArrowLeftRight,
  Ellipsis,
  Eraser,
  Grid3x3,
  ImageDown,
  ImageUp,
  PaintBucket,
  Pencil,
  Pipette,
  Redo2,
  RotateCcw,
  SquareSplitHorizontal,
  Trash,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { PixelTool } from '../../../types'

interface EditorToolbarProps {
  tool: PixelTool
  onTool: (tool: PixelTool) => void
  mirror: boolean
  onMirror: (on: boolean) => void
  grid: boolean
  onGrid: (on: boolean) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  zoom: number
  onZoom: (delta: number) => void
  scale: 1 | 2
  baseSize: string
  onScale: (scale: 1 | 2) => void
  onImport: (file: File) => void
  onReset: () => void
  onClear: () => void
  onFlip: () => void
  onExportPng: () => void
}

const TOOLS: { id: PixelTool; label: string; key: string; icon: ReactNode }[] = [
  { id: 'pencil', label: '연필', key: 'B', icon: <Pencil className="size-4" /> },
  { id: 'eraser', label: '지우개', key: 'E', icon: <Eraser className="size-4" /> },
  { id: 'fill', label: '페인트 통', key: 'G', icon: <PaintBucket className="size-4" /> },
  { id: 'eyedropper', label: '스포이드', key: 'I', icon: <Pipette className="size-4" /> },
]

function IconButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex size-9 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
        active
          ? 'border-grass-500 bg-grass-500/20 text-grass-300'
          : 'border-transparent text-ink-200 hover:border-ink-600 hover:bg-ink-700 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}

const Divider = () => <span className="mx-1 h-6 w-px bg-ink-600" aria-hidden />

export function EditorToolbar(p: EditorToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [menuOpen])

  const menuItem = (icon: ReactNode, label: string, action: () => void, danger = false) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        setMenuOpen(false)
        action()
      }}
      className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm ${
        danger ? 'text-redstone-400 hover:bg-red-500/10' : 'text-ink-100 hover:bg-ink-700'
      }`}
    >
      {icon}
      {label}
    </button>
  )

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-ink-700 bg-ink-850 p-1.5" role="toolbar" aria-label="그리기 도구">
      {TOOLS.map((t) => (
        <IconButton key={t.id} label={`${t.label} (${t.key})`} active={p.tool === t.id} onClick={() => p.onTool(t.id)}>
          {t.icon}
        </IconButton>
      ))}
      <IconButton label="좌우 대칭 그리기 (M)" active={p.mirror} onClick={() => p.onMirror(!p.mirror)}>
        <SquareSplitHorizontal className="size-4" />
      </IconButton>
      <Divider />
      <IconButton label="실행 취소 (Ctrl+Z)" disabled={!p.canUndo} onClick={p.onUndo}>
        <Undo2 className="size-4" />
      </IconButton>
      <IconButton label="다시 실행 (Ctrl+Y)" disabled={!p.canRedo} onClick={p.onRedo}>
        <Redo2 className="size-4" />
      </IconButton>
      <Divider />
      <IconButton label="격자 켜기/끄기 (#)" active={p.grid} onClick={() => p.onGrid(!p.grid)}>
        <Grid3x3 className="size-4" />
      </IconButton>
      <IconButton label="축소 (-)" onClick={() => p.onZoom(-1)}>
        <ZoomOut className="size-4" />
      </IconButton>
      <span className="w-12 text-center font-mono text-xs text-ink-300 tabular-nums" aria-live="polite">
        ×{p.zoom}
      </span>
      <IconButton label="확대 (+)" onClick={() => p.onZoom(1)}>
        <ZoomIn className="size-4" />
      </IconButton>
      <Divider />
      <div className="flex rounded-lg border border-ink-600 p-0.5" role="radiogroup" aria-label="해상도">
        {([1, 2] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={p.scale === s}
            onClick={() => p.onScale(s)}
            className={`rounded-md px-2 py-1 text-xs font-bold ${
              p.scale === s ? 'bg-ink-600 text-white' : 'text-ink-300 hover:text-white'
            }`}
            title={s === 1 ? '기본 해상도' : '2배 해상도 (HD)'}
          >
            {s === 1 ? p.baseSize : `${s}x HD`}
          </button>
        ))}
      </div>

      <div className="relative ml-auto" ref={menuRef}>
        <IconButton label="더보기" active={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
          <Ellipsis className="size-4" />
        </IconButton>
        {menuOpen ? (
          <div role="menu" className="absolute top-11 right-0 z-30 w-56 rounded-xl border border-ink-600 bg-ink-800 p-1.5 shadow-2xl shadow-black/50">
            {menuItem(<ArrowLeftRight className="size-4" />, '좌우 뒤집기', p.onFlip)}
            {menuItem(<ImageDown className="size-4" />, '이 텍스처만 PNG로 저장', p.onExportPng)}
            {menuItem(<ImageUp className="size-4" />, '외부 이미지 불러오기', () => fileRef.current?.click())}
            <div className="my-1 h-px bg-ink-600" />
            {menuItem(<RotateCcw className="size-4" />, '스타터 도트로 되돌리기', p.onReset)}
            {menuItem(<Trash className="size-4" />, '캔버스 전체 지우기', p.onClear, true)}
          </div>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) p.onImport(f)
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
