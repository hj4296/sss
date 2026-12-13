// 실행기(runner.html)와 미리보기(preview.html) 틀을 다루는 부분
import { BASE } from './api.js';

let seq = 0;
const nextId = () => 'r' + Date.now().toString(36) + (++seq);

class Runner {
  constructor() {
    this.frame = null;
    this.ready = null;
    this.pending = new Map(); // id → { resolve, onOutput, onStatus, out }
    this.status = ''; // 파이썬 준비 상태 글
    this.statusListeners = new Set();
    window.addEventListener('message', (e) => this.onMessage(e));
  }

  ensure() {
    if (this.frame && this.frame.isConnected) return this.ready;
    this.frame = document.createElement('iframe');
    this.frame.setAttribute('sandbox', 'allow-scripts');
    this.frame.setAttribute('aria-hidden', 'true');
    this.frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-10px;top:-10px;border:0;opacity:0;pointer-events:none';
    this.frame.src = BASE + 'runner.html';
    this.ready = new Promise((resolve) => (this._resolveReady = resolve));
    document.body.appendChild(this.frame);
    return this.ready;
  }

  setStatus(text) {
    this.status = text;
    for (const fn of this.statusListeners) fn(text);
  }

  onMessage(e) {
    if (!this.frame || e.source !== this.frame.contentWindow) return;
    const m = e.data || {};
    if (m.kind === 'runner' && m.type === 'ready') {
      this._resolveReady?.();
      return;
    }
    if (m.type === 'status' && !m.id) {
      this.setStatus(m.text);
      return;
    }
    const p = this.pending.get(m.id);
    if (!p) return;
    if (m.type === 'out') {
      p.out.push({ stream: m.stream, text: m.text });
      p.onOutput?.(m.stream, m.text);
    } else if (m.type === 'status') {
      p.onStatus?.(m.text);
    } else if (m.type === 'started') {
      p.onStatus?.('실행 중…');
    } else if (m.type === 'done') {
      this.pending.delete(m.id);
      p.resolve({ ...m, output: p.out });
    }
  }

  async run(kind, { code, files, timeout, onOutput, onStatus, signal }) {
    await this.ensure();
    const id = nextId();
    return new Promise((resolve) => {
      this.pending.set(id, { resolve, onOutput, onStatus, out: [] });
      if (signal) {
        if (signal.aborted) {
          this.pending.delete(id);
          resolve({ error: '사용자가 멈췄어요.', output: [] });
          return;
        }
        signal.addEventListener('abort', () => this.frame?.contentWindow?.postMessage({ type: 'cancel', id }, '*'), { once: true });
      }
      this.frame.contentWindow.postMessage({ type: kind, id, code, files, timeout }, '*');
    });
  }

  resetPython() {
    this.frame?.contentWindow?.postMessage({ type: 'reset-python' }, '*');
  }
}

export const runner = new Runner();

/** 미리보기 틀 하나를 맡아 그리는 도우미 */
export class PreviewFrame {
  constructor(container) {
    this.container = container;
    this.frame = null;
    this.logs = [];
    this.listeners = new Set();
    this.onNavigate = null;
    this._handler = (e) => this.onMessage(e);
    window.addEventListener('message', this._handler);
  }

  onMessage(e) {
    if (!this.frame || e.source !== this.frame.contentWindow) return;
    const m = e.data || {};
    if (m.kind !== 'preview') return;
    if (m.type === 'ready' && this._pendingRender) {
      const r = this._pendingRender;
      this._pendingRender = null;
      this.frame.contentWindow.postMessage({ type: 'render', files: r.files, entry: r.entry }, '*');
    } else if (m.type === 'console') {
      const item = { level: m.level, text: m.text, at: Date.now() };
      this.logs.push(item);
      if (this.logs.length > 500) this.logs.shift();
      for (const fn of this.listeners) fn(item);
    } else if (m.type === 'loaded') {
      this._loaded?.();
    } else if (m.type === 'navigate') {
      this.onNavigate?.(m.path);
    }
  }

  /** 파일들로 페이지를 다시 그립니다. 다 불러오면 끝나는 약속을 돌려줍니다. */
  render(files, entry) {
    this.logs = [];
    if (this.frame) this.frame.remove();
    this.frame = document.createElement('iframe');
    this.frame.className = 'preview-frame';
    this.frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock allow-downloads');
    this.frame.setAttribute('allow', 'fullscreen; gamepad; autoplay; clipboard-write');
    this.frame.title = '미리보기';
    this._pendingRender = { files, entry };
    const loaded = new Promise((resolve) => (this._loaded = resolve));
    this.frame.src = BASE + 'preview.html';
    this.container.appendChild(this.frame);
    return loaded;
  }

  destroy() {
    window.removeEventListener('message', this._handler);
    this.frame?.remove();
  }
}
