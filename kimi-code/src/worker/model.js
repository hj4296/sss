// 모델 연결 (서버 작업실이 부릅니다)
//
// 키미 K3.1 프로는 세 가지 길이 있습니다. 설정이 "자동"이면 차례로 써 보고 되는 길을 씁니다.
//   1) moonshot : 문샷(키미) 공식 연결. 설정에 열쇠를 넣으면 씁니다.
//   2) workers  : 클라우드플레어가 직접 돌리는 @cf/moonshotai/kimi-k3.1-pro (계정에 권한이 있어야 함)
//   3) unified  : 클라우드플레어 인공지능 관문 통합 결제 moonshotai/kimi-k3.1-pro (충전 금액이 있어야 함)
//
// 무료 요금제의 계산 시간 제한 때문에 응답은 흘려 받지 않고 한 번에 받습니다.

import { splitThink } from '../shared/args.js';
import { DEFAULT_MOONSHOT_BASE, getSecrets } from './store.js';
import { json } from './util.js';

const KIMI_ROUTES = {
  'kimi-k3.1-pro': [
    { p: 'moonshot', id: 'kimi-k3.1-pro' },
    { p: 'workers', id: '@cf/moonshotai/kimi-k3.1-pro' },
    { p: 'unified', id: 'moonshotai/kimi-k3.1-pro' },
  ],
  'kimi-k3.1-pro-highspeed': [
    { p: 'moonshot', id: 'kimi-k3.1-pro-highspeed' },
    { p: 'unified', id: 'moonshotai/kimi-k3.1-pro-highspeed' },
  ],
};

// 워커스 AI 모델별 생각 설정 (끔/켬)
const WORKERS_REASONING = {
  '@cf/qwen/qwen3.8-27b': { off: { chat_template_kwargs: { enable_thinking: false } }, effort: true },
  '@cf/openai/gpt-oss-120b': { off: { reasoning_effort: 'low' }, effort: true },
  '@cf/openai/gpt-oss-20b': { off: { reasoning_effort: 'low' }, effort: true },
  '@cf/zai-org/glm-4.7-flash': { off: { chat_template_kwargs: { enable_thinking: false } }, effort: false },
  '@cf/google/gemma-4-26b-a4b-it': { off: { chat_template_kwargs: { enable_thinking: false } }, effort: false },
  '@cf/zai-org/glm-5.3': { off: { reasoning_effort: 'low' }, effort: true },
  '@cf/deepseek-ai/deepseek-v4.1-flash-1017': {
    off: { reasoning_effort: 'none', chat_template_kwargs: { enable_thinking: false } },
    effort: true,
  },
  '@cf/thinkingmachines/inkling-2-small': { off: {}, effort: true },
};

// 한 번 실패한 길은 잠깐 건너뜁니다 (요청마다 실패를 기다리지 않게).
const failed = new Map(); // `${p}:${id}` → { at, message }
const SKIP_MS = 5 * 60 * 1000;

function markFailed(route, message) {
  failed.set(`${route.p}:${route.id}`, { at: Date.now(), message });
}
function recentlyFailed(route) {
  const f = failed.get(`${route.p}:${route.id}`);
  return f && Date.now() - f.at < SKIP_MS ? f : null;
}

