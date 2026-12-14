// 깃허브 액션으로 진짜 빌드하기 (마인크래프트 모드 jar, 노드 프로젝트 등)
//
// 설정에 깃허브 토큰과 저장소("사용자/이름")를 넣으면:
//   1) 저장소가 없으면 비공개로 만들고, 빌드용 워크플로 파일을 넣습니다 (ensureSetup, /api/build/setup)
//   2) 작업 공간 파일을 build/<번호> 가지에 커밋하고 워크플로를 실행합니다 (startBuild)
//   3) 결과(성공/실패, 로그 끝부분, 결과물 목록)를 알려 줍니다 (pollBuild)
//   4) 결과물 압축 파일을 받아 옵니다 (fetchArtifact)
// 서버 작업실이 이 함수들을 직접 부르므로 기기를 꺼도 빌드가 이어집니다.

import { getSecrets } from './store.js';
import { err, json } from './util.js';

const WORKFLOW_PATH = '.github/workflows/kimi-build.yml';
const WORKFLOW_VERSION = 'kimi-build v2';

// 우분투 빌드 기계에 이미 깔려 있는 것: 자바(8/11/17/21/25), 그래들, 메이븐, 앤트, 노드, 파이썬, 고, 러스트, 닷넷,
// gcc/clang/cmake/make, PHP, 루비 등. 자바·그래들·노드·파이썬은 판을 골라 새로 깔 수도 있어요.
export const WORKFLOW_YAML = `# ${WORKFLOW_VERSION} — 키미 코딩 작업실이 자동으로 만든 빌드 워크플로입니다.
name: kimi-build
run-name: kimi-build \${{ inputs.build_id }}
on:
  workflow_dispatch:
    inputs:
      build_id:
        description: 빌드 번호
        required: true
      command:
        description: 실행할 명령
        required: true
        default: gradle build
      workdir:
        description: 명령을 실행할 폴더
        required: false
        default: .
      java:
        description: 자바 판 (비우면 기본 설치본)
        required: false
        default: '21'
      gradle:
        description: 그래들 판 (비우면 프로젝트 래퍼 또는 기본 설치본)
        required: false
        default: ''
      node:
        description: 노드 판 (비우면 기본 설치본)
        required: false
        default: ''
      python:
        description: 파이썬 판 (비우면 기본 설치본)
        required: false
        default: ''
      artifacts:
        description: 결과물 경로 (글롭, 쉼표로 여러 개)
        required: false
        default: build/libs/*.jar
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-java@v5
        if: \${{ inputs.java != '' }}
        with:
          distribution: temurin
          java-version: \${{ inputs.java }}
      - uses: gradle/actions/setup-gradle@v5
        with:
          gradle-version: \${{ inputs.gradle }}
          cache-disabled: true
      - uses: actions/setup-node@v5
        if: \${{ inputs.node != '' }}
        with:
          node-version: \${{ inputs.node }}
      - uses: actions/setup-python@v6
        if: \${{ inputs.python != '' }}
        with:
          python-version: \${{ inputs.python }}
      - name: Build
        shell: bash
        working-directory: \${{ inputs.workdir }}
        env:
          CMD: \${{ inputs.command }}
        run: |
          if [ -f gradlew ]; then chmod +x gradlew; fi
          if [ -f mvnw ]; then chmod +x mvnw; fi
          echo "▶ $CMD"
          bash -c "$CMD"
      - name: Collect outputs
        shell: bash
        working-directory: \${{ inputs.workdir }}
        env:
          ARTS: \${{ inputs.artifacts }}
        run: |
          shopt -s globstar nullglob
          mkdir -p "$GITHUB_WORKSPACE/_kimi_out"
          IFS=',' read -ra PATS <<< "$ARTS"
          for p in "\${PATS[@]}"; do
            p="$(echo "$p" | xargs)"
            [ -z "$p" ] && continue
            for f in $p; do
              if [ -f "$f" ]; then cp --parents "$f" "$GITHUB_WORKSPACE/_kimi_out/"; fi
            done
          done
          echo "결과물:"; (cd "$GITHUB_WORKSPACE/_kimi_out" && find . -type f | head -100)
      - uses: actions/upload-artifact@v5
        with:
          name: output
          path: _kimi_out/
          if-no-files-found: warn
          retention-days: 3
`;

