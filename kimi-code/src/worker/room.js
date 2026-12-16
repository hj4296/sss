// 서버 작업실: 대화 하나마다 하나씩 있는 내구 객체(Durable Object)
//
// - 대화(메시지·파일)를 저장하고, 인공지능의 일 반복을 서버에서 돌립니다.
//   그래서 브라우저를 닫거나 기기를 꺼도 일이 끝까지 이어집니다.
// - 한 단계(모델 한 번 부르기, 또는 도구 실행)마다 알람을 다시 걸어 이어 갑니다.
// - 열려 있는 화면에는 웹소켓으로 바뀐 내용을 바로 보내 줍니다.
// - 파이썬·자바스크립트 실행과 페이지 점검은 화면(기기)에 맡깁니다. 기기가 꺼져 있으면 건너뜁니다.
//
// 저장 열쇠
//   meta          대화 정보 { id, title, created, updated, pinned, model, usage, seq }
//   run           실행 상태 (실행 중일 때만)
//   m:<순번>      메시지 하나 (JSON 글자)
//   f:<경로>      파일 하나 (JSON 글자)
//   c:<열쇠>:<n>  큰 값은 40만 자씩 나눠 저장합니다 (원래 열쇠에는 { chunks: 개수 })

import { DurableObject } from 'cloudflare:workers';
import { parseToolArgs } from '../shared/args.js';
import { FILE_TOOLS, runFileTool } from '../shared/filetools.js';
import { estimateCost, findModel, priceModel } from '../shared/models.js';
import { humanSize, normalizePath } from '../shared/paths.js';
import { buildApiMessages, systemPrompt, workspaceNote } from '../shared/prompt.js';
import { DEVICE_TOOLS, toolsFor } from '../shared/tooldefs.js';
import { buildConfigured, fetchArtifact, pollBuild, startBuild } from './github.js';
import { resolveModel } from './catalog.js';
import { callModel, makeTitle, PROVIDER_NAME } from './model.js';
import { err, json } from './util.js';
import { fetchUrl, htmlToMarkdown, searchWeb } from './web.js';
import { entryFromBytes, unzip } from './zip.js';

const CHUNK = 400_000;
const DEVICE_STALE_MS = 150_000; // 이만큼 소식이 없는 화면은 꺼진 것으로 봅니다
const BUILD_POLL_MS = 15_000;
const BUILD_LIMIT_MS = 35 * 60 * 1000;
const MSG_ID_RE = /^[\w-]{4,80}$/;

const pad = (n) => String(n).padStart(10, '0');
const clamp = (n, a, b) => Math.min(Math.max(n, a), b);
const uid = () => Date.now().toString(36) + '-' + crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '');
const idOf = (str) => /^\{"id":"([^"]+)"/.exec(str)?.[1];

function cleanSettings(s = {}) {
  const model = findModel(String(s.model || ''));
  return {
    model: model.id,
    // 목록에서 새로 찾은 모델은 생각 정도를 서버가 다 알지 못해서, 고른 값을 그대로 두고 부를 때 맞춥니다.
    reasoning:
      model.reasoning?.includes(s.reasoning) || (model.dynamic && ['auto', 'off', 'low', 'medium', 'high'].includes(s.reasoning))
        ? s.reasoning
        : model.defaultReasoning,
    agent: s.agent !== false,
    webTools: s.webTools !== false,
    maxSteps: clamp(Math.round(Number(s.maxSteps) || 60), 1, 300),
    customInstructions: String(s.customInstructions || '').slice(0, 20000),
    autoTitle: s.autoTitle !== false,
    fallback: s.fallback !== false,
  };
}

const OFFLINE_HINT = (run) =>
  `Do not call run_python, run_javascript or check_html again in this turn. ${
    run.github ? 'You can compile/run the code with build_project instead, or ' : 'Instead, '
  }review the code carefully, and at the end tell the user which checks are still to be run (they can open this chat and ask you to run them).`;

// 연결한 곳이 붐빌 때 다시 하기 전에 기다리는 시간 (모두 합쳐 약 10분)
const BUSY_WAITS = [10_000, 20_000, 30_000, 45_000, 60_000, 60_000, 90_000, 90_000, 120_000, 120_000];

