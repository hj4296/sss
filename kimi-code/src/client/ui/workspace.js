// 오른쪽 작업 공간 패널: 파일 나무, 편집기, 미리보기
import { CodeEditor } from '../editor.js';
import { PreviewFrame } from '../sandbox.js';
import { deleteFile, moveFile, on, scheduleSave, state, touchFile, writeFile } from '../store.js';
import {
  downloadBlob,
  downloadFile,
  fileEntryFromBytes,
  fileSize,
  humanSize,
  IMAGE_EXT,
  makeZip,
  mimeOf,
  normalizePath,
  readZip,
} from '../workspace.js';
import { confirmDialog, h, icon, promptDialog, toast } from './dom.js';

export class WorkspacePanel {
  constructor(root, { onToggle } = {}) {
    this.root = root;
    this.onToggle = onToggle;
    this.tab = 'files';
    this.selected = null;
    this.collapsed = new Set(JSON.parse(localStorage.getItem('kc_collapsed') || '[]'));
    this.live = null; // { path, content } 인공지능이 쓰는 중인 파일
    this.build();
    on('files', (conv) => conv === state.conv && this.refreshTree());
    on('conv', () => {
      this.selected = null;
      this.live = null;
      this.refreshTree();
      this.showEmptyEditor();
    });
    on('file-written', ({ conv, path }) => {
      if (conv !== state.conv) return;
      if (this.live?.path === path) this.live = null;
      if (this.selected === path || (!this.selected && this.isOpen())) this.openFile(path, { quiet: true });
    });
  }

