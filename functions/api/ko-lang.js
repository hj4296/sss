/**
 * Cloudflare Pages Function: GET /api/ko-lang?index=<모장 에셋 인덱스 주소>
 *
 * 모장의 한국어 이름 파일(ko_kr.json)이 있는 서버(resources.download.minecraft.net)는
 * 다른 사이트의 브라우저 요청(CORS)을 허용하지 않아서, 이 함수가 같은 주소(우리 사이트)에서 대신 받아 줍니다.
 * - 모장 공식 에셋 인덱스 주소만 받고, 그 안의 ko_kr.json 하나만 돌려주므로 아무 파일이나 중계하지 않습니다.
 * - 결과는 클라우드플레어 캐시에 저장되어 모장 서버에 반복 요청하지 않습니다.
 */
const INDEX_RE = /^https:\/\/piston-meta\.mojang\.com\/v1\/packages\/[0-9a-f]{40}\/[\w.-]+\.json$/

export async function onRequestGet({ request }) {
  const index = new URL(request.url).searchParams.get('index') || ''
  if (!INDEX_RE.test(index)) return new Response('잘못된 요청', { status: 400 })

  const idxRes = await fetch(index, { cf: { cacheTtl: 604800, cacheEverything: true } })
  if (!idxRes.ok) return new Response('에셋 인덱스를 받지 못했습니다', { status: 502 })
  const idx = await idxRes.json()
  const hash = idx?.objects?.['minecraft/lang/ko_kr.json']?.hash
  if (!/^[0-9a-f]{40}$/.test(hash || '')) return new Response('한국어 파일이 없습니다', { status: 404 })

  const langRes = await fetch(`https://resources.download.minecraft.net/${hash.slice(0, 2)}/${hash}`, {
    cf: { cacheTtl: 2592000, cacheEverything: true },
  })
  if (!langRes.ok) return new Response('한국어 파일을 받지 못했습니다', { status: 502 })

  return new Response(langRes.body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // 해시 기반 파일이라 내용이 바뀌지 않음
      'Cache-Control': 'public, max-age=2592000, immutable',
    },
  })
}
