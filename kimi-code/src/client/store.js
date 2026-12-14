// 화면 상태
// 대화 내용은 서버 작업실에 있고, 여기 있는 것은 화면에 보이는 사본입니다 (sync.js 가 맞춰 줍니다).
import { api } from './api.js';
import { registerModels } from './models.js';
import { normalizePath } from './workspace.js';

export const DEFAULT_PREFS = {
  model: 'kimi-k3.1-pro',
  reasoning: {}, // 모델별 생각 정도
  agent: true, // 도구 사용 (파일 만들기, 실행 등)
  webTools: true,
  maxSteps: 60,
  customInstructions: '',
  theme: 'dark',
  enterToSend: true,
  autoTitle: true,
  fallback: true, // 한도에 걸리거나 붐비면 다른 무료 모델로 넘어가기
};

export const state = {
  convs: [], // 왼쪽 목록 { id, title, updated, pinned, running }
  conv: null, // 지금 열린 대화 { id, title, ..., messages, files, run }
  settings: null,
  catalog: null, // 모델 목록 { groups:[{id,name,free,badge,ready,models,error}] }
  catalogLoading: false,
  prefs: { ...DEFAULT_PREFS, ...safeJson(localStorage.getItem('kc_prefs')) },
  saveError: '',
};

function safeJson(s) {
  try {
    return JSON.parse(s) || {};
  } catch {
    return {};
  }
}

// ── 간단한 알림판 ──
const listeners = new Map();
export function on(ev, fn) {
  if (!listeners.has(ev)) listeners.set(ev, new Set());
  listeners.get(ev).add(fn);
  return () => listeners.get(ev).delete(fn);
}
export function emit(ev, data) {
  for (const fn of listeners.get(ev) || []) {
    try {
      fn(data);
    } catch (e) {
      console.error(e);
    }
  }
}

export function uid() {
  return Date.now().toString(36) + '-' + crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '');
}

export function isRunning(conv) {
  return !!conv?.run;
}

// ── 설정 ──
export async function loadSettings() {
  state.settings = await api('settings');
  state.prefs = { ...DEFAULT_PREFS, ...state.prefs, ...(state.settings.prefs || {}) };
  localStorage.setItem('kc_prefs', JSON.stringify(state.prefs));
  emit('prefs', state.prefs);
  return state.settings;
}

// ── 모델 목록 ──
let catalogJob = null;
/** refresh: '' (기억해 둔 목록), 'all', 또는 연결처 이름 */
export function loadCatalog(refresh = '') {
  if (catalogJob && !refresh) return catalogJob;
  state.catalogLoading = true;
  emit('catalog', state.catalog);
  catalogJob = api('models' + (refresh ? '?refresh=' + encodeURIComponent(refresh) : ''))
    .then((data) => {
      state.catalog = data;
      for (const g of data.groups || []) registerModels(g.models);
      return data;
    })
    .finally(() => {
      state.catalogLoading = false;
      catalogJob = null;
      emit('catalog', state.catalog);
    });
  return catalogJob;
}

let prefsTimer = null;
export function setPrefs(patch) {
  state.prefs = { ...state.prefs, ...patch };
  localStorage.setItem('kc_prefs', JSON.stringify(state.prefs));
  emit('prefs', state.prefs);
  clearTimeout(prefsTimer);
  prefsTimer = setTimeout(() => api('settings', { method: 'PUT', body: { prefs: state.prefs } }).catch(() => {}), 1200);
}

// ── 대화 목록 ──
export async function loadConvList() {
  const { items } = await api('convs');
  // 이 화면이 막 보낸 대화가 목록에 아직 없으면 남겨 둡니다.
  const local = state.convs.filter((c) => c.local && !items.some((x) => x.id === c.id));
  state.convs = [...local, ...items].sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  emit('convs', state.convs);
}

export function blankConv() {
  return {
    id: uid(),
    title: '새 대화',
    created: Date.now(),
    updated: Date.now(),
    pinned: false,
    model: state.prefs.model,
    messages: [],
    files: {},
    usage: { prompt: 0, completion: 0, usd: 0 },
    run: null,
    unsaved: true,
  };
}

export function upsertList(conv) {
  if (conv.unsaved && !conv.messages.length) return;
  const item = { id: conv.id, title: conv.title || '새 대화', updated: conv.updated || Date.now(), pinned: !!conv.pinned, running: !!conv.run };
  const i = state.convs.findIndex((c) => c.id === conv.id);
  if (i >= 0) state.convs[i] = { ...state.convs[i], ...item };
  else state.convs.unshift({ ...item, local: true });
  state.convs.sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  emit('convs', state.convs);
}