  build() {
    const tabBtn = (id, label, ic) =>
      h('button.ws-tab', { type: 'button', 'data-tab': id, onclick: () => this.setTab(id) }, icon(ic, 15), label);
    this.fileInput = h('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => this.uploadFiles([...e.target.files]) });
    this.count = h('span.ws-count');
    this.head = h(
      'div.ws-head',
      h('div.ws-tabs', tabBtn('files', '파일', 'folder'), tabBtn('preview', '미리보기', 'eye')),
      this.count,
      h(
        'div.ws-actions',
        h('button.icon-btn', { type: 'button', title: '새 파일', onclick: () => this.newFile() }, icon('plus', 17)),
        h('button.icon-btn', { type: 'button', title: '파일·압축 올리기', onclick: () => this.fileInput.click() }, icon('upload', 17)),
        h('button.icon-btn', { type: 'button', title: '전부 압축(ZIP)으로 내려받기', onclick: () => this.downloadZip() }, icon('zip', 17)),
        h('button.icon-btn', { type: 'button', title: '패널 닫기', onclick: () => this.toggle(false) }, icon('x', 17)),
      ),
      this.fileInput,
    );

    // 파일 탭
    this.tree = h('div.tree', { role: 'tree' });
    this.editorHead = h('div.editor-head');
    this.editorBox = h('div.editor-box');
    this.viewer = h('div.viewer');
    this.editorPane = h('div.editor-pane', this.editorHead, this.editorBox, this.viewer);
    this.filesView = h('div.ws-files', this.tree, this.editorPane);
    this.editor = new CodeEditor(this.editorBox, { onChange: (text) => this.onEdit(text) });

    // 미리보기 탭
    this.entrySelect = h('select.select.sm', { onchange: () => this.renderPreview() });
    this.consoleList = h('div.pv-console-list');
    this.consoleCount = h('span.pv-count');
    this.frameBox = h('div.pv-frame');
    this.previewView = h(
      'div.ws-preview',
      h(
        'div.pv-bar',
        this.entrySelect,
        h('button.icon-btn', { type: 'button', title: '새로고침', onclick: () => this.renderPreview() }, icon('refresh', 16)),
        h('button.icon-btn', { type: 'button', title: '크게 보기', onclick: () => this.root.classList.toggle('maxed') }, icon('maximize', 16)),
      ),
      this.frameBox,
      h('details.pv-console', h('summary', icon('terminal', 14), '콘솔 ', this.consoleCount), this.consoleList),
    );
    this.preview = new PreviewFrame(this.frameBox);
    this.preview.listeners.add((item) => this.addLog(item));
    this.preview.onNavigate = (path) => {
      this.entrySelect.value = path;
      this.renderPreview();
    };

    this.body = h('div.ws-body', this.filesView, this.previewView);
    this.resizer = h('div.ws-resizer', { title: '끌어서 너비 조절' });
    this.root.append(this.resizer, this.head, this.body);
    this.setupResize();
    this.setupDrop();
    this.setTab('files');
    this.showEmptyEditor();
    const w = Number(localStorage.getItem('kc_ws_width'));
    if (w > 280) this.root.style.setProperty('--ws-width', w + 'px');
  }

  isOpen() {
    return document.body.classList.contains('ws-open');
  }

  toggle(open = !this.isOpen()) {
    document.body.classList.toggle('ws-open', open);
    if (!open) this.root.classList.remove('maxed');
    this.onToggle?.(open);
    if (open) this.refreshTree();
  }

  setTab(id) {
    this.tab = id;
    for (const b of this.head.querySelectorAll('.ws-tab')) b.classList.toggle('active', b.dataset.tab === id);
    this.filesView.hidden = id !== 'files';
    this.previewView.hidden = id !== 'preview';
    if (id === 'preview') this.refreshEntries(true);
  }

  // ── 파일 나무 ──
  refreshTree() {
    const conv = state.conv;
    const files = conv?.files || {};
    const paths = Object.keys(files).sort((a, b) => a.localeCompare(b));
    this.count.textContent = paths.length ? `${paths.length}개` : '';
    document.dispatchEvent(new CustomEvent('kc-filecount', { detail: paths.length }));
    // 나무 모양 만들기
    const rootNode = { dirs: new Map(), files: [] };
    for (const p of paths) {
      const parts = p.split('/');
      let node = rootNode;
      for (let i = 0; i < parts.length - 1; i++) {
        const key = parts.slice(0, i + 1).join('/');
        if (!node.dirs.has(parts[i])) node.dirs.set(parts[i], { key, dirs: new Map(), files: [] });
        node = node.dirs.get(parts[i]);
      }
      node.files.push(p);
    }
    const draw = (node, depth) => {
      const out = [];
      for (const [name, d] of [...node.dirs.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        const closed = this.collapsed.has(d.key);
        out.push(
          h(
            'div.tree-row.dir',
            { style: { paddingLeft: 8 + depth * 14 + 'px' }, onclick: () => this.toggleDir(d.key), oncontextmenu: (e) => this.rowMenu(e, d.key, true) },
            icon(closed ? 'chevronRight' : 'chevronDown', 13),
            icon(closed ? 'folder' : 'folderOpen', 15),
            h('span.tree-name', name),
            h('span.tree-actions', h('button.icon-btn.xs', { type: 'button', title: '폴더 지우기', onclick: (e) => { e.stopPropagation(); this.removePath(d.key, true); } }, icon('trash', 13))),
          ),
        );
        if (!closed) out.push(...draw(d, depth + 1));
      }
      for (const p of node.files) {
        const f = files[p];
        out.push(
          h(
            'div.tree-row.file' + (p === this.selected ? '.active' : '') + (this.live?.path === p ? '.writing' : ''),
            { style: { paddingLeft: 22 + depth * 14 + 'px' }, title: `${p} (${humanSize(fileSize(f))})`, onclick: () => this.openFile(p), oncontextmenu: (e) => this.rowMenu(e, p, false) },
            icon('file', 14),
            h('span.tree-name', p.split('/').pop()),
            h(
              'span.tree-actions',
              h('button.icon-btn.xs', { type: 'button', title: '내려받기', onclick: (e) => { e.stopPropagation(); downloadFile(p, f); } }, icon('download', 13)),
              h('button.icon-btn.xs', { type: 'button', title: '이름 바꾸기', onclick: (e) => { e.stopPropagation(); this.rename(p); } }, icon('edit', 13)),
              h('button.icon-btn.xs', { type: 'button', title: '지우기', onclick: (e) => { e.stopPropagation(); this.removePath(p, false); } }, icon('trash', 13)),
            ),
          ),
        );
      }
      return out;
    };
    this.tree.textContent = '';
    if (!paths.length && !this.live) {
      this.tree.appendChild(
        h(
          'div.tree-empty',
          h('p', '아직 파일이 없어요.'),
          h('p.muted', '인공지능에게 만들어 달라고 하거나, 파일·압축 파일을 끌어다 놓으세요.'),
        ),
      );
    } else {
      this.tree.append(...draw(rootNode, 0));
      if (this.live && !files[this.live.path]) {
        this.tree.appendChild(h('div.tree-row.file.writing', { style: { paddingLeft: '22px' } }, icon('file', 14), h('span.tree-name', this.live.path + ' (작성 중)')));
      }
    }
    if (this.tab === 'preview') this.refreshEntries();
  }

  toggleDir(key) {
    if (this.collapsed.has(key)) this.collapsed.delete(key);
    else this.collapsed.add(key);
    localStorage.setItem('kc_collapsed', JSON.stringify([...this.collapsed]));
    this.refreshTree();
  }

  rowMenu(e, path, isDir) {
    e.preventDefault();
    if (isDir) this.removePath(path, true);
    else this.rename(path);
  }

  // ── 편집기 ──
  showEmptyEditor() {
    this.editorHead.textContent = '';
    this.editorBox.hidden = true;
    this.viewer.hidden = false;
    this.viewer.replaceChildren(h('div.viewer-empty', icon('file', 28), h('p', '왼쪽에서 파일을 고르세요.')));
  }

  openFile(path, { quiet = false } = {}) {
    const conv = state.conv;
    const f = conv?.files[path];
    if (!f) return;
    if (!quiet || this.selected !== path) {
      this.selected = path;
      this.setTab('files');
    }
    this.selected = path;
    const isHtml = /\.html?$/i.test(path);
    this.editorHead.replaceChildren(
      h('span.editor-path', path),
      h('span.editor-size', humanSize(fileSize(f))),
      (this.saveState = h('span.editor-state')),
      h(
        'span.editor-actions',
        isHtml ? h('button.btn.sm', { type: 'button', onclick: () => this.showPreview(path) }, icon('eye', 14), '미리보기') : null,
        h('button.btn.sm', { type: 'button', onclick: () => downloadFile(path, f) }, icon('download', 14), '내려받기'),
      ),
    );
    if (!f.binary) {
      this.viewer.hidden = true;
      this.editorBox.hidden = false;
      if (this.editor.path !== path) this.editor.open(path, f.content);
      else this.editor.setDoc(f.content);
      this.editor.setReadOnly(false);
    } else {
      this.editorBox.hidden = true;
      this.viewer.hidden = false;
      if (IMAGE_EXT.test(path) || /\.svg$/i.test(path)) {
        const url = `data:${mimeOf(path)};base64,${f.content}`;
        this.viewer.replaceChildren(h('div.image-view', h('img', { src: url, alt: path })));
      } else {
        this.viewer.replaceChildren(
          h('div.viewer-empty', icon('file', 28), h('p', `이진 파일 · ${humanSize(fileSize(f))}`), h('button.btn', { type: 'button', onclick: () => downloadFile(path, f) }, icon('download', 15), '내려받기')),
        );
      }
    }
    this.refreshTree();
  }

  onEdit(text) {
    const conv = state.conv;
    const path = this.selected;
    if (!conv || !path || !conv.files[path] || conv.files[path].binary) return;
    conv.files[path].content = text;
    conv.files[path].updated = Date.now();
    touchFile(conv, path);
    if (this.saveState) this.saveState.textContent = '고침';
    clearTimeout(this.editTimer);
    this.editTimer = setTimeout(() => {
      scheduleSave(conv, 3000);
      if (this.saveState) this.saveState.textContent = '저장됨';
    }, 800);
  }

  /** 인공지능이 쓰고 있는 파일을 실시간으로 보여 줍니다. */
  showLive(path, content) {
    if (!path || !this.isOpen()) return;
    let p;
    try {
      p = normalizePath(path);
    } catch {
      return;
    }
    const first = this.live?.path !== p;
    this.live = { path: p, content };
    if (first) {
      this.selected = p;
      this.setTab('files');
      this.refreshTree();
      this.editorHead.replaceChildren(h('span.editor-path', p), h('span.editor-state.writing', '작성 중…'));
      this.viewer.hidden = true;
      this.editorBox.hidden = false;
      this.editor.open(p, content);
      this.editor.setReadOnly(true);
    } else if (!this.liveRaf) {
      this.liveRaf = requestAnimationFrame(() => {
        this.liveRaf = null;
        if (this.live) this.editor.setDoc(this.live.content, { scrollEnd: true });
      });
    }
  }

  // ── 파일 다루기 ──
  async newFile() {
    const conv = state.conv;
    const name = await promptDialog('새 파일', { placeholder: '예: src/main.py', label: '경로와 이름' });
    if (!name) return;
    try {
      const r = writeFile(conv, name, '');
      scheduleSave(conv);
      this.toggle(true);
      this.openFile(r.path);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async rename(path) {
    const conv = state.conv;
    const to = await promptDialog('이름 바꾸기', { value: path });
    if (!to || to === path) return;
    try {
      moveFile(conv, path, to);
      if (this.selected === path) this.selected = normalizePath(to);
      scheduleSave(conv);
      if (this.selected) this.openFile(this.selected, { quiet: true });
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async removePath(path, isDir) {
    const conv = state.conv;
    const ok = await confirmDialog(isDir ? '폴더 지우기' : '파일 지우기', `${path}${isDir ? ' 폴더 안의 파일을 모두' : ' 파일을'} 지울까요?`, { danger: true, okLabel: '지우기' });
    if (!ok) return;
    deleteFile(conv, path);
    if (this.selected && (this.selected === path || this.selected.startsWith(path + '/'))) {
      this.selected = null;
      this.showEmptyEditor();
    }
    scheduleSave(conv);
  }

  downloadZip() {
    const conv = state.conv;
    const n = Object.keys(conv?.files || {}).length;
    if (!n) return toast('내려받을 파일이 없어요.', 'warn');
    const name = (conv.title || 'project').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-').slice(0, 40) || 'project';
    downloadBlob(new Blob([makeZip(conv.files)], { type: 'application/zip' }), name + '.zip');
  }

  /** 파일 올리기: 압축이면 풀어서, 아니면 그대로 넣습니다. 넣은 경로 목록을 돌려줍니다. */
  async uploadFiles(files, { quiet = false } = {}) {
    const conv = state.conv;
    const added = [];
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const rel = file.webkitRelativePath || file.name;
      if (/\.zip$/i.test(file.name)) {
        try {
          const entries = readZip(bytes);
          const prefix = Object.keys(conv.files).length ? file.name.replace(/\.zip$/i, '') + '/' : '';
          for (const [p, entry] of Object.entries(entries)) {
            const r = writeFile(conv, prefix + p, entry.content, !!entry.binary);
            added.push(r.path);
          }
        } catch (e) {
          toast(`${file.name} 압축을 풀지 못했어요: ${e.message}`, 'error');
        }
      } else {
        const entry = fileEntryFromBytes(rel, bytes);
        const r = writeFile(conv, rel, entry.content, !!entry.binary);
        added.push(r.path);
      }
    }
    this.fileInput.value = '';
    if (added.length) {
      scheduleSave(conv);
      if (!quiet) {
        toast(`파일 ${added.length}개를 작업 공간에 넣었어요.`, 'ok');
        this.toggle(true);
        this.openFile(added[0]);
      }
    }
    return added;
  }

  setupDrop() {
    this.root.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.root.classList.add('drop');
    });
    this.root.addEventListener('dragleave', () => this.root.classList.remove('drop'));
    this.root.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.root.classList.remove('drop');
      const files = [...(e.dataTransfer?.files || [])];
      if (files.length) this.uploadFiles(files);
    });
  }

  setupResize() {
    let startX = 0;
    let startW = 0;
    const move = (e) => {
      const w = Math.min(Math.max(startW + (startX - e.clientX), 320), window.innerWidth - 360);
      this.root.style.setProperty('--ws-width', w + 'px');
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.body.classList.remove('resizing');
      localStorage.setItem('kc_ws_width', String(parseInt(getComputedStyle(this.root).width)));
    };
    this.resizer.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startW = this.root.getBoundingClientRect().width;
      document.body.classList.add('resizing');
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
  }

  // ── 미리보기 ──
  refreshEntries(render = false) {
    const files = state.conv?.files || {};
    const htmls = Object.keys(files).filter((p) => /\.html?$/i.test(p)).sort((a, b) => (a.endsWith('index.html') ? -1 : 0) - (b.endsWith('index.html') ? -1 : 0) || a.length - b.length);
    const cur = this.entrySelect.value;
    this.entrySelect.replaceChildren(...htmls.map((p) => h('option', { value: p }, p)));
    if (htmls.includes(cur)) this.entrySelect.value = cur;
    if (!htmls.length) {
      this.frameBox.replaceChildren(h('div.viewer-empty', icon('eye', 28), h('p', 'HTML 파일이 생기면 여기서 바로 볼 수 있어요.')));
      this.preview.frame = null;
    } else if (render && !this.preview.frame) {
      this.renderPreview();
    }
  }

  async renderPreview() {
    const entry = this.entrySelect.value;
    if (!entry) return;
    this.consoleList.textContent = '';
    this.consoleCount.textContent = '';
    this.errors = 0;
    this.frameBox.textContent = '';
    return this.preview.render(state.conv.files, entry);
  }

  async showPreview(path) {
    this.toggle(true);
    this.setTab('preview');
    this.refreshEntries();
    this.entrySelect.value = path;
    await this.renderPreview();
  }

  addLog(item) {
    if (item.level === 'error') this.errors = (this.errors || 0) + 1;
    this.consoleCount.textContent = `${this.preview.logs.length}${this.errors ? ` · 오류 ${this.errors}` : ''}`;
    this.consoleList.appendChild(h('div.log.' + item.level, item.text));
    if (item.level === 'error') this.consoleList.closest('details').open = true;
  }

  /** check_html 도구가 부릅니다: 그린 뒤 기다렸다가 콘솔 기록을 돌려줍니다. */
  async check(path, waitMs) {
    const timeout = new Promise((r) => setTimeout(r, 15000));
    await Promise.race([this.showPreview(path), timeout]);
    await new Promise((r) => setTimeout(r, waitMs));
    return [...this.preview.logs];
  }
}
