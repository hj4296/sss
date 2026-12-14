import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildApiMessages } from '../src/shared/prompt.js';
import { findModel } from '../src/shared/models.js';

const kimi = findModel('kimi-k3.1-pro');

function turn(steps, size = 30_000) {
  const messages = [{ id: 'u', role: 'user', content: '모드 만들어 줘' }];
  for (let k = 0; k < steps; k++) {
    messages.push({ role: 'assistant', content: '', reasoning: '생각' + k, tool_calls: [{ id: 'c' + k, type: 'function', function: { name: 'fetch_url', arguments: '{"url":"https://x"}' } }] });
    messages.push({ role: 'tool', tool_call_id: 'c' + k, content: 'A'.repeat(size) + k });
  }
  return { messages };
}
const toolSizes = (out) => out.filter((m) => m.role === 'tool').map((m) => m.content.length);

test('한 부탁 안에서 단계가 쌓이면 오래된 큰 결과를 줄임', () => {
  const out = buildApiMessages(turn(12), kimi, 'sys');
  const sizes = toolSizes(out);
  // 12단계 → 경계 5: 앞 5개는 줄이고 뒤 7개는 그대로
  assert.ok(sizes.slice(0, 5).every((n) => n < 3000), '오래된 결과는 줄어야 해요');
  assert.ok(sizes.slice(5).every((n) => n > 29_000), '최근 결과는 그대로여야 해요');
  // 생각 글은 지금 부탁 안에서는 남겨요 (도구 사용 성능)
  assert.ok(out.filter((m) => m.role === 'assistant').every((m) => m.reasoning_content));
});

test('경계는 5단계마다만 움직임 (보내는 앞부분이 같게)', () => {
  // 8~12단계는 경계가 5, 13~17단계는 10
  const a = buildApiMessages(turn(8), kimi, 'sys');
  const b = buildApiMessages(turn(12), kimi, 'sys');
  const c = buildApiMessages(turn(13), kimi, 'sys');
  const d = buildApiMessages(turn(17), kimi, 'sys');
  assert.deepEqual(toolSizes(a), toolSizes(b).slice(0, 8));
  assert.deepEqual(toolSizes(c), toolSizes(d).slice(0, 13));
  assert.equal(toolSizes(b).filter((n) => n < 3000).length, 5);
  assert.equal(toolSizes(d).filter((n) => n < 3000).length, 10);
});

test('짧은 부탁은 줄이지 않음', () => {
  const out = buildApiMessages(turn(12, 2000), kimi, 'sys');
  assert.ok(toolSizes(out).every((n) => n > 1999));
});
