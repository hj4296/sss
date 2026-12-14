// 앱 전체 화면
import { api } from '../api.js';
import { findModel, MODELS, REASONING_LABEL } from '../models.js';
import { emit, isRunning, loadConvList, on, saveNow, scheduleSave, setPrefs, state, uid, writeFile } from '../store.js';
import {
  deleteConv,
  newConv,
  openConv,
  renameConv,
  runAgain,
  sendMessage,
  setConvModel,
  setPreviewHandler,
  stopRun,
  togglePin,
  truncateFrom,
} from '../sync.js';
import { downloadBlob } from '../workspace.js';
import { ChatView } from './chat.js';
import { confirmDialog, copyText, h, icon, promptDialog, toast } from './dom.js';
import { openSettings } from './settings.js';
import { WorkspacePanel } from './workspace.js';

const EXT_BY_LANG = { javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts', python: 'py', py: 'py', java: 'java', kotlin: 'kt', html: 'html', css: 'css', json: 'json', markdown: 'md', md: 'md', bash: 'sh', sh: 'sh', shell: 'sh', yaml: 'yml', yml: 'yml', xml: 'xml', groovy: 'gradle', gradle: 'gradle', c: 'c', cpp: 'cpp', csharp: 'cs', go: 'go', rust: 'rs', sql: 'sql', toml: 'toml' };

export function startApp(root, { onLogout }) {
  root.textContent = '';
  const app = h('div.app');
  root.appendChild(app);

  // ── 왼쪽 사이드바 ──
  let themeIcon;
  const search = h('input.sb-search', { type: 'search', placeholder: '대화 검색', oninput: () => renderSidebar() });
  const convList = h('nav.conv-list', { 'aria-label': '대화 목록' });
  const sidebar = h(
    'aside.sidebar',
    h(
      'div.sb-top',
      h(
        'div.brand',
        h('span.brand-logo', 'K'),
        h('span.brand-name', '키미 코드'),
        state.account?.role === 'test' ? h('span.test-badge', { title: '주인의 대화·파일과 완전히 따로인 시험용 공간이에요.' }, '시험용') : null,
      ),
      h('button.icon-btn', { type: 'button', title: '사이드바 접기', onclick: () => toggleSidebar() }, icon('sidebar', 18)),
    ),
    h('button.new-chat', { type: 'button', onclick: () => startNew() }, icon('plus', 17), '새 대화', h('kbd', 'Ctrl+Shift+O')),
    h('div.sb-search-box', icon('search', 15), search),
    convList,
    h(
      'div.sb-bottom',
      h('button.sb-btn', { type: 'button', onclick: () => openSettings({ onLogout }) }, icon('settings', 17), '설정'),
      h('button.sb-btn', { type: 'button', onclick: () => setPrefs({ theme: state.prefs.theme === 'light' ? 'dark' : 'light' }) }, (themeIcon = h('span')), '화면 밝기'),
    ),
  );
  const scrim = h('div.scrim', { onclick: () => toggleSidebar(false) });

  // ── 위쪽 막대 ──
  const modelBtn = h('button.model-btn', { type: 'button', onclick: (e) => openModelPicker(e) });
  const titleEl = h('button.conv-title', { type: 'button', title: '이름 바꾸기', onclick: () => renameCurrent() });
  const fileBadge = h('span.badge');
  const wsBtn = h('button.icon-btn.ws-btn', { type: 'button', title: '작업 공간 (파일·미리보기)', onclick: () => ws.toggle() }, icon('panel', 18), fileBadge);
  const topbar = h(
    'header.topbar',
    h('button.icon-btn.sb-open', { type: 'button', title: '대화 목록', onclick: () => toggleSidebar() }, icon('menu', 18)),
    modelBtn,
    titleEl,
    h('div.spacer'),
    wsBtn,
  );

  // ── 대화 ──
  const scroller = h('div.chat-scroll');
  const chat = new ChatView(scroller, {
    onSend: (text) => send(text),
    onEdit: (m) => startEdit(m),
    onRegenerate: (m) => regenerate(m),
    onRetry: () => retry(),
    onUseModel: (id) => {
      setPrefs({ model: id });
      if (state.conv) setConvModel(state.conv, id);
      retry();
    },
    onOpenSettings: () => openSettings({ onLogout }),
    onOpenFile: (path) => {
      ws.toggle(true);
      ws.openFile(path);
    },
    onSaveCode: (code, lang) => saveCode(code, lang),
  });
  let autoOpened = false;

  // ── 입력창 ──
  const attachments = [];
  const attachList = h('div.attach-list');
  const textarea = h('textarea.composer-input', { rows: 1, placeholder: '무엇이든 물어보거나 만들어 달라고 하세요', 'aria-label': '메시지' });
  const fileInput = h('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => addAttachments([...e.target.files]) });
  const agentChip = h('button.chip-btn', { type: 'button', onclick: () => setPrefs({ agent: !state.prefs.agent }) });
  const reasonSel = h('select.select.sm.reason-sel', {
    title: '생각 정도',
    onchange: () => {
      const id = currentModel().id;
      setPrefs({ reasoning: { ...state.prefs.reasoning, [id]: reasonSel.value } });
    },
  });
  const sendBtn = h('button.send-btn', { type: 'button', title: '보내기', onclick: () => (isRunning(state.conv) ? stopRun(state.conv).catch((e) => toast(e.message, 'error')) : send()) });
  const editBar = h('div.edit-bar', { hidden: true });
  const composer = h(
    'div.composer',
    editBar,
    attachList,
    textarea,
    h(
      'div.composer-bar',
      h('button.icon-btn', { type: 'button', title: '파일·그림·압축 첨부', onclick: () => fileInput.click() }, icon('paperclip', 18)),
      agentChip,
      h('label.reason', icon('brain', 15), reasonSel),
      h('div.spacer'),
      sendBtn,
    ),
    fileInput,
  );
  const composerWrap = h('div.composer-wrap', composer, h('div.composer-hint', '인공지능은 실수할 수 있어요. 중요한 코드는 꼭 확인하세요.'));

  const main = h('main.main', topbar, scroller, composerWrap);
  const wsRoot = h('section.workspace', { 'aria-label': '작업 공간' });
  app.append(sidebar, scrim, main, wsRoot);
  const ws = new WorkspacePanel(wsRoot, { onToggle: () => updateTopbar() });
  setPreviewHandler((path, wait) => ws.check(path, wait));

  // ── 함수들 ──
  function currentModel() {
    return findModel(state.conv?.model && state.conv.messages.length ? state.conv.model : state.prefs.model);
  }

  function toggleSidebar(open) {
    const mobile = window.innerWidth < 900;
    if (mobile) document.body.classList.toggle('sb-mobile-open', open ?? !document.body.classList.contains('sb-mobile-open'));
    else document.body.classList.toggle('sb-collapsed', open === undefined ? undefined : !open);
  }

  function startNew() {
    if (state.conv && !state.conv.messages.length && !Object.keys(state.conv.files).length) {
      textarea.focus();
      return;
    }
    newConv();
    location.hash = '';
    toggleSidebar(false);
    textarea.focus();
  }

  async function selectConv(id) {
    try {
      if (state.conv?.id !== id) chat.render({ messages: [], loading: true });
      await openConv(id);
      location.hash = '#/c/' + id;
      if (window.innerWidth < 900) toggleSidebar(false);
    } catch (e) {
      toast('대화를 열지 못했어요: ' + e.message, 'error');
    }
  }

  function renderSidebar() {
    const q = search.value.trim().toLowerCase();
    const items = state.convs.filter((c) => !q || (c.title || '').toLowerCase().includes(q));
    const now = new Date();
    const day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const groups = new Map();
    const put = (name, c) => {
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(c);
    };
    for (const c of items) {
      if (c.pinned) put('고정됨', c);
      else if (c.updated >= day0) put('오늘', c);
      else if (c.updated >= day0 - 86400000) put('어제', c);
      else if (c.updated >= day0 - 7 * 86400000) put('지난 7일', c);
      else if (c.updated >= day0 - 30 * 86400000) put('지난 30일', c);
      else put('예전', c);
    }
    convList.textContent = '';
    if (!items.length) convList.appendChild(h('p.sb-empty', q ? '찾는 대화가 없어요.' : '아직 대화가 없어요.'));
    for (const [name, list] of groups) {
      convList.appendChild(h('div.conv-group', name));
      for (const c of list) {
        const running = !!c.running;
        convList.appendChild(
          h(
            'div.conv-item' + (state.conv?.id === c.id ? '.active' : ''),
            { onclick: () => selectConv(c.id), title: c.title },
            running ? h('span.run-dot', { title: '실행 중' }) : c.pinned ? icon('pin', 13) : null,
            h('span.conv-name', c.title || '새 대화'),
            h('button.icon-btn.xs.conv-more', { type: 'button', title: '더 보기', onclick: (e) => { e.stopPropagation(); convMenu(e.currentTarget, c); } }, icon('more', 15)),
          ),
        );
      }
    }
  }

  function convMenu(anchor, item) {
    closeMenus();
    const doOpen = async () => (state.conv?.id === item.id ? state.conv : await openConv(item.id));
    const menu = h(
      'div.menu',
      h('button', { type: 'button', onclick: async () => { closeMenus(); const conv = await doOpen(); renameCurrent(conv); } }, icon('edit', 15), '이름 바꾸기'),
      h('button', { type: 'button', onclick: async () => { closeMenus(); const conv = await doOpen(); togglePin(conv); } }, icon('pin', 15), item.pinned ? '고정 풀기' : '맨 위에 고정'),
      h('button', { type: 'button', onclick: async () => { closeMenus(); exportConv(await doOpen()); } }, icon('download', 15), '마크다운으로 내려받기'),
      h(
        'button.danger',
        {
          type: 'button',
          onclick: async () => {
            closeMenus();
            if (item.running) return toast('실행 중인 대화는 지울 수 없어요. 먼저 멈춰 주세요.', 'warn');
            if (await confirmDialog('대화 지우기', `"${item.title}" 대화와 작업 공간 파일을 모두 지울까요? 되돌릴 수 없어요.`, { danger: true, okLabel: '지우기' })) {
              try {
                await deleteConv(item.id);
              } catch (e) {
                return toast('지우지 못했어요: ' + e.message, 'error');
              }
              if (!state.conv || state.conv.id === item.id) location.hash = '';
            }
          },
        },
        icon('trash', 15),
        '지우기',
      ),
    );
    placeMenu(menu, anchor);
  }

  function placeMenu(menu, anchor) {
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect();
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    menu.style.left = Math.min(r.left, window.innerWidth - mw - 8) + 'px';
    menu.style.top = (r.bottom + mh + 8 > window.innerHeight ? r.top - mh - 4 : r.bottom + 4) + 'px';
    setTimeout(() => document.addEventListener('pointerdown', outside), 0);
    function outside(e) {
      if (!menu.contains(e.target)) closeMenus();
    }
    menu._outside = outside;
  }

  function closeMenus() {
    for (const m of document.querySelectorAll('.menu')) {
      document.removeEventListener('pointerdown', m._outside);
      m.remove();
    }
  }

  function openModelPicker(e) {
    closeMenus();
    const cur = currentModel().id;
    const menu = h(
      'div.menu.model-menu',
      MODELS.map((m) =>
        h(
          'button.model-item' + (m.id === cur ? '.active' : ''),
          {
            type: 'button',
            onclick: () => {
              closeMenus();
              setPrefs({ model: m.id });
              if (state.conv) setConvModel(state.conv, m.id);
              updateTopbar();
              updateComposer();
            },
          },
          h(
            'div.model-line',
            h('b', m.name),
            m.badge ? h('span.tag.accent', m.badge) : null,
            m.free ? h('span.tag.free', '무료') : null,
            m.paidPlan ? h('span.tag', '유료 요금제') : null,
            m.vision ? h('span.tag', '그림') : null,
            m.id === cur ? icon('check', 15) : null,
          ),
          h('div.model-desc', `${m.maker} · ${m.desc}`),
        ),
      ),
    );
    placeMenu(menu, e.currentTarget);
  }

  async function renameCurrent(conv = state.conv) {
    if (!conv) return;
    const t = await promptDialog('대화 이름 바꾸기', { value: conv.title });
    if (t !== null) renameConv(conv, t).catch(() => {});
  }

  function exportConv(conv) {
    const lines = [`# ${conv.title}`, ''];
    for (const m of conv.messages) {
      if (m.role === 'user') lines.push('## 나', '', m.content || '', '');
      else if (m.role === 'assistant') {
        if (m.content) lines.push('## 키미', '', m.content, '');
        for (const tc of m.tool_calls || []) lines.push(`> 도구: ${tc.function.name}`, '');
      }
    }
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/markdown' }), (conv.title || 'chat').replace(/[\\/:*?"<>|]+/g, '') + '.md');
  }

  async function saveCode(code, lang) {
    const conv = state.conv;
    const ext = EXT_BY_LANG[lang] || 'txt';
    const name = await promptDialog('파일로 저장', { value: `snippet.${ext}`, label: '작업 공간에 저장할 경로' });
    if (!name) return;
    try {
      const r = writeFile(conv, name, code);
      scheduleSave(conv);
      ws.toggle(true);
      ws.openFile(r.path);
      toast(`${r.path} 저장했어요.`, 'ok');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function updateTopbar() {
    const m = currentModel();
    modelBtn.replaceChildren(h('span.model-name', m.name), icon('chevronDown', 15));
    titleEl.textContent = state.conv?.messages.length ? state.conv.title : '';
    titleEl.hidden = !state.conv?.messages.length;
    wsBtn.classList.toggle('active', ws.isOpen());
  }

  function updateComposer() {
    const m = currentModel();
    const running = isRunning(state.conv);
    sendBtn.replaceChildren(icon(running ? 'stop' : 'send', 18));
    sendBtn.classList.toggle('stop', running);
    sendBtn.title = running ? '멈추기 (Esc)' : '보내기';
    agentChip.replaceChildren(icon('tool', 15), state.prefs.agent ? '도구 켬' : '도구 끔');
    agentChip.classList.toggle('on', !!state.prefs.agent);
    agentChip.title = state.prefs.agent ? '인공지능이 파일을 만들고 코드를 실행해요 (누르면 끔)' : '대화만 해요 (누르면 켬)';
    const cur = state.prefs.reasoning?.[m.id] || m.defaultReasoning;
    reasonSel.replaceChildren(...m.reasoning.map((r) => h('option', { value: r, selected: r === cur }, REASONING_LABEL[r])));
    textarea.placeholder = running ? '서버에서 일하는 중… 창을 닫아도 계속돼요 (멈추려면 Esc)' : window.innerWidth < 640 ? '무엇이든 부탁하세요' : `${m.name}에게 물어보거나 만들어 달라고 하세요`;
  }

  function autosize() {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, window.innerHeight * 0.4) + 'px';
  }

  // ── 첨부 ──
  async function addAttachments(files) {
    for (const file of files) {
      if (file.type.startsWith('image/') && !/svg/.test(file.type)) {
        try {
          attachments.push({ kind: 'image', name: file.name, size: file.size, dataUrl: await shrinkImage(file) });
        } catch {
          toast(`${file.name} 그림을 읽지 못했어요.`, 'error');
        }
      } else {
        attachments.push({ kind: /\.zip$/i.test(file.name) ? 'zip' : 'file', name: file.name, size: file.size, file });
      }
    }
    fileInput.value = '';
    renderAttachments();
  }

  function renderAttachments() {
    attachList.replaceChildren(
      ...attachments.map((a, i) =>
        h(
          'div.attach' + (a.kind === 'image' ? '.img' : ''),
          a.kind === 'image' ? h('img', { src: a.dataUrl, alt: a.name }) : icon(a.kind === 'zip' ? 'zip' : 'file', 15),
          a.kind === 'image' ? null : h('span', a.name),
          h('button.icon-btn.xs', { type: 'button', title: '빼기', onclick: () => { attachments.splice(i, 1); renderAttachments(); } }, icon('x', 12)),
        ),
      ),
    );
    attachList.hidden = !attachments.length;
  }

  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1600;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        if (scale === 1 && file.size < 900_000) {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.onerror = reject;
          r.readAsDataURL(file);
        } else {
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.88));
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  // ── 보내기 ──
  let editing = null; // 고쳐서 다시 보내는 사용자 메시지

  function startEdit(m) {
    if (isRunning(state.conv)) return toast('답하는 중에는 고칠 수 없어요.', 'warn');
    editing = m;
    textarea.value = m.content || '';
    editBar.hidden = false;
    editBar.replaceChildren(icon('edit', 14), h('span', '메시지를 고쳐서 다시 보내요. 이 메시지 뒤의 대화는 지워져요.'), h('button.link', { type: 'button', onclick: cancelEdit }, '취소'));
    autosize();
    textarea.focus();
  }
  function cancelEdit() {
    editing = null;
    editBar.hidden = true;
    textarea.value = '';
    autosize();
  }

  async function send(override) {
    if (isRunning(state.conv)) {
      toast('답이 끝난 뒤에 보내 주세요 (멈추려면 Esc).', 'warn');
      return;
    }
    const text = (override ?? textarea.value).trim();
    if (!text && !attachments.length) return;
    const conv = state.conv || newConv();
    if (editing) {
      const fromId = editing.id;
      editing = null;
      editBar.hidden = true;
      try {
        await truncateFrom(conv, fromId);
      } catch (e) {
        return toast('고치지 못했어요: ' + e.message, 'error');
      }
    }
    const files = attachments.filter((a) => a.kind !== 'image');
    const images = attachments.filter((a) => a.kind === 'image').map((a) => a.dataUrl);
    let added = [];
    if (files.length) added = await ws.uploadFiles(files.map((a) => a.file), { quiet: true });
    const msg = {
      id: uid(),
      role: 'user',
      content: text,
      at: Date.now(),
      ...(images.length ? { images } : {}),
      ...(attachments.length ? { attachments: attachments.map(({ kind, name, size }) => ({ kind, name, size })) } : {}),
      ...(files.length ? { note: `[사용자가 파일을 올렸어요: ${files.map((a) => a.name).join(', ')} → 작업 공간에 파일 ${added.length}개를 넣었어요]` } : {}),
    };
    setConvModel(conv, state.prefs.model);
    const saved = { attachments: [...attachments], text: textarea.value };
    attachments.length = 0;
    renderAttachments();
    if (override === undefined) textarea.value = '';
    autosize();
    chat.stick = true;
    location.hash = '#/c/' + conv.id;
    autoOpened = ws.isOpen();
    try {
      await sendMessage(conv, msg);
    } catch (e) {
      toast('보내지 못했어요: ' + e.message, 'error');
      if (override === undefined) textarea.value = saved.text;
      attachments.push(...saved.attachments.filter((a) => a.kind === 'image'));
      renderAttachments();
      autosize();
    }
    chat.scrollToBottom(true);
    updateTopbar();
  }

  async function regenerate(userMsg) {
    const conv = state.conv;
    if (isRunning(conv)) return;
    const i = conv.messages.indexOf(userMsg);
    if (i < 0) return;
    try {
      if (conv.messages[i + 1]) await truncateFrom(conv, conv.messages[i + 1].id);
      await runAgain(conv);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function retry() {
    const conv = state.conv;
    if (!conv || isRunning(conv)) return;
    let i = conv.messages.length - 1;
    while (i >= 0 && conv.messages[i].role !== 'user') i--;
    if (i < 0) return;
    // 오류 난 답만 지우고, 앞서 성공한 도구 결과는 남깁니다.
    let j = conv.messages.length;
    while (j > i + 1) {
      const m = conv.messages[j - 1];
      if (m.role === 'assistant' && (m.error || (!m.content && !m.tool_calls?.length))) j--;
      else break;
    }
    try {
      if (j < conv.messages.length) await truncateFrom(conv, conv.messages[j].id);
      await runAgain(conv);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  // ── 이벤트 ──
  textarea.addEventListener('input', autosize);
  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
      const enterSends = state.prefs.enterToSend && window.innerWidth > 700;
      if ((enterSends && !e.shiftKey) || e.ctrlKey || e.metaKey) {
        e.preventDefault();
        send();
      }
    }
  });
  textarea.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])];
    if (files.length) {
      e.preventDefault();
      addAttachments(files);
    }
  });
  main.addEventListener('dragover', (e) => {
    e.preventDefault();
    main.classList.add('drop');
  });
  main.addEventListener('dragleave', (e) => {
    if (!main.contains(e.relatedTarget)) main.classList.remove('drop');
  });
  main.addEventListener('drop', (e) => {
    e.preventDefault();
    main.classList.remove('drop');
    const files = [...(e.dataTransfer?.files || [])];
    if (files.length) addAttachments(files);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      startNew();
    } else if (e.key === 'Escape' && isRunning(state.conv) && !document.querySelector('.overlay')) {
      stopRun(state.conv).catch(() => {});
    }
  });
  document.addEventListener('kc-filecount', (e) => {
    fileBadge.textContent = e.detail ? String(e.detail) : '';
    fileBadge.hidden = !e.detail;
  });
  window.addEventListener('hashchange', () => {
    const id = /^#\/c\/([\w-]+)/.exec(location.hash)?.[1];
    if (id && id !== state.conv?.id) selectConv(id);
  });
  // 일은 서버가 하니 창을 닫아도 돼요. 고친 파일만 서둘러 보냅니다.
  window.addEventListener('pagehide', () => state.conv && saveNow(state.conv));
  window.addEventListener('focus', () => loadConvList().catch(() => {}));

  on('convs', renderSidebar);
  on('conv', (conv) => {
    chat.render(conv);
    renderSidebar();
    updateTopbar();
    updateComposer();
  });
  on('conv-meta', (conv) => {
    if (conv === state.conv) updateTopbar();
    renderSidebar();
  });
  on('conv-rerender', (conv) => conv === state.conv && chat.render(conv));
  on('message-added', ({ conv, msg }) => conv === state.conv && chat.upsert(msg));
  on('message-updated', ({ conv, msg }) => conv === state.conv && chat.upsert(msg));
  on('tool-output', ({ conv, msg }) => conv === state.conv && chat.toolOutput(msg));
  on('running', (conv) => {
    if (conv && conv !== state.conv) return renderSidebar();
    updateComposer();
    renderSidebar();
    chat.setRun(state.conv?.run || null);
    chat.updateFooters();
  });
  // 인공지능이 파일을 만들면 넓은 화면에서는 작업 공간을 한 번 열어 줍니다.
  on('file-written', ({ conv, path }) => {
    if (conv !== state.conv || !isRunning(conv) || autoOpened || ws.isOpen() || window.innerWidth <= 1100) return;
    autoOpened = true;
    ws.toggle(true);
    ws.openFile(path, { quiet: true });
  });
  on('prefs', (p) => {
    document.documentElement.dataset.theme = p.theme;
    themeIcon.replaceChildren(icon(p.theme === 'light' ? 'moon' : 'sun', 17));
    ws.editor.refreshTheme();
    updateComposer();
    updateTopbar();
  });
  let lastSaveError = '';
  on('saveError', (msg) => {
    if (msg && msg !== lastSaveError) toast('저장하지 못했어요: ' + msg, 'error', 6000);
    lastSaveError = msg;
  });

  // 시작
  emit('prefs', state.prefs);
  const startId = /^#\/c\/([\w-]+)/.exec(location.hash)?.[1];
  newConv();
  loadConvList()
    .then(() => {
      if (startId && state.convs.some((c) => c.id === startId)) selectConv(startId);
    })
    .catch((e) => toast('대화 목록을 불러오지 못했어요: ' + e.message, 'error'));
  renderAttachments();
  updateTopbar();
  updateComposer();
  textarea.focus();

  return { chat, ws, copyText, api };
}
