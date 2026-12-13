// 인공지능이 쓰는 도구들: 정의(모델에게 알려 주는 설명)와 실제 실행
import { api } from './api.js';
import { runner } from './sandbox.js';
import { deleteFile, moveFile, writeFile } from './store.js';
import { fileSize, humanSize, normalizePath, readZip, treeText } from './workspace.js';

const fn = (name, description, properties, required = []) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required, additionalProperties: false } },
});

export const TOOL_DEFS = {
  write_file: fn(
    'write_file',
    'Create a new file or completely overwrite an existing file in the project workspace. Parent folders are created automatically. Always write the COMPLETE file content (no placeholders, no "rest unchanged" comments). For small changes to an existing file prefer edit_file.',
    {
      path: { type: 'string', description: 'Relative path, e.g. "src/main.py" or "index.html"' },
      content: { type: 'string', description: 'Full file content' },
    },
    ['path', 'content'],
  ),
  edit_file: fn(
    'edit_file',
    'Edit an existing text file by exact string replacement. Each old_text must match the current file exactly (including whitespace/indentation) and be unique unless replace_all is true. Several edits are applied in order and atomically (all or nothing). Use read_file first if unsure of the exact current text.',
    {
      path: { type: 'string' },
      edits: {
        type: 'array',
        description: 'List of replacements',
        items: {
          type: 'object',
          properties: {
            old_text: { type: 'string', description: 'Exact text to find (include enough surrounding lines to be unique)' },
            new_text: { type: 'string', description: 'Replacement text' },
            replace_all: { type: 'boolean', description: 'Replace every occurrence (default false)' },
          },
          required: ['old_text', 'new_text'],
        },
      },
    },
    ['path', 'edits'],
  ),
  read_file: fn(
    'read_file',
    'Read a file from the project workspace. For long files you can read a line range.',
    {
      path: { type: 'string' },
      start_line: { type: 'integer', description: '1-based first line (optional)' },
      end_line: { type: 'integer', description: '1-based last line, inclusive (optional)' },
    },
    ['path'],
  ),
  list_files: fn('list_files', 'List all files in the project workspace with sizes and line counts.', {}),
  delete_file: fn('delete_file', 'Delete a file, or a whole folder (all files under that path).', { path: { type: 'string' } }, ['path']),
  move_file: fn(
    'move_file',
    'Rename or move a file or folder inside the workspace.',
    { from: { type: 'string' }, to: { type: 'string' } },
    ['from', 'to'],
  ),
  run_python: fn(
    'run_python',
    'Run Python 3.14 code (Pyodide/WebAssembly in the user\'s browser). The current directory is the project workspace: read files with open("path"), and files you write there are saved back to the workspace (binary like PNG/ZIP supported). numpy, pandas, matplotlib (save figures with plt.savefig), Pillow, scipy, sympy, etc. load automatically on import; other pure-Python packages: `import micropip; await micropip.install("name")` (top-level await works). No subprocess, no sockets, no input(). Print results with print(). The value of the last expression is also returned.',
    {
      code: { type: 'string', description: 'Python source code' },
      timeout_sec: { type: 'integer', description: 'Max run time in seconds (default 120, max 600)' },
    },
    ['code'],
  ),
  run_javascript: fn(
    'run_javascript',
    'Run JavaScript in an isolated Web Worker (no DOM, no Node.js APIs). The code is the body of an async function: top-level await and `return value` work. Use console.log for output. `FILES` is an object {path: textContent} of the workspace text files, and `writeFile(path, stringOrUint8Array)` saves a file to the workspace. ES module imports must be dynamic: `await import("https://esm.sh/pkg")`.',
    {
      code: { type: 'string' },
      timeout_sec: { type: 'integer', description: 'default 30, max 300' },
    },
    ['code'],
  ),
  check_html: fn(
    'check_html',
    'Render an HTML file from the workspace (with its CSS/JS/images) in the preview panel that the user can see, wait, and return the browser console output and errors. Use it to verify web pages and games after writing them.',
    {
      path: { type: 'string', description: 'HTML file path (default "index.html")' },
      wait_ms: { type: 'integer', description: 'How long to wait after load for logs (default 2500)' },
    },
  ),
  fetch_url: fn(
    'fetch_url',
    'Fetch a web page or file over HTTP(S) and return its text (HTML is converted to readable Markdown). Use it to read documentation, check latest library/mod versions (e.g. https://meta.fabricmc.net/v2/versions), or read raw files.',
    {
      url: { type: 'string' },
      raw: { type: 'boolean', description: 'Return raw text instead of converting HTML (for JSON/code/XML)' },
    },
    ['url'],
  ),
  web_search: fn(
    'web_search',
    'Search the web and return the top results (title, URL, snippet). Then use fetch_url to read the best results.',
    { query: { type: 'string' } },
    ['query'],
  ),
  build_project: fn(
    'build_project',
    'Run a REAL build on a fresh Linux machine (GitHub Actions: Ubuntu, JDK via setup-java, Gradle, Node.js, Python preinstalled) using all workspace files, and return the build log. Build outputs matching `artifacts` are downloaded into the workspace under build-output/. Takes 1-6 minutes. Use for Minecraft mods (Fabric/Forge/NeoForge Gradle projects), Java/Kotlin, or any project you need to compile. If it fails, read the log, fix the code and build again.',
    {
      command: { type: 'string', description: 'Shell command, e.g. "gradle build --no-daemon" or "./gradlew build" (only if gradle-wrapper.jar exists) or "npm ci && npm run build"' },
      java_version: { type: 'string', description: 'JDK version, e.g. "21" (MC 1.20.5-1.21.x) or "25" (MC 26.x). Default 21' },
      gradle_version: { type: 'string', description: 'Gradle version to install, e.g. "9.2.1". Leave empty to use the runner\'s preinstalled Gradle' },
      artifacts: { type: 'string', description: 'Glob of output files relative to workdir (default "build/libs/*.jar")' },
      workdir: { type: 'string', description: 'Subfolder to run in (default ".")' },
    },
    ['command'],
  ),
};

