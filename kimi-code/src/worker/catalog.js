// 모델 목록: 클라우드플레어 + 열쇠를 넣은 연결처에서 불러와 한국어 설명을 붙입니다.
// 연결처 목록은 6시간 동안 KV 에 기억해 둡니다 (새로고침 단추로 바로 다시 불러올 수 있어요).

import { describeModel, isChatModel } from '../shared/catalog.js';
import { describeWorkersModel, findModel, MODELS } from '../shared/models.js';
import { PROVIDERS } from '../shared/providers.js';
import { providerConfig } from './providers.js';
import { getSecrets } from './store.js';
import { json } from './util.js';

const TTL = 6 * 3600 * 1000;

function normalize(p, raw) {
  const id = String(raw?.id || raw?.name || '').replace(/^models\//, '');
  if (!id || !isChatModel(id)) return null;
  const extra = {};
  if (p === 'openrouter') {
    const out = raw.architecture?.output_modalities;
    if (Array.isArray(out) && !out.includes('text')) return null;
    const pr = raw.pricing || {};
    extra.free = Number(pr.prompt) === 0 && Number(pr.completion) === 0;
    extra.ctx = raw.context_length;
    extra.maxOut = raw.top_provider?.max_completion_tokens;
    if (Array.isArray(raw.supported_parameters)) extra.tools = raw.supported_parameters.includes('tools');
    const inp = raw.architecture?.input_modalities;
    if (Array.isArray(inp)) extra.vision = inp.includes('image');
    if (raw.name) extra.name = String(raw.name).replace(/^[^:]{1,30}:\s*/, '');
  } else if (p === 'felo') {
    // 가격이 0원으로 확인된 모델만 무료로 봐요 (가격을 모르면 유료로 봐서 돈이 나가지 않게).
    const pr = raw.pricing || raw.price || {};
    const prices = [pr.prompt, pr.completion, pr.input, pr.output].filter((v) => v !== undefined && v !== null && v !== '');
    extra.free = typeof raw.is_free === 'boolean' ? raw.is_free : prices.length ? prices.every((v) => Number(v) === 0) : /:free$|\/free$/i.test(id);
    if (raw.context_length || raw.context_window) extra.ctx = raw.context_length || raw.context_window;
    if (Array.isArray(raw.supported_parameters)) extra.tools = raw.supported_parameters.includes('tools');
    if (raw.name && raw.name !== id) extra.name = String(raw.name).replace(/^[^:]{1,30}:\s*/, '');
  } else if (p === 'groq') {
    if (raw.active === false) return null;
    extra.ctx = raw.context_window;
    extra.maxOut = raw.max_completion_tokens;
  } else if (p === 'mistral') {
    const c = raw.capabilities || {};
    if (c.completion_chat === false || raw.deprecation) return null;
    if ('function_calling' in c) extra.tools = !!c.function_calling;
    if ('vision' in c) extra.vision = !!c.vision;
    extra.ctx = raw.max_context_length;
  } else if (p === 'anthropic') {
    if (raw.display_name) extra.name = raw.display_name;
    extra.ctx = 200_000;
  } else if (p === 'google') {
    if (raw.display_name) extra.name = raw.display_name;
  }
  return describeModel(p, id, extra);
}

function sortModels(list) {
  return list.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || (b.free - a.free) || a.name.localeCompare(b.name));
}

