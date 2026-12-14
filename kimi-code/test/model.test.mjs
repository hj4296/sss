import assert from 'node:assert/strict';
import { test } from 'node:test';
import { callModel } from '../src/worker/model.js';
import { setSecrets } from '../src/worker/store.js';

// 가짜 KV 와 가짜 인공지능
function makeEnv(secrets, aiRun) {
  const kv = new Map([['cfg:secrets', JSON.stringify(secrets)]]);
  return {
    KV: {
      get: async (k, type) => (kv.has(k) ? (type === 'json' ? JSON.parse(kv.get(k)) : kv.get(k)) : null),
      put: async (k, v) => kv.set(k, v),
    },
    AI: { run: aiRun || (async () => { throw new Error('5018: not allowed to access this model'); }) },
  };
}

async function useEnv(secrets, aiRun) {
  const env = makeEnv(secrets, aiRun);
  await setSecrets(env, {}); // 설정 캐시 비우기
  return env;
}

function sse(objs) {
  const text = objs.map((o) => 'data: ' + JSON.stringify(o) + '\n\n').join('') + 'data: [DONE]\n\n';
  return new Response(text, { headers: { 'content-type': 'text/event-stream' } });
}

const calls = [];
function mockFetch(handler) {
  calls.length = 0;
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, headers: init.headers, body });
    return handler(calls.length, body, url);
  };
}

const history = [
  { role: 'system', content: 'sys' },
  { role: 'user', content: '파일 만들어 줘' },
  { role: 'assistant', content: '', reasoning_content: '먼저 생각', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'write_file', arguments: '{}' } }] },
  { role: 'tool', tool_call_id: 'c1', content: 'ok' },
];

test('엔비디아 무료 길: 흘려 받아 생각 글·도구 호출·사용량을 모음', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test' });
  mockFetch(() =>
    sse([
      { choices: [{ delta: { reasoning_content: '생각 ' } }] },
      { choices: [{ delta: { reasoning_content: '끝' } }] },
      { choices: [{ delta: { content: '만들게요.' } }] },
      { choices: [{ delta: { tool_calls: [{ index: 0, id: 'call_9', function: { name: 'write_file', arguments: '{"path":"a.py",' } }] } }] },
      { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '"content":"print(1)"}' } }] }, finish_reason: 'tool_calls' }] },
      { choices: [], usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 } },
    ]),
  );
  const r = await callModel(env, { model: 'kimi-k3.1-pro', messages: history, tools: [{ type: 'function', function: { name: 'write_file' } }], reasoning: 'max', max_tokens: 32768 });
  assert.equal(r.provider, 'nvidia');
  assert.equal(r.providerModel, 'moonshotai/kimi-k3.1-pro');
  assert.equal(r.reasoning, '생각 끝');
  assert.equal(r.content, '만들게요.');
  assert.equal(r.tool_calls.length, 1);
  assert.deepEqual(JSON.parse(r.tool_calls[0].function.arguments), { path: 'a.py', content: 'print(1)' });
  assert.equal(r.finish, 'tool_calls');
  assert.equal(r.usage.completion_tokens, 20);
  const c = calls[0];
  assert.equal(c.url, 'https://integrate.api.nvidia.com/v1/chat/completions');
  assert.equal(c.headers.authorization, 'Bearer nvapi-test');
  assert.equal(c.body.stream, true);
  assert.equal(c.body.reasoning_effort, 'max');
  assert.equal(c.body.messages[2].reasoning_content, '먼저 생각');
});

test('받지 않는 설정은 빼고 다시 보냄', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test' });
  mockFetch((n) => {
    if (n === 1) return new Response('{"error":{"message":"Extra inputs are not permitted: reasoning_effort"}}', { status: 400 });
    if (n === 2) return new Response('{"error":"max_tokens must be <= 16384"}', { status: 400 });
    return sse([{ choices: [{ delta: { content: 'OK' }, finish_reason: 'stop' }] }]);
  });
  const r = await callModel(env, { model: 'kimi-k3.1-pro', messages: history, reasoning: 'high', max_tokens: 32768 });
  assert.equal(r.content, 'OK');
  assert.equal(calls.length, 3);
  assert.ok(!('reasoning_effort' in calls[1].body));
  assert.equal(calls[2].body.max_tokens, 16384);
});

