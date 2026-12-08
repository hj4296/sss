/**
 * 정적 페이지 미리 만들기 (npm run build 마지막 단계).
 *
 * - 모든 주소를 HTML 로 미리 그려 dist/ 에 저장합니다 (예: /guides/apply-resource-pack → dist/guides/apply-resource-pack.html).
 *   Cloudflare Pages 는 /guides/apply-resource-pack 요청에 이 파일을 그대로 보냅니다.
 * - 없는 주소용 404.html 을 만들어 진짜 404 상태 코드를 돌려주게 합니다.
 * - src/config/site.ts 의 주소로 sitemap.xml · robots.txt 를, 애드센스 ID 가 있으면 ads.txt 와 광고 코드를 만듭니다.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const dist = path.join(root, 'dist')
const ssrDir = path.join(root, 'dist-ssr')
const { render, allRoutes, PAGES, SITE } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href)

const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const today = new Date().toISOString().slice(0, 10)

function htmlFor(meta, body, { noindex = false } = {}) {
  const title = `${meta.title} · ${SITE.name}`
  const url = `${SITE.url}${meta.path === '/' ? '/' : meta.path}`
  let out = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
  const head = [
    noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`,
    noindex ? '' : `<meta property="og:url" content="${esc(url)}" />`,
    SITE.naverSiteVerification ? `<meta name="naver-site-verification" content="${esc(SITE.naverSiteVerification)}" />` : '',
    SITE.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(SITE.googleSiteVerification)}" />` : '',
    SITE.adsenseClient
      ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(SITE.adsenseClient)}" crossorigin="anonymous"></script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ')
  out = out.replace('</head>', `    ${head}\n  </head>`)
  return out.replace('<div id="root"></div>', `<div id="root">${body}</div>`)
}

function fileFor(p) {
  if (p === '/') return path.join(dist, 'index.html')
  return path.join(dist, `${p.replace(/^\//, '')}.html`)
}

const routes = allRoutes()
for (const meta of routes) {
  const file = fileFor(meta.path)
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, htmlFor(meta, render(meta.path)))
}
await fs.writeFile(path.join(dist, '404.html'), htmlFor(PAGES.notFound, render('/__not-found__'), { noindex: true }))

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...routes.map((r) => `  <url><loc>${esc(SITE.url + (r.path === '/' ? '/' : r.path))}</loc><lastmod>${today}</lastmod></url>`),
  '</urlset>',
  '',
].join('\n')
await fs.writeFile(path.join(dist, 'sitemap.xml'), sitemap)
// 서치 콘솔이 예전 실패 결과를 붙잡고 있을 때 새 이름으로 제출할 수 있도록 같은 내용을 하나 더 만듦
await fs.writeFile(path.join(dist, 'sitemap-pages.xml'), sitemap)
await fs.writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\nSitemap: ${SITE.url}/sitemap-pages.xml\n`)

if (SITE.adsenseClient) {
  const pub = SITE.adsenseClient.replace(/^ca-/, '')
  await fs.writeFile(path.join(dist, 'ads.txt'), `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`)
}

await fs.rm(ssrDir, { recursive: true, force: true })

console.log(`\n✓ 정적 페이지 ${routes.length + 1}개 생성 (404 포함), sitemap.xml · robots.txt${SITE.adsenseClient ? ' · ads.txt' : ''}`)
const warnings = []
if (SITE.url.includes('example.')) warnings.push('src/config/site.ts 의 url 이 아직 임시 주소입니다 (정규 주소·sitemap 에 그대로 들어감).')
if (!SITE.contactEmail) warnings.push('src/config/site.ts 의 contactEmail 이 비어 있습니다 (문의 페이지).')
if (!SITE.adsenseClient) warnings.push('애드센스 게시자 ID(adsenseClient)가 없어 광고 코드와 ads.txt 를 만들지 않았습니다.')
for (const w of warnings) console.warn(`⚠ ${w}`)