async function fetchProvider(cfg) {
  const res = await fetch(cfg.base + '/models', { headers: cfg.headers, signal: AbortSignal.timeout(15_000) });
  const text = await res.text();
  // 모델 목록 주소가 없는 곳은 미리 적어 둔 목록을 써요.
  if (!res.ok && cfg.fallbackModels && (res.status === 404 || res.status === 405)) return sortModels(cfg.fallbackModels.map((id) => normalize(cfg.id, { id })).filter(Boolean));
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 200)}`);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('목록을 읽지 못했어요.');
  }
  const list = Array.isArray(data) ? data : data.data || data.models || [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const m = normalize(cfg.id, raw);
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return sortModels(out);
}

async function workersModels(env) {
  const staticIds = new Set(MODELS.map((m) => m.id));
  const list = await env.AI.models({ task: 'Text Generation', per_page: 100 });
  const out = [];
  for (const m of list || []) {
    if (!m?.name || staticIds.has(m.name) || !isChatModel(m.name)) continue;
    const props = Object.fromEntries((m.properties || []).map((x) => [x.property_id, x.value]));
    if (props.planned_deprecation_date && new Date(props.planned_deprecation_date) < new Date()) continue;
    out.push(
      describeWorkersModel(m.name, {
        paidPlan: String(props.require_workers_paid) === 'true',
        tools: String(props.function_calling) === 'true',
        vision: String(props.vision) === 'true',
        ctx: Number(props.context_window) || 0,
        efforts: props.reasoning_effort?.supported_efforts || [],
      }),
    );
  }
  return out.sort((a, b) => (a.paidPlan - b.paidPlan) || a.name.localeCompare(b.name));
}

async function cached(env, key, refresh, load) {
  if (!refresh) {
    const hit = await env.KV.get(key, 'json').catch(() => null);
    if (hit && Date.now() - hit.at < TTL) return hit;
  }
  const value = { at: Date.now(), models: await load() };
  await env.KV.put(key, JSON.stringify(value)).catch(() => {});
  return value;
}

export async function handleModels(request, env) {
  const url = new URL(request.url);
  const refresh = url.searchParams.get('refresh') || ''; // 'all' 또는 연결처 이름
  const secrets = await getSecrets(env);
  const groups = [];

  groups.push({ id: 'auto', name: '자동', ready: true, models: MODELS.filter((m) => m.auto) });
  groups.push({ id: 'kimi', name: '키미 K3.1 프로', ready: true, models: MODELS.filter((m) => m.kimi) });

  const cfModels = MODELS.filter((m) => !m.kimi && !m.auto);
  try {
    const more = await cached(env, 'cache:models:workers', refresh === 'all' || refresh === 'workers', () => workersModels(env));
    groups.push({ id: 'workers', name: '클라우드플레어', free: 'free', ready: true, models: [...cfModels, ...more.models], at: more.at });
  } catch (e) {
    groups.push({ id: 'workers', name: '클라우드플레어', free: 'free', ready: true, models: cfModels, error: String(e?.message || e).slice(0, 200) });
  }

  await Promise.all(
    PROVIDERS.map(async (p) => {
      const cfg = providerConfig(secrets, p.id);
      const g = { id: p.id, name: p.name, free: p.free, badge: p.badge, ready: cfg.ready, models: [] };
      if (cfg.ready) {
        try {
          const r = await cached(env, 'cache:models:' + p.id, refresh === 'all' || refresh === p.id, () => fetchProvider(cfg));
          g.models = r.models;
          g.at = r.at;
        } catch (e) {
          g.error = String(e?.message || e).slice(0, 200);
        }
      }
      groups.push(g);
    }),
  );
  // 연결처 순서는 목록 순서대로
  const order = ['auto', 'kimi', 'workers', ...PROVIDERS.map((p) => p.id)];
  groups.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return json({ groups });
}

/** 열쇠를 바꾸면 그 연결처 목록 기억을 지웁니다. */
export async function forgetModels(env, providerIds) {
  await Promise.all(providerIds.map((p) => env.KV.delete('cache:models:' + p).catch(() => {})));
}

/** 서버에서 모델 정보 찾기: 기본 목록에 없으면 불러 둔 목록(KV)에서 문맥 길이·도구 여부를 가져옵니다. */
export async function resolveModel(env, id) {
  const base = findModel(id);
  if (!base.dynamic) return base;
  const p = String(base.id).startsWith('@cf/') ? 'workers' : base.provider;
  const hit = await env.KV.get('cache:models:' + p, 'json').catch(() => null);
  return hit?.models?.find((m) => m.id === base.id) || base;
}
