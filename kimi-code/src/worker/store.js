// KV 저장소: 설정 (대화는 서버 작업실(room.js)에 저장합니다)
//
// cfg:secrets  {moonshot_key, moonshot_base, moonshot_model, nvidia_key, nvidia_model,
//               openrouter_key, openrouter_model, route_pref, github_token, github_repo}
//              브라우저로는 절대 그대로 내보내지 않습니다 (가린 값만).
// cfg:prefs       주인의 화면 설정 (사용자 지시, 기본 모델 등). 기기 사이에 같이 씁니다.
// cfg:prefs:test  시험용 계정의 화면 설정 (주인 것과 따로)
// 계정은 auth.js 를 보세요.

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
  if (!value.nvidia_key && env.NVIDIA_API_KEY) value.nvidia_key = env.NVIDIA_API_KEY;
  if (!value.openrouter_key && env.OPENROUTER_API_KEY) value.openrouter_key = env.OPENROUTER_API_KEY;
  if (env.NVIDIA_BASE) value.nvidia_base = env.NVIDIA_BASE; // 시험용 (가짜 서버로 돌릴 때만)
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

const prefsKey = (session) => (session.role === 'owner' ? 'cfg:prefs' : 'cfg:prefs:' + session.role);

export async function handleSettings(request, env, session) {
  const owner = session.role === 'owner';
  if (request.method === 'GET') {
    const s = await getSecrets(env);
    const prefs = (await env.KV.get(prefsKey(session), 'json')) || {};
    if (!owner) {
      // 시험용 계정: 어떤 연결이 있는지만 알려 주고 열쇠는 가린 값도 보여 주지 않아요.
      const has = (k) => ({ configured: !!s[k], masked: '', model: '' });
      return json({
        role: session.role,
        moonshot: { ...has('moonshot_key'), base: '' },
        nvidia: has('nvidia_key'),
        openrouter: has('openrouter_key'),
        route_pref: s.route_pref || 'auto',
        github: { configured: !!s.github_token, masked: '', repo: '' },
        prefs,
      });
    }
    return json({
      role: session.role,
      moonshot: {
        configured: !!s.moonshot_key,
        masked: mask(s.moonshot_key),
        base: s.moonshot_base || DEFAULT_MOONSHOT_BASE,
        model: s.moonshot_model || '',
      },
      nvidia: { configured: !!s.nvidia_key, masked: mask(s.nvidia_key), model: s.nvidia_model || '' },
      openrouter: { configured: !!s.openrouter_key, masked: mask(s.openrouter_key), model: s.openrouter_model || '' },
      route_pref: s.route_pref || 'auto',
      github: {
        configured: !!s.github_token,
        masked: mask(s.github_token),
        repo: s.github_repo || '',
      },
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
    if (!owner) {
      const keys = Object.keys(body).filter((k) => k !== 'prefs');
      if (keys.length) return err('시험용 계정은 연결·열쇠 설정을 바꿀 수 없어요.', 403);
    }
    const patch = {};
    for (const k of [
      'moonshot_key',
      'moonshot_base',
      'moonshot_model',
      'nvidia_key',
      'nvidia_model',
      'openrouter_key',
      'openrouter_model',
      'route_pref',
      'github_token',
      'github_repo',
    ]) {
      if (k in body) patch[k] = body[k];
    }
    if (patch.moonshot_base && !/^https:\/\/[^\s]+$/.test(patch.moonshot_base)) return err('연결 주소는 https:// 로 시작해야 해요.');
    if (patch.route_pref && !['auto', 'moonshot', 'nvidia', 'openrouter', 'workers', 'unified'].includes(patch.route_pref)) return err('알 수 없는 연결 방식이에요.');
    for (const k of ['moonshot_model', 'nvidia_model', 'openrouter_model'])
      if (patch[k] && !/^[\w./:@-]{1,120}$/.test(String(patch[k]).trim())) return err('모델 이름에 쓸 수 없는 글자가 있어요.');
    for (const k of ['moonshot_key', 'nvidia_key', 'openrouter_key', 'github_token'])
      if (patch[k] && /\s/.test(String(patch[k]).trim())) return err('열쇠에 빈칸이 들어 있어요. 다시 복사해 주세요.');
    if (patch.github_repo && !/^[\w.-]+\/[\w.-]+$/.test(patch.github_repo)) return err('저장소는 "사용자/이름" 모양으로 적어 주세요.');
    if (Object.keys(patch).length) await setSecrets(env, patch);
    if (body.prefs && typeof body.prefs === 'object') {
      const text = JSON.stringify(body.prefs);
      if (text.length > 100_000) return err('설정이 너무 커요.');
      await env.KV.put(prefsKey(session), text);
    }
    return json({ ok: true });
  }
  return err('지원하지 않는 방식이에요.', 405);
}
