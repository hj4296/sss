// 사용자 기기(브라우저)에서만 할 수 있는 도구: 파이썬·자바스크립트 실행, 페이지 점검
// 서버 작업실이 웹소켓으로 부탁하면 sync.js 가 이 함수를 부르고, 결과(바뀐 파일 포함)를 서버로 돌려줍니다.
import { runner } from './sandbox.js';
import { normalizePath } from './workspace.js';

const clip = (s, max = 20000) => {
  s = String(s ?? '');
  if (s.length <= max) return s;
  const head = Math.floor(max * 0.4);
  return s.slice(0, head) + `\n…(${s.length - max}자 생략)…\n` + s.slice(-(max - head));
};

function textFiles(files) {
  const out = {};
  for (const [p, f] of Object.entries(files)) if (!f.binary) out[p] = f.content;
  return out;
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

/**
 * @returns {Promise<{ ok, content, summary, changed?: {경로: 항목}, deleted?: string[] }>}
 */
export async function runDeviceTool(name, args, { files, preview, onOutput, onStatus, signal }) {
  switch (name) {
    case 'run_python':
    case 'run_javascript': {
      const kind = name === 'run_python' ? 'python' : 'javascript';
      const code = String(args.code ?? '');
      if (!code.trim()) throw new Error('code 가 비어 있어요.');
      const res = await runner.run(kind, { code, files: kind === 'python' ? files : textFiles(files), timeout: args.timeout_sec, onOutput, onStatus, signal });
      const changed = res.changed || {};
      const written = Object.keys(changed);
      const ok = !res.error;
      return {
        ok,
        content: formatRun(res, written),
        summary: ok ? `실행 완료${written.length ? ` · 파일 ${written.length}개 저장` : ''}` : '실행 오류',
        changed,
        deleted: res.deleted || [],
      };
    }
    case 'check_html': {
      const path = normalizePath(args.path || 'index.html');
      if (!files[path]) throw new Error(`파일이 없어요: ${path}`);
      if (!preview) throw new Error('이 대화가 화면에 열려 있지 않아서 페이지를 점검할 수 없어요.');
      const logs = await preview(path, Math.min(Math.max(Number(args.wait_ms) || 2500, 500), 15000));
      const errors = logs.filter((l) => l.level === 'error');
      const text = logs.length ? logs.map((l) => `[${l.level}] ${l.text}`).join('\n') : '(콘솔 출력 없음)';
      return {
        ok: !errors.length,
        content: `Rendered ${path} in the preview panel.\n${errors.length ? `${errors.length} error(s)` : 'No errors'}.\nConsole:\n${clip(text, 12000)}`,
        summary: errors.length ? `오류 ${errors.length}개` : '오류 없음',
      };
    }
    default:
      throw new Error(`이 기기에서는 할 수 없는 도구예요: ${name}`);
  }
}
