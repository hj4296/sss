// 대화마다 붙어 있는 작업 공간 (가상 파일들)
// conv.files = { [경로]: { content: 글자 또는 base64, binary?: true, updated: 시각 } }

import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';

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

export function bytesToB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const TEXT_EXT =
  /\.(txt|md|markdown|js|mjs|cjs|jsx|ts|tsx|json|jsonc|json5|html?|css|scss|sass|less|py|java|kt|kts|gradle|properties|toml|ya?ml|xml|svg|sh|bash|bat|cmd|ps1|c|h|cpp|hpp|cc|cs|go|rs|rb|php|lua|sql|csv|tsv|ini|cfg|conf|env|gitignore|gitattributes|mcmeta|lang|vsh|fsh|glsl|vert|frag|shader|mcfunction|snbt|tex|r|swift|dart|vue|svelte|astro|lock|log|editorconfig|dockerfile|makefile|cmake|zig|nim|ex|exs|erl|hs|ml|clj|scala|groovy|pl|m|mm|asm|s|wat|graphql|proto)$/i;
const TEXT_NAMES = /(^|\/)(Dockerfile|Makefile|LICENSE|README|gradlew|\.gitignore|\.env\.example|CNAME|Procfile)$/i;

export function looksText(path) {
  return TEXT_EXT.test(path) || TEXT_NAMES.test(path) || !/\.[a-z0-9]+$/i.test(path);
}

/** 바이트를 글자로 읽어 보고, 글자가 아니면 null */
export function decodeText(bytes) {
  if (bytes.length > 0 && bytes.subarray(0, 8000).includes(0)) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function fileEntryFromBytes(path, bytes) {
  const text = decodeText(bytes);
  if (text !== null && (looksText(path) || bytes.length < 200_000)) return { content: text, updated: Date.now() };
  return { content: bytesToB64(bytes), binary: true, updated: Date.now() };
}

export function fileBytes(entry) {
  return entry.binary ? b64ToBytes(entry.content) : strToU8(entry.content);
}

export function fileSize(entry) {
  return entry.binary ? Math.floor((entry.content.length * 3) / 4) : new Blob([entry.content]).size;
}

export function listPaths(files) {
  return Object.keys(files || {}).sort((a, b) => {
    const da = a.split('/').length;
    const db = b.split('/').length;
    const fa = a.includes('/');
    const fb = b.includes('/');
    if (fa !== fb) return fa ? -1 : 1; // 폴더 안 파일 먼저 (트리처럼)
    return a.localeCompare(b) || da - db;
  });
}

export function humanSize(n) {
  if (n < 1024) return n + 'B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + 'KB';
  return (n / 1024 / 1024).toFixed(1) + 'MB';
}

/** list_files 도구가 돌려주는 글 */
export function treeText(files) {
  const paths = Object.keys(files || {}).sort();
  if (!paths.length) return '(작업 공간이 비어 있어요)';
  return paths
    .map((p) => {
      const f = files[p];
      const lines = f.binary ? '' : `, ${f.content.split('\n').length}줄`;
      return `${p}  (${humanSize(fileSize(f))}${lines}${f.binary ? ', 이진 파일' : ''})`;
    })
    .join('\n');
}

export function makeZip(files, rootName = '') {
  const data = {};
  for (const [p, f] of Object.entries(files || {})) {
    data[(rootName ? rootName + '/' : '') + p] = [fileBytes(f), { level: 6, mtime: new Date(f.updated || Date.now()) }];
  }
  return zipSync(data);
}

/** 압축 파일을 풀어 { 경로: 항목 } 으로. 맨 위 폴더 하나만 있으면 벗겨 냅니다. */
export function readZip(bytes) {
  const raw = unzipSync(bytes);
  const paths = Object.keys(raw).filter((p) => !p.endsWith('/') && !p.startsWith('__MACOSX/') && !/(^|\/)\.DS_Store$/.test(p));
  let strip = '';
  const tops = new Set(paths.map((p) => p.split('/')[0]));
  if (tops.size === 1 && paths.every((p) => p.includes('/'))) strip = [...tops][0] + '/';
  const out = {};
  for (const p of paths) {
    const rel = p.slice(strip.length);
    if (!rel) continue;
    try {
      out[normalizePath(rel)] = fileEntryFromBytes(rel, raw[p]);
    } catch {}
  }
  return out;
}

export function languageOf(path) {
  const ext = (/\.([a-z0-9]+)$/i.exec(path)?.[1] || '').toLowerCase();
  const map = {
    js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
    py: 'python', java: 'java', kt: 'kotlin', kts: 'kotlin', gradle: 'groovy', groovy: 'groovy',
    html: 'html', htm: 'html', css: 'css', scss: 'scss', json: 'json', mcmeta: 'json', jsonc: 'json',
    md: 'markdown', xml: 'xml', svg: 'xml', yml: 'yaml', yaml: 'yaml', toml: 'ini', properties: 'properties',
    sh: 'bash', bash: 'bash', bat: 'dos', ps1: 'powershell', c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', cs: 'csharp',
    go: 'go', rs: 'rust', rb: 'ruby', php: 'php', lua: 'lua', sql: 'sql', glsl: 'glsl', vsh: 'glsl', fsh: 'glsl',
  };
  return map[ext] || 'plaintext';
}

export const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|ico|avif)$/i;
export function mimeOf(path) {
  const ext = (/\.([a-z0-9]+)$/i.exec(path)?.[1] || '').toLowerCase();
  return (
    {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
      ico: 'image/x-icon', bmp: 'image/bmp', avif: 'image/avif', html: 'text/html', htm: 'text/html', css: 'text/css',
      js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', txt: 'text/plain', md: 'text/markdown',
      zip: 'application/zip', jar: 'application/java-archive', pdf: 'application/pdf', wasm: 'application/wasm',
      mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf',
    }[ext] || 'application/octet-stream'
  );
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function downloadFile(path, entry) {
  downloadBlob(new Blob([fileBytes(entry)], { type: mimeOf(path) }), path.split('/').pop());
}

export { strFromU8, strToU8 };
