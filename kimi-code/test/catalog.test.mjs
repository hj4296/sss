import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeModel, isChatModel, parseModelId } from '../src/shared/catalog.js';
import { findModel } from '../src/shared/models.js';
import { handleModels, resolveModel } from '../src/worker/catalog.js';
import { callModel, flattenTools } from '../src/worker/model.js';
import { setSecrets } from '../src/worker/store.js';

function makeEnv(secrets, extra = {}) {
  const kv = new Map([['cfg:secrets', JSON.stringify(secrets)]]);
  return {
    kv,
    KV: {
      get: async (k, type) => (kv.has(k) ? (type === 'json' ? JSON.parse(kv.get(k)) : kv.get(k)) : null),
      put: async (k, v) => kv.set(k, v),
      delete: async (k) => kv.delete(k),
    },
    AI: {
      run: async () => {
        throw new Error('쓰지 않아요');
      },
      models: async () => [],
      ...extra,
    },
  };
}
async function useEnv(secrets, extra) {
  const env = makeEnv(secrets, extra);
  await setSecrets(env, {});
  return env;
}

function sse(objs) {
  const text = objs.map((o) => 'data: ' + JSON.stringify(o) + '\n\n').join('') + 'data: [DONE]\n\n';
  return new Response(text, { headers: { 'content-type': 'text/event-stream' } });
}
const okAnswer = () => sse([{ choices: [{ delta: { content: '좋아요' }, finish_reason: 'stop' }] }]);

const calls = [];
function mockFetch(handler) {
  calls.length = 0;
  globalThis.fetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: String(url), headers: init.headers, body });
    return handler(calls.length, body, String(url));
  };
}

const msgs = [
  { role: 'system', content: 'sys' },
  { role: 'user', content: '파일 만들어 줘' },
  { role: 'assistant', content: '', tool_calls: [{ id: 't1', type: 'function', function: { name: 'write_file', arguments: '{"path":"a.txt"}' } }] },
  { role: 'tool', tool_call_id: 't1', content: '저장했어요' },
  { role: 'user', content: '고마워' },
];
const tools = [{ type: 'function', function: { name: 'write_file', parameters: { type: 'object' } } }];

test('모델 번호 읽기와 설명 붙이기', () => {
  assert.deepEqual(parseModelId('nvidia::deepseek-ai/deepseek-v4-pro'), { provider: 'nvidia', model: 'deepseek-ai/deepseek-v4-pro' });
  assert.equal(parseModelId('없는곳::x'), null);
  assert.equal(isChatModel('nvidia/nv-embed-v2'), false);
  assert.equal(isChatModel('openai/whisper-large-v3'), false);
  assert.equal(isChatModel('qwen/qwen3-coder-480b'), true);
  const m = describeModel('groq', 'qwen/qwen3-coder-32b');
  assert.equal(m.id, 'groq::qwen/qwen3-coder-32b');
  assert.equal(m.maker, '알리바바');
  assert.match(m.desc, /코더/);
  assert.equal(m.free, true);
  assert.equal(m.recommended, true);
  // 서버도 같은 번호로 모델을 찾아요
  assert.equal(findModel('groq::qwen/qwen3-coder-32b').provider, 'groq');
  assert.equal(findModel('엉터리').id, 'kimi-k3.1-pro');
});

