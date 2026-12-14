import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startBuild } from '../src/worker/github.js';
import { setSecrets } from '../src/worker/store.js';

test('빌드: 저장소를 비우면 내아이디/kimi-builds, 도구 판과 여러 결과물을 넘겨요', async () => {
  const kv = new Map([['cfg:secrets', JSON.stringify({ github_token: 'ghp_test123456' })]]);
  const env = {
    KV: {
      get: async (k, t) => (kv.has(k) ? (t === 'json' ? JSON.parse(kv.get(k)) : kv.get(k)) : null),
      put: async (k, v) => kv.set(k, v),
      delete: async (k) => kv.delete(k),
    },
  };
  await setSecrets(env, {});
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ u, method: init.method || 'GET', body });
    const j = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
    if (u.endsWith('/user')) return j({ login: 'hong' });
    if (u.endsWith('/repos/hong/kimi-builds')) return j({ message: 'Not Found' }, 404);
    if (u.endsWith('/user/repos')) return j({ name: 'kimi-builds', private: true, default_branch: 'main' }, 201);
    if (u.includes('/contents/')) return init.method === 'PUT' ? j({}, 201) : j({ message: 'Not Found' }, 404);
    if (u.endsWith('/git/trees')) return j({ sha: 't1' }, 201);
    if (u.endsWith('/git/commits')) return j({ sha: 'c1' }, 201);
    if (u.endsWith('/git/refs')) return j({}, 201);
    if (u.endsWith('/dispatches')) return new Response(null, { status: 204 });
    return j({ message: 'unexpected ' + u }, 500);
  };
  const r = await startBuild(env, [{ path: 'pom.xml', content: '<project/>' }], { command: 'mvn -B package', java: '17', node: '22', artifacts: 'target/*.jar, build/libs/*.jar' });
  assert.equal(r.repo, 'hong/kimi-builds');
  const created = calls.find((c) => c.u.endsWith('/user/repos'));
  assert.equal(created.body.private, true);
  const d = calls.find((c) => c.u.endsWith('/dispatches'));
  assert.equal(d.body.inputs.command, 'mvn -B package');
  assert.equal(d.body.inputs.java, '17');
  assert.equal(d.body.inputs.node, '22');
  assert.equal(d.body.inputs.python, '');
  assert.equal(d.body.inputs.artifacts, 'target/*.jar, build/libs/*.jar');
  const put = calls.find((c) => c.u.includes('/contents/') && c.method === 'PUT');
  assert.match(Buffer.from(put.body.content, 'base64').toString('utf8'), /kimi-build v2[\s\S]*setup-node/);
});