function gh(token) {
  return async (path, init = {}) => {
    const res = await fetch(path.startsWith('http') ? path : 'https://api.github.com' + path, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'kimi-code-worker',
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    });
    return res;
  };
}

async function ghJson(res) {
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text.slice(0, 300) };
  }
  if (!res.ok) {
    const e = new Error(`깃허브 ${res.status}: ${data?.message || text.slice(0, 200)}`);
    e.status = res.status;
    throw e;
  }
  return data;
}

function b64utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function config(env, strict = false) {
  const s = await getSecrets(env);
  if (!s.github_token) return null;
  const api = gh(s.github_token);
  let repo = s.github_repo;
  if (!repo) {
    // 저장소를 비워 두면 토큰 주인의 "kimi-builds" 저장소를 써요 (없으면 비공개로 만들어요).
    const key = 'cfg:github_default_repo';
    const tail = s.github_token.slice(-6);
    const hit = await env.KV.get(key, 'json').catch(() => null);
    if (hit?.tail === tail) repo = hit.repo;
    else {
      let me = null;
      try {
        me = await ghJson(await api('/user'));
      } catch (e) {
        if (strict) throw new Error(friendly(e));
        return null;
      }
      if (!me?.login) return null;
      repo = `${me.login}/kimi-builds`;
      await env.KV.put(key, JSON.stringify({ tail, repo })).catch(() => {});
    }
  }
  return { token: s.github_token, repo, api };
}

/** 저장소와 워크플로 파일을 준비합니다. */
async function ensureSetup(env, cfg, force = false) {
  const readyKey = 'cfg:build_ready:' + cfg.repo;
  if (!force && (await env.KV.get(readyKey)) === WORKFLOW_VERSION) return { ok: true, cached: true };

  const [owner, name] = cfg.repo.split('/');
  let repoRes = await cfg.api(`/repos/${cfg.repo}`);
  let repo;
  if (repoRes.status === 404) {
    // 토큰 주인 이름과 같으면 비공개 저장소를 만들어 봅니다.
    const me = await ghJson(await cfg.api('/user'));
    const createPath = me.login.toLowerCase() === owner.toLowerCase() ? '/user/repos' : `/orgs/${owner}/repos`;
    repo = await ghJson(
      await cfg.api(createPath, {
        method: 'POST',
        body: JSON.stringify({ name, private: true, auto_init: true, description: '키미 코딩 작업실 빌드용 (자동 생성)' }),
      }),
    );
  } else {
    repo = await ghJson(repoRes);
  }
  const branch = repo.default_branch || 'main';

  // 워크플로 파일 넣기/고치기
  const cur = await cfg.api(`/repos/${cfg.repo}/contents/${WORKFLOW_PATH}?ref=${encodeURIComponent(branch)}`);
  let sha;
  let same = false;
  if (cur.ok) {
    const data = await cur.json();
    sha = data.sha;
    try {
      const text = new TextDecoder().decode(Uint8Array.from(atob(String(data.content).replace(/\s/g, '')), (c) => c.charCodeAt(0)));
      same = text === WORKFLOW_YAML;
    } catch {}
  }
  if (!same) {
    await ghJson(
      await cfg.api(`/repos/${cfg.repo}/contents/${WORKFLOW_PATH}`, {
        method: 'PUT',
        body: JSON.stringify({ message: '빌드 워크플로 설정', content: b64utf8(WORKFLOW_YAML), branch, ...(sha ? { sha } : {}) }),
      }),
    );
  }
  await env.KV.put(readyKey, WORKFLOW_VERSION, { expirationTtl: 7 * 24 * 3600 });
  return { ok: true, repo: cfg.repo, branch, private: repo.private };
}

function friendly(e) {
  const m = String(e?.message || e);
  if (/401/.test(m)) return '깃허브 토큰이 맞지 않거나 만료됐어요. 설정에서 다시 넣어 주세요.';
  if (/403|Resource not accessible/i.test(m))
    return '깃허브 토큰 권한이 부족해요. 저장소의 Contents·Actions·Workflows 읽기/쓰기 권한(클래식 토큰이면 repo, workflow)이 필요해요. ' + m;
  return m;
}

