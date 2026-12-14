// KV 저장소: 설정 (대화는 서버 작업실(room.js)에 저장합니다)
//
// cfg:secrets  {<연결처>_key (providers.js 의 모든 연결처), moonshot_base, moonshot_model, nvidia_model,
//               openrouter_model, custom_base, route_pref, github_token, github_repo}
//              브라우저로는 절대 그대로 내보내지 않습니다 (가린 값만).
// cfg:prefs       주인의 화면 설정 (사용자 지시, 기본 모델 등). 기기 사이에 같이 씁니다.
// cfg:prefs:test  시험용 계정의 화면 설정 (주인 것과 따로)
// 계정은 auth.js 를 보세요.

import { keyName, PROVIDERS } from '../shared/providers.js';
import { forgetModels } from './catalog.js';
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

// 바꿀 수 있는 비밀값: 연결처마다 열쇠, 키미 길 설정, 깃허브
const KIMI_EXTRA = ['moonshot_base', 'moonshot_model', 'nvidia_model', 'openrouter_model', 'route_pref', 'custom_base'];
const ALLOWED = [...PROVIDERS.map((p) => keyName(p.id)), ...KIMI_EXTRA, 'github_token', 'github_repo'];

export async function handleSettings(request, env, session) {
  const owner = session.role === 'owner';
  if (request.method === 'GET') {
    const s = await getSecrets(env);
    const prefs = (await env.KV.get(prefsKey(session), 'json')) || {};
    const providers = {};
    for (const p of PROVIDERS) {
      const k = s[keyName(p.id)];
      providers[p.id] = { configured: !!k, masked: owner ? mask(k) : '' };
    }
    if (!owner) {
      // 시험용 계정: 어떤 연결이 있는지만 알려 주고 열쇠는 가린 값도 보여 주지 않아요.
      return json({ role: session.role, providers, kimi: { route_pref: s.route_pref || 'auto' }, github: { configured: !!s.github_token, masked: '', repo: '' }, prefs });
    }
    return json({
      role: session.role,
      providers,
      kimi: {
        route_pref: s.route_pref || 'auto',
        moonshot_base: s.moonshot_base || DEFAULT_MOONSHOT_BASE,
        moonshot_model: s.moonshot_model || '',
        nvidia_model: s.nvidia_model || '',
        openrouter_model: s.openrouter_model || '',
      },
      custom_base: s.custom_base || '',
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
    for (const k of ALLOWED) if (k in body) patch[k] = body[k];
    for (const k of ['moonshot_base', 'custom_base'])
      if (patch[k] && !/^https:\/\/[^\s]+$/.test(String(patch[k]).trim())) return err('연결 주소는 https:// 로 시작해야 해요.');
    if (patch.route_pref && !['auto', 'moonshot', 'nvidia', 'openrouter', 'workers', 'unified'].includes(patch.route_pref)) return err('알 수 없는 연결 방식이에요.');
    for (const k of ['moonshot_model', 'nvidia_model', 'openrouter_model'])
      if (patch[k] && !/^[\w./:@-]{1,120}$/.test(String(patch[k]).trim())) return err('모델 이름에 쓸 수 없는 글자가 있어요.');
    for (const k of [...PROVIDERS.map((p) => keyName(p.id)), 'github_token'])
      if (patch[k] && /\s/.test(String(patch[k]).trim())) return err('열쇠에 빈칸이 들어 있어요. 다시 복사해 주세요.');
    if (patch.github_repo && !/^[\w.-]+\/[\w.-]+$/.test(patch.github_repo)) return err('저장소는 "사용자/이름" 모양으로 적어 주세요.');
    if (Object.keys(patch).length) {
      await setSecrets(env, patch);
      // 열쇠나 주소가 바뀐 연결처는 모델 목록을 다시 불러와요.
      const changed = PROVIDERS.filter((p) => keyName(p.id) in patch || (p.id === 'custom' && 'custom_base' in patch) || (p.id === 'moonshot' && 'moonshot_base' in patch));
      await forgetModels(
        env,
        changed.map((p) => p.id),
      );
    }
    if (body.prefs && typeof body.prefs === 'object') {
      const text = JSON.stringify(body.prefs);
      if (text.length > 100_000) return err('설정이 너무 커요.');
      await env.KV.put(prefsKey(session), text);
    }
    return json({ ok: true });
  }
  return err('지원하지 않는 방식이에요.', 405);
}
