import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeModel } from '../src/shared/catalog.js';
import { classifyTask, taskRank } from '../src/shared/router.js';
import { autoRoutes, callModel } from '../src/worker/model.js';
import { setSecrets } from '../src/worker/store.js';

async function useEnv(secrets) {
  const kv = new Map([['cfg:secrets', JSON.stringify(secrets)]]);
  const env = {
    KV: {
      get: async (k, type) => (kv.has(k) ? (type === 'json' ? JSON.parse(kv.get(k)) : kv.get(k)) : null),
      put: async (k, v) => kv.set(k, v),
      delete: async (k) => kv.delete(k),
    },
    AI: {
      run: async () => {
        throw new Error('5007: No such model');
      },
      models: async () => [],
    },
  };
  await setSecrets(env, {});
  return env;
}
const user = (content) => [{ role: 'system', content: 'sys' }, { role: 'user', content }];

test('상황별 자동: 질문을 보고 무슨 일인지 판단해요', () => {
  assert.equal(classifyTask(user('마인크래프트 모드 만들어 줘')), 'code');
  assert.equal(classifyTask(user('이 함수 왜 에러 나?')), 'code');
  assert.equal(classifyTask(user('```js\nconsole.log(1)\n```')), 'code');
  assert.equal(classifyTask(user('index.html 고쳐 줘')), 'code');
  assert.equal(classifyTask(user('미분 문제 풀어 줘: x^2 + 3x')), 'reason');
  assert.equal(classifyTask(user('12 * 37 = ?')), 'reason');
  assert.equal(classifyTask(user('이거 영어로 번역해 줘: 오늘 날씨가 좋네요')), 'translate');
  assert.equal(classifyTask(user('자기소개서 써 줘')), 'write');
  assert.equal(classifyTask(user('이 기사 요약해 줘')), 'write');
  assert.equal(classifyTask(user('안녕')), 'quick');
  assert.equal(classifyTask(user('요즘 너무 추운데 겨울에 감기에 안 걸리려면 평소에 어떤 습관을 들이면 좋을지 자세히 알려 줄래요?')), 'general');
  assert.equal(classifyTask(user([{ type: 'text', text: '이게 뭐야?' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,AAA' } }])), 'vision');
  assert.equal(classifyTask(user('가'.repeat(30_000))), 'long');
  // 도구 결과가 이어져도 마지막 사용자 말로 판단해요
  const steps = [...user('파이썬으로 계산기 만들어 줘'), { role: 'assistant', content: '', tool_calls: [] }, { role: 'tool', tool_call_id: 't', content: '저장했어요' }];
  assert.equal(classifyTask(steps), 'code');
});

test('상황별 자동: 일마다 잘하는 모델 순서', () => {
  assert.ok(taskRank('vision', 'gemini-3.8-flash') < 999);
  assert.equal(taskRank('vision', 'openai/gpt-oss-120b'), 999, '그림을 못 보는 모델은 빼요');
  assert.ok(taskRank('reason', 'deepseek-ai/deepseek-v4-pro') < taskRank('reason', 'google/gemma-4-27b-it'));
  assert.ok(taskRank('quick', 'openai/gpt-oss-120b') < taskRank('quick', 'moonshotai/kimi-k3.1-pro'), '간단한 질문은 빠른 모델 먼저');
  assert.ok(taskRank('write', 'upstage/solar-pro-4') < 100, '글쓰기에 솔라');
});

test('상황별 자동: 일에 맞게 길을 늘어놓고, 판단한 일을 알려 줘요', async () => {
  const secrets = { nvidia_key: 'nvapi-t', groq_key: 'gsk_t', google_key: 'AIza-t' };
  const env = await useEnv(secrets);
  await env.KV.put('cache:models:groq', JSON.stringify({ at: Date.now(), models: [describeModel('groq', 'openai/gpt-oss-120b'), describeModel('groq', 'qwen/qwen3.8-27b')] }));
  await env.KV.put('cache:models:google', JSON.stringify({ at: Date.now(), models: [describeModel('google', 'gemini-3.8-flash'), describeModel('google', 'gemma-4-27b-it')] }));
  await env.KV.put('cache:models:nvidia', JSON.stringify({ at: Date.now(), models: [describeModel('nvidia', 'deepseek-ai/deepseek-v4-pro'), describeModel('nvidia', 'openai/gpt-oss-120b')] }));

  // 그림: 그림을 보는 모델만, 클라우드플레어는 빼요
  const vision = (await autoRoutes(env, secrets, 'vision')).map((r) => `${r.p}:${r.id}`);
  assert.ok(vision.includes('google:gemini-3.8-flash'));
  assert.ok(!vision.some((x) => x.includes('gpt-oss')), '그림을 못 보는 모델은 없어요');
  assert.ok(!vision.some((x) => x.startsWith('workers:')));

  // 간단한 질문: 빠른 곳(그로크) 먼저
  const quick = (await autoRoutes(env, secrets, 'quick')).map((r) => r.p);
  assert.equal(quick[0], 'groq');

  // 수학: 키미·딥시크 같은 추론 잘하는 모델이 앞
  const reason = (await autoRoutes(env, secrets, 'reason')).map((r) => r.id);
  assert.ok(reason.indexOf('moonshotai/kimi-k3.1-pro') < reason.indexOf('gemma-4-27b-it'));

  // 실제로 불러 보기: 그림이 있으면 그림 보는 모델로, 판단한 일이 결과에 붙어요
  const seen = [];
  globalThis.fetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : {};
    seen.push(body.model);
    const text = 'data: ' + JSON.stringify({ choices: [{ delta: { content: '고양이예요' }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n';
    return new Response(text, { headers: { 'content-type': 'text/event-stream' } });
  };
  const r = await callModel(env, {
    model: 'auto-smart',
    messages: user([{ type: 'text', text: '이게 뭐야?' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,AAA' } }]),
    max_tokens: 2000,
  });
  assert.equal(r.task, 'vision');
  assert.equal(r.content, '고양이예요');
  assert.ok(!/gpt-oss/.test(seen[0]));

  // 무료 자동(코딩)은 원래대로 일 판단을 하지 않아요
  const r2 = await callModel(env, { model: 'auto-free', messages: user('안녕'), max_tokens: 2000 });
  assert.equal(r2.task, undefined);
});

test('내 모델 자동: 가진 모델 전부를 코딩 실력 순으로, 같은 모델이면 무료 먼저', async () => {
  const secrets = { nvidia_key: 'nvapi-t', groq_key: 'gsk_t', openrouter_key: 'sk-or-t', vercel_key: 'vk-t', moonshot_key: 'sk-m' };
  const env = await useEnv(secrets);
  await env.KV.put('cache:models:groq', JSON.stringify({ at: Date.now(), models: [describeModel('groq', 'openai/gpt-oss-120b')] }));
  await env.KV.put('cache:models:nvidia', JSON.stringify({ at: Date.now(), models: [describeModel('nvidia', 'deepseek-ai/deepseek-v4-pro')] }));
  await env.KV.put(
    'cache:models:openrouter',
    JSON.stringify({ at: Date.now(), models: [describeModel('openrouter', 'anthropic/claude-sonnet-4.6', { free: false }), describeModel('openrouter', 'deepseek/deepseek-v4-flash:free', { free: true })] }),
  );
  await env.KV.put(
    'cache:models:vercel',
    JSON.stringify({ at: Date.now(), models: [describeModel('vercel', 'anthropic/claude-opus-4.7'), describeModel('vercel', 'deepseek/deepseek-v4-pro')] }),
  );

  const all = (await autoRoutes(env, secrets, 'code', { all: true })).map((r) => `${r.p}:${r.id}`);
  assert.equal(all[0], 'vercel:anthropic/claude-opus-4.7', '코딩을 가장 잘하는 모델이 맨 앞');
  assert.ok(all.indexOf('nvidia:moonshotai/kimi-k3.1-pro') < all.indexOf('moonshot:kimi-k3.1-pro'), '키미는 무료(엔비디아)가 유료(문샷)보다 앞');
  assert.ok(all.indexOf('nvidia:deepseek-ai/deepseek-v4-pro') < all.indexOf('vercel:deepseek/deepseek-v4-pro'), '같은 모델이면 무료 먼저');
  assert.ok(!all.includes('openrouter:anthropic/claude-sonnet-4.6'), '무료 연결처의 유료 모델은 안 써요');
  assert.ok(all.includes('openrouter:deepseek/deepseek-v4-flash:free'));
  assert.ok(all.at(-1).startsWith('workers:'), '클라우드플레어는 맨 뒤');

  // 무료 자동은 원래대로: 크레딧·유료 연결처는 안 써요
  const free = (await autoRoutes(env, secrets)).map((r) => r.p);
  assert.ok(!free.includes('vercel') && !free.includes('moonshot'));

  // 실제로 불러 보기: 맨 앞이 막히면 다음 모델로 넘어가요
  const seen = [];
  globalThis.fetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : {};
    seen.push(body.model);
    if (body.model === 'anthropic/claude-opus-4.7') return new Response('{"error":{"message":"insufficient_quota"}}', { status: 429 });
    const text = 'data: ' + JSON.stringify({ choices: [{ delta: { content: '됐어요' }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n';
    return new Response(text, { headers: { 'content-type': 'text/event-stream' } });
  };
  const r = await callModel(env, { model: 'auto-all', messages: user('자바로 모드 만들어 줘'), max_tokens: 2000 });
  assert.equal(r.content, '됐어요');
  assert.equal(seen[0], 'anthropic/claude-opus-4.7');
  assert.equal(r.providerModel, 'moonshotai/kimi-k3.1-pro', '다음 순서인 키미(엔비디아 무료)로 넘어가요');
});

test('중계소(반소스)는 자동 모드에 들어가지 않고 직접 고를 때만 써요', async () => {
  const secrets = { groq_key: 'gsk_t', bansos_key: 'bg-t', vercel_key: 'vk-t' };
  const env = await useEnv(secrets);
  await env.KV.put('cache:models:bansos', JSON.stringify({ at: Date.now(), models: [describeModel('bansos', 'claude-opus-4.7'), describeModel('bansos', 'gpt-5.5')] }));
  await env.KV.put('cache:models:groq', JSON.stringify({ at: Date.now(), models: [describeModel('groq', 'openai/gpt-oss-120b')] }));
  for (const routes of [await autoRoutes(env, secrets), await autoRoutes(env, secrets, 'code', { all: true }), await autoRoutes(env, secrets, 'general')])
    assert.ok(!routes.some((r) => r.p === 'bansos'));
  // 직접 고르면 써요
  const seen = [];
  globalThis.fetch = async (url, init = {}) => {
    seen.push(String(url));
    const text = 'data: ' + JSON.stringify({ choices: [{ delta: { content: '네' }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n';
    return new Response(text, { headers: { 'content-type': 'text/event-stream' } });
  };
  const r = await callModel(env, { model: 'bansos::gpt-5.5', messages: user('안녕'), max_tokens: 100 });
  assert.equal(r.content, '네');
  assert.ok(seen[0].startsWith('https://bansos.gratis/v1/chat/completions'));
});
