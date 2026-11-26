import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_TEXTURE_ID, getTexture } from '../data/textureCatalog'
import {
  alphaOf,
  downscale,
  floodFill,
  imageFileToPixels,
  linePoints,
  pixelMapToPixels,
  pixelsEqual,
  upscale,
} from '../lib/pixels'
import type { EditedTexture, PixelTool, RGBA } from '../types'
import { usePersistentState } from './usePersistentState'

export interface WorkingTexture {
  textureId: string
  scale: 1 | 2
  width: number
  height: number
  pixels: RGBA[]
}

export interface PackMeta {
  name: string
  description: string
  icon: 'auto' | string
}

interface Prefs {
  scale: 1 | 2
  grid: boolean
  mirror: boolean
  color: RGBA
  recent: RGBA[]
}

const HISTORY_LIMIT = 100

export function starterFor(textureId: string, scale: 1 | 2): WorkingTexture {
  const def = getTexture(textureId) ?? getTexture(DEFAULT_TEXTURE_ID)!
  const base = pixelMapToPixels(def.pixels)
  return {
    textureId: def.id,
    scale,
    width: def.width * scale,
    height: def.height * scale,
    pixels: upscale(base, def.width, def.height, scale),
  }
}

export function fitZoom(w: number, h: number): number {
  return Math.max(6, Math.min(48, Math.floor(400 / Math.max(w, h))))
}

const isValidTexture = (v: unknown): v is WorkingTexture => {
  if (!v || typeof v !== 'object') return false
  const t = v as WorkingTexture
  const def = getTexture(t.textureId)
  return (
    !!def &&
    (t.scale === 1 || t.scale === 2) &&
    t.width === def.width * t.scale &&
    t.height === def.height * t.scale &&
    Array.isArray(t.pixels) &&
    t.pixels.length === t.width * t.height
  )
}

const isValidCart = (v: unknown): v is Record<string, EditedTexture> =>
  !!v && typeof v === 'object' && Object.values(v as object).every((t) => isValidTexture(t))

const isValidMeta = (v: unknown): v is PackMeta =>
  !!v && typeof v === 'object' && typeof (v as PackMeta).name === 'string' && typeof (v as PackMeta).description === 'string'

const isValidPrefs = (v: unknown): v is Prefs =>
  !!v && typeof v === 'object' && Array.isArray((v as Prefs).recent) && typeof (v as Prefs).color === 'number'

type Notify = (message: string, kind?: 'success' | 'info' | 'warning') => void

