// 모델 연결 (서버 작업실이 부릅니다)
//
// 키미 K3.1 프로는 여러 길로 쓸 수 있습니다. 설정이 "자동"이면 열쇠가 있는 길부터 차례로 써 보고 되는 길을 씁니다.
//   1) moonshot   : 문샷(키미) 공식 연결. 유료, 열쇠 필요.
//   2) nvidia     : 엔비디아 무료 연결 (build.nvidia.com). 열쇠 필요, 분당 요청 수 제한.
//   3) openrouter : 오픈라우터. 유료, 열쇠 필요.
//   4) workers    : 클라우드플레어가 직접 돌리는 @cf/moonshotai/kimi-k3.1-pro (계정에 권한이 있어야 함)
//   5) unified    : 클라우드플레어 인공지능 관문 통합 결제 moonshotai/kimi-k3.1-pro (충전 금액이 있어야 함)
//
// 1~3은 흘려 받기로 받아 서버에서 모읍니다 (오래 걸리는 답에서 연결이 끊기지 않게).

import { splitThink } from '../shared/args.js';
import { codingRank, parseModelId } from '../shared/catalog.js';
import { AUTO_ALL, AUTO_FREE, AUTO_SMART } from '../shared/models.js';
import { PROVIDER_BY_ID, PROVIDERS } from '../shared/providers.js';
import { classifyTask, FAST_PROVIDERS, taskRank } from '../shared/router.js';
import { ChatAccumulator } from '../shared/sse.js';
import { providerConfig } from './providers.js';
import { getSecrets } from './store.js';
import { json } from './util.js';

export const PROVIDER_NAME = {
  ...Object.fromEntries(PROVIDERS.map((p) => [p.id, p.name])),
  workers: '클라우드플레어 직접 실행',
  unified: '클라우드플레어 통합 결제',
};

// 오픈AI 방식으로 부르는 곳 (워커스 인공지능이 아닌 모든 곳)
const isOpenAIStyle = (p) => p !== 'workers' && p !== 'unified';

// 키미 길에서 설정의 "모델 이름 바꾸기"를 쓰는 곳
const KIMI_OVERRIDE = { moonshot: 'moonshot_model', nvidia: 'nvidia_model', openrouter: 'openrouter_model' };