const BUILD_ID_RE = /^[a-z0-9]{6,40}$/;

export async function buildConfigured(env) {
  return !!(await config(env));
}

async function needConfig(env) {
  const cfg = await config(env, true);
  if (!cfg) throw new Error('깃허브 빌드가 설정되지 않았어요. 설정 → 깃허브 빌드에서 토큰을 넣어 주세요.');
  return cfg;
}

/** 빌드를 시작합니다. files: [{path, content, binary}] → { id, branch, repo } */
export async function startBuild(env, files, opts = {}) {
  const cfg = await needConfig(env);
  try {
    if (!files.length) throw new Error('빌드할 파일이 없어요.');
    if (files.filter((f) => f.binary).length > 40) throw new Error('이진 파일(그림 등)이 너무 많아요 (40개까지).');
    const total = files.reduce((n, f) => n + String(f.content || '').length, 0);
    if (total > 20 * 1024 * 1024) throw new Error('파일이 너무 커요 (20MB까지).');

    await ensureSetup(env, cfg);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const branch = `build/${id}`;
    const tree = [{ path: WORKFLOW_PATH, mode: '100644', type: 'blob', content: WORKFLOW_YAML }];
    for (const f of files) {
      const path = String(f.path || '').replace(/^\/+/, '');
      if (!path || path.includes('..') || path === WORKFLOW_PATH) continue;
      const mode = /(^|\/)gradlew$|\.sh$/.test(path) ? '100755' : '100644';
      if (f.binary) {
        const blob = await ghJson(
          await cfg.api(`/repos/${cfg.repo}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: f.content, encoding: 'base64' }) }),
        );
        tree.push({ path, mode, type: 'blob', sha: blob.sha });
      } else {
        tree.push({ path, mode, type: 'blob', content: String(f.content ?? '') });
      }
    }
    const t = await ghJson(await cfg.api(`/repos/${cfg.repo}/git/trees`, { method: 'POST', body: JSON.stringify({ tree }) }));
    const c = await ghJson(
      await cfg.api(`/repos/${cfg.repo}/git/commits`, { method: 'POST', body: JSON.stringify({ message: `키미 빌드 ${id}`, tree: t.sha, parents: [] }) }),
    );
    await ghJson(await cfg.api(`/repos/${cfg.repo}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: c.sha }) }));
    const inputs = {
      build_id: id,
      command: String(opts.command || 'gradle build').slice(0, 1000),
      workdir: String(opts.workdir || '.').replace(/\.\./g, '') || '.',
      java: String(opts.java ?? '21').replace(/[^\w.]/g, '').slice(0, 10),
      gradle: String(opts.gradle || '').replace(/[^\w.-]/g, '').slice(0, 20),
      node: String(opts.node || '').replace(/[^\w.]/g, '').slice(0, 10),
      python: String(opts.python || '').replace(/[^\w.]/g, '').slice(0, 10),
      artifacts: String(opts.artifacts || 'build/libs/*.jar').slice(0, 500),
    };
    const d = await cfg.api(`/repos/${cfg.repo}/actions/workflows/kimi-build.yml/dispatches`, { method: 'POST', body: JSON.stringify({ ref: branch, inputs }) });
    if (!d.ok && d.status !== 204) await ghJson(d);
    return { id, branch, repo: cfg.repo };
  } catch (e) {
    throw new Error(friendly(e));
  }
}

