// 키미 코딩 작업실 — 워커 입구
import { handleLogin, handleLogout, handlePasswordChange, isAuthed, sameOrigin } from './auth.js';
import { handleChat, handleStatus, handleTitle } from './chat.js';
import { handleBuild } from './github.js';
import { handleConvs, handleSettings } from './store.js';
import { err, json } from './util.js';
import { handleFetch, handleSearch } from './web.js';
import { FILES } from './static/index.js';

// 시험할 때만 쓰는 경로 앞부분 (이 경로로 들어오면 떼고 처리합니다)
const PREFIXES = ['/__kimi-test'];

const APP_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

// 미리보기·실행용 틀은 인공지능이 만든 코드를 돌리므로 제한을 풀되,
// 화면에서는 sandbox(출처 없음)로만 띄워 로그인 쿠키에 닿지 못하게 합니다.
const SANDBOX_PAGES = new Set(['/runner.html', '/preview.html']);

// 화면 파일은 워커 안에 들어 있습니다 (build.mjs 가 src/worker/static/ 을 만듭니다).
const encoded = new Map(); // 한 번 바이트로 바꾼 것은 기억해 둡니다
function serveStatic(request, path) {
  if (path === '/' || path === '') path = '/index.html';
  const file = FILES[path];
  if (!file) return new Response('없는 페이지예요.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const h = new Headers({
    'content-type': file.type,
    etag: file.etag,
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  });
  if (SANDBOX_PAGES.has(path)) h.set('content-security-policy', "frame-ancestors 'self'");
  else if (file.type.startsWith('text/html')) h.set('content-security-policy', APP_CSP);
  if (path === '/index.html') h.set('x-frame-options', 'DENY');
  const inm = request.headers.get('if-none-match');
  if (inm && inm.split(',').some((t) => t.trim().replace(/^W\//, '') === file.etag)) return new Response(null, { status: 304, headers: h });
  if (request.method === 'HEAD') return new Response(null, { headers: h });
  let body = encoded.get(path);
  if (!body) {
    body = new TextEncoder().encode(file.body);
    encoded.set(path, body);
  }
  return new Response(body, { headers: h });
}

async function routeApi(request, env, url) {
  const path = url.pathname;
  const method = request.method;

  if (!sameOrigin(request)) return err('허용되지 않은 요청이에요.', 403);

  if (path === '/api/login' && method === 'POST') return handleLogin(request, env);
  if (path === '/api/logout' && method === 'POST') return handleLogout();

  const authed = await isAuthed(request, env);
  if (path === '/api/me') return authed ? json({ ok: true }) : err('로그인이 필요해요.', 401);
  if (!authed) return err('로그인이 필요해요.', 401);

  if (path === '/api/chat' && method === 'POST') return handleChat(request, env);
  if (path === '/api/title' && method === 'POST') return handleTitle(request, env);
  if (path === '/api/status' && method === 'POST') return handleStatus(request, env);
  if (path === '/api/fetch' && method === 'POST') return handleFetch(request, env, url.hostname);
  if (path === '/api/search' && method === 'POST') return handleSearch(request, env);
  if (path === '/api/settings') return handleSettings(request, env);
  if (path === '/api/password' && method === 'POST') return handlePasswordChange(request, env);
  if (path === '/api/convs' || path.startsWith('/api/convs/')) return handleConvs(request, env, url);
  if (path === '/api/build' || path.startsWith('/api/build/')) return handleBuild(request, env, url);
  return err('없는 주소예요.', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    for (const p of PREFIXES) {
      if (url.pathname === p) return Response.redirect(url.origin + p + '/' + url.search, 301);
      if (url.pathname.startsWith(p + '/')) {
        url.pathname = url.pathname.slice(p.length);
        break;
      }
    }

    if (url.pathname.startsWith('/api/')) {
      try {
        return await routeApi(request, env, url);
      } catch (e) {
        console.error('API 오류', url.pathname, e?.stack || e);
        return err('서버 오류: ' + String(e?.message || e), 500);
      }
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') return err('지원하지 않는 방식이에요.', 405);
    return serveStatic(request, url.pathname);
  },
};