/** 클라우드플레어 오류를 알아듣기 쉬운 말로 */
export function explain(provider, message) {
  const m = String(message || '');
  if (provider === 'workers' && /5018|not allowed to access/i.test(m))
    return '클라우드플레어 직접 실행: 이 계정에는 아직 키미 K3.1 프로 사용 권한이 없어요.';
  if (/5035|Workers Free plan/i.test(m)) return '클라우드플레어 무료 요금제에서는 이 모델을 쓸 수 없어요 (워커 유료 요금제 필요).';
  if (/2021|Insufficient unified billing credits/i.test(m))
    return '클라우드플레어 통합 결제: 충전 금액이 없어요. 대시보드 → 인공지능 → 인공지능 관문(AI Gateway) → 크레딧에서 충전하면 바로 써져요.';
  if (/5007|No such model/i.test(m)) return '이 연결에는 해당 모델이 없어요.';
  if (/5028|deprecated/i.test(m)) return '서비스가 끝난 모델이에요.';
  if (/4006|daily free allocation|neurons/i.test(m)) return '오늘 무료 사용량(뉴런 1만 개)을 다 썼어요. 내일 다시 쓰거나 유료 요금제로 바꿔 주세요.';
  if (/3040|capacity|overloaded/i.test(m)) return '모델이 지금 붐벼요. 잠시 뒤 다시 해 주세요.';
  if (provider === 'moonshot' && /401|invalid_authentication|api key/i.test(m)) return '문샷 연결: 열쇠가 맞지 않아요. 설정에서 다시 넣어 주세요.';
  if (provider === 'moonshot' && /402|insufficient|balance|quota/i.test(m)) return '문샷 연결: 잔액이 부족해요. 문샷 플랫폼에서 충전해 주세요.';
  if (provider === 'moonshot' && /429|rate/i.test(m)) return '문샷 연결: 너무 자주 요청했어요. 잠시 뒤 다시 해 주세요.';
  if (/context|too long|maximum.*tokens|max_tokens/i.test(m)) return '대화가 모델이 받을 수 있는 길이를 넘었어요. 새 대화를 시작하거나 오래된 내용을 줄여 주세요.';
  return m.slice(0, 300);
}

// 다음 길로 넘어가도 되는 오류 (권한·요금·모델 없음)
export function isRouteError(provider, message) {
  return /5018|5035|2021|5007|5028|not allowed|Free plan|credits|No such model|deprecated|401|402|403|404|invalid_authentication|insufficient|balance/i.test(
    String(message || ''),
  );
}

function kimiEffort(level) {
  if (level === 'off') return 'none';
  if (level === 'low') return 'low';
  if (level === 'medium' || level === 'high') return 'high';
  return 'max';
}

function cleanMessages(messages, keepReasoning) {
  return messages.map((m) => {
    const out = { role: m.role, content: m.content ?? '' };
    if (m.tool_calls?.length) out.tool_calls = m.tool_calls;
    if (m.tool_call_id) out.tool_call_id = m.tool_call_id;
    if (keepReasoning && m.role === 'assistant' && m.reasoning_content) out.reasoning_content = m.reasoning_content;
    return out;
  });
}

const MODEL_TIMEOUT = 14 * 60 * 1000; // 서버 작업실 한 단계는 15분 안에 끝나야 해요

function randomId(prefix) {
  return prefix + crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '');
}

/** 응답을 { content, reasoning, tool_calls, finish, usage } 로 맞춥니다. */
export function parseCompletion(r) {
  if (typeof r === 'string') {
    try {
      r = JSON.parse(r);
    } catch {
      r = { response: r };
    }
  }
  r = r || {};
  let content = '';
  let reasoning = '';
  let calls = [];
  let finish = '';
  const choice = r.choices?.[0];
  if (choice) {
    const m = choice.message || {};
    content = typeof m.content === 'string' ? m.content : Array.isArray(m.content) ? m.content.map((p) => p?.text || '').join('') : '';
    reasoning = m.reasoning_content || m.reasoning || '';
    calls = m.tool_calls || [];
    finish = choice.finish_reason || '';
  } else {
    content = typeof r.response === 'string' ? r.response : r.response != null ? JSON.stringify(r.response) : '';
    calls = r.tool_calls || [];
    finish = calls.length ? 'tool_calls' : 'stop';
  }
  const t = splitThink(content);
  if (t.reasoning) {
    content = t.content;
    reasoning = reasoning ? reasoning + '\n' + t.reasoning : t.reasoning;
  }
  const tool_calls = calls
    .map((tc) => {
      const name = tc?.function?.name || tc?.name || '';
      let args = tc?.function?.arguments ?? tc?.arguments ?? '{}';
      if (typeof args !== 'string') args = JSON.stringify(args);
      return { id: tc?.id || randomId('call_'), type: 'function', function: { name, arguments: args } };
    })
    .filter((tc) => tc.function.name);
  return { content: content || '', reasoning: String(reasoning || ''), tool_calls, finish, usage: r.usage || null };
}

