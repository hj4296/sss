import { useEffect, useRef } from 'react'
import { SITE } from '../config/site'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

/**
 * 광고 자리.
 * - 애드센스 게시자 ID(SITE.adsenseClient)와 광고 단위 ID(slot)가 둘 다 있을 때만 실제 광고를 표시합니다.
 * - 그 전에는 아무것도 그리지 않습니다 (심사 때 빈 광고 자리 문구가 보이지 않도록).
 * - 광고 단위 없이 "자동 광고"만 쓸 경우 이 컴포넌트는 필요 없습니다 (head 의 애드센스 코드만으로 동작).
 */
export function AdSlot({ slot, className = '' }: { slot?: string; className?: string }) {
  const ref = useRef<HTMLModElement>(null)
  const enabled = !!SITE.adsenseClient && !!slot
  useEffect(() => {
    if (!enabled || !ref.current || ref.current.dataset.loaded) return
    ref.current.dataset.loaded = '1'
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      /* 광고 차단기 등 */
    }
  }, [enabled])
  if (!enabled) return null
  return (
    <aside aria-label="광고" className={className}>
      <ins
        ref={ref}
        className="adsbygoogle block"
        data-ad-client={SITE.adsenseClient}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  )
}
