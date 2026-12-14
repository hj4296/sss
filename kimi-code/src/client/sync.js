// 서버 작업실과 맞추기
// - 대화마다 웹소켓을 열어 서버에서 바뀐 내용(메시지·파일·실행 상태)을 바로 받습니다.
// - 보내기·멈추기·다시 하기는 서버에 부탁만 하고, 일은 서버가 합니다 (기기를 꺼도 계속돼요).
// - 서버가 "기기에서 실행해 달라"(파이썬·자바스크립트·페이지 점검)고 하면 여기서 실행하고 결과를 돌려줍니다.
import { api, BASE } from './api.js';
import { findModel } from './models.js';
import {
  blankConv,
  donePending,
  emit,
  isLocalPending,
  keepLocalFiles,
  removeFromList,
  saveNow,
  state,
  takePending,
  upsertList,
} from './store.js';
import { runDeviceTool } from './tools.js';

const links = new Map(); // 대화 아이디 → 연결
let previewHandler = null;

/** 화면이 미리보기 함수를 알려 줍니다: (path, waitMs) => Promise<logs[]> */
export function setPreviewHandler(fn) {
  previewHandler = fn;
}

// ── 연결 ──────────────────────────────────────────────

function makeLink(conv) {
  const link = { id: conv.id, conv, ws: null, ready: false, buf: [], tries: 0, closed: false, busy: 0, timer: null };
  link.first = new Promise((resolve, reject) => {
    link.resolve = resolve;
    link.reject = reject;
  });
  link.first.catch(() => {});
  links.set(conv.id, link);
  openSocket(link);
  // 웹소켓이 늦게 열리면 내용부터 받아 둡니다.
  link.fallback = setTimeout(() => !link.ready && loadSnapshot(link), 4000);
  return link;
}

function openSocket(link) {
  if (link.closed) return;
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  let ws;
  try {
    ws = new WebSocket(`${proto}//${location.host}${BASE}api/convs/${link.id}/ws`);
  } catch {
    return retrySocket(link);
  }
  link.ws = ws;
  link.ready = false;
  link.buf = [];
  ws.onopen = () => {
    link.tries = 0;
    try {
      ws.send(JSON.stringify({ t: 'hello' }));
    } catch {}
    loadSnapshot(link);
  };
  ws.onmessage = (e) => {
    if (e.data === 'pong') return;
    let ev;
    try {
      ev = JSON.parse(e.data);
    } catch {
      return;
    }
    if (ev.t === 'exec') return runExec(link, ev); // 실행 부탁은 바로 처리
    if (!link.ready) link.buf.push(ev);
    else handle(link, ev);
  };
  ws.onclose = () => {
    if (link.ws === ws) link.ws = null;
    link.ready = false;
    retrySocket(link);
  };
}

function retrySocket(link) {
  if (link.closed) return;
  const delay = [500, 1000, 2000, 5000, 10000][Math.min(link.tries, 4)];
  link.tries++;
  clearTimeout(link.timer);
  link.timer = setTimeout(() => openSocket(link), delay);
}

function closeLink(link) {
  link.closed = true;
  clearTimeout(link.timer);
  clearTimeout(link.fallback);
  links.delete(link.id);
  try {
    link.ws?.close(1000);
  } catch {}
}

/** 열려 있지도, 실행 중이지도 않은 대화의 연결은 닫습니다. */
function gc() {
  for (const link of [...links.values()]) {
    if (link.conv !== state.conv && !link.conv.run && !link.busy) closeLink(link);
  }
}

// 연결이 살아 있다고 알려 줍니다 (서버는 이걸 보고 실행을 맡길 기기를 고릅니다).
setInterval(() => {
  for (const link of links.values()) {
    if (link.ws?.readyState === 1) {
      try {
        link.ws.send('ping');
      } catch {}
    }
  }
}, 25_000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  for (const link of links.values()) {
    if (link.ws?.readyState === 1) {
      try {
        link.ws.send('ping');
      } catch {}
    } else if (!link.ws) {
      link.tries = 0;
      openSocket(link);
    }
  }
});

