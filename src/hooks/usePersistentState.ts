import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

/**
 * localStorage 에 자동 저장되는 상태.
 * 시크릿 창·저장소 차단 등으로 접근이 실패해도 앱은 정상 동작합니다(메모리 상태로만 유지).
 */
export function usePersistentState<T>(
  key: string,
  initial: T | (() => T),
  validate?: (value: unknown) => value is T,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const fallback = typeof initial === 'function' ? (initial as () => T)() : initial
    try {
      const raw = window.localStorage.getItem(key)
      if (raw == null) return fallback
      const parsed: unknown = JSON.parse(raw)
      if (validate && !validate(parsed)) return fallback
      return parsed as T
    } catch {
      return fallback
    }
  })

  const latest = useRef(state)
  const dirty = useRef(false)

  // 연속 입력(드래그 등)은 잠깐 모았다가 한 번에 저장
  useEffect(() => {
    latest.current = state
    dirty.current = true
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(state))
        dirty.current = false
      } catch {
        /* 저장 공간 부족·차단 시 무시 */
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [key, state])

  // 탭을 닫거나 화면을 떠날 때 남은 변경을 즉시 저장
  useEffect(() => {
    const flush = () => {
      if (!dirty.current) return
      try {
        window.localStorage.setItem(key, JSON.stringify(latest.current))
        dirty.current = false
      } catch {
        /* 무시 */
      }
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [key])

  return [state, setState]
}