const KIMI_ROUTES = {
  'kimi-k3.1-pro': [
    { p: 'moonshot', id: 'kimi-k3.1-pro' },
    { p: 'nvidia', id: 'moonshotai/kimi-k3.1-pro' },
    { p: 'openrouter', id: 'moonshotai/kimi-k3.1-pro' },
    { p: 'workers', id: '@cf/moonshotai/kimi-k3.1-pro' },
    { p: 'unified', id: 'moonshotai/kimi-k3.1-pro' },
  ],
  'kimi-k3.1-pro-highspeed': [
    { p: 'moonshot', id: 'kimi-k3.1-pro-highspeed' },
    { p: 'unified', id: 'moonshotai/kimi-k3.1-pro-highspeed' },
    // 고속판이 없는 곳은 보통 속도의 같은 모델로 대신합니다.
    { p: 'nvidia', id: 'moonshotai/kimi-k3.1-pro' },
    { p: 'openrouter', id: 'moonshotai/kimi-k3.1-pro' },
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

// 하루·한 주·한 달 쓸 양을 다 쓴 것 (기다려도 금방 안 풀려요). 대기열이 꽉 찬 것(붐빔)과는 달라요.
export function usedUp(message) {
  const m = String(message || '');
  return (
    !/max_wait_ms|overloaded/i.test(m) &&
    /daily|weekly|monthly|per.?(day|week|month)|tokens per day|\bTPD\b|\bRPD\b|PerDay|quota|exceeded your|insufficient_quota|free-models-per-day/i.test(m)
  );
}

function markFailed(route, message) {
  // 다 쓴 곳은 한동안(하루 한도 1시간, 주·달 한도 6시간) 건너뛰어서, 단계마다 헛걸음하지 않게 해요.
  const ms = !usedUp(message) ? SKIP_MS : /week|month/i.test(String(message)) ? 6 * 3600_000 : 3600_000;
  failed.set(`${route.p}:${route.id}`, { at: Date.now(), until: Date.now() + ms, message });
}
function recentlyFailed(route) {
  const f = failed.get(`${route.p}:${route.id}`);
  return f && Date.now() < (f.until || f.at + SKIP_MS) ? f : null;
}

/** 오류를 알아듣기 쉬운 말로 */
export function explain(provider, message) {
  const m = String(message || '');
  const who = PROVIDER_NAME[provider] || provider;
  if (provider === 'workers' && /5018|not allowed to access/i.test(m)) return '이 계정에는 아직 키미 K3.1 프로 사용 권한이 없어요.';
  if (/5035|Workers Free plan/i.test(m)) return '클라우드플레어 무료 요금제에서는 이 모델을 쓸 수 없어요 (워커 유료 요금제 필요).';
  if (/2021|Insufficient unified billing credits/i.test(m))
    return '충전 금액이 없어요. 대시보드 → 인공지능 → 인공지능 관문(AI Gateway) → 크레딧에서 충전하면 바로 써져요.';
  if (/5007|No such model/i.test(m)) return '이 연결에는 해당 모델이 없어요.';
  if (/5028|deprecated/i.test(m)) return '서비스가 끝난 모델이에요.';
  if (/4006|daily free allocation|neurons/i.test(m)) return '오늘 무료 사용량(뉴런 1만 개)을 다 썼어요. 내일 다시 쓰거나 유료 요금제로 바꿔 주세요.';
  if (provider === 'nvidia') {
    if (/not available/i.test(m)) return '엔비디아에서 이 모델의 연결(API)이 아직 열리지 않았어요. 며칠 뒤 다시 해 보거나 다른 길을 써 주세요.';
    if (/^40[13]\b|unauthori[sz]ed|forbidden|invalid.*key|api key/i.test(m)) return '열쇠가 맞지 않아요. build.nvidia.com 에서 열쇠를 다시 만들어 넣어 주세요.';
    if (/^404\b|not found/i.test(m)) return '모델 이름을 찾지 못했어요. 설정에서 엔비디아 모델 이름을 확인해 주세요.';
    if (/^402\b|credit/i.test(m)) return '엔비디아 무료 크레딧을 다 썼어요.';
    if (/^429\b|rate.?limit|too many/i.test(m)) return '무료 한도(분당 약 40번)를 넘었어요. 1분쯤 뒤 다시 해 주세요.';
    if (/max_wait_ms|overloaded|^50[234]\b/i.test(m)) return '무료 서버에 사람이 몰려 대기열이 꽉 찼어요. 조금 뒤 다시 하면 보통 돼요.';
  }
  if (/^401\b|invalid_authentication|unauthori[sz]ed|invalid.*api.?key/i.test(m)) return '열쇠가 맞지 않아요. 설정에서 다시 넣어 주세요.';
  if (/^402\b|insufficient|balance|quota|credit/i.test(m)) return `잔액이 부족해요. ${who}에서 충전해 주세요.`;
  if (/^429\b|rate.?limit|too many requests/i.test(m)) return '너무 자주 요청했어요. 잠시 뒤 다시 해 주세요.';
  if (/^404\b|model_not_found|not found/i.test(m)) return '모델 이름을 찾지 못했어요. 설정에서 모델 이름을 확인해 주세요.';
  if (/3040|capacity|overloaded|^50[234]\b/i.test(m)) return '서버가 지금 붐비거나 멈춰 있어요. 잠시 뒤 다시 해 주세요.';
  if (/context|too long|maximum.*tokens|max_tokens/i.test(m)) return '대화가 모델이 받을 수 있는 길이를 넘었어요. 새 대화를 시작하거나 오래된 내용을 줄여 주세요.';
  if (/연결이 \d+분 동안 멈췄|network|fetch failed|ECONN|socket/i.test(m)) return `연결이 끊겼어요: ${m.slice(0, 200)}`;
  return m.slice(0, 300);
}

// 다음 길로 넘어가도 되는 오류 (권한·요금·모델 없음·한도·서버 멈춤)
export function isRouteError(provider, message) {
  return /5018|5035|2021|5007|5028|not allowed|not available|Free plan|credits|No such model|deprecated|^40[1234]\b|^429\b|^50[234]\b|rate.?limit|invalid_authentication|unauthori[sz]ed|insufficient|balance|model_not_found|not found/i.test(
    String(message || ''),
  );
}

// 잠깐 붐비거나 끊긴 것 (조금 뒤 다시 하면 될 수 있는 오류)
export function isBusy(message) {
  return /^(429|500|502|503|504|529)\b|overloaded|capacity|3040|max_wait_ms|too many requests|rate.?limit|연결이 \d+분 동안 멈췄|fetch failed|network|ECONNRESET|socket|1분 안에 답이 없었/i.test(
    String(message || ''),
  );
}

function kimiEffort(level) {
  if (level === 'off') return 'none';
  if (level === 'low') return 'low';
  if (level === 'medium' || level === 'high') return 'high';
  return 'max';
}

// think: 생각 글을 돌려보낼 때 쓰는 이름 ('reasoning_content' | 'reasoning' | null)
function cleanMessages(messages, think) {
  return messages.map((m) => {
    const out = { role: m.role, content: m.content ?? '' };
    if (m.tool_calls?.length) out.tool_calls = m.tool_calls;
    if (m.tool_call_id) out.tool_call_id = m.tool_call_id;
    if (think && m.role === 'assistant' && m.reasoning_content) out[think] = m.reasoning_content;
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

const IDLE_LIMIT = 5 * 60 * 1000; // 흘려 받는 중에 5분 동안 아무것도 안 오면 끊습니다

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(t), reject(new Error('멈췄어요.'))), { once: true });
  });

/** 흘려 받은 답을 끝까지 모읍니다. */
async function readStream(res, signal) {
  const type = res.headers.get('content-type') || '';
  if (!/event-stream/i.test(type)) {
    // 흘려 받기를 무시하고 한 번에 준 경우
    const text = await res.text();
    const parsed = parseCompletion(text);
    const errObj = (() => {
      try {
        return JSON.parse(text)?.error;
      } catch {
        return null;
      }
    })();
    if (errObj && !parsed.content && !parsed.tool_calls.length) throw new Error(`${res.status} ${typeof errObj === 'string' ? errObj : errObj.message || JSON.stringify(errObj)}`);
    return parsed;
  }
  const acc = new ChatAccumulator();
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let idle;
  let rejectIdle;
  const idleStop = new Promise((_, reject) => (rejectIdle = reject));
  idleStop.catch(() => {});
  const arm = () => {
    clearTimeout(idle);
    idle = setTimeout(() => rejectIdle(new Error(`연결이 ${IDLE_LIMIT / 60000}분 동안 멈췄어요.`)), IDLE_LIMIT);
  };
  arm();
  try {
    for (;;) {
      if (signal?.aborted) throw new Error('멈췄어요.');
      const { done, value } = await Promise.race([reader.read(), idleStop]);
      if (done) break;
      arm();
      acc.push(value);
    }
  } catch (e) {
    reader.cancel().catch(() => {});
    throw e;
  } finally {
    clearTimeout(idle);
  }
  const out = acc.end();
  if (out.error && !out.content && !out.tool_calls.length) throw new Error(String(out.error));
  return { content: out.content, reasoning: out.reasoning, tool_calls: out.tool_calls, finish: out.finish || (out.tool_calls.length ? 'tool_calls' : 'stop'), usage: out.usage };
}

/** 문샷·엔비디아·오픈라우터: 오픈AI 방식으로 흘려 받습니다. */
/** 도구를 못 쓰는 모델용: 도구 호출·결과를 글로 바꿉니다. */
export function flattenTools(messages) {
  const out = [];
  for (const m of messages) {
    let msg;
    if (m.role === 'tool') {
      msg = { role: 'user', content: `[도구 결과] ${typeof m.content === 'string' ? m.content : JSON.stringify(m.content)}` };
    } else if (m.role === 'assistant' && m.tool_calls?.length) {
      const calls = m.tool_calls.map((tc) => `[도구 호출 ${tc.function?.name}(${String(tc.function?.arguments || '').slice(0, 2000)})]`).join('\n');
      msg = { role: 'assistant', content: [m.content || '', calls].filter(Boolean).join('\n') };
    } else {
      msg = { role: m.role, content: m.content ?? '' };
    }
    // 같은 쪽 말이 이어지면 하나로 합칩니다 (번갈아 말해야 하는 곳이 있어요).
    const last = out[out.length - 1];
    if (last && last.role === msg.role && msg.role !== 'system' && typeof last.content === 'string' && typeof msg.content === 'string') {
      last.content += '\n\n' + msg.content;
    } else out.push(msg);
  }
  return out;
}

async function openaiOnce(secrets, route, req, signal) {
  const cfg = providerConfig(secrets, route.p);
  if (!cfg?.ready) throw new Error(`401 ${PROVIDER_NAME[route.p] || route.p} 열쇠가 없어요.`);
  // 모델 이름 바꾸기는 키미 기본 모델에만 씁니다 (고속판 이름은 그대로).
  const model = (route.kimi && route.id.endsWith('kimi-k3.1-pro') && secrets[KIMI_OVERRIDE[route.p]]) || route.id;
  let think = cfg.think;
  const body = {
    model,
    messages: cleanMessages(req.messages, think),
    stream: true,
    stream_options: { include_usage: true },
    max_tokens: req.max_tokens,
  };
  if (req.tools?.length) body.tools = req.tools;
  const lvl = req.reasoning;
  if (lvl && lvl !== 'auto') {
    if (route.p === 'openrouter') {
      body.reasoning = lvl === 'off' ? { enabled: false } : { effort: lvl === 'low' ? 'low' : lvl === 'medium' ? 'medium' : 'high' };
    } else if (route.kimi) {
      body.reasoning_effort = kimiEffort(lvl);
      if (route.p === 'nvidia' && lvl === 'off') body.chat_template_kwargs = { thinking: false };
    } else {
      body.reasoning_effort = lvl === 'off' ? 'none' : lvl === 'max' ? 'high' : lvl;
    }
  }
  const headers = { ...cfg.headers, accept: 'text/event-stream' };
  const outKey = () => ('max_tokens' in body ? 'max_tokens' : 'max_completion_tokens');

  let busyTries = 0;
  let stripped = false;
  for (let attempt = 0; attempt < 10; attempt++) {
    const res = await fetch(cfg.base + '/chat/completions', { method: 'POST', headers, body: JSON.stringify(body), signal });
    if (res.ok) return { id: model, parsed: await readStream(res, signal), noTools: !!req.tools?.length && !body.tools };
    const text = await res.text().catch(() => '');
    // 받지 않는 설정은 빼고 다시 해 봅니다.
    if (res.status === 400 || res.status === 422) {
      if (/max_completion_tokens/i.test(text) && 'max_tokens' in body) {
        body.max_completion_tokens = body.max_tokens;
        delete body.max_tokens;
        continue;
      }
      if (/reasoning_effort/i.test(text) && 'reasoning_effort' in body) {
        delete body.reasoning_effort;
        continue;
      }
      if (/chat_template_kwargs/i.test(text) && body.chat_template_kwargs) {
        delete body.chat_template_kwargs;
        continue;
      }
      if (/stream_options/i.test(text) && body.stream_options) {
        delete body.stream_options;
        continue;
      }
      if (/reasoning_content|\breasoning\b/i.test(text) && (think || body.reasoning)) {
        think = null;
        body.messages = body.tools ? cleanMessages(req.messages, null) : flattenTools(cleanMessages(req.messages, null));
        delete body.reasoning;
        continue;
      }
      if (/max_tokens|max_completion_tokens|maximum.*tokens|max.?output/i.test(text) && body[outKey()] > 4096) {
        const k = outKey();
        body[k] = body[k] > 16384 ? 16384 : body[k] > 8192 ? 8192 : 4096;
        continue;
      }
      // 도구를 못 쓰는 모델이면 도구 없이 글로만 답하게 합니다.
      if (/tool|function/i.test(text) && body.tools) {
        delete body.tools;
        body.messages = flattenTools(body.messages);
        continue;
      }
      // 무엇이 문제인지 말해 주지 않으면 덤으로 넣은 설정을 한꺼번에 빼고 한 번만 더 해 봅니다.
      if (!stripped) {
        stripped = true;
        const before = JSON.stringify(body);
        delete body.reasoning_effort;
        delete body.chat_template_kwargs;
        delete body.stream_options;
        delete body.reasoning;
        if (JSON.stringify(body) !== before) continue;
      }
    }
    // 붐빔·잠깐 한도는 조금 기다렸다 한 번 더 (더 길게 기다리는 건 작업실이 해요).
    // 하루·한 주·한 달 양을 다 쓴 것은 기다려도 안 풀리니 바로 다음 곳으로 넘어가요.
    if ((res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) && busyTries < 1 && !usedUp(text)) {
      busyTries++;
      const after = Number(res.headers.get('retry-after'));
      const wait = Number.isFinite(after) && after > 0 ? Math.min(after * 1000, 20_000) : 6000;
      await sleep(wait, signal);
      continue;
    }
    const e = new Error(`${res.status} ${text.slice(0, 400)}`);
    e.status = res.status;
    throw e;
  }
  throw new Error('400 연결 설정을 맞추지 못했어요.');
}

async function workersOnce(env, route, req, isKimi, signal) {
  const input = { messages: cleanMessages(req.messages, isKimi ? 'reasoning_content' : null), max_tokens: req.max_tokens };
  if (req.tools?.length) input.tools = req.tools;
  const lvl = req.reasoning;
  let extra = false;
  if (isKimi) {
    if (lvl && lvl !== 'auto') input.reasoning_effort = kimiEffort(lvl);
  } else {
    const r = WORKERS_REASONING[route.id];
    if (r && lvl === 'off') Object.assign(input, r.off);
    else if (r?.effort && lvl && lvl !== 'off' && lvl !== 'auto') input.reasoning_effort = lvl === 'max' ? 'high' : lvl;
    else if (!r && lvl && lvl !== 'auto') {
      // 목록에서 새로 찾은 모델: 생각 정도를 넣어 보고, 안 받으면 빼고 다시 해요.
      input.reasoning_effort = lvl === 'off' ? 'none' : lvl === 'max' ? 'high' : lvl;
      extra = true;
    }
  }
  // 워커스 인공지능은 멈춤 신호를 받지 않아서, 멈추면 기다리지 않고 바로 끝냅니다.
  const stopped = new Promise((_, reject) => {
    if (signal?.aborted) reject(new Error('멈췄어요.'));
    signal?.addEventListener('abort', () => reject(new Error('멈췄어요.')), { once: true });
  });
  try {
    const data = await Promise.race([env.AI.run(route.id, input), stopped]);
    return { id: route.id, data };
  } catch (e) {
    if (!extra || signal?.aborted) throw e;
    delete input.reasoning_effort;
    const data = await Promise.race([env.AI.run(route.id, input), stopped]);
    return { id: route.id, data };
  }
}

function missingKey(p) {
  const e = new Error(`${PROVIDER_NAME[p] || p} 열쇠가 없어요. 설정 → 모델 연결에서 열쇠를 넣어 주세요.`);
  e.data = { code: 'missing_key', provider: p, problems: [] };
  return e;
}

// 무료 자동: 목록을 아직 못 불러온 곳에서 쓸 모델
const AUTO_DEFAULTS = {
  groq: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b'],
  google: ['gemini-3.8-flash', 'gemini-3.6-flash'],
  mistral: ['devstral-latest', 'codestral-latest', 'mistral-medium-latest'],
  zai: ['glm-4.7-flash'],
  runcrate: ['zai-org/GLM-5.3', 'deepseek-ai/DeepSeek-V4.1-Flash'],
  vaaya: ['deepseek/deepseek-v4-flash:free', 'openai/gpt-oss-120b:free'],
  openrouter: ['openrouter/free'],
  nvidia: ['deepseek-ai/deepseek-v4-pro', 'qwen/qwen3-coder-480b-a35b-instruct'],
};
// 클라우드플레어 무료 모델 (하루 무료량이 적어서 맨 뒤에)
const AUTO_WORKERS = ['@cf/openai/gpt-oss-120b', '@cf/qwen/qwen3.8-27b'];
// 연결처마다 몇 개의 모델을 차례로 쓸지 (많을수록 한 곳이 막혀도 오래 이어서 써요).
// 엔비디아는 하루 한도 없이 분당 횟수만 있어서 더 많이 넣어요.
const AUTO_PER_PROVIDER = 3;
const AUTO_PER_NVIDIA = 5;

// 같은 모델이면 돈이 덜 드는 곳부터 (무료 → 체험 크레딧 → 유료)
const COST_ORDER = { free: 0, tier: 0, credit: 1, paid: 2 };

/**
 * 자동 길: 열쇠를 넣은 연결처의 모델을 그 일을 잘하는 순서로 늘어놓아요.
 * task 를 안 주면 코딩 순서 (무료 자동), 주면 상황별 자동이에요 (router.js).
 * all 을 켜면 내 모델 자동: 체험 크레딧·유료 연결처의 모델까지 모두 써요.
 * 무료 연결처에서는 그때도 무료 모델만 써요.
 */
export async function autoRoutes(env, secrets, task = 'code', { all = false } = {}) {
  const rankOf = task === 'code' ? codingRank : (id) => taskRank(task, id);
  const out = [];
  if (providerConfig(secrets, 'nvidia')?.ready) out.push({ p: 'nvidia', id: 'moonshotai/kimi-k3.1-pro', kimi: true, rank: rankOf('kimi-k3.1-pro') });
  if (all && providerConfig(secrets, 'moonshot')?.ready) out.push({ p: 'moonshot', id: 'kimi-k3.1-pro', kimi: true, rank: rankOf('kimi-k3.1-pro') });
  const tiers = all ? ['free', 'tier', 'credit', 'paid'] : ['free', 'tier'];
  // noAuto 인 곳(대화가 남에게 보일 수 있는 중계소)은 자동으로 쓰지 않고, 직접 고를 때만 써요.
  const ready = PROVIDERS.filter((p) => tiers.includes(p.free) && !p.noAuto && p.id !== 'moonshot' && providerConfig(secrets, p.id)?.ready);
  await Promise.all(
    ready.map(async (p) => {
      const cache = await env.KV.get('cache:models:' + p.id, 'json').catch(() => null);
      const paidOk = p.free === 'credit' || p.free === 'paid';
      // 그림이 있으면 그림을 보는 모델만 써요.
      let list = (cache?.models || []).filter((m) => (paidOk || m.free) && m.tools !== false && (task !== 'vision' || m.vision)).map((m) => m.providerModel);
      if (!list.length) list = AUTO_DEFAULTS[p.id] || (all ? p.fallbackModels || [] : []);
      const best = list
        .filter((id) => !/kimi-k3/i.test(id) || (all && p.id !== 'nvidia'))
        .map((id) => ({ p: p.id, id, rank: rankOf(id) }))
        .filter((r) => r.rank < 999 || r.id === 'openrouter/free' || p.custom)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, p.id === 'nvidia' ? AUTO_PER_NVIDIA : AUTO_PER_PROVIDER);
      out.push(...best);
    }),
  );
  const order = PROVIDERS.map((p) => p.id);
  const cost = (r) => COST_ORDER[PROVIDER_BY_ID[r.p]?.free] ?? 2;
  // 간단한 질문은 빠른 곳을 먼저 써요.
  const fast = (r) => (task === 'quick' && FAST_PROVIDERS.has(r.p) ? 0 : 1);
  out.sort((a, b) => fast(a) - fast(b) || a.rank - b.rank || cost(a) - cost(b) || order.indexOf(a.p) - order.indexOf(b.p));
  // 클라우드플레어 무료 모델은 그림을 못 봐서, 그림이 있을 때는 넣지 않아요.
  if (task !== 'vision') for (const id of AUTO_WORKERS) out.push({ p: 'workers', id, rank: rankOf(id) });
  // 최근에 실패한 길은 뒤로
  return [...out.filter((r) => !recentlyFailed(r)), ...out.filter((r) => recentlyFailed(r))];
}