export function removeFromList(id) {
  state.convs = state.convs.filter((c) => c.id !== id);
  emit('convs', state.convs);
}

// ── 파일: 화면에서 바꾼 것은 모아서 서버로 보냅니다 ──
const pending = new Map(); // conv.id → { changed: Set, deleted: Set, inflight: Set, timer }

function pendOf(conv) {
  let p = pending.get(conv.id);
  if (!p) pending.set(conv.id, (p = { changed: new Set(), deleted: new Set(), inflight: new Set(), timer: null }));
  return p;
}

/** 화면에서 바꿨지만 아직 서버에 닿지 않은 경로인지 */
export function isLocalPending(conv, path) {
  const p = pending.get(conv.id);
  return !!p && (p.changed.has(path) || p.deleted.has(path) || p.inflight.has(path));
}

export function markFiles(conv, changed = [], deleted = []) {
  const p = pendOf(conv);
  for (const x of changed) {
    p.changed.add(x);
    p.deleted.delete(x);
  }
  for (const x of deleted) {
    p.deleted.add(x);
    p.changed.delete(x);
  }
}

/** 보낼 파일 변경을 꺼냅니다 (없으면 null). */
export function takePending(conv) {
  const p = pending.get(conv.id);
  if (!p || (!p.changed.size && !p.deleted.size)) return null;
  const body = { changed: {}, deleted: [...p.deleted] };
  for (const path of p.changed) if (conv.files[path]) body.changed[path] = conv.files[path];
  for (const path of [...p.changed, ...p.deleted]) p.inflight.add(path);
  p.changed.clear();
  p.deleted.clear();
  return body;
}

export function donePending(conv, body, ok) {
  const p = pending.get(conv.id);
  if (!p || !body) return;
  for (const path of [...Object.keys(body.changed), ...body.deleted]) p.inflight.delete(path);
  if (!ok) markFiles(conv, Object.keys(body.changed), body.deleted);
}

/** 서버에서 새로 받은 파일 위에 아직 안 보낸 내 변경을 다시 얹습니다. */
export function keepLocalFiles(conv, files) {
  const p = pending.get(conv.id);
  if (!p) return files;
  for (const path of [...p.changed, ...p.inflight]) if (conv.files?.[path]) files[path] = conv.files[path];
  for (const path of p.deleted) delete files[path];
  return files;
}

export function scheduleSave(conv, delay = 1500) {
  const p = pendOf(conv);
  clearTimeout(p.timer);
  if (conv.unsaved) return; // 새 대화는 첫 메시지와 같이 보냅니다
  p.timer = setTimeout(() => saveNow(conv), delay);
}

export async function saveNow(conv) {
  if (!conv || conv.unsaved) return;
  const p = pendOf(conv);
  clearTimeout(p.timer);
  const body = takePending(conv);
  if (!body) return;
  try {
    await api(`convs/${conv.id}/files`, { method: 'PUT', body });
    donePending(conv, body, true);
    if (state.saveError) {
      state.saveError = '';
      emit('saveError', '');
    }
  } catch (e) {
    donePending(conv, body, false);
    state.saveError = e.message;
    emit('saveError', e.message);
  }
}

export function writeFile(conv, path, content, binary = false) {
  const p = normalizePath(path);
  const existed = !!conv.files[p];
  conv.files[p] = { content: String(content ?? ''), updated: Date.now(), ...(binary ? { binary: true } : {}) };
  markFiles(conv, [p]);
  emit('files', conv);
  emit('file-written', { conv, path: p });
  return { path: p, existed };
}

/** 편집기에서 내용을 바로 고친 파일을 알려 줍니다. */
export function touchFile(conv, path) {
  if (conv.files[path]) markFiles(conv, [path]);
}

export function deleteFile(conv, path) {
  const p = normalizePath(path).replace(/\/$/, '');
  const removed = [];
  for (const k of Object.keys(conv.files)) {
    if (k === p || k.startsWith(p + '/')) {
      delete conv.files[k];
      removed.push(k);
    }
  }
  if (removed.length) {
    markFiles(conv, [], removed);
    emit('files', conv);
  }
  return removed;
}

export function moveFile(conv, from, to) {
  const a = normalizePath(from).replace(/\/$/, '');
  const b = normalizePath(to).replace(/\/$/, '');
  const moved = [];
  for (const k of Object.keys(conv.files)) {
    if (k === a || k.startsWith(a + '/')) {
      const nk = b + k.slice(a.length);
      conv.files[nk] = conv.files[k];
      delete conv.files[k];
      moved.push([k, nk]);
    }
  }
  if (moved.length) {
    markFiles(conv, moved.map((m) => m[1]), moved.map((m) => m[0]));
    emit('files', conv);
  }
  return moved;
}