export function toolsFor({ agent, webTools, githubConfigured }) {
  if (!agent) return [];
  const names = ['write_file', 'edit_file', 'read_file', 'list_files', 'delete_file', 'move_file', 'run_python', 'run_javascript', 'check_html'];
  if (webTools) names.push('fetch_url', 'web_search');
  if (githubConfigured) names.push('build_project');
  return names.map((n) => TOOL_DEFS[n]);
}

// ── 실행 ───────────────────────────────────────────────

const clip = (s, max = 20000) => {
  s = String(s ?? '');
  if (s.length <= max) return s;
  const head = Math.floor(max * 0.4);
  return s.slice(0, head) + `\n…(${s.length - max}자 생략)…\n` + s.slice(-(max - head));
};

const lineCount = (s) => (s ? s.split('\n').length : 0);

function textFiles(conv) {
  const out = {};
  for (const [p, f] of Object.entries(conv.files)) if (!f.binary) out[p] = f.content;
  return out;
}

function applyChanged(conv, changed = {}, deleted = []) {
  const written = [];
  for (const [p, f] of Object.entries(changed)) {
    try {
      const r = writeFile(conv, p, f.content, !!f.binary);
      written.push(r.path);
    } catch {}
  }
  for (const p of deleted) deleteFile(conv, p);
  return written;
}

function formatRun(res, written) {
  const parts = [];
  const stdout = res.output.filter((o) => o.stream === 'stdout').map((o) => o.text).join('');
  const stderr = res.output.filter((o) => o.stream === 'stderr').map((o) => o.text).join('');
  if (stdout) parts.push('[stdout]\n' + clip(stdout, 16000));
  if (stderr) parts.push('[stderr]\n' + clip(stderr, 8000));
  if (res.result !== undefined && res.result !== null && res.result !== 'None') parts.push('[result]\n' + clip(res.result, 4000));
  if (res.error) parts.push('[error]\n' + clip(res.error, 8000));
  if (written.length) parts.push('[files saved to workspace]\n' + written.join('\n'));
  if (res.deleted?.length) parts.push('[files deleted]\n' + res.deleted.join('\n'));
  if (!parts.length) parts.push('(출력 없음 — 결과를 보려면 print 를 쓰세요)');
  return parts.join('\n\n');
}

