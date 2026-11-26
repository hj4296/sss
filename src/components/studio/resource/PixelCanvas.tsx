import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { pixelsToCanvas, setupHiDpiCanvas } from '../../../lib/canvasDraw'
import type { PixelTool, RGBA } from '../../../types'

interface PixelCanvasProps {
  width: number
  height: number
  pixels: readonly RGBA[]
  zoom: number
  grid: boolean
  mirror: boolean
  tool: PixelTool
  onPointerDown: (x: number, y: number, button: number) => void
  onPointerMove: (x: number, y: number) => void
  onPointerUp: () => void
  onZoom: (delta: number) => void
}

const CURSORS: Record<PixelTool, string> = {
  pencil: 'crosshair',
  eraser: 'cell',
  fill: 'copy',
  eyedropper: 'alias',
}

/** 실시간 픽셀 아트 캔버스 (격자 · 대칭선 · 마우스 위치 표시) */
export function PixelCanvas(props: PixelCanvasProps) {
  const { width, height, pixels, zoom, grid, mirror, tool } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hover, setHover] = useState<[number, number] | null>(null)
  const drawing = useRef(false)

  const source = useMemo(() => pixelsToCanvas(pixels, width, height), [pixels, width, height])
  const cssW = width * zoom
  const cssH = height * zoom

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupHiDpiCanvas(canvas, cssW, cssH)
    if (!ctx) return

    // 투명 배경 체크무늬
    const cs = Math.max(4, zoom / 2)
    for (let y = 0; y < cssH; y += cs) {
      for (let x = 0; x < cssW; x += cs) {
        ctx.fillStyle = (Math.floor(x / cs) + Math.floor(y / cs)) % 2 === 0 ? '#2a3244' : '#353f55'
        ctx.fillRect(x, y, cs, cs)
      }
    }
    ctx.drawImage(source, 0, 0, cssW, cssH)

    if (grid && zoom >= 6) {
      ctx.lineWidth = 1
      for (let x = 1; x < width; x++) {
        ctx.strokeStyle = x % 8 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.09)'
        ctx.beginPath()
        ctx.moveTo(x * zoom + 0.5, 0)
        ctx.lineTo(x * zoom + 0.5, cssH)
        ctx.stroke()
      }
      for (let y = 1; y < height; y++) {
        ctx.strokeStyle = y % 8 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.09)'
        ctx.beginPath()
        ctx.moveTo(0, y * zoom + 0.5)
        ctx.lineTo(cssW, y * zoom + 0.5)
        ctx.stroke()
      }
    }

    if (mirror) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.9)'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.beginPath()
      ctx.moveTo(cssW / 2, 0)
      ctx.lineTo(cssW / 2, cssH)
      ctx.stroke()
      ctx.setLineDash([])
    }

    if (hover) {
      const cells: [number, number][] = [hover]
      if (mirror) cells.push([width - 1 - hover[0], hover[1]])
      cells.forEach(([hx, hy], i) => {
        ctx.strokeStyle = i === 0 ? 'rgba(255,255,255,0.95)' : 'rgba(34, 211, 238, 0.85)'
        ctx.lineWidth = 2
        ctx.strokeRect(hx * zoom + 1, hy * zoom + 1, zoom - 2, zoom - 2)
      })
    }
  }, [source, cssW, cssH, zoom, grid, mirror, hover, width, height])

  const cellAt = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * width)
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * height)
    return [Math.min(width - 1, Math.max(0, x)), Math.min(height - 1, Math.max(0, y))]
  }

  // Ctrl + 휠 확대/축소 (페이지 스크롤과 충돌하지 않도록 passive: false)
  const onZoomRef = useRef(props.onZoom)
  useEffect(() => {
    onZoomRef.current = props.onZoom
  })
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      onZoomRef.current(e.deltaY < 0 ? 1 : -1)
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`${width}×${height} 픽셀 편집 캔버스`}
      className="block touch-none rounded-md shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_20px_50px_-20px_rgba(0,0,0,0.8)]"
      style={{ cursor: CURSORS[tool] }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.button !== 2) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drawing.current = true
        const [x, y] = cellAt(e)
        setHover([x, y])
        props.onPointerDown(x, y, e.button)
      }}
      onPointerMove={(e) => {
        const [x, y] = cellAt(e)
        setHover((h) => (h && h[0] === x && h[1] === y ? h : [x, y]))
        if (drawing.current) props.onPointerMove(x, y)
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
        drawing.current = false
        props.onPointerUp()
      }}
      onPointerCancel={() => {
        drawing.current = false
        props.onPointerUp()
      }}
      onPointerLeave={() => {
        if (!drawing.current) setHover(null)
      }}
    />
  )
}