/** 쓸 길을 고릅니다. */
async function pickRoutes(env, model, req) {
  const secrets = await getSecrets(env);
  const isKimi = model in KIMI_ROUTES;
  const hasKey = (p) => !isOpenAIStyle(p) || providerConfig(secrets, p)?.ready;
  let routes;
  let task;
  if (model === AUTO_SMART) {
    task = classifyTask(req?.messages);
    routes = (await autoRoutes(env, secrets, task)).map((r) => ({ ...r, auto: true }));
  } else if (model === AUTO_FREE) {
    routes = (await autoRoutes(env, secrets)).map((r) => ({ ...r, auto: true }));
  } else if (model === AUTO_ALL) {
    routes = (await autoRoutes(env, secrets, 'code', { all: true })).map((r) => ({ ...r, auto: true }));
  } else if (isKimi) {
    routes = KIMI_ROUTES[model].filter((r) => hasKey(r.p)).map((r) => ({ ...r, kimi: true }));
    const pref = secrets.route_pref || 'auto';
    if (pref !== 'auto') {
      const only = routes.filter((r) => r.p === pref);
      if (!only.length) {
        const e = new Error(
          isOpenAIStyle(pref) && !hasKey(pref)
            ? `${PROVIDER_NAME[pref]} 연결을 고르셨는데 열쇠가 없어요. 설정에서 열쇠를 넣어 주세요.`
            : '고른 연결 방식으로는 이 모델을 쓸 수 없어요.',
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
    const parsed = parseModelId(model);
    if (!parsed) {
      const e = new Error('알 수 없는 모델이에요: ' + model);
      e.data = { code: 'model_error', problems: [] };
      throw e;
    }
    if (!hasKey(parsed.provider)) throw missingKey(parsed.provider);
    routes = [{ p: parsed.provider, id: parsed.model }];
  }
  return { routes, isKimi, secrets, task };
}

/**
 * 모델을 한 번 부릅니다 (한 번에 받기).
 * @returns {{content, reasoning, tool_calls, finish, usage, provider, providerModel}}
 * 실패하면 e.data = { code, problems } 가 붙은 오류를 던집니다.
 */
export async function callModel(env, req, signal) {
  const model = String(req.model || 'kimi-k3.1-pro');
  req = { ...req, max_tokens: Math.min(Math.max(Number(req.max_tokens) || 16384, 256), 131072) };
  const { routes, isKimi, secrets, task } = await pickRoutes(env, model, req);
  // 고른 모델이 한도에 걸리거나 붐비면 무료 자동 길을 뒤에 붙여 둡니다 (설정에서 끌 수 있어요).
  let fallbackAt = -1;
  if (req.fallback && model !== AUTO_FREE && model !== AUTO_SMART && model !== AUTO_ALL) {
    const seen = new Set(routes.map((r) => `${r.p}:${r.id}`));
    const extra = (await autoRoutes(env, secrets)).filter((r) => !seen.has(`${r.p}:${r.id}`));
    if (extra.length) {
      fallbackAt = routes.length;
      routes.push(...extra.map((r) => ({ ...r, auto: true, fallback: true })));
    }
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), MODEL_TIMEOUT);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const problems = [];
  try {
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];
      // 고른 모델의 오류가 길 문제가 아니면 대신 쓰지 않아요 (예: 대화가 너무 김).
      if (i === fallbackAt && problems.length && !problems.every((p) => p.routeProblem)) break;
      try {
        const kimiLike = isKimi || !!route.kimi;
        const out = isOpenAIStyle(route.p) ? await openaiOnce(secrets, route, req, ctrl.signal) : await workersOnce(env, route, req, kimiLike, ctrl.signal);
        failed.delete(`${route.p}:${route.id}`);
        return {
          ...(out.parsed || parseCompletion(out.data)),
          provider: route.p,
          providerModel: out.id,
          noTools: !!out.noTools,
          fallback: route.fallback ? { from: model, reason: problems[0]?.message || '' } : undefined,
          task, // 상황별 자동이 판단한 일 (아니면 없음)
        };
      } catch (e) {
        if (signal?.aborted) throw e;
        if (ctrl.signal.aborted) {
          const t = new Error('모델이 14분 안에 답하지 않았어요. 일을 더 잘게 나눠 부탁하거나 다시 시도해 주세요.');
          t.data = { code: 'timeout', problems };
          throw t;
        }
        const message = String(e?.message || e);
        const busy = isBusy(message);
        const routeProblem = busy || isRouteError(route.p, message);
        problems.push({ provider: route.p, model: route.id, message: explain(route.p, message), raw: message.slice(0, 300), routeProblem });
        if (busy) {
          // 붐빔은 다음 길을 써 봐요. 자동 길과 양을 다 쓴 길은 뒤로 미뤄 둬요.
          if (route.auto || usedUp(message)) markFailed(route, message);
          continue;
        }
        if (routeProblem || route.auto) {
          markFailed(route, message);
          continue; // 자동 길은 어떤 오류든 다음 곳으로 넘어가요.
        }
        break; // 길 문제가 아닌 오류(대화가 너무 김 등)는 바로 알려 줍니다.
      }
    }
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
  // 열쇠를 넣은 곳(문샷·엔비디아·오픈라우터)의 이유가 가장 중요해요.
  const main = problems.find((p) => isOpenAIStyle(p.provider)) || problems[0];
  const busy = problems.some((p) => isBusy(p.raw));
  const e = new Error(main ? `${PROVIDER_NAME[main.provider] || main.provider}: ${main.message}` : '연결할 수 있는 길이 없어요.');
  e.data = { code: busy ? 'busy' : isKimi ? 'kimi_unavailable' : 'model_error', problems, busyProvider: busy ? (problems.find((p) => isBusy(p.raw)) || {}).provider : undefined };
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

/** 연결 시험: 키미 길마다 아주 짧게 불러 봅니다 (한꺼번에). */
export async function handleStatus(request, env) {
  const secrets = await getSecrets(env);
  const req = { messages: [{ role: 'user', content: 'Say OK' }], max_tokens: 64, reasoning: 'off' };
  const results = await Promise.all(
    KIMI_ROUTES['kimi-k3.1-pro'].map(async (route) => {
      if (isOpenAIStyle(route.p) && !providerConfig(secrets, route.p)?.ready)
        return { provider: route.p, ok: false, missing: true, message: '열쇠가 없어요 (설정에서 넣으면 쓸 수 있어요).' };
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 60_000);
      try {
        const out = isOpenAIStyle(route.p)
          ? await openaiOnce(secrets, { ...route, kimi: true }, req, ctrl.signal)
          : await workersOnce(env, route, req, true, ctrl.signal);
        failed.delete(`${route.p}:${route.id}`);
        return { provider: route.p, ok: true, message: `연결돼요 (${out.id}).` };
      } catch (e) {
        const message = ctrl.signal.aborted ? '1분 안에 답이 없었어요. 붐비는 중일 수 있어요.' : String(e?.message || e);
        if (!isBusy(message) && isRouteError(route.p, message)) markFailed(route, message);
        return { provider: route.p, ok: false, busy: isBusy(message), message: explain(route.p, message) };
      } finally {
        clearTimeout(timer);
      }
    }),
  );
  return json({ results });
}