/** 빌드 상태: { status, conclusion?, url?, artifacts?, log?, failed_step? } */
export async function pollBuild(env, id) {
  const cfg = await needConfig(env);
  if (!BUILD_ID_RE.test(id || '')) throw new Error('잘못된 빌드 번호예요.');
  const branch = `build/${id}`;
  try {
    const runs = await ghJson(await cfg.api(`/repos/${cfg.repo}/actions/runs?branch=${encodeURIComponent(branch)}&per_page=5&event=workflow_dispatch`));
    const run = (runs.workflow_runs || [])[0];
    if (!run) return { status: 'queued' };
    if (run.status !== 'completed') return { status: run.status, url: run.html_url };

    const out = { status: 'completed', conclusion: run.conclusion, url: run.html_url, artifacts: [], log: '' };
    if (run.conclusion === 'success') {
      const arts = await ghJson(await cfg.api(`/repos/${cfg.repo}/actions/runs/${run.id}/artifacts`));
      out.artifacts = (arts.artifacts || []).map((a) => ({ id: a.id, name: a.name, size: a.size_in_bytes }));
    }
    // 로그 (실패면 실패한 작업, 성공이면 끝부분만)
    try {
      const jobs = await ghJson(await cfg.api(`/repos/${cfg.repo}/actions/runs/${run.id}/jobs`));
      const job = (jobs.jobs || []).find((j) => j.conclusion && j.conclusion !== 'success') || (jobs.jobs || [])[0];
      if (job) {
        const failedStep = (job.steps || []).find((st) => st.conclusion === 'failure');
        if (failedStep) out.failed_step = failedStep.name;
        const lr = await cfg.api(`/repos/${cfg.repo}/actions/jobs/${job.id}/logs`, { redirect: 'manual' });
        const loc = lr.headers.get('location');
        const logRes = loc ? await fetch(loc) : lr;
        if (logRes.ok) out.log = summarizeLog(await logRes.text(), run.conclusion !== 'success');
      }
    } catch (e) {
      out.log = '(로그를 가져오지 못했어요: ' + String(e?.message || e).slice(0, 200) + ')';
    }
    // 다 끝난 빌드 가지는 지웁니다 (결과물은 3일 동안 남아요).
    await cfg.api(`/repos/${cfg.repo}/git/refs/heads/${branch}`, { method: 'DELETE' }).catch(() => {});
    return out;
  } catch (e) {
    throw new Error(friendly(e));
  }
}

/** 결과물 압축 파일 바이트 */
export async function fetchArtifact(env, artifactId) {
  const cfg = await needConfig(env);
  const aid = String(artifactId).replace(/\D/g, '');
  const res = await cfg.api(`/repos/${cfg.repo}/actions/artifacts/${aid}/zip`, { redirect: 'manual' });
  const loc = res.headers.get('location');
  if (!loc) throw new Error('결과물을 받지 못했어요 (' + res.status + ').');
  const file = await fetch(loc);
  if (!file.ok) throw new Error('결과물을 받지 못했어요 (' + file.status + ').');
  return new Uint8Array(await file.arrayBuffer());
}

/** 설정 화면의 "준비" 단추 */
export async function handleBuild(request, env, url) {
  let cfg;
  try {
    cfg = await config(env, true);
  } catch (e) {
    return err(e.message, 400);
  }
  if (!cfg) return err('깃허브 빌드가 설정되지 않았어요. 설정 → 깃허브 빌드에서 토큰을 넣어 주세요.', 400, { code: 'not_configured' });
  if (url.pathname === '/api/build/setup' && request.method === 'POST') {
    try {
      return json(await ensureSetup(env, cfg, true));
    } catch (e) {
      return err(friendly(e), e?.status && e.status < 500 ? 400 : 502);
    }
  }
  return err('없는 주소예요.', 404);
}

/** 로그에서 중요한 부분만 남깁니다 (시간 표시 제거, 오류 줄 + 끝부분). */
export function summarizeLog(text, failed) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z ?/, ''));
  const keep = failed ? 220 : 60;
  const errorIdx = [];
  lines.forEach((l, i) => {
    if (/error:|ERROR|FAILED|FAILURE|What went wrong|Exception|cannot find symbol|warning: \[/.test(l)) errorIdx.push(i);
  });
  const picked = new Set();
  for (const i of errorIdx.slice(0, 60)) for (let k = Math.max(0, i - 2); k <= Math.min(lines.length - 1, i + 4); k++) picked.add(k);
  for (let k = Math.max(0, lines.length - keep); k < lines.length; k++) picked.add(k);
  const out = [];
  let last = -2;
  for (const i of [...picked].sort((a, b) => a - b)) {
    if (i !== last + 1) out.push('…');
    out.push(lines[i]);
    last = i;
  }
  let s = out.join('\n');
  if (s.length > 16000) s = s.slice(0, 4000) + '\n…(중략)…\n' + s.slice(-12000);
  return s;
}