/** HTML 을 읽기 쉬운 마크다운으로 */
export function htmlToMarkdown(html, baseUrl) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.title || '';
  doc.querySelectorAll('script,style,noscript,svg,iframe,canvas,template,form,button,nav,footer,aside,[aria-hidden="true"],[hidden]').forEach((e) => e.remove());
  const root = doc.querySelector('main, article, [role="main"], .markdown-body, #content, .content') || doc.body || doc.documentElement;
  const abs = (u) => {
    try {
      return new URL(u, baseUrl).toString();
    } catch {
      return u;
    }
  };
  const out = [];
  const walk = (node, ctx = {}) => {
    if (node.nodeType === 3) {
      const t = node.textContent.replace(/\s+/g, ' ');
      if (t.trim()) out.push(ctx.pre ? node.textContent : t);
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    const block = (pre, post = '\n\n') => {
      out.push('\n\n' + pre);
      node.childNodes.forEach((c) => walk(c, ctx));
      out.push(post);
    };
    if (/^h[1-6]$/.test(tag)) return block('#'.repeat(+tag[1]) + ' ');
    if (tag === 'pre') {
      const lang = (/language-(\w+)/.exec(node.querySelector('code')?.className || '') || [])[1] || '';
      out.push('\n\n```' + lang + '\n' + node.textContent.replace(/\n+$/, '') + '\n```\n\n');
      return;
    }
    if (tag === 'code') {
      out.push('`' + node.textContent + '`');
      return;
    }
    if (tag === 'a') {
      const href = node.getAttribute('href');
      const text = node.textContent.replace(/\s+/g, ' ').trim();
      if (href && text && !href.startsWith('#') && !href.startsWith('javascript:')) out.push(`[${text}](${abs(href)})`);
      else if (text) out.push(text);
      return;
    }
    if (tag === 'img') {
      const alt = node.getAttribute('alt');
      if (alt) out.push(`[그림: ${alt}]`);
      return;
    }
    if (tag === 'br') return out.push('\n');
    if (tag === 'li') return block('- ', '\n');
    if (tag === 'tr') {
      const cells = [...node.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim());
      out.push('\n| ' + cells.join(' | ') + ' |');
      return;
    }
    if (['p', 'div', 'section', 'ul', 'ol', 'table', 'blockquote', 'dl', 'dt', 'dd', 'header', 'figure'].includes(tag)) {
      out.push('\n');
      node.childNodes.forEach((c) => walk(c, ctx));
      out.push('\n');
      return;
    }
    node.childNodes.forEach((c) => walk(c, ctx));
  };
  walk(root);
  const text = out
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { title, text };
}

/**
 * 도구 하나를 실행합니다.
 * @returns {Promise<{ content: string, ok: boolean, summary?: string, files?: string[] }>}
 */