async function moonshotOnce(secrets, route, req, signal) {
  const base = (secrets.moonshot_base || DEFAULT_MOONSHOT_BASE).replace(/\/+$/, '');
  const model = secrets.moonshot_model && route.id === 'kimi-k3.1-pro' ? secrets.moonshot_model : route.id;
  const body = { model, messages: cleanMessages(req.messages, true), stream: false, max_tokens: req.max_tokens };
  if (req.tools?.length) body.tools = req.tools;
  if (req.reasoning) body.reasoning_effort = kimiEffort(req.reasoning);
  const call = () =>
    fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${secrets.moonshot_key}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  let res = await call();
  let text = await res.text().catch(() => '');
  // 생각 정도 값을 모르는 경우 한 번만 빼고 다시 해 봅니다.
  if (res.status === 400 && /reasoning_effort/i.test(text) && body.reasoning_effort) {
    delete body.reasoning_effort;
    res = await call();
    text = await res.text().catch(() => '');
  }
  if (!res.ok) {
    const e = new Error(`${res.status} ${text.slice(0, 400)}`);
    e.status = res.status;
    throw e;
  }
  return { id: model, data: text };
}

async function workersOnce(env, route, req, isKimi, signal) {
  const input = { messages: cleanMessages(req.messages, isKimi), max_tokens: req.max_tokens };
  if (req.tools?.length) input.tools = req.tools;
  if (isKimi) {
    if (req.reasoning) input.reasoning_effort = kimiEffort(req.reasoning);
  } else {
    const r = WORKERS_REASONING[route.id];
    if (r && req.reasoning === 'off') Object.assign(input, r.off);
    else if (r?.effort && req.reasoning && req.reasoning !== 'off') input.reasoning_effort = req.reasoning === 'max' ? 'high' : req.reasoning;
  }
  // 워커스 인공지능은 멈춤 신호를 받지 않아서, 멈추면 기다리지 않고 바로 끝냅니다.
  const stopped = new Promise((_, reject) => {
    if (signal?.aborted) reject(new Error('멈췄어요.'));
    signal?.addEventListener('abort', () => reject(new Error('멈췄어요.')), { once: true });
  });
  const data = await Promise.race([env.AI.run(route.id, input), stopped]);
  return { id: route.id, data };
}

/** 쓸 길을 고릅니다. */
async function pickRoutes(env, model) {
  const secrets = await getSecrets(env);
  const isKimi = model in KIMI_ROUTES;
  let routes;
  if (isKimi) {
    routes = KIMI_ROUTES[model].filter((r) => r.p !== 'moonshot' || secrets.moonshot_key);
    const pref = secrets.route_pref || 'auto';
    if (pref !== 'auto') {
      const only = routes.filter((r) => r.p === pref);
      if (!only.length) {
        const e = new Error(
          pref === 'moonshot' ? '문샷 연결을 고르셨는데 열쇠가 없어요. 설정에서 열쇠를 넣어 주세요.' : '고른 연결 방식으로는 이 모델을 쓸 수 없어요.',
        );
        e.data = { code: 'kimi_unavailable', problems: [] };
        throw e;
      }
      routes = only;
    } else {
      // 최근에 실패한 길은 뒤로 미룹니다 (그래도 마지막에는 다시 써 봅니다).
      routes = [...routes.filter((r) => !recentlyFailed(r)), ...routes.filter((r) => recentlyFailed(r))];
    }
  } else if (/^@cf\/[\w.-]+\/[\w.:-]+$/.test(model)) {
    routes = [{ p: 'workers', id: model }];
  } else {
    const e = new Error('알 수 없는 모델이에요: ' + model);
    e.data = { code: 'model_error', problems: [] };
    throw e;
  }
  return { routes, isKimi, secrets };
}

