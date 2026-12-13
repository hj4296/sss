// KV 저장소: 설정과 대화
//
// cfg:secrets  {moonshot_key, moonshot_base, moonshot_model, route_pref, github_token, github_repo}
//              브라우저로는 절대 그대로 내보내지 않습니다 (가린 값만).
// cfg:prefs    화면 설정 (사용자 지시, 기본 모델 등). 기기 사이에 같이 씁니다.
// cfg:password {hash, salt, iterations, ver}  바꾼 비밀번호
// conv:<id>    대화 하나 (본문 JSON 그대로, 메타데이터에 제목·시각)

import { err, json, mask } from './util.js';

let secretsCache = null; // { at, value }

export async function getSecrets(env) {
  if (secretsCache && Date.now() - secretsCache.at < 30_000) return secretsCache.value;
  let value = {};
  try {
    value = (await env.KV.get('cfg:secrets', 'json')) || {};
  } catch {
    value = {};
  }
  if (!value.moonshot_key && env.MOONSHOT_API_KEY) value.moonshot_key = env.MOONSHOT_API_KEY;
  if (!value.github_token && env.GITHUB_TOKEN) value.github_token = env.GITHUB_TOKEN;
  if (!value.github_repo && env.GITHUB_REPO) value.github_repo = env.GITHUB_REPO;
  secretsCache = { at: Date.now(), value };
  return value;
}

export async function setSecrets(env, patch) {
  const cur = (await env.KV.get('cfg:secrets', 'json')) || {};
  const next = { ...cur };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === '') delete next[k];
    else if (v !== undefined) next[k] = String(v).trim();
  }
  await env.KV.put('cfg:secrets', JSON.stringify(next));
  secretsCache = null;
  return next;
}

export const DEFAULT_MOONSHOT_BASE = 'https://api.moonshot.ai/v1';

export async function handleSettings(request, env) {
  if (request.method === 'GET') {
    const s = await getSecrets(env);
    const prefs = (await env.KV.get('cfg:prefs', 'json')) || {};
    const pw = await env.KV.get('cfg:password', 'json');
    return json({
      moonshot: {
        configured: !!s.moonshot_key,
        masked: mask(s.moonshot_key),
        base: s.moonshot_base || DEFAULT_MOONSHOT_BASE,
        model: s.moonshot_model || '',
      },
      route_pref: s.route_pref || 'auto',
      github: {
        configured: !!s.github_token,
        masked: mask(s.github_token),
        repo: s.github_repo || '',
      },
      password: { custom: !!pw },
      prefs,
    });
  }
  if (request.method === 'PUT') {
    let body;
    try {
      body = await request.json();
    } catch {
      return err('잘못된 요청이에요.');
    }
    const patch = {};
    for (const k of ['moonshot_key', 'moonshot_base', 'moonshot_model', 'route_pref', 'github_token', 'github_repo']) {
      if (k in body) patch[k] = body[k];
    }
    if (patch.moonshot_base && !/^https:\/\/[^\s]+$/.test(patch.moonshot_base)) return err('연결 주소는 https:// 로 시작해야 해요.');
    if (patch.route_pref && !['auto', 'moonshot', 'workers', 'unified'].includes(patch.route_pref)) return err('알 수 없는 연결 방식이에요.');
    if (patch.github_repo && !/^[\w.-]+\/[\w.-]+$/.test(patch.github_repo)) return err('저장소는 "사용자/이름" 모양으로 적어 주세요.');
    if (Object.keys(patch).length) await setSecrets(env, patch);
    if (body.prefs && typeof body.prefs === 'object') {
      const text = JSON.stringify(body.prefs);
      if (text.length > 100_000) return err('설정이 너무 커요.');
      await env.KV.put('cfg:prefs', text);
    }
    return json({ ok: true });
  }
  return err('지원하지 않는 방식이에요.', 405);
}

// ── 대화 ───────────────────────────────────────────────

const ID_RE = /^[a-z0-9-]{6,64}$/;
const MAX_CONV_BYTES = 24 * 1024 * 1024;

export async function handleConvs(request, env, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api','convs',id?]
  const id = parts[2];

  if (!id) {
    if (request.method !== 'GET') return err('지원하지 않는 방식이에요.', 405);
    const items = [];
    let cursor;
    for (let i = 0; i < 20; i++) {
      const page = await env.KV.list({ prefix: 'conv:', cursor, limit: 1000 });
      for (const k of page.keys) {
        const m = k.metadata || {};
        items.push({ id: k.name.slice(5), title: m.t || '새 대화', updated: m.u || 0, pinned: !!m.p, size: m.s || 0 });
      }
      if (page.list_complete) break;
      cursor = page.cursor;
    }
    items.sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
    return json({ items });
  }

  if (!ID_RE.test(id)) return err('잘못된 대화 번호예요.');
  const key = 'conv:' + id;

  if (request.method === 'GET') {
    const text = await env.KV.get(key);
    if (text == null) return err('대화를 찾을 수 없어요.', 404);
    return new Response(text, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (request.method === 'PUT') {
    // 본문은 해석하지 않고 그대로 저장합니다 (무료 요금제 CPU 시간을 아끼려고).
    const text = await request.text();
    if (text.length > MAX_CONV_BYTES) return err('대화가 너무 커요 (24MB 초과). 큰 파일을 지우거나 새 대화를 시작해 주세요.', 413);
    if (!text.startsWith('{')) return err('잘못된 대화 내용이에요.');
    let title = '새 대화';
    try {
      title = decodeURIComponent(request.headers.get('x-title') || '') || '새 대화';
    } catch {}
    const metadata = {
      t: title.slice(0, 120),
      u: Number(request.headers.get('x-updated')) || Date.now(),
      p: request.headers.get('x-pinned') === '1' ? 1 : 0,
      s: text.length,
    };
    try {
      await env.KV.put(key, text, { metadata });
    } catch (e) {
      const msg = String(e?.message || e);
      if (/limit|429|quota/i.test(msg)) return err('오늘 저장 한도를 넘었어요 (무료 요금제 하루 1000번). 내일 다시 저장돼요.', 429);
      return err('저장하지 못했어요: ' + msg, 500);
    }
    return json({ ok: true });
  }
  if (request.method === 'DELETE') {
    await env.KV.delete(key);
    return json({ ok: true });
  }
  return err('지원하지 않는 방식이에요.', 405);
}