export class ConvRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ready = null;
    this.ver = Date.now() * 1000;
    this.abort = null; // 지금 도는 단계를 멈추는 신호
    this.execWait = null; // 기기 실행 결과 기다림
    this.alarmBusy = false;
    try {
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    } catch {}
  }

  // ── 불러오기·저장 ─────────────────────────────────────

  load() {
    this.ready ||= (async () => {
      const all = await this.ctx.storage.list();
      this.meta = all.get('meta') || null;
      this.run = all.get('run') || null;
      this.chunks = new Map();
      const parts = new Map();
      for (const [k, v] of all) {
        if (!k.startsWith('c:')) continue;
        const i = k.lastIndexOf(':');
        const key = k.slice(2, i);
        if (!parts.has(key)) parts.set(key, []);
        parts.get(key)[Number(k.slice(i + 1))] = v;
      }
      const text = (k, v) => {
        if (typeof v === 'string') return v;
        if (v && v.chunks) {
          this.chunks.set(k, v.chunks);
          return (parts.get(k) || []).join('');
        }
        return JSON.stringify(v);
      };
      this.msgs = [];
      this.byId = new Map();
      this.files = new Map();
      for (const [k, v] of all) {
        if (k.startsWith('m:')) {
          const rec = { key: k, str: text(k, v), obj: null };
          this.msgs.push(rec);
          const id = idOf(rec.str);
          if (id) this.byId.set(id, rec);
        } else if (k.startsWith('f:')) {
          this.files.set(k.slice(2), { key: k, str: text(k, v), obj: null });
        }
      }
    })().catch((e) => {
      this.ready = null;
      throw e;
    });
    return this.ready;
  }

  async putMany(ops) {
    const keys = Object.keys(ops);
    for (let i = 0; i < keys.length; i += 128) {
      const part = {};
      for (const k of keys.slice(i, i + 128)) part[k] = ops[k];
      await this.ctx.storage.put(part);
    }
  }

  async putStr(key, str) {
    const old = this.chunks.get(key) || 0;
    const ops = {};
    let n = 0;
    if (str.length <= CHUNK) ops[key] = str;
    else {
      n = Math.ceil(str.length / CHUNK);
      ops[key] = { chunks: n };
      for (let i = 0; i < n; i++) ops[`c:${key}:${i}`] = str.slice(i * CHUNK, (i + 1) * CHUNK);
    }
    await this.putMany(ops);
    if (old > n) await this.ctx.storage.delete(Array.from({ length: old - n }, (_, i) => `c:${key}:${n + i}`));
    if (n) this.chunks.set(key, n);
    else this.chunks.delete(key);
  }

  async delKeys(keys) {
    const all = [];
    for (const k of keys) {
      all.push(k);
      const n = this.chunks.get(k) || 0;
      for (let i = 0; i < n; i++) all.push(`c:${k}:${i}`);
      this.chunks.delete(k);
    }
    for (let i = 0; i < all.length; i += 128) await this.ctx.storage.delete(all.slice(i, i + 128));
  }

  msgObj(rec) {
    return (rec.obj ||= JSON.parse(rec.str));
  }
  fileObj(rec) {
    return (rec.obj ||= JSON.parse(rec.str));
  }
  filesObj() {
    const o = {};
    for (const [p, r] of this.files) o[p] = this.fileObj(r);
    return o;
  }
  findMsg(id) {
    const rec = this.byId.get(id);
    return rec ? this.msgObj(rec) : null;
  }
  /** 마지막 사용자 메시지 뒤의 메시지들 */
  tailMsgs() {
    const out = [];
    for (let i = this.msgs.length - 1; i >= 0; i--) {
      const m = this.msgObj(this.msgs[i]);
      if (m.role === 'user') break;
      out.unshift(m);
    }
    return out;
  }

  // ── 알림 (열린 화면에 보내기) ─────────────────────────

  send(t, body = '') {
    this.ver = Math.max(this.ver + 1, Date.now() * 1000);
    const s = `{"t":"${t}","v":${this.ver}${body ? ',' + body : ''}}`;
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(s);
      } catch {}
    }
  }

  publicMeta() {
    const { seq, ...m } = this.meta;
    return m;
  }
  publicRun() {
    const r = this.run;
    if (!r) return null;
    return {
      id: r.id,
      phase: r.phase,
      wait: r.wait || '',
      steps: r.steps,
      started: r.started,
      stepStarted: r.stepStarted,
      model: r.settings.model,
      stop: !!r.stop,
      busy: r.busy ? { n: r.busy, max: BUSY_WAITS.length, until: r.busyUntil, who: r.busyWho } : null,
    };
  }

  async saveMeta(notify = true) {
    await this.ctx.storage.put('meta', this.meta);
    if (notify) this.send('meta', '"meta":' + JSON.stringify(this.publicMeta()));
  }
  async saveRun(notify = true) {
    if (this.run) await this.ctx.storage.put('run', this.run);
    if (notify) this.send('run', '"run":' + JSON.stringify(this.publicRun()));
  }

  async ensureMeta(id) {
    if (this.meta) return false;
    const now = Date.now();
    this.meta = { id, title: '새 대화', created: now, updated: now, pinned: false, model: '', usage: { prompt: 0, completion: 0, usd: 0 }, seq: 0 };
    if (this.space && this.space !== 'owner') this.meta.space = this.space;
    await this.saveMeta(false);
    return true;
  }

  indexStub() {
    const space = this.meta?.space;
    return this.env.INDEX.get(this.env.INDEX.idFromName(space && space !== 'owner' ? 'space:' + space : 'all'));
  }
  async syncIndex() {
    if (!this.meta) return;
    try {
      const m = this.meta;
      await this.indexStub().upsert({ id: m.id, title: m.title, created: m.created, updated: m.updated, pinned: !!m.pinned, running: !!this.run });
    } catch (e) {
      console.error('대화 목록 갱신 실패', e?.message || e);
    }
  }

  async addMsg(m) {
    this.meta.seq = (this.meta.seq || 0) + 1;
    const str = JSON.stringify(m);
    const rec = { key: 'm:' + pad(this.meta.seq), str, obj: m };
    this.msgs.push(rec);
    this.byId.set(m.id, rec);
    this.meta.updated = Date.now();
    await this.putStr(rec.key, str);
    await this.saveMeta(false);
    this.send('msg', '"m":' + str);
    return m;
  }

  async updateMsg(m) {
    const rec = this.byId.get(m.id);
    if (!rec) return this.addMsg(m);
    rec.obj = m;
    rec.str = JSON.stringify(m);
    await this.putStr(rec.key, rec.str);
    this.send('msg', '"m":' + rec.str);
  }

  /** 파일 바꾸기: changed { 경로: 항목 }, deleted [경로] */
  async applyFiles(changed = {}, deleted = []) {
    const sent = [];
    for (const [p, e] of Object.entries(changed)) {
      const entry = { content: String(e.content ?? ''), updated: Number(e.updated) || Date.now(), ...(e.binary ? { binary: true } : {}) };
      const str = JSON.stringify(entry);
      const key = 'f:' + p;
      this.files.set(p, { key, str, obj: entry });
      await this.putStr(key, str);
      sent.push(JSON.stringify(p) + ':' + str);
    }
    const gone = [];
    for (const p of deleted) {
      if (!this.files.has(p) || p in changed) continue;
      this.files.delete(p);
      gone.push(p);
    }
    if (gone.length) await this.delKeys(gone.map((p) => 'f:' + p));
    if (sent.length || gone.length) {
      if (this.meta) this.meta.updated = Date.now();
      this.send('files', '"changed":{' + sent.join(',') + '},"deleted":' + JSON.stringify(gone));
    }
  }

  async applyIncomingFiles(body) {
    const changed = {};
    for (const [p, e] of Object.entries(body?.changed || {})) {
      if (e && typeof e.content === 'string') changed[normalizePath(p)] = e;
    }
    const deleted = [];
    for (const p of Array.isArray(body?.deleted) ? body.deleted : []) {
      try {
        deleted.push(normalizePath(p));
      } catch {}
    }
    await this.applyFiles(changed, deleted);
  }

  // ── 요청 처리 ─────────────────────────────────────────

  async fetch(request) {
    await this.load();
    const url = new URL(request.url);
    const action = url.pathname.replace(/^\/+/, '');
    const method = request.method;
    const id = request.headers.get('x-conv-id') || '';
    this.space = request.headers.get('x-space') || 'owner';
    try {
      if (action === 'ws') return this.acceptSocket(request);
      if (action === '' && method === 'GET') return this.snapshot();
      if (action === '' && method === 'DELETE') return await this.destroy();
      let body = {};
      try {
        body = (await request.json()) || {};
      } catch {
        return err('잘못된 요청이에요.');
      }
      const key = `${method} ${action}`;
      if (key === 'POST send') return await this.onSend(id, body, request);
      if (key === 'POST run') return await this.onRun(id, body, request);
      if (key === 'POST stop') return await this.onStop();
      if (key === 'POST truncate') return await this.onTruncate(body);
      if (key === 'PUT files') return await this.onFiles(id, body);
      if (key === 'PATCH meta') return await this.onMeta(id, body);
      if (key === 'POST exec-result') return this.onExecResult(body);
      if (key === 'POST import') return await this.onImport(id, body);
      return err('없는 주소예요.', 404);
    } catch (e) {
      console.error('작업실 오류', action, e?.stack || e);
      return err(String(e?.message || e), 400);
    }
  }

  snapshot() {
    if (!this.meta) return err('대화를 찾을 수 없어요.', 404);
    const s =
      '{"v":' +
      this.ver +
      ',"meta":' +
      JSON.stringify(this.publicMeta()) +
      ',"run":' +
      JSON.stringify(this.publicRun()) +
      ',"messages":[' +
      this.msgs.map((r) => r.str).join(',') +
      '],"files":{' +
      [...this.files].map(([p, r]) => JSON.stringify(p) + ':' + r.str).join(',') +
      '}}';
    return new Response(s, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }

  acceptSocket(request) {
    if ((request.headers.get('upgrade') || '').toLowerCase() !== 'websocket') return err('웹소켓이 필요해요.', 426);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], ['viewer']);
    pair[1].serializeAttachment({ at: Date.now() });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string') return;
    let m;
    try {
      m = JSON.parse(message);
    } catch {
      return;
    }
    if (m.t === 'exec-ack' && this.execWait?.id === m.id) this.execWait.ack();
    else if (m.t === 'hello') ws.serializeAttachment({ at: Date.now() });
  }

  async webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 ? 1000 : code, '');
    } catch {}
  }

  async webSocketError() {}

  /** 가장 최근에 소식을 보낸 화면 */
  pickDevice() {
    let best = null;
    let bestAt = 0;
    for (const ws of this.ctx.getWebSockets('viewer')) {
      if (ws.readyState !== 1) continue;
      let at = ws.deserializeAttachment()?.at || 0;
      try {
        const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws);
        if (ping) at = Math.max(at, ping.getTime());
      } catch {}
      if (Date.now() - at > DEVICE_STALE_MS) continue;
      if (at > bestAt) {
        best = ws;
        bestAt = at;
      }
    }
    return best;
  }

  async onSend(id, body, request) {
    if (this.run) return err('아직 답하는 중이에요. 멈춘 뒤에 보내 주세요.', 409);
    await this.ensureMeta(id);
    if (body.files) await this.applyIncomingFiles(body.files);
    const m = body.message || {};
    const msgId = MSG_ID_RE.test(String(m.id || '')) ? String(m.id) : uid();
    if (this.byId.has(msgId)) return err('이미 보낸 메시지예요.', 409);
    const msg = { id: msgId, role: 'user', content: String(m.content || '').slice(0, 400_000), created: Date.now() };
    if (Array.isArray(m.images)) {
      const images = m.images.filter((s) => typeof s === 'string' && s.startsWith('data:image/')).slice(0, 10);
      if (images.length) msg.images = images;
    }
    if (Array.isArray(m.attachments) && m.attachments.length) {
      msg.attachments = m.attachments.slice(0, 50).map((a) => ({ name: String(a?.name || '').slice(0, 200), kind: String(a?.kind || 'file').slice(0, 20) }));
    }
    const extra = typeof m.note === 'string' ? m.note.slice(0, 2000) : '';
    const note = cleanSettings(body.settings).agent ? workspaceNote(this.filesObj()) : '';
    if (extra || note) msg.ctx = [extra, note].filter(Boolean).join('\n\n');
    await this.addMsg(msg);
    return this.startRun(body.settings, request);
  }

  async onRun(id, body, request) {
    if (this.run) return err('아직 답하는 중이에요.', 409);
    if (!this.meta || !this.msgs.length) return err('보낼 메시지가 없어요.');
    return this.startRun(body.settings, request);
  }

  async startRun(settings, request) {
    const s = cleanSettings(settings);
    const now = Date.now();
    this.run = {
      id: uid(),
      phase: 'model',
      wait: 'model',
      settings: s,
      steps: 0,
      attempts: 0,
      started: now,
      stepStarted: now,
      pending: [],
      github: s.agent ? await buildConfigured(this.env) : false,
      selfHost: request.headers.get('x-self-host') || '',
    };
    this.meta.model = s.model;
    this.meta.updated = now;
    await this.saveMeta();
    await this.saveRun();
    await this.ctx.storage.setAlarm(now);
    await this.syncIndex();
    return json({ ok: true, run: this.publicRun() });
  }

  /** 예전 저장소의 대화를 그대로 들여옵니다 (이미 있으면 건너뜀). */
  async onImport(id, conv) {
    if (this.meta) return json({ ok: true, skipped: true });
    await this.ensureMeta(id);
    const m = this.meta;
    m.title = String(conv.title || '새 대화').slice(0, 120);
    m.created = Number(conv.created) || m.created;
    m.pinned = !!conv.pinned;
    m.model = String(conv.model || '');
    if (conv.usage && typeof conv.usage === 'object') m.usage = { prompt: 0, completion: 0, usd: 0, ...conv.usage };
    for (const raw of Array.isArray(conv.messages) ? conv.messages : []) {
      if (!raw || !['user', 'assistant', 'tool'].includes(raw.role)) continue;
      const { id: mid, streaming, at, ...rest } = raw;
      const msg = { id: MSG_ID_RE.test(String(mid || '')) && !this.byId.has(mid) ? String(mid) : uid(), ...rest };
      if (at && !msg.created) msg.created = at;
      if (msg.role === 'tool' && msg.status === 'running') msg.status = 'error';
      m.seq = (m.seq || 0) + 1;
      const rec = { key: 'm:' + pad(m.seq), str: JSON.stringify(msg), obj: msg };
      this.msgs.push(rec);
      this.byId.set(msg.id, rec);
      await this.putStr(rec.key, rec.str);
    }
    const files = {};
    for (const [p, e] of Object.entries(conv.files || {})) {
      if (e && typeof e.content === 'string') files[p] = e;
    }
    if (Object.keys(files).length) await this.applyIncomingFiles({ changed: files });
    m.updated = Number(conv.updated) || Date.now();
    await this.saveMeta(false);
    await this.syncIndex();
    return json({ ok: true, messages: this.msgs.length });
  }

  async onStop() {
    if (!this.run) return json({ ok: true });
    this.run.stop = true;
    await this.saveRun();
    if (this.alarmBusy) {
      this.abort?.abort();
      this.execWait?.finish({ stopped: true });
    } else {
      await this.finish('stopped');
    }
    return json({ ok: true });
  }

  async onTruncate(body) {
    if (this.run) return err('답하는 중에는 고칠 수 없어요.', 409);
    const fromId = String(body.fromId || '');
    const rec = this.byId.get(fromId);
    if (!rec) return json({ ok: true });
    const gone = this.msgs.splice(this.msgs.indexOf(rec));
    for (const r of gone) {
      const id = idOf(r.str);
      if (id) this.byId.delete(id);
    }
    await this.delKeys(gone.map((r) => r.key));
    this.meta.updated = Date.now();
    await this.saveMeta(false);
    this.send('del', '"from":' + JSON.stringify(fromId));
    return json({ ok: true });
  }

  async onFiles(id, body) {
    const created = await this.ensureMeta(id);
    await this.applyIncomingFiles(body);
    await this.saveMeta(false);
    if (created) await this.syncIndex();
    return json({ ok: true });
  }

  async onMeta(id, body) {
    await this.ensureMeta(id);
    if (typeof body.title === 'string') this.meta.title = body.title.trim().slice(0, 80) || '새 대화';
    if (typeof body.pinned === 'boolean') this.meta.pinned = body.pinned;
    if (typeof body.model === 'string' && !this.run) this.meta.model = findModel(body.model).id;
    await this.saveMeta();
    await this.syncIndex();
    return json({ ok: true, meta: this.publicMeta() });
  }

  onExecResult(body) {
    const w = this.execWait;
    if (!w || w.id !== body.id) return err('기다리는 실행이 없어요.', 409);
    w.finish({ result: body });
    return json({ ok: true });
  }

  async destroy() {
    const id = this.meta?.id;
    if (this.run) {
      this.run.stop = true;
      this.abort?.abort();
      this.execWait?.finish({ stopped: true });
    }
    this.run = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(1000, 'deleted');
      } catch {}
    }
    this.meta = null;
    this.msgs = [];
    this.byId = new Map();
    this.files = new Map();
    this.chunks = new Map();
    if (id) await this.indexStub().remove(id).catch(() => {});
    return json({ ok: true });
  }

  // ── 일 반복 ───────────────────────────────────────────

  async alarm() {
    await this.load();
    const run = this.run;
    if (!run || this.alarmBusy) return;
    this.alarmBusy = true;
    this.abort = new AbortController();
    try {
      if (run.stop) return await this.finish('stopped');
      run.attempts = (run.attempts || 0) + 1;
      await this.saveRun(false);
      let next = 0;
      if (run.phase === 'model') next = await this.stepModel(run);
      else if (run.phase === 'tools') next = await this.stepTools(run);
      else if (run.phase === 'build') next = await this.stepBuild(run);
      if (this.run !== run) return;
      if (run.stop) return await this.finish('stopped');
      run.attempts = 0;
      await this.saveRun();
      await this.ctx.storage.setAlarm(Date.now() + (next || 0));
    } catch (e) {
      console.error('작업실 단계 오류', e?.stack || e);
      if (this.run !== run || !this.meta) return;
      if (run.stop) return await this.finish('stopped');
      if (run.attempts >= 3) {
        await this.addMsg({ id: uid(), role: 'assistant', content: '', error: '서버에서 일을 이어 가다 오류가 났어요: ' + String(e?.message || e).slice(0, 300), meta: { model: run.settings.model } });
        return await this.finish('error');
      }
      await this.ctx.storage.setAlarm(Date.now() + 3000 * run.attempts);
    } finally {
      this.alarmBusy = false;
      this.abort = null;
    }
  }

  async stepModel(run) {
    const s = run.settings;
    const model = await resolveModel(this.env, s.model);
    if (run.steps >= s.maxSteps) {
      await this.addMsg({
        id: uid(),
        role: 'assistant',
        content: `_(한 번에 쓸 수 있는 단계 수 ${s.maxSteps}번을 다 써서 멈췄어요. "계속"이라고 보내면 이어서 해요. 설정에서 단계 수를 늘릴 수 있어요.)_`,
        meta: { notice: true, model: model.id },
      });
      await this.finish('done');
      return 0;
    }
    run.steps++;
    run.stepStarted = Date.now();
    run.wait = 'model';
    await this.saveRun();

    // 도구를 못 쓰는 모델이면 글로만 답하게 합니다.
    const canTools = model.tools !== false;
    const opts = { agent: s.agent && canTools, webTools: s.webTools && canTools, githubConfigured: run.github && canTools };
    const sys = systemPrompt({ ...opts, customInstructions: s.customInstructions, date: new Date() });
    const tools = toolsFor(opts);
    const messages = buildApiMessages({ messages: this.msgs.map((r) => this.msgObj(r)) }, model, sys);

    let res;
    try {
      res = await callModel(
        this.env,
        { model: model.id, messages, tools: tools.length ? tools : undefined, reasoning: s.reasoning, max_tokens: model.maxOut, fallback: s.fallback },
        this.abort.signal,
      );
    } catch (e) {
      if (run.stop || this.run !== run) return 0;
      // 연결한 곳이 붐비면 포기하지 않고 조금씩 더 기다렸다 다시 해요 (창을 닫아도 서버가 계속).
      if (e?.data?.code === 'busy' && (run.busy || 0) < BUSY_WAITS.length) {
        const wait = BUSY_WAITS[run.busy || 0];
        run.busy = (run.busy || 0) + 1;
        run.busyUntil = Date.now() + wait;
        run.busyWho = PROVIDER_NAME[e.data.busyProvider] || e.data.busyProvider || '';
        run.steps--; // 다시 하는 건 단계 수에 넣지 않아요.
        run.wait = 'busy';
        await this.saveRun();
        return wait;
      }
      await this.addMsg({
        id: uid(),
        role: 'assistant',
        content: '',
        error: String(e?.message || e),
        errorData: e?.data || null,
        meta: { model: model.id, started: run.stepStarted, ms: Date.now() - run.stepStarted },
      });
      await this.finish('error');
      return 0;
    }
    if (run.stop || this.run !== run) return 0;
    run.busy = 0;
    run.busyUntil = 0;

    const msg = {
      id: uid(),
      role: 'assistant',
      content: res.content,
      reasoning: res.reasoning,
      meta: {
        model: model.id,
        provider: res.provider,
        providerModel: res.providerModel,
        finish: res.finish,
        usage: res.usage,
        started: run.stepStarted,
        ms: Date.now() - run.stepStarted,
      },
    };
    if (res.noTools || !canTools) msg.meta.noTools = true;
    if (res.fallback) msg.meta.fallback = res.fallback;
    if (res.task) msg.meta.task = res.task;
    if (!msg.reasoning) delete msg.reasoning;
    if (res.tool_calls.length) msg.tool_calls = res.tool_calls;
    if (res.usage) {
      const u = this.meta.usage || (this.meta.usage = { prompt: 0, completion: 0, usd: 0 });
      u.prompt += res.usage.prompt_tokens || 0;
      u.completion += res.usage.completion_tokens || 0;
      const cost = estimateCost(priceModel(model, res.provider, res.providerModel), res.usage, res.provider);
      if (cost) u.usd += cost.usd;
    }
    if (!msg.tool_calls) {
      if (res.finish === 'length') msg.meta.truncated = true;
      if (!msg.content) msg.meta.empty = true;
    }
    await this.addMsg(msg);
    if (msg.tool_calls) {
      run.phase = 'tools';
      run.wait = 'tool';
      run.pending = msg.tool_calls.map((tc) => tc.id);
      run.lastFinish = res.finish;
      return 0;
    }
    await this.finish('done');
    return 0;
  }

  async stepTools(run) {
    let am = null;
    for (const m of this.tailMsgs()) if (m.role === 'assistant' && m.tool_calls?.length) am = m;
    while (run.pending.length) {
      if (run.stop || this.run !== run) return 0;
      const tcId = run.pending[0];
      const tc = am?.tool_calls?.find((t) => t.id === tcId);
      if (!tc) {
        run.pending.shift();
        continue;
      }
      let tm = this.tailMsgs().find((m) => m.role === 'tool' && m.tool_call_id === tc.id);
      if (tm && tm.status !== 'running') {
        run.pending.shift(); // 다시 시도할 때 이미 끝난 도구는 건너뜁니다
        continue;
      }
      if (!tm) {
        tm = { id: uid(), role: 'tool', tool_call_id: tc.id, name: tc.function.name, content: '', status: 'running', summary: '' };
        await this.addMsg(tm);
      }
      run.wait = DEVICE_TOOLS.has(tc.function.name) ? 'device' : tc.function.name === 'build_project' ? 'build' : 'tool';
      await this.saveRun();
      const out = await this.execTool(run, tc, tm);
      if (out.defer) return out.defer;
      if (this.run !== run) return 0;
      tm.status = out.ok ? 'ok' : 'error';
      tm.content = out.content;
      tm.summary = out.summary || '';
      if (out.files?.length) tm.files = out.files;
      delete tm.statusText;
      await this.updateMsg(tm);
      run.pending.shift();
      await this.saveRun(false);
    }
    run.phase = 'model';
    run.wait = 'model';
    return 0;
  }

  async execTool(run, tc, tm) {
    const name = tc.function.name;
    let args;
    try {
      args = parseToolArgs(tc.function.arguments);
    } catch (e) {
      return {
        ok: false,
        content:
          'Error: ' +
          e.message +
          (run.lastFinish === 'length'
            ? ' The response hit the output length limit, so the arguments were cut off. Split big files into several smaller files (or write the first part, then add the rest with edit_file).'
            : ''),
        summary: '인자 오류',
      };
    }
    try {
      if (FILE_TOOLS.has(name)) {
        const files = this.filesObj();
        const r = runFileTool(name, args, files);
        const changed = {};
        for (const p of r.changed) changed[p] = files[p];
        await this.applyFiles(changed, r.deleted);
        return r;
      }
      if (name === 'fetch_url') return await this.toolFetch(run, args);
      if (name === 'web_search') return await this.toolSearch(args);
      if (DEVICE_TOOLS.has(name)) return await this.execOnDevice(run, tc, tm, name, args);
      if (name === 'build_project') return await this.toolBuildStart(run, tc, tm, args);
      throw new Error(`모르는 도구예요: ${name}`);
    } catch (e) {
      if (run.stop) return { ok: false, content: '(사용자가 멈춰서 끝까지 실행하지 않았어요)', summary: '멈춤' };
      const m = String(e?.message || e);
      return { ok: false, content: 'Error: ' + m, summary: m.slice(0, 120) };
    }
  }

  async toolFetch(run, args) {
    const res = await fetchUrl(args.url, run.selfHost);
    if (res.binary) return { ok: true, content: `${res.url}: binary content (${res.contentType}, ${humanSize(res.size)}), not shown.`, summary: '이진 파일' };
    let text = res.text || '';
    let title = '';
    if (!args.raw && /html/i.test(res.contentType || '')) {
      const md = await htmlToMarkdown(text, res.url);
      text = md.text;
      title = md.title;
    }
    const PAGE = 25_000;
    const start = clamp(Math.floor(Number(args.offset) || 0), 0, Math.max(0, text.length - 1));
    const part = text.slice(start, start + PAGE);
    const more = start + PAGE < text.length ? `\n\n…(showing characters ${start}-${start + part.length} of ${text.length}. Call fetch_url again with offset=${start + part.length} to read more)` : '';
    return {
      ok: res.status < 400,
      content: `URL: ${res.url}\nStatus: ${res.status}\n${title ? `Title: ${title}\n` : ''}${res.truncated ? '(3MB 넘어서 앞부분만)\n' : ''}\n${part}${more}`,
      summary: `${res.status} · ${title || res.url}`.slice(0, 80),
    };
  }

  async toolSearch(args) {
    const res = await searchWeb(args.query);
    if (!res.results?.length) return { ok: false, content: res.note || '검색 결과가 없어요.', summary: '결과 없음' };
    return { ok: true, content: res.results.map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.snippet}`).join('\n'), summary: `결과 ${res.results.length}개` };
  }

  /** 파이썬·자바스크립트 실행, 페이지 점검은 열린 화면(기기)에 맡깁니다. */
  async execOnDevice(run, tc, tm, name, args) {
    const ws = this.pickDevice();
    if (!ws) {
      return {
        ok: false,
        content: `Error: device offline — ${name} runs in the user's browser, but no browser has this chat open right now. ${OFFLINE_HINT(run)}`,
        summary: '기기가 꺼져 있어 건너뜀',
      };
    }
    const limit =
      name === 'run_python' ? clamp(Number(args.timeout_sec) || 120, 5, 600) : name === 'run_javascript' ? clamp(Number(args.timeout_sec) || 30, 1, 300) : 40;
    tm.statusText = '기기에서 실행 중…';
    await this.updateMsg(tm);
    const execId = uid();
    const result = await new Promise((resolve) => {
      let ackTimer = null;
      let allTimer = null;
      const finish = (v) => {
        clearTimeout(ackTimer);
        clearTimeout(allTimer);
        if (this.execWait?.id === execId) this.execWait = null;
        resolve(v);
      };
      ackTimer = setTimeout(() => finish({ noAck: true }), 20_000);
      this.execWait = {
        id: execId,
        finish,
        ack: () => {
          clearTimeout(ackTimer);
          clearTimeout(allTimer);
          allTimer = setTimeout(() => finish({ timeout: true }), (limit + 90) * 1000);
        },
      };
      try {
        ws.send(JSON.stringify({ t: 'exec', id: execId, mid: tm.id, tcid: tc.id, name, args }));
      } catch {
        finish({ noAck: true });
      }
    });
    if (result.stopped) return { ok: false, content: '(사용자가 멈춰서 끝까지 실행하지 않았어요)', summary: '멈춤' };
    if (result.noAck) {
      return { ok: false, content: `Error: device offline — the user's browser did not respond. ${OFFLINE_HINT(run)}`, summary: '기기가 응답하지 않아 건너뜀' };
    }
    if (result.timeout) return { ok: false, content: `Error: no result from the user's device within ${limit + 90} seconds.`, summary: '시간 초과' };
    const r = result.result || {};
    const changed = {};
    for (const [p, e] of Object.entries(r.changed || {})) {
      try {
        if (typeof e?.content === 'string') changed[normalizePath(p)] = e;
      } catch {}
    }
    const deleted = [];
    for (const p of Array.isArray(r.deleted) ? r.deleted : []) {
      try {
        deleted.push(normalizePath(p));
      } catch {}
    }
    await this.applyFiles(changed, deleted);
    return { ok: !!r.ok, content: String(r.content || '(결과 없음)').slice(0, 60_000), summary: String(r.summary || '').slice(0, 200), files: Object.keys(changed) };
  }

  async toolBuildStart(run, tc, tm, args) {
    const files = [...this.files]
      .filter(([p]) => !p.startsWith('build-output/'))
      .map(([path, r]) => {
        const f = this.fileObj(r);
        return { path, content: f.content, binary: !!f.binary };
      });
    tm.statusText = '깃허브에 올리는 중…';
    await this.updateMsg(tm);
    const start = await startBuild(this.env, files, {
      command: args.command,
      java: args.java_version,
      gradle: args.gradle_version,
      node: args.node_version,
      python: args.python_version,
      artifacts: args.artifacts,
      workdir: args.workdir,
    });
    run.phase = 'build';
    run.wait = 'build';
    run.build = { id: start.id, tcId: tc.id, tmId: tm.id, t0: Date.now(), repo: start.repo };
    tm.statusText = '빌드 대기 중…';
    tm.output = `빌드 시작: ${start.repo} (${start.branch})\n`;
    await this.updateMsg(tm);
    return { defer: BUILD_POLL_MS };
  }

  async stepBuild(run) {
    const b = run.build;
    const tm = this.findMsg(b?.tmId);
    const done = async (out) => {
      if (tm) {
        tm.status = out.ok ? 'ok' : 'error';
        tm.content = out.content;
        tm.summary = out.summary;
        if (out.files?.length) tm.files = out.files;
        delete tm.statusText;
        await this.updateMsg(tm);
      }
      run.pending.shift();
      run.phase = 'tools';
      run.wait = 'tool';
      run.build = null;
      return 0;
    };
    if (!b) return done({ ok: false, content: 'Error: 빌드 정보가 없어요.', summary: '빌드 오류' });

    const info = await pollBuild(this.env, b.id);
    const sec = Math.round((Date.now() - b.t0) / 1000);
    if (info.status !== 'completed') {
      if (Date.now() - b.t0 > BUILD_LIMIT_MS) return done({ ok: false, content: 'Error: 빌드가 35분 넘게 끝나지 않았어요.', summary: '빌드 시간 초과' });
      if (tm) {
        tm.statusText = `빌드 ${info.status === 'in_progress' ? '진행 중' : '대기 중'} · ${sec}초`;
        await this.updateMsg(tm);
      }
      return BUILD_POLL_MS;
    }

    const saved = [];
    if (info.conclusion === 'success') {
      for (const a of info.artifacts || []) {
        if (tm) {
          tm.statusText = '결과물 받는 중…';
          await this.updateMsg(tm);
        }
        const entries = await unzip(await fetchArtifact(this.env, a.id));
        const changed = {};
        for (const e of entries) {
          const p = 'build-output/' + e.name.split('/').pop();
          changed[p] = entryFromBytes(p, e.bytes);
          saved.push(p);
        }
        await this.applyFiles(changed, []);
      }
    }
    const ok = info.conclusion === 'success';
    const lines = [
      `Build ${ok ? 'SUCCEEDED' : 'FAILED'} (${info.conclusion})${info.failed_step ? ` at step "${info.failed_step}"` : ''} in ${sec}s.`,
      `Run: ${info.url}`,
      saved.length ? `Outputs saved to workspace:\n${saved.join('\n')}` : ok ? 'No output files matched the artifacts pattern.' : '',
      `Log (important lines + tail):\n${info.log || '(없음)'}`,
    ];
    return done({
      ok,
      content: lines.filter(Boolean).join('\n\n'),
      summary: ok ? `빌드 성공${saved.length ? ` · ${saved.map((p) => p.split('/').pop()).join(', ')}` : ''}` : `빌드 실패${info.failed_step ? ` (${info.failed_step})` : ''}`,
      files: saved,
    });
  }

  /** 실행을 끝냅니다. reason: done | error | stopped */
  async finish(reason) {
    const run = this.run;
    if (!run || !this.meta) return;
    this.run = null;
    this.execWait?.finish({ stopped: true });
    await this.ctx.storage.delete('run');
    await this.ctx.storage.deleteAlarm();
    for (const m of this.tailMsgs()) {
      if (m.role === 'tool' && m.status === 'running') {
        m.status = 'error';
        m.content = reason === 'stopped' ? '(사용자가 멈춰서 끝까지 실행하지 않았어요)' : '(실행되지 않았어요)';
        m.summary = reason === 'stopped' ? '멈춤' : '실행 안 됨';
        delete m.statusText;
        await this.updateMsg(m);
      }
    }
    if (reason === 'stopped') await this.addMsg({ id: uid(), role: 'assistant', content: '', meta: { stopped: true, notice: true, model: run.settings.model } });
    this.meta.updated = Date.now();
    this.send('run', '"run":null');
    if (run.settings.autoTitle && (!this.meta.title || this.meta.title === '새 대화')) {
      const first = this.msgs.length ? this.msgObj(this.msgs[0]) : null;
      if (first?.role === 'user') this.meta.title = await makeTitle(this.env, first.content || '');
    }
    await this.saveMeta();
    await this.syncIndex();
  }
}

// ── 대화 목록 (하나뿐인 내구 객체) ─────────────────────

export class IndexRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS convs (id TEXT PRIMARY KEY, title TEXT NOT NULL, created INTEGER, updated INTEGER, pinned INTEGER, running INTEGER)',
    );
  }

  upsert(it) {
    this.ctx.storage.sql.exec(
      `INSERT INTO convs (id, title, created, updated, pinned, running) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, updated = excluded.updated, pinned = excluded.pinned, running = excluded.running`,
      String(it.id),
      String(it.title || '새 대화').slice(0, 120),
      Number(it.created) || Date.now(),
      Number(it.updated) || Date.now(),
      it.pinned ? 1 : 0,
      it.running ? 1 : 0,
    );
    return true;
  }

  remove(id) {
    this.ctx.storage.sql.exec('DELETE FROM convs WHERE id = ?', String(id));
    return true;
  }

  list() {
    return this.ctx.storage.sql
      .exec('SELECT id, title, created, updated, pinned, running FROM convs ORDER BY pinned DESC, updated DESC')
      .toArray()
      .map((r) => ({ ...r, pinned: !!r.pinned, running: !!r.running }));
  }
}
