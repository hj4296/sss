import { useCallback, useEffect, useRef, useState } from 'react'
import type { VanillaCatalog } from '../lib/vanilla/catalog'
import { loadVanillaFromFile, loadVanillaVersion, type LoadProgress } from '../lib/vanilla/loader'

export type CatalogState =
  | { status: 'idle' }
  | { status: 'loading'; progress: LoadProgress }
  | { status: 'ready'; catalog: VanillaCatalog }
  | { status: 'error'; message: string }

/**
 * 선택한 버전의 게임 텍스처 목록.
 * 버전이 바뀌면 자동으로 다시 불러오고, 실패하면 재시도·내 jar 파일 선택을 제공합니다.
 */
export function useVanillaCatalog(versionId: string, enabled: boolean) {
  const [state, setState] = useState<CatalogState>({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)
  const requestId = useRef(0)
  const current = useRef<VanillaCatalog | null>(null)

  const accept = useCallback((catalog: VanillaCatalog) => {
    if (current.current && current.current !== catalog) current.current.dispose()
    current.current = catalog
    setState({ status: 'ready', catalog })
  }, [])

  useEffect(() => {
    if (!enabled) return
    if (current.current?.versionId === versionId) {
      setState({ status: 'ready', catalog: current.current })
      return
    }
    const id = ++requestId.current
    setState({ status: 'loading', progress: { stage: '준비 중', loadedBytes: 0, totalBytes: 0 } })
    loadVanillaVersion(versionId, (progress) => {
      if (id === requestId.current) setState({ status: 'loading', progress })
    })
      .then((catalog) => {
        if (id === requestId.current) accept(catalog)
        else catalog.dispose()
      })
      .catch((err: unknown) => {
        if (id !== requestId.current) return
        console.error(err)
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : '게임 텍스처를 불러오지 못했습니다.',
        })
      })
  }, [versionId, attempt, accept, enabled])

  /** 내 컴퓨터의 .jar 로 불러오기. 성공하면 jar 의 실제 버전 id 를 돌려줌 */
  const loadFromFile = useCallback(
    async (file: File): Promise<string> => {
      const id = ++requestId.current
      setState({ status: 'loading', progress: { stage: '내 게임 파일 읽는 중', loadedBytes: 0, totalBytes: 0 } })
      try {
        const catalog = await loadVanillaFromFile(file, (progress) => {
          if (id === requestId.current) setState({ status: 'loading', progress })
        })
        if (id === requestId.current) accept(catalog)
        return catalog.versionId
      } catch (err) {
        if (id === requestId.current)
          setState({ status: 'error', message: err instanceof Error ? err.message : '파일을 읽지 못했습니다.' })
        throw err
      }
    },
    [accept],
  )

  return { state, retry: () => setAttempt((a) => a + 1), loadFromFile }
}