/**
 * 모델을 한 번 부릅니다 (한 번에 받기).
 * @returns {{content, reasoning, tool_calls, finish, usage, provider, providerModel}}
 * 실패하면 e.data = { code, problems } 가 붙은 오류를 던집니다.
 */
export async function callModel(env, req, signal) {
  const model = String(req.model || 'kimi-k3.1-pro');
  req = { ...req, max_tokens: Math.min(Math.max(Number(req.max_tokens) || 16384, 256), 131072) };
  const { routes, isKimi, secrets } = await pickRoutes(env, model);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), MODEL_TIMEOUT);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const problems = [];
  try {
    for (const route of routes) {
      try {
        const out = route.p === 'moonshot' ? await moonshotOnce(secrets, route, req, ctrl.signal) : await workersOnce(env, route, req, isKimi, ctrl.signal);
        failed.delete(`${route.p}:${route.id}`);
        return { ...parseCompletion(out.data), provider: route.p, providerModel: out.id };
      } catch (e) {
        if (signal?.aborted) throw e;
        if (ctrl.signal.aborted) {
          const t = new Error('모델이 14분 안에 답하지 않았어요. 일을 더 잘게 나눠 부탁하거나 다시 시도해 주세요.');
          t.data = { code: 'timeout', problems };
          throw t;
        }
        const message = String(e?.message || e);
        problems.push({ provider: route.p, model: route.id, message: explain(route.p, message), raw: message.slice(0, 300) });
        if (isRouteError(route.p, message)) {
          markFailed(route, message);
          continue;
        }
        break; // 길 문제가 아닌 오류(대화가 너무 김 등)는 바로 알려 줍니다.
      }
    }
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
  const e = new Error(problems.length ? problems[problems.length - 1].message : '연결할 수 있는 길이 없어요.');
  e.data = { code: isKimi ? 'kimi_unavailable' : 'model_error', problems };
  throw e;
}

/** 대화 제목 짓기 (무료 작은 모델) */
export async function makeTitle(env, text) {
  const fallback = String(text || '새 대화').replace(/\s+/g, ' ').trim().slice(0, 30) || '새 대화';
  text = String(text || '').slice(0, 1500);
  if (!text) return fallback;
  try {
    const r = await env.AI.run('@cf/openai/gpt-oss-20b', {
      messages: [
        {
          role: 'system',
          content:
            'Write a short Korean title (max 20 characters) for a chat that starts with the user message below. Output only the title, no quotes, no punctuation at the end.',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 400,
      reasoning_effort: 'low',
    });
    const title = parseCompletion(r).content.replace(/^["'「『\s]+|["'」』\s]+$/g, '').split('\n')[0].slice(0, 40);
    return title || fallback;
  } catch {
    return fallback;
  }
}

/** 연결 시험: 키미 길마다 아주 짧게 불러 봅니다. */
export async function handleStatus(request, env) {
  const secrets = await getSecrets(env);
  const results = [];
  for (const route of KIMI_ROUTES['kimi-k3.1-pro']) {
    if (route.p === 'moonshot' && !secrets.moonshot_key) {
      results.push({ provider: route.p, ok: false, message: '열쇠가 없어요 (설정에서 넣으면 쓸 수 있어요).' });
      continue;
    }
    const req = { messages: [{ role: 'user', content: 'Say OK' }], max_tokens: 64, reasoning: 'off' };
    try {
      if (route.p === 'moonshot') await moonshotOnce(secrets, route, req);
      else await workersOnce(env, route, req, true);
      failed.delete(`${route.p}:${route.id}`);
      results.push({ provider: route.p, ok: true, message: '연결돼요.' });
    } catch (e) {
      const message = String(e?.message || e);
      if (isRouteError(route.p, message)) markFailed(route, message);
      results.push({ provider: route.p, ok: false, message: explain(route.p, message) });
    }
  }
  return json({ results });
}
