import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ChatAccumulator, partialJsonString, parseToolArgs, ThinkSplitter } from '../src/shared/sse.js';

function feed(text, sizes = [7, 31, 113, 4096]) {
  const acc = new ChatAccumulator();
  let i = 0;
  let k = 0;
  while (i < text.length) {
    const n = sizes[k++ % sizes.length];
    acc.push(text.slice(i, i + n));
    i += n;
  }
  return acc.end();
}

test('실제 gpt-oss 스트림: 생각 글이 두 번 붙지 않고 사용량은 합계', () => {
  const raw = readFileSync(new URL('./fixtures/gpt-oss-120b.sse', import.meta.url), 'utf8');
  const out = feed(raw);
  assert.ok(out.reasoning.startsWith('We need to create a file hello.py'), '생각 글이 있어야 해요');
  assert.equal(out.tool_calls.length, 1, '도구 호출이 하나 있어야 해요');
  assert.ok(out.tool_calls[0].function.name, '도구 이름이 있어야 해요');
  assert.doesNotThrow(() => JSON.parse(out.tool_calls[0].function.arguments));
  assert.equal(out.finish, 'tool_calls');
  // reasoning 과 reasoning_content 가 둘 다 오는데 한 번만 붙어야 함
  assert.ok(!out.reasoning.startsWith('WeWe'), '생각 글이 두 번 붙으면 안 돼요');
  assert.equal(out.usage.completion_tokens, 220);
  assert.equal(out.usage.prompt_tokens, 173);
});

test('도구 호출 조각 이어 붙이기 (이름 반복 포함)', () => {
  const lines = [
    { choices: [{ delta: { tool_calls: [{ index: 0, id: 'call_1', function: { name: 'write_file', arguments: '' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { name: 'write_file', arguments: '{"path":"a.py",' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '"content":"print(1)\\n"}' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 1, function: { name: 'run_python', arguments: '{"code":"1"}' } }] }, finish_reason: 'tool_calls' }] },
  ];
  const text = lines.map((o) => 'data: ' + JSON.stringify(o) + '\n\n').join('') + 'data: [DONE]\n';
  const out = feed(text);
  assert.equal(out.tool_calls.length, 2);
  assert.equal(out.tool_calls[0].function.name, 'write_file');
  assert.deepEqual(JSON.parse(out.tool_calls[0].function.arguments), { path: 'a.py', content: 'print(1)\n' });
  assert.equal(out.tool_calls[1].function.name, 'run_python');
  assert.ok(out.tool_calls[1].id, '아이디가 없으면 붙여 줘야 해요');
  assert.equal(out.finish, 'tool_calls');
});

test('본문 속 <think> 태그 나누기 (조각 경계에서 잘려도)', () => {
  const s = new ThinkSplitter();
  const parts = [...s.push('안녕<thi'), ...s.push('nk>생각</th'), ...s.push('ink>답'), ...s.flush()];
  const text = parts.filter(([k]) => k === 'text').map(([, v]) => v).join('');
  const think = parts.filter(([k]) => k === 'think').map(([, v]) => v).join('');
  assert.equal(text, '안녕답');
  assert.equal(think, '생각');
});

test('쓰는 중인 JSON 에서 문자열 꺼내기', () => {
  assert.deepEqual(partialJsonString('{"path":"src/a.js","content":"line1\\nli', 'content'), { value: 'line1\nli', done: false });
  assert.deepEqual(partialJsonString('{"path":"src/a.js"', 'path'), { value: 'src/a.js', done: true });
  assert.equal(partialJsonString('{"pa', 'path'), null);
});

test('망가진 도구 인자 되살리기', () => {
  assert.deepEqual(parseToolArgs('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseToolArgs('결과: {"a":2} 끝'), { a: 2 });
  assert.deepEqual(parseToolArgs(''), {});
  assert.throws(() => parseToolArgs('{"a":'));
});
