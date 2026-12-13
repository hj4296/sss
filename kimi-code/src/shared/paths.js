// 작업 공간 경로·크기 도우미 (서버와 화면이 같이 씁니다)
// 파일 항목 모양: { content: 글자 또는 base64, binary?: true, updated: 시각 }

export function normalizePath(p) {
  let s = String(p ?? '').trim().replace(/\\/g, '/');
  s = s.replace(/^(\.\/)+/, '').replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  if (s.startsWith('project/')) s = s.slice(8);
  const parts = [];
  for (const seg of s.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') throw new Error('경로에 ".." 은 쓸 수 없어요: ' + p);
    parts.push(seg);
  }
  const out = parts.join('/');
  if (!out) throw new Error('파일 경로가 비어 있어요.');
  if (out.length > 300) throw new Error('파일 경로가 너무 길어요.');
  return out;
}

const enc = new TextEncoder();
export function utf8Length(s) {
  return enc.encode(String(s ?? '')).length;
}

export function entrySize(entry) {
  if (!entry) return 0;
  if (typeof entry.size === 'number') return entry.size;
  return entry.binary ? Math.floor((entry.content.length * 3) / 4) : utf8Length(entry.content);
}

export function humanSize(n) {
  if (n < 1024) return n + 'B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + 'KB';
  return (n / 1024 / 1024).toFixed(1) + 'MB';
}

export function lineCount(s) {
  if (!s) return 0;
  let n = 1;
  for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) n++;
  return n;
}

/** list_files 도구와 작업 공간 요약에 쓰는 글 */
export function treeText(files) {
  const paths = Object.keys(files || {}).sort();
  if (!paths.length) return '(작업 공간이 비어 있어요)';
  return paths
    .map((p) => {
      const f = files[p];
      const lines = f.binary ? '' : `, ${lineCount(f.content)}줄`;
      return `${p}  (${humanSize(entrySize(f))}${lines}${f.binary ? ', 이진 파일' : ''})`;
    })
    .join('\n');
}