test('흘려 받기를 무시하고 한 번에 준 답도 받음', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test' });
  mockFetch(() => new Response(JSON.stringify({ choices: [{ message: { content: '<think>음</think>안녕' }, finish_reason: 'stop' }] }), { headers: { 'content-type': 'application/json' } }));
  const r = await callModel(env, { model: 'kimi-k3.1-pro', messages: history });
  assert.equal(r.content, '안녕');
  assert.equal(r.reasoning, '음');
});

test('잠깐 한도(429)는 기다렸다 다시', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test' });
  mockFetch((n) => (n === 1 ? new Response('rate limited', { status: 429, headers: { 'retry-after': '1' } }) : sse([{ choices: [{ delta: { content: '됐어요' }, finish_reason: 'stop' }] }])));
  const r = await callModel(env, { model: 'kimi-k3.1-pro', messages: history });
  assert.equal(r.content, '됐어요');
  assert.equal(calls.length, 2);
});

test('열쇠가 틀리면 다음 길로 넘어가고, 모두 안 되면 이유를 모아 알려 줌', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-bad' });
  mockFetch(() => new Response('{"status":401,"title":"Unauthorized","detail":"Authentication failed"}', { status: 401 }));
  await assert.rejects(
    () => callModel(env, { model: 'kimi-k3.1-pro', messages: history }),
    (e) => {
      assert.equal(e.data.code, 'kimi_unavailable');
      const by = Object.fromEntries(e.data.problems.map((p) => [p.provider, p.message]));
      assert.match(by.nvidia, /열쇠가 맞지 않아요/);
      assert.ok(by.workers, '클라우드플레어 길도 시도해야 해요');
      return true;
    },
  );
});

test('엔비디아에서 아직 안 열린 모델', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test', route_pref: 'nvidia' });
  mockFetch(() => new Response('{"detail":"API access for this model is not available yet"}', { status: 403 }));
  await assert.rejects(
    () => callModel(env, { model: 'kimi-k3.1-pro', messages: history }),
    (e) => /아직 열리지 않았어요/.test(e.message),
  );
});

test('오픈라우터: 생각 설정과 생각 글 이름이 다름', async () => {
  const env = await useEnv({ openrouter_key: 'sk-or-x' });
  mockFetch(() => sse([{ choices: [{ delta: { reasoning: '생각', content: '답' }, finish_reason: 'stop' }] }]));
  const r = await callModel(env, { model: 'kimi-k3.1-pro', messages: history, reasoning: 'off' });
  assert.equal(r.provider, 'openrouter');
  assert.equal(r.content, '답');
  assert.equal(r.reasoning, '생각');
  assert.deepEqual(calls[0].body.reasoning, { enabled: false });
  assert.equal(calls[0].body.messages[2].reasoning, '먼저 생각');
  assert.ok(!('reasoning_effort' in calls[0].body));
});

test('자동: 문샷 열쇠가 있으면 문샷을 먼저 씀', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test', moonshot_key: 'sk-m' });
  mockFetch(() => sse([{ choices: [{ delta: { content: 'hi' }, finish_reason: 'stop' }] }]));
  const r = await callModel(env, { model: 'kimi-k3.1-pro', messages: history });
  assert.equal(r.provider, 'moonshot');
  assert.equal(calls[0].url, 'https://api.moonshot.ai/v1/chat/completions');
});

test('붐빔(503)이 계속되면 busy 로 알려 주고, 제목은 엔비디아 이유', async () => {
  const env = await useEnv({ nvidia_key: 'nvapi-test' });
  const body = '{"message":"router policy class \\"default\\" queue max_wait_ms limit reached (current=15000, limit=15000)","type":"Overloaded","code":503}';
  mockFetch(() => new Response(body, { status: 503 }));
  await assert.rejects(
    () => callModel(env, { model: 'kimi-k3.1-pro', messages: history }),
    (e) => {
      assert.equal(e.data.code, 'busy');
      assert.equal(e.data.busyProvider, 'nvidia');
      assert.match(e.message, /^엔비디아: .*대기열이 꽉 찼어요/);
      assert.equal(calls.length, 2, '안에서는 한 번만 다시 해요');
      return true;
    },
  );
});
