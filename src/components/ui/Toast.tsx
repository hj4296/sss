import { CircleCheck, Info, TriangleExclamationPoint, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

type ToastKind = 'success' | 'info' | 'warning'
interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), [])

  const push = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = nextId.current++
      setItems((list) => [...list.slice(-3), { id, kind, message }])
      window.setTimeout(() => dismiss(id), kind === 'warning' ? 6500 : 3800)
    },
    [dismiss],
  )

  const icons = useMemo(
    () => ({
      success: <CircleCheck className="size-5 shrink-0 text-grass-400" aria-hidden />,
      info: <Info className="size-5 shrink-0 text-diamond-400" aria-hidden />,
      warning: <TriangleExclamationPoint className="size-5 shrink-0 text-gold-400" aria-hidden />,
    }),
    [],
  )

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4"
        role="status"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border border-ink-600 bg-ink-800/95 px-4 py-3 text-sm shadow-2xl shadow-black/40 backdrop-blur"
          >
            {icons[t.kind]}
            <p className="flex-1 leading-relaxed text-ink-100">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="rounded p-0.5 text-ink-400 hover:text-white"
              aria-label="알림 닫기"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
