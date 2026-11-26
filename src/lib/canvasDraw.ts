import type { RGBA } from '../types'

/** RGBA 배열 → 원본 크기 캔버스 (drawImage 로 확대해 쓰기 위함) */
export function pixelsToCanvas(pixels: readonly RGBA[], width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const img = ctx.createImageData(width, height)
  for (let i = 0; i < pixels.length; i++) {
    const c = pixels[i] >>> 0
    img.data[i * 4] = (c >>> 24) & 0xff
    img.data[i * 4 + 1] = (c >>> 16) & 0xff
    img.data[i * 4 + 2] = (c >>> 8) & 0xff
    img.data[i * 4 + 3] = c & 0xff
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

/** 고해상도 화면 대응: CSS 크기 × devicePixelRatio 로 캔버스 버퍼 설정 */
export function setupHiDpiCanvas(canvas: HTMLCanvasElement, cssWidth: number, cssHeight: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3)
  const w = Math.round(cssWidth * dpr)
  const h = Math.round(cssHeight * dpr)
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  canvas.style.width = `${cssWidth}px`
  canvas.style.height = `${cssHeight}px`
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = false
  }
  return ctx
}
