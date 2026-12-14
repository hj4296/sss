// 키미 코딩 작업실 — 워커 입구
import { getSession, handleAccount, handleAccountState, handleLogin, handleLogout, handleSetup, sameOrigin } from './auth.js';
import { handleModels } from './catalog.js';
import { handleBuild } from './github.js';
import { handleStatus } from './model.js';
import { ConvRoom, IndexRoom } from './room.js';
import { handleSettings } from './store.js';
import { err, json } from './util.js';
import { FILES } from './static/index.js';

export { ConvRoom, IndexRoom };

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
  if (path === '/api/account/state' && method === 'GET') return handleAccountState(env);
  if (path === '/api/account/setup' && method === 'POST') return handleSetup(request, env);

  const session = await getSession(request, env);
  if (path === '/api/me') return session ? json({ ok: true, role: session.role, user: session.user }) : err('로그인이 필요해요.', 401);
  if (!session) return err('로그인이 필요해요.', 401);

  if (path === '/api/account') return handleAccount(request, env, session);
  if (path === '/api/status' && method === 'POST') return handleStatus(request, env);
  if (path === '/api/models' && method === 'GET') return handleModels(request, env);
  if (path === '/api/settings') return handleSettings(request, env, session);
  if (path === '/api/convs' || path.startsWith('/api/convs/')) return routeConvs(request, env, url, session.role);
  if (path.startsWith('/api/build/')) {
    if (session.role !== 'owner') return err('시험용 계정은 빌드 설정을 바꿀 수 없어요.', 403);
    return handleBuild(request, env, url);
  }
  return err('없는 주소예요.', 404);
}

const CONV_ID_RE = /^[a-z0-9-]{6,64}$/;

// 공간: 주인('owner')과 시험용('test')은 대화 목록과 대화가 완전히 따로예요.
const indexName = (space) => (space === 'owner' ? 'all' : 'space:' + space);
const roomName = (space, id) => (space === 'owner' ? id : space + ':' + id);

/** 예전 저장소(KV)에 남은 대화를 주인 공간으로 한 번 옮깁니다. 원본은 지우지 않고 남겨 둬요. */
async function migrateOldConvs(env) {
  if (await env.KV.get('cfg:migrated-convs')) return;
  let cursor;
  let moved = 0;
  do {
    const page = await env.KV.list({ prefix: 'conv:', cursor, limit: 1000 });
    for (const k of page.keys) {
      const id = k.name.slice(5);
      if (!CONV_ID_RE.test(id)) continue;
      const text = await env.KV.get(k.name);
      if (!text) continue;
      const req = new Request('https://room/import', { method: 'POST', body: text, headers: { 'content-type': 'application/json' } });
      req.headers.set('x-conv-id', id);
      req.headers.set('x-space', 'owner');
      const res = await env.ROOMS.get(env.ROOMS.idFromName(roomName('owner', id))).fetch(req);
      if (res.ok) moved++;
      else console.error('예전 대화 옮기기 실패', id, res.status, await res.text().catch(() => ''));
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  await env.KV.put('cfg:migrated-convs', JSON.stringify({ at: Date.now(), moved }));
}

/** 대화 요청은 대화마다 있는 서버 작업실(내구 객체)로 넘깁니다. */
async function routeConvs(request, env, url, space) {
  const parts = url.pathname.split('/').filter(Boolean); // api convs [id] [동작]
  if (parts.length === 2) {
    if (request.method !== 'GET') return err('지원하지 않는 방식이에요.', 405);
    if (space === 'owner') {
      try {
        await migrateOldConvs(env);
      } catch (e) {
        console.error('예전 대화 옮기기 오류', e?.stack || e);
      }
    }
    const items = await env.INDEX.get(env.INDEX.idFromName(indexName(space))).list();
    return json({ items });
  }
  const id = parts[2];
  if (!CONV_ID_RE.test(id)) return err('잘못된 대화 번호예요.');
  const action = parts.slice(3).join('/');
  if (action === 'import') return err('없는 주소예요.', 404);
  if (action === 'ws') {
    // 웹소켓은 다른 사이트에서 열 수 없게 출처를 확인합니다.
    let ok = false;
    try {
      ok = new URL(request.headers.get('origin') || '').host === url.host;
    } catch {}
    if (!ok) return err('허용되지 않은 요청이에요.', 403);
  }
  const req = new Request('https://room/' + action, request);
  req.headers.set('x-conv-id', id);
  req.headers.set('x-self-host', url.hostname);
  req.headers.set('x-space', space);
  return env.ROOMS.get(env.ROOMS.idFromName(roomName(space, id))).fetch(req);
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
