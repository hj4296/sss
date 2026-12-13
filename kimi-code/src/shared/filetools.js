// 작업 공간 파일 도구 (서버에서 돌립니다)
// files: { [경로]: { content, binary?, updated } } — 이 함수들이 직접 고칩니다.
// 돌려주는 값: { ok, content, summary, files?, changed: [경로], deleted: [경로] }

import { entrySize, humanSize, lineCount, normalizePath, treeText, utf8Length } from './paths.js';

export const FILE_TOOLS = new Set(['write_file', 'edit_file', 'read_file', 'list_files', 'delete_file', 'move_file']);

export function clip(s, max = 20000) {
  s = String(s ?? '');
  if (s.length <= max) return s;
  const head = Math.floor(max * 0.4);
  return s.slice(0, head) + `\n…(${s.length - max}자 생략)…\n` + s.slice(-(max - head));
}

/** 고칠 내용을 차례로 적용합니다 (하나라도 실패하면 아무것도 바꾸지 않음). */
export function applyEdits(text, edits, path) {
  let total = 0;
  edits.forEach((e, i) => {
    const oldT = String(e?.old_text ?? '');
    const newT = String(e?.new_text ?? '');
    if (!oldT) throw new Error(`edits[${i}].old_text 가 비어 있어요.`);
    let count = text.split(oldT).length - 1;
    let target = oldT;
    if (count === 0) {
      // 줄 끝 공백·줄바꿈 종류 차이는 너그럽게 맞춰 봅니다.
      const norm = (s) => s.replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n');
      const nt = norm(text);
      const no = norm(oldT);
      const c = nt.split(no).length - 1;
      if (c >= 1) {
        text = nt;
        target = no;
        count = c;
      }
    }
    if (count === 0) throw new Error(`edits[${i}].old_text 를 ${path} 에서 찾지 못했어요. read_file 로 지금 내용을 확인한 뒤 정확히 복사해서 다시 하세요.`);
    if (count > 1 && !e.replace_all) throw new Error(`edits[${i}].old_text 가 ${count}군데에 있어요. 앞뒤 줄을 더 넣어 하나만 찾히게 하거나 replace_all 을 쓰세요.`);
    text = e.replace_all ? text.split(target).join(newT) : text.replace(target, () => newT);
    total += e.replace_all ? count : 1;
  });
  return { text, total };
}

export function runFileTool(name, args, files) {
  const changed = new Set();
  const deleted = new Set();
  const put = (p, content, binary = false) => {
    files[p] = { content, updated: Date.now(), ...(binary ? { binary: true } : {}) };
    changed.add(p);
    deleted.delete(p);
  };
  const del = (p) => {
    delete files[p];
    deleted.add(p);
    changed.delete(p);
  };
  const done = (r) => ({ ...r, changed: [...changed], deleted: [...deleted] });

  switch (name) {
    case 'write_file': {
      if (typeof args.path !== 'string') throw new Error('path 가 필요해요.');
      if (typeof args.content !== 'string') throw new Error('content 가 필요해요 (문자열).');
      const p = normalizePath(args.path);
      const existed = !!files[p];
      put(p, args.content);
      const n = lineCount(args.content);
      return done({
        ok: true,
        content: `${existed ? 'Overwrote' : 'Created'} ${p} (${n} lines, ${humanSize(utf8Length(args.content))}).`,
        summary: `${p} ${existed ? '덮어씀' : '만듦'} · ${n}줄`,
        files: [p],
      });
    }
    case 'edit_file': {
      const p = normalizePath(args.path);
      const f = files[p];
      if (!f) throw new Error(`파일이 없어요: ${p}. list_files 로 경로를 확인하세요.`);
      if (f.binary) throw new Error('이진 파일은 고칠 수 없어요.');
      let edits = Array.isArray(args.edits) ? args.edits : [];
      if (!edits.length && typeof args.old_text === 'string') edits = [{ old_text: args.old_text, new_text: args.new_text ?? '', replace_all: args.replace_all }];
      if (!edits.length) throw new Error('edits 가 비어 있어요.');
      const { text, total } = applyEdits(f.content, edits, p);
      put(p, text);
      return done({ ok: true, content: `Edited ${p}: ${total} replacement(s). File now has ${lineCount(text)} lines.`, summary: `${p} 고침 · ${total}곳`, files: [p] });
    }
    case 'read_file': {
      const p = normalizePath(args.path);
      const f = files[p];
      if (!f) throw new Error(`파일이 없어요: ${p}. list_files 로 경로를 확인하세요.`);
      if (f.binary) return done({ ok: true, content: `${p} is a binary file (${humanSize(entrySize(f))}). Use run_python to inspect it.`, summary: `${p} (이진 파일)` });
      const lines = f.content.split('\n');
      const start = Math.max(1, Number(args.start_line) || 1);
      const end = Math.min(lines.length, Number(args.end_line) || lines.length);
      let body = lines.slice(start - 1, end).join('\n');
      let note = '';
      if (body.length > 120000) {
        body = body.slice(0, 120000);
        note = '\n…(잘림: 너무 길어요. start_line/end_line 으로 나눠 읽으세요)';
      }
      const part = start !== 1 || end !== lines.length;
      return done({
        ok: true,
        content: `${p}${part ? ` lines ${start}-${end} of ${lines.length}` : ` (${lines.length} lines)`}:\n${body}${note}`,
        summary: `${p} 읽음${part ? ` (${start}–${end}줄)` : ''}`,
      });
    }
    case 'list_files':
      return done({ ok: true, content: treeText(files), summary: `파일 ${Object.keys(files).length}개` });
    case 'delete_file': {
      const p = normalizePath(args.path).replace(/\/$/, '');
      for (const k of Object.keys(files)) if (k === p || k.startsWith(p + '/')) del(k);
      if (!deleted.size) throw new Error(`지울 파일이 없어요: ${args.path}`);
      return done({ ok: true, content: `Deleted ${deleted.size} file(s):\n${[...deleted].join('\n')}`, summary: `${deleted.size}개 지움` });
    }
    case 'move_file': {
      const a = normalizePath(args.from).replace(/\/$/, '');
      const b = normalizePath(args.to).replace(/\/$/, '');
      const moved = [];
      for (const k of Object.keys(files)) {
        if (k === a || k.startsWith(a + '/')) {
          const nk = b + k.slice(a.length);
          const f = files[k];
          del(k);
          put(nk, f.content, !!f.binary);
          moved.push([k, nk]);
        }
      }
      if (!moved.length) throw new Error(`옮길 파일이 없어요: ${args.from}`);
      return done({ ok: true, content: `Moved:\n${moved.map(([x, y]) => `${x} -> ${y}`).join('\n')}`, summary: `${moved.length}개 옮김`, files: moved.map((m) => m[1]) });
    }
    default:
      throw new Error(`모르는 도구예요: ${name}`);
  }
}