async function loadSnapshot(link) {
  try {
    const snap = await api('convs/' + link.id);
    if (link.closed) return;
    applySnapshot(link, snap);
  } catch (e) {
    if (link.closed) return;
    if (e.status === 404 && link.conv.unsaved) {
      // 서버가 아직 모르는 새 대화
      link.ready = true;
      flushBuf(link, 0);
      link.resolve?.(link.conv);
      link.resolve = null;
      return;
    }
    if (link.resolve) {
      link.reject(e);
      link.resolve = null;
      closeLink(link);
    }
  }
}

function applySnapshot(link, snap) {
  const conv = link.conv;
  const first = !!link.resolve;
  Object.assign(conv, snap.meta);
  conv.run = snap.run;
  conv.messages = snap.messages || [];
  conv.files = keepLocalFiles(conv, snap.files || {});
  delete conv.unsaved;
  delete conv.loading;
  link.ready = true;
  clearTimeout(link.fallback);
  flushBuf(link, snap.v);
  if (first) {
    link.resolve(conv);
    link.resolve = null;
  } else if (conv === state.conv) {
    emit('conv-rerender', conv);
    emit('files', conv);
  }
  emit('running', conv);
  if (conv.messages.length) upsertList(conv);
}

function flushBuf(link, v) {
  const buf = link.buf;
  link.buf = [];
  for (const ev of buf) if (!v || ev.v > v) handle(link, ev);
}

function handle(link, ev) {
  const conv = link.conv;
  switch (ev.t) {
    case 'msg': {
      const list = conv.messages;
      let i = list.length - 1;
      while (i >= 0 && list[i].id !== ev.m.id) i--;
      if (i >= 0) {
        // 이 기기에서 실행 중인 도구의 실시간 출력은 남겨 둡니다.
        if (list[i].output && !ev.m.output && ev.m.status === 'running') ev.m.output = list[i].output;
        list[i] = ev.m;
        emit('message-updated', { conv, msg: ev.m });
      } else {
        list.push(ev.m);
        emit('message-added', { conv, msg: ev.m });
      }
      break;
    }
    case 'del': {
      const i = conv.messages.findIndex((m) => m.id === ev.from);
      if (i >= 0) {
        conv.messages.splice(i);
        emit('conv-rerender', conv);
      }
      break;
    }
    case 'files': {
      const written = [];
      for (const [p, e] of Object.entries(ev.changed || {})) {
        if (isLocalPending(conv, p)) continue; // 내가 방금 고친 것이 되돌아온 것
        const same = conv.files[p] && conv.files[p].content === e.content && !!conv.files[p].binary === !!e.binary;
        conv.files[p] = e;
        if (!same) written.push(p);
      }
      let gone = 0;
      for (const p of ev.deleted || []) {
        if (isLocalPending(conv, p) || !conv.files[p]) continue;
        delete conv.files[p];
        gone++;
      }
      if (written.length || gone) emit('files', conv);
      for (const p of written) emit('file-written', { conv, path: p });
      break;
    }
    case 'meta':
      Object.assign(conv, ev.meta);
      upsertList(conv);
      emit('conv-meta', conv);
      break;
    case 'run': {
      const ended = conv.run && !ev.run;
      conv.run = ev.run;
      emit('running', conv);
      upsertList(conv);
      if (ended) setTimeout(gc, 1000);
      break;
    }
    case 'reload':
      loadSnapshot(link);
      break;
  }
}

// ── 대화 열기·새로 만들기 ─────────────────────────────

export function newConv() {
  const conv = blankConv();
  state.conv = conv;
  gc();
  emit('conv', conv);
  emit('files', conv);
  return conv;
}

export async function openConv(id) {
  if (state.conv?.id === id) return state.conv;
  let link = links.get(id);
  if (!link) link = makeLink({ id, title: '', messages: [], files: {}, run: null, loading: true });
  if (state.conv) saveNow(state.conv);
  const conv = await link.first;
  state.conv = conv;
  gc();
  emit('conv', conv);
  emit('files', conv);
  emit('running', conv);
  return conv;
}

export async function deleteConv(id) {
  await api('convs/' + id, { method: 'DELETE' });
  const link = links.get(id);
  if (link) closeLink(link);
  removeFromList(id);
  if (state.conv?.id === id) newConv();
}

export async function renameConv(conv, title) {
  conv.title = title.trim().slice(0, 80) || '새 대화';
  upsertList(conv);
  emit('conv-meta', conv);
  if (!conv.unsaved) await api(`convs/${conv.id}/meta`, { method: 'PATCH', body: { title: conv.title } }).catch(() => {});
}