export async function executeTool(name, args, ctx) {
  const { conv, signal, onOutput, onStatus, preview } = ctx;
  switch (name) {
    case 'write_file': {
      if (typeof args.path !== 'string') throw new Error('path 가 필요해요.');
      if (typeof args.content !== 'string') throw new Error('content 가 필요해요 (문자열).');
      const r = writeFile(conv, args.path, args.content);
      const n = lineCount(args.content);
      return {
        ok: true,
        content: `${r.existed ? 'Overwrote' : 'Created'} ${r.path} (${n} lines, ${humanSize(new Blob([args.content]).size)}).`,
        summary: `${r.path} ${r.existed ? '덮어씀' : '만듦'} · ${n}줄`,
        files: [r.path],
      };
    }
    case 'edit_file': {
      const path = normalizePath(args.path);
      const f = conv.files[path];
      if (!f) throw new Error(`파일이 없어요: ${path}. list_files 로 경로를 확인하세요.`);
      if (f.binary) throw new Error('이진 파일은 고칠 수 없어요.');
      let edits = Array.isArray(args.edits) ? args.edits : [];
      if (!edits.length && typeof args.old_text === 'string') edits = [{ old_text: args.old_text, new_text: args.new_text ?? '', replace_all: args.replace_all }];
      if (!edits.length) throw new Error('edits 가 비어 있어요.');
      let text = f.content;
      let total = 0;
      edits.forEach((e, i) => {
        const oldT = String(e.old_text ?? '');
        const newT = String(e.new_text ?? '');
        if (!oldT) throw new Error(`edits[${i}].old_text 가 비어 있어요.`);
        let count = text.split(oldT).length - 1;
        let target = oldT;
        if (count === 0) {
          // 줄 끝 공백·줄바꿈 종류 차이는 너그럽게 맞춰 봅니다.
          const norm = (s) => s.replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n');
          const nt = norm(text);
          const no = norm(oldT);
          if (nt.split(no).length - 1 >= 1) {
            text = nt;
            target = no;
            count = nt.split(no).length - 1;
          }
        }
        if (count === 0) throw new Error(`edits[${i}].old_text 를 ${path} 에서 찾지 못했어요. read_file 로 지금 내용을 확인한 뒤 정확히 복사해서 다시 하세요.`);
        if (count > 1 && !e.replace_all) throw new Error(`edits[${i}].old_text 가 ${count}군데에 있어요. 앞뒤 줄을 더 넣어 하나만 찾히게 하거나 replace_all 을 쓰세요.`);
        text = e.replace_all ? text.split(target).join(newT) : text.replace(target, () => newT);
        total += e.replace_all ? count : 1;
      });
      writeFile(conv, path, text);
      return { ok: true, content: `Edited ${path}: ${total} replacement(s). File now has ${lineCount(text)} lines.`, summary: `${path} 고침 · ${total}곳`, files: [path] };
    }
    case 'read_file': {
      const path = normalizePath(args.path);
      const f = conv.files[path];
      if (!f) throw new Error(`파일이 없어요: ${path}. list_files 로 경로를 확인하세요.`);
      if (f.binary) return { ok: true, content: `${path} is a binary file (${humanSize(fileSize(f))}). Use run_python to inspect it.`, summary: `${path} (이진 파일)` };
      const lines = f.content.split('\n');
      const start = Math.max(1, Number(args.start_line) || 1);
      const end = Math.min(lines.length, Number(args.end_line) || lines.length);
      let body = lines.slice(start - 1, end).join('\n');
      let note = '';
      if (body.length > 120000) {
        body = body.slice(0, 120000);
        note = `\n…(잘림: 너무 길어요. start_line/end_line 으로 나눠 읽으세요)`;
      }
      const range = start !== 1 || end !== lines.length ? ` lines ${start}-${end} of ${lines.length}` : ` (${lines.length} lines)`;
      return { ok: true, content: `${path}${range}:\n${body}${note}`, summary: `${path} 읽음${start !== 1 || end !== lines.length ? ` (${start}–${end}줄)` : ''}` };
    }
    case 'list_files':
      return { ok: true, content: treeText(conv.files), summary: `파일 ${Object.keys(conv.files).length}개` };
    case 'delete_file': {
      const removed = deleteFile(conv, args.path);
      if (!removed.length) throw new Error(`지울 파일이 없어요: ${args.path}`);
      return { ok: true, content: `Deleted ${removed.length} file(s):\n${removed.join('\n')}`, summary: `${removed.length}개 지움` };
    }
    case 'move_file': {
      const moved = moveFile(conv, args.from, args.to);
      if (!moved.length) throw new Error(`옮길 파일이 없어요: ${args.from}`);
      return { ok: true, content: `Moved:\n${moved.map(([a, b]) => `${a} -> ${b}`).join('\n')}`, summary: `${moved.length}개 옮김`, files: moved.map((m) => m[1]) };
    }
    case 'run_python':
    case 'run_javascript': {
      const kind = name === 'run_python' ? 'python' : 'javascript';
      const code = String(args.code ?? '');
      if (!code.trim()) throw new Error('code 가 비어 있어요.');
      const files = kind === 'python' ? conv.files : textFiles(conv);
      const res = await runner.run(kind, { code, files, timeout: args.timeout_sec, onOutput, onStatus, signal });
      const written = applyChanged(conv, res.changed, res.deleted);
      const ok = !res.error;
      return {
        ok,
        content: formatRun(res, written),
        summary: ok ? `실행 완료${written.length ? ` · 파일 ${written.length}개 저장` : ''}` : '실행 오류',
        files: written,
      };
    }
    case 'check_html': {
      const path = normalizePath(args.path || 'index.html');
      if (!conv.files[path]) throw new Error(`파일이 없어요: ${path}`);
      if (!preview) throw new Error('미리보기를 열 수 없어요.');
      const logs = await preview(path, Math.min(Math.max(Number(args.wait_ms) || 2500, 500), 15000));
      const errors = logs.filter((l) => l.level === 'error');
      const text = logs.length ? logs.map((l) => `[${l.level}] ${l.text}`).join('\n') : '(콘솔 출력 없음)';
      return {
        ok: !errors.length,
        content: `Rendered ${path} in the preview panel.\n${errors.length ? `${errors.length} error(s)` : 'No errors'}.\nConsole:\n${clip(text, 12000)}`,
        summary: errors.length ? `오류 ${errors.length}개` : '오류 없음',
      };
    }
    case 'fetch_url': {
      const res = await api('fetch', { method: 'POST', body: { url: args.url }, signal });
      if (res.binary) return { ok: true, content: `${res.url}: binary content (${res.contentType}, ${humanSize(res.size)}), not shown.`, summary: '이진 파일' };
      let text = res.text || '';
      let title = '';
      if (!args.raw && /html/i.test(res.contentType || '') ) {
        const md = htmlToMarkdown(text, res.url);
        text = md.text;
        title = md.title;
      }
      const body = clip(text, 40000);
      return {
        ok: res.status < 400,
        content: `URL: ${res.url}\nStatus: ${res.status}\n${title ? `Title: ${title}\n` : ''}${res.truncated ? '(3MB 넘어서 앞부분만)\n' : ''}\n${body}`,
        summary: `${res.status} · ${title || res.url}`.slice(0, 80),
      };
    }
    case 'web_search': {
      const res = await api('search', { method: 'POST', body: { query: args.query }, signal });
      if (!res.results?.length) return { ok: false, content: res.note || '검색 결과가 없어요.', summary: '결과 없음' };
      return {
        ok: true,
        content: res.results.map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.snippet}`).join('\n'),
        summary: `결과 ${res.results.length}개`,
      };
    }
    case 'build_project':
      return buildProject(args, ctx);
    default:
      throw new Error(`모르는 도구예요: ${name}`);
  }
}

async function buildProject(args, { conv, signal, onStatus, onOutput }) {
  const files = Object.entries(conv.files)
    .filter(([p]) => !p.startsWith('build-output/'))
    .map(([path, f]) => ({ path, content: f.content, binary: !!f.binary }));
  onStatus?.('깃허브에 올리는 중…');
  const start = await api('build', {
    method: 'POST',
    body: {
      files,
      command: args.command,
      java: args.java_version,
      gradle: args.gradle_version,
      artifacts: args.artifacts,
      workdir: args.workdir,
    },
    signal,
  });
  onOutput?.('stdout', `빌드 시작: ${start.repo} (${start.branch})\n`);
  const t0 = Date.now();
  let info;
  for (;;) {
    if (signal?.aborted) throw new Error('사용자가 멈췄어요.');
    await new Promise((r) => setTimeout(r, 7000));
    info = await api('build/' + start.id, { signal });
    const sec = Math.round((Date.now() - t0) / 1000);
    onStatus?.(`빌드 ${info.status === 'completed' ? '끝' : info.status === 'in_progress' ? '진행 중' : '대기 중'} · ${sec}초`);
    if (info.status === 'completed') break;
    if (Date.now() - t0 > 35 * 60 * 1000) throw new Error('빌드가 35분 넘게 끝나지 않았어요.');
  }
  const saved = [];
  if (info.conclusion === 'success') {
    for (const a of info.artifacts || []) {
      onStatus?.('결과물 받는 중…');
      const res = await api(`build/${start.id}/artifact/${a.id}`, { raw: true, signal });
      const bytes = new Uint8Array(await res.arrayBuffer());
      const entries = readZip(bytes);
      for (const [p, f] of Object.entries(entries)) {
        const r = writeFile(conv, 'build-output/' + p.split('/').pop(), f.content, !!f.binary);
        saved.push(r.path);
      }
    }
  }
  const ok = info.conclusion === 'success';
  const lines = [
    `Build ${ok ? 'SUCCEEDED' : 'FAILED'} (${info.conclusion})${info.failed_step ? ` at step "${info.failed_step}"` : ''}.`,
    `Run: ${info.url}`,
    saved.length ? `Outputs saved to workspace:\n${saved.join('\n')}` : ok ? 'No output files matched the artifacts pattern.' : '',
    `Log (important lines + tail):\n${info.log || '(없음)'}`,
  ];
  return {
    ok,
    content: lines.filter(Boolean).join('\n\n'),
    summary: ok ? `빌드 성공${saved.length ? ` · ${saved.map((s) => s.split('/').pop()).join(', ')}` : ''}` : `빌드 실패${info.failed_step ? ` (${info.failed_step})` : ''}`,
    files: saved,
  };
}