export function useResourceStudio(notify: Notify) {
  const [cart, setCart] = usePersistentState<Record<string, EditedTexture>>('pf.rp.cart.v1', {}, isValidCart)
  const [meta, setMeta] = usePersistentState<PackMeta>(
    'pf.rp.meta.v1',
    { name: '나의 첫 리소스팩', description: '', icon: 'auto' },
    isValidMeta,
  )
  const [prefs, setPrefs] = usePersistentState<Prefs>(
    'pf.rp.prefs.v1',
    { scale: 1, grid: true, mirror: false, color: 0x5ce8d6ff, recent: [] },
    isValidPrefs,
  )
  const [current, setCurrent] = usePersistentState<WorkingTexture>(
    'pf.rp.current.v1',
    () => starterFor(DEFAULT_TEXTURE_ID, 1),
    isValidTexture,
  )
  const [tool, setTool] = useState<PixelTool>('pencil')
  const [zoom, setZoom] = useState(() => fitZoom(current.width, current.height))

  // 최신 값 참조 (포인터 이벤트 콜백에서 사용)
  const currentRef = useRef(current)
  const cartRef = useRef(cart)
  const prefsRef = useRef(prefs)
  useEffect(() => {
    currentRef.current = current
    cartRef.current = cart
    prefsRef.current = prefs
  })

  // ── 실행 취소 / 다시 실행 ─────────────────────────────
  const past = useRef<WorkingTexture[]>([])
  const future = useRef<WorkingTexture[]>([])
  const [historyTick, setHistoryTick] = useState(0)

  const pushHistory = useCallback((snapshot: WorkingTexture) => {
    past.current.push(snapshot)
    if (past.current.length > HISTORY_LIMIT) past.current.shift()
    future.current = []
    setHistoryTick((t) => t + 1)
  }, [])

  const resetHistory = useCallback(() => {
    past.current = []
    future.current = []
    setHistoryTick((t) => t + 1)
  }, [])

  const undo = useCallback(() => {
    const prev = past.current.pop()
    if (!prev) return
    future.current.push(currentRef.current)
    setCurrent(prev)
    setHistoryTick((t) => t + 1)
  }, [setCurrent])

  const redo = useCallback(() => {
    const next = future.current.pop()
    if (!next) return
    past.current.push(currentRef.current)
    setCurrent(next)
    setHistoryTick((t) => t + 1)
  }, [setCurrent])

  // ── 기준 이미지와 비교해 "저장 안 된 변경" 판단 ───────────
  const reference = useMemo(() => {
    const saved = cart[current.textureId]
    if (saved && saved.scale === current.scale) return saved.pixels
    return starterFor(current.textureId, current.scale).pixels
  }, [cart, current.textureId, current.scale])
  const isDirty = !pixelsEqual(current.pixels, reference)
  const isInCart = current.textureId in cart

  const addRecent = useCallback(
    (color: RGBA) => {
      if (alphaOf(color) === 0) return
      setPrefs((p) => ({ ...p, recent: [color, ...p.recent.filter((c) => c !== color)].slice(0, 12) }))
    },
    [setPrefs],
  )

  const commitToCart = useCallback(
    (silent = false) => {
      const cur = currentRef.current
      setCart((c) => ({ ...c, [cur.textureId]: { ...cur, pixels: cur.pixels.slice(), updatedAt: Date.now() } }))
      if (!silent) notify(`"${getTexture(cur.textureId)?.nameKo}"을(를) 수정 목록에 담았습니다.`, 'success')
    },
    [setCart, notify],
  )

  const selectTexture = useCallback(
    (id: string) => {
      const cur = currentRef.current
      if (id === cur.textureId) return
      const saved = cartRef.current[cur.textureId]
      const ref =
        saved && saved.scale === cur.scale ? saved.pixels : starterFor(cur.textureId, cur.scale).pixels
      if (!pixelsEqual(cur.pixels, ref)) {
        setCart((c) => ({ ...c, [cur.textureId]: { ...cur, pixels: cur.pixels.slice(), updatedAt: Date.now() } }))
        notify(`변경한 "${getTexture(cur.textureId)?.nameKo}"을(를) 수정 목록에 자동으로 담았습니다.`, 'info')
      }
      const fromCart = cartRef.current[id]
      const next: WorkingTexture = fromCart
        ? {
            textureId: fromCart.textureId,
            scale: fromCart.scale,
            width: fromCart.width,
            height: fromCart.height,
            pixels: fromCart.pixels.slice(),
          }
        : starterFor(id, prefsRef.current.scale)
      setCurrent(next)
      setZoom(fitZoom(next.width, next.height))
      resetHistory()
    },
    [setCart, setCurrent, resetHistory, notify],
  )

  // ── 그리기 ────────────────────────────────────────
  const stroke = useRef<{ erase: boolean; color: RGBA; last: [number, number]; before: WorkingTexture } | null>(null)

  const paint = useCallback(
    (points: [number, number][], color: RGBA) => {
      const mirror = prefsRef.current.mirror
      setCurrent((cur) => {
        const px = cur.pixels.slice()
        let changed = false
        for (const [x, y] of points) {
          const targets: [number, number][] = mirror ? [[x, y], [cur.width - 1 - x, y]] : [[x, y]]
          for (const [tx, ty] of targets) {
            if (tx < 0 || ty < 0 || tx >= cur.width || ty >= cur.height) continue
            const i = ty * cur.width + tx
            if (px[i] !== color) {
              px[i] = color
              changed = true
            }
          }
        }
        return changed ? { ...cur, pixels: px } : cur
      })
    },
    [setCurrent],
  )

  const pointerDown = useCallback(
    (x: number, y: number, button: number) => {
      const cur = currentRef.current
      const p = prefsRef.current
      const activeTool: PixelTool = button === 2 ? 'eraser' : tool
      if (activeTool === 'eyedropper') {
        const c = cur.pixels[y * cur.width + x]
        if (alphaOf(c) === 0) {
          notify('투명한 칸에서는 색을 가져올 수 없습니다.', 'info')
          return
        }
        setPrefs((pr) => ({ ...pr, color: c }))
        setTool('pencil')
        return
      }
      if (activeTool === 'fill') {
        let next = floodFill(cur.pixels, cur.width, cur.height, x, y, p.color)
        if (p.mirror) {
          const mx = cur.width - 1 - x
          const again = floodFill(next ?? cur.pixels, cur.width, cur.height, mx, y, p.color)
          if (again) next = again
        }
        if (next) {
          pushHistory(cur)
          setCurrent({ ...cur, pixels: next })
          addRecent(p.color)
        }
        return
      }
      const erase = activeTool === 'eraser'
      const color = erase ? 0 : p.color
      stroke.current = { erase, color, last: [x, y], before: cur }
      paint([[x, y]], color)
    },
    [tool, notify, setPrefs, pushHistory, setCurrent, addRecent, paint],
  )

  const pointerMove = useCallback(
    (x: number, y: number) => {
      const s = stroke.current
      if (!s) return
      if (s.last[0] === x && s.last[1] === y) return
      paint(linePoints(s.last[0], s.last[1], x, y), s.color)
      s.last = [x, y]
    },
    [paint],
  )

  const pointerUp = useCallback(() => {
    const s = stroke.current
    if (!s) return
    stroke.current = null
    if (!pixelsEqual(s.before.pixels, currentRef.current.pixels)) {
      pushHistory(s.before)
      if (!s.erase) addRecent(s.color)
    }
  }, [pushHistory, addRecent])

  // ── 편집 명령 ────────────────────────────────────
  const setScale = useCallback(
    (scale: 1 | 2) => {
      const cur = currentRef.current
      if (cur.scale === scale) return
      const def = getTexture(cur.textureId)!
      const pixels =
        scale === 2
          ? upscale(cur.pixels, cur.width, cur.height, 2)
          : downscale(cur.pixels, cur.width, cur.height, 2)
      if (scale === 1) notify('해상도를 낮추면 2x2 칸 중 왼쪽 위 색만 남습니다. 실행 취소(Ctrl+Z)로 되돌릴 수 있어요.', 'warning')
      pushHistory(cur)
      const next = { ...cur, scale, width: def.width * scale, height: def.height * scale, pixels }
      setCurrent(next)
      setPrefs((p) => ({ ...p, scale }))
      setZoom(fitZoom(next.width, next.height))
    },
    [notify, pushHistory, setCurrent, setPrefs],
  )

  const resetToStarter = useCallback(() => {
    const cur = currentRef.current
    pushHistory(cur)
    setCurrent(starterFor(cur.textureId, cur.scale))
    notify('기본 스타터 도트로 되돌렸습니다.', 'info')
  }, [pushHistory, setCurrent, notify])

  const clearCanvas = useCallback(() => {
    const cur = currentRef.current
    pushHistory(cur)
    setCurrent({ ...cur, pixels: new Array(cur.width * cur.height).fill(0) })
  }, [pushHistory, setCurrent])

  const flipHorizontal = useCallback(() => {
    const cur = currentRef.current
    const px = cur.pixels.slice()
    for (let y = 0; y < cur.height; y++)
      for (let x = 0; x < cur.width; x++) px[y * cur.width + x] = cur.pixels[y * cur.width + (cur.width - 1 - x)]
    pushHistory(cur)
    setCurrent({ ...cur, pixels: px })
  }, [pushHistory, setCurrent])

  const importImage = useCallback(
    async (file: File) => {
      const cur = currentRef.current
      try {
        const pixels = await imageFileToPixels(file, cur.width, cur.height)
        pushHistory(cur)
        setCurrent({ ...cur, pixels })
        notify(`이미지를 ${cur.width}×${cur.height} 크기로 맞춰 불러왔습니다.`, 'success')
      } catch {
        notify('이미지를 읽지 못했습니다. PNG·JPG·GIF·WEBP 파일인지 확인해 주세요.', 'warning')
      }
    },
    [pushHistory, setCurrent, notify],
  )

  const removeFromCart = useCallback(
    (id: string) => setCart((c) => {
      const next = { ...c }
      delete next[id]
      return next
    }),
    [setCart],
  )

  const clearCart = useCallback(() => setCart({}), [setCart])

  /** 다운로드 직전: 작업 중 변경이 있으면 목록에 포함해서 반환 */
  const collectForDownload = useCallback((): EditedTexture[] => {
    const cur = currentRef.current
    const list = { ...cartRef.current }
    const saved = list[cur.textureId]
    const ref = saved && saved.scale === cur.scale ? saved.pixels : starterFor(cur.textureId, cur.scale).pixels
    if (!pixelsEqual(cur.pixels, ref)) {
      const entry: EditedTexture = { ...cur, pixels: cur.pixels.slice(), updatedAt: Date.now() }
      list[cur.textureId] = entry
      setCart((c) => ({ ...c, [cur.textureId]: entry }))
    }
    return Object.values(list).sort((a, b) => a.updatedAt - b.updatedAt)
  }, [setCart])

  return {
    // 상태
    current,
    def: getTexture(current.textureId)!,
    cart,
    meta,
    prefs,
    tool,
    zoom,
    isDirty,
    isInCart,
    canUndo: historyTick >= 0 && past.current.length > 0,
    canRedo: historyTick >= 0 && future.current.length > 0,
    // 설정 변경
    setMeta,
    setTool,
    setZoom,
    setColor: (color: RGBA) => setPrefs((p) => ({ ...p, color })),
    setGrid: (grid: boolean) => setPrefs((p) => ({ ...p, grid })),
    setMirror: (mirror: boolean) => setPrefs((p) => ({ ...p, mirror })),
    // 동작
    selectTexture,
    pointerDown,
    pointerMove,
    pointerUp,
    undo,
    redo,
    setScale,
    resetToStarter,
    clearCanvas,
    flipHorizontal,
    importImage,
    commitToCart,
    removeFromCart,
    clearCart,
    collectForDownload,
  }
}

export type ResourceStudio = ReturnType<typeof useResourceStudio>