test('모델 목록: 열쇠 있는 곳만 불러오고, 채팅 모델만 남기고, 기억해 둬요', async () => {
  const env = await useEnv(
    { nvidia_key: 'nvapi-test', openrouter_key: 'sk-or-test' },
    {
      models: async () => [
        { name: '@cf/meta/llama-4-scout-17b-16e-instruct', properties: [{ property_id: 'function_calling', value: 'true' }, { property_id: 'context_window', value: '131000' }] },
        { name: '@cf/baai/bge-m3', properties: [] },
      ],
    },
  );
  mockFetch((n, body, url) => {
    if (url.startsWith('https://integrate.api.nvidia.com/v1/models'))
      return Response.json({ data: [{ id: 'moonshotai/kimi-k3.1-pro' }, { id: 'deepseek-ai/deepseek-v4-pro' }, { id: 'nvidia/nv-embedqa-e5-v5' }] });
    if (url.startsWith('https://openrouter.ai/api/v1/models'))
      return Response.json({
        data: [
          { id: 'qwen/qwen3-coder:free', name: 'Qwen: Qwen3 Coder (free)', pricing: { prompt: '0', completion: '0' }, context_length: 262144, supported_parameters: ['tools'], architecture: { input_modalities: ['text'], output_modalities: ['text'] } },
          { id: 'openai/gpt-image-2', pricing: { prompt: '1', completion: '1' }, architecture: { output_modalities: ['image'] } },
          { id: 'anthropic/claude-sonnet-5', pricing: { prompt: '0.000003', completion: '0.000015' }, supported_parameters: ['tools'], architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] } },
        ],
      });
    return new Response('없음', { status: 404 });
  });
  const res = await handleModels(new Request('https://x/api/models'), env);
  const { groups } = await res.json();
  const by = Object.fromEntries(groups.map((g) => [g.id, g]));
  assert.equal(groups[0].id, 'auto');
  assert.equal(groups[1].id, 'kimi');
  assert.ok(by.workers.models.some((m) => m.id === '@cf/meta/llama-4-scout-17b-16e-instruct'));
  assert.ok(!by.workers.models.some((m) => m.id === '@cf/baai/bge-m3'));
  assert.deepEqual(
    by.nvidia.models.map((m) => m.id).sort(),
    ['nvidia::deepseek-ai/deepseek-v4-pro', 'nvidia::moonshotai/kimi-k3.1-pro'],
  );
  const free = by.openrouter.models.find((m) => m.id === 'openrouter::qwen/qwen3-coder:free');
  assert.equal(free.free, true);
  assert.equal(free.ctx, 262144);
  assert.equal(free.name, 'Qwen3 Coder (free)');
  const paid = by.openrouter.models.find((m) => m.id === 'openrouter::anthropic/claude-sonnet-5');
  assert.equal(paid.free, false);
  assert.equal(paid.vision, true);
  assert.ok(!by.openrouter.models.some((m) => m.id.includes('gpt-image')));
  assert.equal(by.groq.ready, false);
  assert.equal(by.groq.models.length, 0);
  // 두 번째는 기억해 둔 것을 써요 (연결처를 다시 부르지 않아요)
  const before = calls.length;
  await handleModels(new Request('https://x/api/models'), env);
  assert.equal(calls.length, before);
  // 서버는 기억해 둔 목록에서 문맥 길이를 찾아요
  assert.equal((await resolveModel(env, 'openrouter::qwen/qwen3-coder:free')).ctx, 262144);
});