export async function togglePin(conv) {
  conv.pinned = !conv.pinned;
  upsertList(conv);
  emit('conv-meta', conv);
  if (!conv.unsaved) await api(`convs/${conv.id}/meta`, { method: 'PATCH', body: { pinned: conv.pinned } }).catch(() => {});
}

export function setConvModel(conv, id) {
  conv.model = id;
  if (!conv.unsaved && !conv.run) api(`convs/${conv.id}/meta`, { method: 'PATCH', body: { model: id } }).catch(() => {});
}

// ── 보내기·멈추기·다시 하기 ───────────────────────────

export function runSettings(conv) {
  const p = state.prefs;
  const model = findModel(conv.model || p.model);
  return {
    model: model.id,
    reasoning: p.reasoning?.[model.id] || model.defaultReasoning,
    agent: !!p.agent,
    webTools: !!p.webTools,
    maxSteps: Number(p.maxSteps) || 60,
    customInstructions: p.customInstructions || '',
    autoTitle: p.autoTitle !== false,
    fallback: p.fallback !== false,
  };
}

/** 메시지를 보내고 서버에서 일을 시작합니다. */
export async function sendMessage(conv, msg) {
  if (!links.has(conv.id)) makeLink(conv);
  conv.messages.push(msg);
  emit('message-added', { conv, msg });
  const files = takePending(conv);
  try {
    const r = await api(`convs/${conv.id}/send`, { method: 'POST', body: { message: msg, settings: runSettings(conv), files } });
    donePending(conv, files, true);
    delete conv.unsaved;
    if (r.run && !conv.run) conv.run = r.run;
    conv.updated = Date.now();
    emit('running', conv);
    upsertList(conv);
  } catch (e) {
    donePending(conv, files, false);
    const i = conv.messages.indexOf(msg);
    if (i >= 0) {
      conv.messages.splice(i, 1);
      emit('conv-rerender', conv);
    }
    throw e;
  }
}

/** 마지막 사용자 메시지로 다시 일을 시작합니다. */
export async function runAgain(conv) {
  const r = await api(`convs/${conv.id}/run`, { method: 'POST', body: { settings: runSettings(conv) } });
  if (r.run && !conv.run) conv.run = r.run;
  emit('running', conv);
  upsertList(conv);
}

export async function stopRun(conv) {
  if (!conv?.run) return;
  conv.run = { ...conv.run, stop: true };
  emit('running', conv);
  await api(`convs/${conv.id}/stop`, { method: 'POST', body: {} });
}

/** 이 메시지부터 뒤를 지웁니다. */
export async function truncateFrom(conv, fromId) {
  const i = conv.messages.findIndex((m) => m.id === fromId);
  if (i < 0) return;
  if (!conv.unsaved) await api(`convs/${conv.id}/truncate`, { method: 'POST', body: { fromId } });
  conv.messages.splice(i);
  emit('conv-rerender', conv);
}

// ── 기기에서 실행 (서버의 부탁) ───────────────────────

async function runExec(link, ev) {
  const conv = link.conv;
  try {
    link.ws?.send(JSON.stringify({ t: 'exec-ack', id: ev.id }));
  } catch {}
  link.busy++;
  let out = '';
  const find = () => conv.messages.find((m) => m.id === ev.mid);
  let result;
  try {
    result = await runDeviceTool(ev.name, ev.args || {}, {
      files: conv.files,
      preview: conv === state.conv ? previewHandler : null,
      onOutput: (stream, text) => {
        out = (out + text).slice(-150_000);
        const m = find();
        if (!m) return;
        m.output = out;
        emit('tool-output', { conv, msg: m });
      },
      onStatus: (text) => {
        const m = find();
        if (!m) return;
        m.statusText = text;
        emit('message-updated', { conv, msg: m });
      },
    });
  } catch (e) {
    const m = String(e?.message || e);
    result = { ok: false, content: 'Error: ' + m, summary: m.slice(0, 120) };
  }
  for (let i = 0; i < 3; i++) {
    try {
      await api(`convs/${conv.id}/exec-result`, { method: 'POST', body: { id: ev.id, ...result } });
      break;
    } catch (e) {
      if (e.status === 409 || e.status === 401) break;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  link.busy--;
}
