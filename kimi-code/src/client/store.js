// 화면 상태와 저장
import { api } from './api.js';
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
};

export const state = {
  convs: [],
  conv: null,
  settings: null,
  prefs: { ...DEFAULT_PREFS, ...safeJson(localStorage.getItem('kc_prefs')) },
  running: null, // { convId, controller }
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

// ── 설정 ──
export async function loadSettings() {
  state.settings = await api('settings');
  state.prefs = { ...DEFAULT_PREFS, ...state.prefs, ...(state.settings.prefs || {}) };
  localStorage.setItem('kc_prefs', JSON.stringify(state.prefs));
  emit('prefs', state.prefs);
  return state.settings;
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
  state.convs = items;
  emit('convs', state.convs);
}

export function newConv() {
  const conv = {
    id: uid(),
    title: '새 대화',
    created: Date.now(),
    updated: Date.now(),
    pinned: false,
    model: state.prefs.model,
    messages: [],
    files: {},
    usage: { prompt: 0, completion: 0, usd: 0 },
    unsaved: true,
  };
  state.conv = conv;
  emit('conv', conv);
  emit('files', conv);
  return conv;
}

export async function openConv(id) {
  if (state.conv?.id === id) return state.conv;
  const local = memoryCache.get(id);
  const conv = local || (await api('convs/' + id));
  conv.files ||= {};
  conv.messages ||= [];
  conv.usage ||= { prompt: 0, completion: 0, usd: 0 };
  memoryCache.set(id, conv);
  state.conv = conv;
  emit('conv', conv);
  emit('files', conv);
  return conv;
}

const memoryCache = new Map(); // 연 대화는 기억해 둡니다 (실행 중인 대화를 다시 열 때 그대로)

function listItem(conv) {
  return { id: conv.id, title: conv.title, updated: conv.updated, pinned: !!conv.pinned };
}

function upsertList(conv) {
  const i = state.convs.findIndex((c) => c.id === conv.id);
  const item = listItem(conv);
  if (i >= 0) state.convs[i] = { ...state.convs[i], ...item };
  else state.convs.unshift(item);
  state.convs.sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  emit('convs', state.convs);
}

// ── 저장 (모아서 한 번에) ──
const saveTimers = new Map();
const saving = new Map();

export function touch(conv) {
  conv.updated = Date.now();
  memoryCache.set(conv.id, conv);
}

export function scheduleSave(conv, delay = 4000) {
  touch(conv);
  upsertList(conv);
  clearTimeout(saveTimers.get(conv.id));
  saveTimers.set(conv.id, setTimeout(() => saveNow(conv), delay));
}

export async function saveNow(conv) {
  clearTimeout(saveTimers.get(conv.id));
  saveTimers.delete(conv.id);
  if (!conv.messages.length && !Object.keys(conv.files).length) return; // 빈 대화는 저장하지 않음
  memoryCache.set(conv.id, conv);
  upsertList(conv); // 왼쪽 목록의 제목·순서도 맞춥니다
  if (saving.get(conv.id)) {
    // 저장 중이면 끝난 뒤 한 번 더
    saving.set(conv.id, 'again');
    return;
  }
  saving.set(conv.id, true);
  try {
    const { unsaved, ...data } = conv;
    await api('convs/' + conv.id, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: {
        'content-type': 'application/json',
        'x-title': encodeURIComponent(conv.title || '새 대화'),
        'x-updated': String(conv.updated),
        'x-pinned': conv.pinned ? '1' : '0',
      },
    });
    delete conv.unsaved;
    if (state.saveError) {
      state.saveError = '';
      emit('saveError', '');
    }
  } catch (e) {
    state.saveError = e.message;
    emit('saveError', e.message);
  } finally {
    const again = saving.get(conv.id) === 'again';
    saving.delete(conv.id);
    if (again) saveNow(conv);
  }
}

export async function deleteConv(id) {
  await api('convs/' + id, { method: 'DELETE' }).catch(() => {});
  memoryCache.delete(id);
  state.convs = state.convs.filter((c) => c.id !== id);
  emit('convs', state.convs);
  if (state.conv?.id === id) newConv();
}

export function renameConv(conv, title) {
  conv.title = title.trim().slice(0, 80) || '새 대화';
  scheduleSave(conv, 500);
  emit('conv-meta', conv);
}

export function togglePin(conv) {
  conv.pinned = !conv.pinned;
  scheduleSave(conv, 500);
  emit('conv-meta', conv);
}

export async function convById(id) {
  if (state.conv?.id === id) return state.conv;
  if (memoryCache.has(id)) return memoryCache.get(id);
  const conv = await api('convs/' + id);
  memoryCache.set(id, conv);
  return conv;
}

// ── 작업 공간 파일 ──
export function writeFile(conv, path, content, binary = false) {
  const p = normalizePath(path);
  const existed = !!conv.files[p];
  conv.files[p] = { content: String(content ?? ''), updated: Date.now(), ...(binary ? { binary: true } : {}) };
  emit('files', conv);
  emit('file-written', { conv, path: p });
  return { path: p, existed };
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
  if (removed.length) emit('files', conv);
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
  if (moved.length) emit('files', conv);
  return moved;
}