test('다른 연결처 모델 부르기: 주소·열쇠·생각 기본값', async () => {
  const env = await useEnv({ groq_key: 'gsk_test' });
  mockFetch(() => okAnswer());
  const r = await callModel(env, { model: 'groq::qwen/qwen3-coder-32b', messages: msgs, tools, reasoning: 'auto', max_tokens: 8000 });
  assert.equal(r.content, '좋아요');
  assert.equal(r.provider, 'groq');
  assert.equal(calls[0].url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(calls[0].headers.authorization, 'Bearer gsk_test');
  assert.equal(calls[0].body.model, 'qwen/qwen3-coder-32b');
  assert.equal('reasoning_effort' in calls[0].body, false);
  assert.ok(calls[0].body.tools);
});

test('열쇠가 없으면 바로 알려 줘요', async () => {
  const env = await useEnv({});
  mockFetch(() => okAnswer());
  await assert.rejects(callModel(env, { model: 'google::gemini-3-flash', messages: msgs }), (e) => {
    assert.equal(e.data.code, 'missing_key');
    assert.equal(e.data.provider, 'google');
    assert.match(e.message, /구글 제미나이 열쇠가 없어요/);
    return true;
  });
  assert.equal(calls.length, 0);
});

test('도구를 못 쓰는 모델은 도구 없이 글로 다시 해요', async () => {
  const env = await useEnv({ mistral_key: 'm-test' });
  mockFetch((n) => (n === 1 ? new Response('{"error":"This model does not support tools"}', { status: 400 }) : okAnswer()));
  const r = await callModel(env, { model: 'mistral::mistral-small-latest', messages: msgs, tools, reasoning: 'auto', max_tokens: 8000 });
  assert.equal(r.content, '좋아요');
  assert.equal(r.noTools, true);
  const second = calls[1].body;
  assert.equal(second.tools, undefined);
  assert.ok(second.messages.every((m) => m.role !== 'tool' && !m.tool_calls));
  assert.match(second.messages.find((m) => m.role === 'assistant').content, /도구 호출 write_file/);
  assert.match(second.messages.at(-1).content, /\[도구 결과\] 저장했어요[\s\S]*고마워/);
});

test('max_tokens 대신 max_completion_tokens 를 쓰는 곳, 생각 정도를 안 받는 곳', async () => {
  const env = await useEnv({ openai_key: 'sk-test' });
  mockFetch((n) => {
    if (n === 1) return new Response(`{"error":{"message":"Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead."}}`, { status: 400 });
    if (n === 2) return new Response('{"error":{"message":"Unsupported value: reasoning_effort"}}', { status: 400 });
    return okAnswer();
  });
  const r = await callModel(env, { model: 'openai::gpt-5.2', messages: msgs, reasoning: 'high', max_tokens: 16000 });
  assert.equal(r.content, '좋아요');
  assert.equal(calls[0].body.reasoning_effort, 'high');
  assert.equal(calls[1].body.max_completion_tokens, 16000);
  assert.equal('max_tokens' in calls[1].body, false);
  assert.equal('reasoning_effort' in calls[2].body, false);
});

test('앤트로픽 머리글, 직접 연결 주소', async () => {
  let env = await useEnv({ anthropic_key: 'sk-ant-test' });
  mockFetch(() => okAnswer());
  await callModel(env, { model: 'anthropic::claude-sonnet-5', messages: msgs, max_tokens: 4000 });
  assert.equal(calls[0].url, 'https://api.anthropic.com/v1/chat/completions');
  assert.equal(calls[0].headers['x-api-key'], 'sk-ant-test');
  assert.equal(calls[0].headers['anthropic-version'], '2023-06-01');

  env = await useEnv({ custom_key: 'c-test', custom_base: 'https://llm.example.com/v1/' });
  mockFetch(() => okAnswer());
  await callModel(env, { model: 'custom::my-model', messages: msgs, max_tokens: 4000 });
  assert.equal(calls[0].url, 'https://llm.example.com/v1/chat/completions');
});

test('도구 글로 바꾸기: 같은 쪽 말은 합쳐요', () => {
  const out = flattenTools(msgs);
  assert.deepEqual(
    out.map((m) => m.role),
    ['system', 'user', 'assistant', 'user'],
  );
});

test('무료 자동: 열쇠 있는 무료 연결처의 코딩 잘하는 모델 순서, 실패하면 다음 곳', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-t', groq_key: 'gsk_t', openai_key: 'sk-paid' });
  // 그로크 목록은 기억해 둔 것을 써요
  await env.KV.put(
    'cache:models:groq',
    JSON.stringify({ at: Date.now(), models: [describeModel('groq', 'llama-3.1-8b-instant'), describeModel('groq', 'openai/gpt-oss-120b'), describeModel('groq', 'qwen/qwen3.8-27b')] }),
  );
  const { autoRoutes } = await import('../src/worker/model.js');
  const routes = await autoRoutes(env, { nvidia_key: 'nvapi-t', groq_key: 'gsk_t', openai_key: 'sk-paid' });
  const ids = routes.map((r) => `${r.p}:${r.id}`);
  assert.equal(ids[0], 'nvidia:moonshotai/kimi-k3.1-pro');
  assert.ok(ids.includes('groq:openai/gpt-oss-120b'));
  assert.ok(!ids.some((x) => x.startsWith('openai:')), '유료 연결처는 넣지 않아요');
  assert.ok(!ids.includes('groq:llama-3.1-8b-instant'), '코딩 순위에 없는 작은 모델은 빼요');
  assert.equal(ids.at(-1), 'workers:@cf/qwen/qwen3.8-27b');

  // 엔비디아는 한도(429), 다음 엔비디아 모델은 붐빔, 그로크는 성공
  mockFetch((n, body, url) => {
    if (url.includes('nvidia')) return new Response('{"error":"rate limit"}', { status: n === 1 ? 429 : 503 });
    return okAnswer();
  });
  const r = await callModel(env, { model: 'auto-free', messages: msgs, tools, max_tokens: 4000 });
  assert.equal(r.provider, 'groq');
  assert.equal(r.content, '좋아요');
});

test('대신 쓰기: 고른 모델이 한도에 걸리면 무료 자동 길로 이어서 해요', async () => {
  const env = await useEnv({ openrouter_key: 'sk-or', groq_key: 'gsk_t' });
  mockFetch((n, body, url) => {
    if (url.includes('openrouter')) return new Response('{"error":"Rate limit exceeded: free-models-per-day"}', { status: 429 });
    return okAnswer();
  });
  const r = await callModel(env, { model: 'openrouter::qwen/qwen3-coder:free', messages: msgs, max_tokens: 4000, fallback: true });
  assert.equal(r.provider, 'groq');
  assert.equal(r.fallback.from, 'openrouter::qwen/qwen3-coder:free');
  // 끄면 넘어가지 않아요
  mockFetch((n, body, url) => (url.includes('openrouter') ? new Response('{"error":"Rate limit exceeded"}', { status: 429 }) : okAnswer()));
  await assert.rejects(callModel(env, { model: 'openrouter::qwen/qwen3-coder:free', messages: msgs, max_tokens: 4000, fallback: false }));
});

test('대신 쓰기는 길 문제가 아닌 오류(대화가 너무 김)에는 하지 않아요', async () => {
  const env = await useEnv({ mistral_key: 'm', groq_key: 'gsk_t' });
  mockFetch((n, body, url) => (url.includes('mistral') ? new Response('{"error":"context length exceeded: too long"}', { status: 413 }) : okAnswer()));
  await assert.rejects(callModel(env, { model: 'mistral::devstral-latest', messages: msgs, max_tokens: 4000, fallback: true }), /길이|413/);
  assert.ok(calls.every((c) => c.url.includes('mistral')));
});

test('많이 쓰기: 다 쓴 곳은 기다리지 않고 넘어가고, 한동안 건너뛰어요', async () => {
  const env = await useEnv({ groq_key: 'gsk_t', zai_key: 'z_t' });
  const { usedUp } = await import('../src/worker/model.js');
  assert.ok(usedUp('429 Rate limit reached for model `openai/gpt-oss-120b` on tokens per day (TPD): Limit 200000'));
  assert.ok(usedUp('429 {"error":{"status":"RESOURCE_EXHAUSTED","message":"Quota exceeded for metric: generate_content_free_tier_requests, limit: 250"}}'));
  assert.ok(usedUp('429 Rate limit exceeded: free-models-per-day'));
  assert.ok(!usedUp('503 {"message":"router policy class \\"default\\" queue max_wait_ms limit reached","type":"Overloaded"}'), '대기열 꽉 참은 붐빔이에요');
  assert.ok(!usedUp('429 Rate limit exceeded: please slow down'), '분당 한도는 잠깐 기다리면 돼요');

  mockFetch((n, body, url) => (url.includes('groq') ? new Response('{"error":{"message":"Rate limit reached for model on tokens per day (TPD)"}}', { status: 429 }) : okAnswer()));
  const t0 = Date.now();
  const r = await callModel(env, { model: 'groq::openai/gpt-oss-120b', messages: msgs, tools, max_tokens: 4000, fallback: true });
  assert.ok(Date.now() - t0 < 3000, '하루 한도는 기다리지 않아요');
  assert.equal(calls.filter((c) => c.url.includes('groq') && c.body.model === 'openai/gpt-oss-120b').length, 1, '다 쓴 모델은 한 번만 물어봐요');
  assert.notEqual(r.provider, 'groq');

  // 다음 단계에서는 다 쓴 그로크 모델을 맨 뒤로 미뤄요
  const { autoRoutes } = await import('../src/worker/model.js');
  const ids = (await autoRoutes(env, { groq_key: 'gsk_t', zai_key: 'z_t' })).map((x) => `${x.p}:${x.id}`);
  assert.equal(ids.at(-1), 'groq:openai/gpt-oss-120b');
});

test('많이 쓰기: 엔비디아는 무료 모델을 더 많이 차례로 써요', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-t' });
  const ids = ['deepseek-ai/deepseek-v4-pro', 'z-ai/glm-5.3', 'qwen/qwen3-coder-480b-a35b-instruct', 'minimaxai/minimax-m3', 'mistralai/devstral-2-123b-instruct', 'openai/gpt-oss-120b', 'google/gemma-4-27b-it'];
  await env.KV.put('cache:models:nvidia', JSON.stringify({ at: Date.now(), models: ids.map((id) => describeModel('nvidia', id)) }));
  const { autoRoutes } = await import('../src/worker/model.js');
  const got = (await autoRoutes(env, { nvidia_key: 'nvapi-t' })).filter((x) => x.p === 'nvidia' && !x.kimi);
  assert.equal(got.length, 5);
});

test('펠로 오픈API: 가격이 0원인 모델만 무료로 표시해요', async () => {
  const env = await useEnv({ felo_key: 'felo-test' });
  mockFetch((n, body, url) => {
    if (url.startsWith('https://openapi.felo.ai/api/v1/models'))
      return Response.json({
        data: [
          { id: 'meta/muse-ember-1.1', pricing: { prompt: '0', completion: '0' } },
          { id: 'anthropic/claude-sonnet-5.5', pricing: { prompt: '0.000003', completion: '0.000015' } },
          { id: 'deepseek/deepseek-v4-pro' },
        ],
      });
    return new Response('없음', { status: 404 });
  });
  const res = await handleModels(new Request('https://x/api/models'), env);
  const { groups } = await res.json();
  const felo = groups.find((g) => g.id === 'felo');
  assert.equal(felo.ready, true);
  const by = Object.fromEntries(felo.models.map((m) => [m.providerModel, m]));
  assert.equal(by['meta/muse-ember-1.1'].free, true);
  assert.equal(by['anthropic/claude-sonnet-5.5'].free, false);
  assert.equal(by['deepseek/deepseek-v4-pro'].free, false, '가격을 모르면 유료로 봐요');
});
