// 대화 화면: 메시지 그리기, 실시간 갱신
import { estimateCost, findModel, priceModel } from '../models.js';
import { PROVIDERS } from '../../shared/providers.js';
import { TASK_LABEL } from '../../shared/router.js';
import { esc, highlight, renderMarkdown } from '../markdown.js';
import { partialJsonString } from '../../shared/sse.js';
import { state, uid } from '../store.js';
import { copyText, fmtDuration, fmtTokens, h, icon } from './dom.js';

const TOOL_META = {
  write_file: { icon: 'file', label: '파일 작성', key: 'path' },
  edit_file: { icon: 'edit', label: '파일 수정', key: 'path' },
  read_file: { icon: 'eye', label: '파일 읽기', key: 'path' },
  list_files: { icon: 'folder', label: '파일 목록' },
  delete_file: { icon: 'trash', label: '삭제', key: 'path' },
  move_file: { icon: 'folder', label: '옮기기', key: 'from' },
  run_python: { icon: 'terminal', label: '파이썬 실행' },
  run_javascript: { icon: 'terminal', label: '자바스크립트 실행' },
  check_html: { icon: 'eye', label: '페이지 점검', key: 'path' },
  fetch_url: { icon: 'globe', label: '웹 읽기', key: 'url' },
  web_search: { icon: 'search', label: '웹 검색', key: 'query' },
  build_project: { icon: 'tool', label: '빌드', key: 'command' },
};

/** 실제로 답한 모델 (자동·대신 쓰기일 때) */
const usedModel = (meta) => findModel(meta.provider === 'workers' || meta.provider === 'unified' ? meta.providerModel : `${meta.provider}::${meta.providerModel}`);

const PROVIDER_LABEL = {
  ...Object.fromEntries(PROVIDERS.map((p) => [p.id, p.name])),
  moonshot: '문샷 직접',
  nvidia: '엔비디아 무료',
  workers: '클라우드플레어',
  unified: '통합 결제',
};

export class ChatView {
  /**
   * @param {HTMLElement} scroller 스크롤되는 상자
   * @param {object} cb { onEdit(msg), onRegenerate(userMsg), onOpenFile(path), onSend(text), onUseModel(id), onOpenSettings() }
   */
  constructor(scroller, cb) {
    this.scroller = scroller;
    this.cb = cb;
    this.list = h('div.chat');
    scroller.appendChild(this.list);
    this.nodes = new Map(); // msg.id → 요소 묶음
    this.cards = new Map(); // "메시지:순서" → 카드
    this.cardById = new Map(); // tool_call_id → 카드
    this.pendingRaf = new Set();
    this.conv = null;
    this.run = null;
    this.pendingEl = null; // "생각 중…" 표시
    this.pendingTimer = null;
    this.stick = true;
    scroller.addEventListener('scroll', () => {
      this.stick = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 140;
    });
    this.list.addEventListener('click', (e) => this.onClick(e));
  }

  onClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'copy-code' || act === 'save-code') {
      const code = btn.closest('.codeblock')?.querySelector('code');
      if (!code) return;
      if (act === 'copy-code') copyText(code.textContent);
      else this.cb.onSaveCode?.(code.textContent, code.dataset.lang || '');
    }
  }

  scrollToBottom(force = false) {
    if (force || this.stick) this.scroller.scrollTop = this.scroller.scrollHeight;
  }

  render(conv) {
    this.conv = conv;
    this.list.textContent = '';
    this.nodes.clear();
    this.cards.clear();
    this.cardById.clear();
    if (!conv || !conv.messages.length) {
      if (!conv?.loading) this.list.appendChild(this.emptyState());
      this.setRun(conv?.run || null);
      return;
    }
    for (const m of conv.messages) {
      if (!m.id) m.id = uid();
      this.addMessage(m, false);
    }
    this.updateFooters();
    this.setRun(conv.run || null);
    this.stick = true;
    requestAnimationFrame(() => this.scrollToBottom(true));
  }

  /** 서버에서 받은 메시지를 붙이거나 바꿉니다. */
  upsert(m) {
    const node = this.nodes.get(m.id);
    if (m.role === 'tool') this.applyToolResult(m);
    else if (!node) return this.addMessage(m);
    else if (m.role === 'assistant') {
      node.m = m;
      this.paintAssistant(node, true);
    } else node.m = m;
    this.updateFooters();
    this.scrollToBottom();
  }

  /** 서버가 일하는 중이면 맨 아래에 "생각 중… 경과 시간"을 보여 줍니다. */
  setRun(run) {
    this.run = run;
    const show = !!run && (run.wait === 'model' || run.wait === 'busy' || run.stop);
    if (!show) {
      this.pendingEl?.remove();
      this.pendingEl = null;
      clearInterval(this.pendingTimer);
      this.pendingTimer = null;
      return;
    }
    if (!this.pendingEl) {
      this.pendingLabel = h('span.pending-label');
      this.pendingEl = h('div.msg.assistant.pending', h('div.avatar', 'K'), h('div.msg-body', h('div.pending-line', h('span.dots', h('i'), h('i'), h('i')), this.pendingLabel)));
    }
    this.list.querySelector('.empty')?.remove();
    this.list.appendChild(this.pendingEl);
    const tick = () => {
      const r = this.run;
      if (!r || !this.pendingLabel) return;
      const ms = Math.max(0, Date.now() - (r.stepStarted || r.started || Date.now()));
      const b = r.busy;
      if (r.stop) this.pendingLabel.textContent = '멈추는 중…';
      else if (b && r.wait === 'busy') {
        const left = Math.max(0, Math.ceil((b.until - Date.now()) / 1000));
        this.pendingLabel.textContent = `${b.who || '연결한 곳'} 서버가 붐벼서 기다리는 중… ${left}초 뒤 다시 해요 (${b.n}/${b.max}) · 창을 닫아도 서버가 계속해요`;
      } else if (b) this.pendingLabel.textContent = `다시 해 보는 중… ${fmtDuration(ms)} (${b.n}/${b.max})`;
      else this.pendingLabel.textContent = `생각 중… ${fmtDuration(ms)}`;
    };
    tick();
    if (!this.pendingTimer) this.pendingTimer = setInterval(tick, 1000);
    this.scrollToBottom();
  }

  emptyState() {
    const s = (title, desc, prompt) =>
      h('button.suggest', { type: 'button', onclick: () => this.cb.onSend(prompt) }, h('strong', title), h('span', desc));
    const model = findModel(state.prefs.model);
    return h(
      'div.empty',
      h('div.empty-logo', 'K'),
      h('h1', '무엇을 만들어 볼까요?'),
      h('p.muted', `${model.name} · 파일을 만들고, 코드를 실행해서 확인하고, 압축 파일로 건네줘요.`),
      h(
        'div.suggests',
        s('마인크래프트 모드', '패브릭 모드 프로젝트를 통째로', '최신 마인크래프트용 패브릭 모드를 만들어 줘. 루비 검과 루비 광석, 조합법, 한국어 번역까지 넣고 텍스처도 직접 그려 줘.'),
        s('웹 게임', '브라우저에서 바로 실행', '브라우저에서 돌아가는 2D 플랫폼 게임을 만들어 줘. 점프, 적, 점수, 효과음까지 넣고 실행해서 오류 없는지 확인해 줘.'),
        s('파이썬 도구', '만들고 실행해서 검증', '파이썬으로 CSV 파일을 분석해서 요약 통계와 차트 그림을 만들어 주는 스크립트를 짜고, 예제 데이터로 실행해서 결과를 보여 줘.'),
        s('코드 고치기', '파일을 올리고 부탁하기', '내가 올리는 프로젝트를 읽고 구조를 설명한 다음, 버그나 개선할 점을 찾아서 고쳐 줘.'),
      ),
    );
  }

  /** 메시지 하나를 목록에 붙입니다. */
  addMessage(m, live = true) {
    if (!m.id) m.id = uid();
    const empty = this.list.querySelector('.empty');
    if (empty) empty.remove();
    if (m.role === 'user') this.list.appendChild(this.userEl(m));
    else if (m.role === 'assistant') this.list.appendChild(this.assistantEl(m));
    else if (m.role === 'tool') this.applyToolResult(m);
    if (this.pendingEl) this.list.appendChild(this.pendingEl); // 늘 맨 아래에
    if (live) {
      this.updateFooters();
      this.scrollToBottom();
    }
  }

  userEl(m) {
    const imgs = (m.images || []).map((src) => h('img.msg-img', { src, alt: '첨부 그림', loading: 'lazy' }));
    const chips = (m.attachments || []).filter((a) => a.kind !== 'image').map((a) => h('span.chip', icon(a.kind === 'zip' ? 'zip' : 'file', 14), a.name));
    const el = h(
      'div.msg.user',
      { 'data-mid': m.id },
      h(
        'div.user-col',
        imgs.length ? h('div.msg-imgs', imgs) : null,
        chips.length ? h('div.chips', chips) : null,
        m.content ? h('div.bubble', m.content) : null,
        h(
          'div.msg-actions',
          h('button.icon-btn.sm', { type: 'button', title: '복사', onclick: () => copyText(m.content || '') }, icon('copy', 15)),
          h('button.icon-btn.sm', { type: 'button', title: '고쳐서 다시 보내기', onclick: () => this.cb.onEdit(m) }, icon('edit', 15)),
        ),
      ),
    );
    this.nodes.set(m.id, { el });
    return el;
  }

  assistantEl(m) {
    const think = h('details.think', h('summary', icon('brain', 15), h('span.think-label', '생각 중…')), h('div.think-body'));
    think.hidden = !m.reasoning;
    const md = h('div.md');
    const tools = h('div.tools');
    const extra = h('div.msg-extra');
    const footer = h('div.msg-footer');
    const body = h('div.msg-body', think, md, tools, extra, footer);
    const el = h('div.msg.assistant', { 'data-mid': m.id }, h('div.avatar', 'K'), body);
    const node = { el, think, md, tools, extra, footer, m, renderedLen: -1 };
    this.nodes.set(m.id, node);
    if (m.streaming) el.classList.add('streaming');
    this.paintAssistant(node, true);
    return el;
  }

  /** 스트리밍 중에는 한 화면 그리기에 한 번만 다시 그립니다. */
  update(m) {
    const node = this.nodes.get(m.id);
    if (!node) return;
    if (this.pendingRaf.has(m.id)) return;
    this.pendingRaf.add(m.id);
    requestAnimationFrame(() => {
      this.pendingRaf.delete(m.id);
      if (m.role === 'assistant') this.paintAssistant(node);
      this.scrollToBottom();
    });
  }

  paintAssistant(node, full = false) {
    const m = node.m;
    node.el.classList.toggle('streaming', !!m.streaming);
    // 생각
    if (m.reasoning) {
      node.think.hidden = false;
      const body = node.think.querySelector('.think-body');
      if (node.think.open || full || !m.streaming) body.textContent = m.reasoning;
      const label = node.think.querySelector('.think-label');
      const thinking = m.streaming && !m.content && !m.tool_calls?.length;
      label.textContent = thinking ? `생각 중… ${fmtDuration(Date.now() - (m.meta?.started || Date.now()))}` : '생각 과정';
      if (thinking && node.think.open) body.scrollTop = body.scrollHeight;
    }
    // 본문
    if (m.content !== node.lastContent || full) {
      node.lastContent = m.content;
      node.md.innerHTML = m.content ? renderMarkdown(m.content) : '';
    }
    node.md.classList.toggle('typing', !!m.streaming && !m.tool_calls?.length);
    if (m.streaming && !m.content && !m.reasoning && !m.tool_calls?.length) node.md.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
    // 도구 카드
    (m.tool_calls || []).forEach((tc, i) => tc && this.ensureCard(node, tc, i, m.streaming));
    // 부가 정보 (오류 등)
    node.extra.textContent = '';
    if (m.error) node.extra.appendChild(this.errorBox(m));
    if (m.meta?.stopped) node.extra.appendChild(h('div.note', '⏹ 멈췄어요.'));
    if (m.meta?.truncated)
      node.extra.appendChild(
        h('div.note', '출력 길이 제한에 걸려 잘렸어요. ', h('button.link', { type: 'button', onclick: () => this.cb.onSend('이어서 계속해 줘.') }, '이어서 쓰기')),
      );
    if (m.meta?.empty && !m.error) node.extra.appendChild(h('div.note', '(빈 응답이에요. 다시 생성해 보세요.)'));
    if (m.meta?.fallback && !m.error) {
      const used = usedModel(m.meta);
      node.extra.appendChild(
        h('div.note', `고른 모델을 지금 못 써서 (${m.meta.fallback.reason || '한도·붐빔'}) 이 단계는 ${used.name} (${PROVIDER_LABEL[m.meta.provider] || m.meta.provider})로 대신 했어요.`),
      );
    }
    if (m.meta?.noTools && !m.error)
      node.extra.appendChild(h('div.note', '이 모델은 도구를 못 써서 파일을 직접 만들지 못하고 글로만 답했어요. 파일을 만들어 받으려면 도구를 쓰는 모델(키미 등)로 바꿔 주세요.'));
  }

  errorBox(m) {
    const d = m.errorData || {};
    const box = h('div.error-box', h('div.error-title', icon('alert', 16), m.error));
    if (d.code === 'busy') {
      if (d.problems?.length) box.appendChild(h('ul.problems', d.problems.map((p) => h('li', h('b', PROVIDER_LABEL[p.provider] || p.provider), ' — ', p.message))));
      box.appendChild(
        h(
          'div.error-help',
          h('p', '서버에 사람이 몰려서 10분 넘게 기다렸는데도 자리가 나지 않았어요. 보통 조금 뒤에 다시 하면 돼요.'),
          findModel(m.meta?.model).kimi
            ? h('p', '자주 이러면 설정에서 문샷 열쇠(유료, 가장 빠름)를 같이 넣어 두세요. 그러면 붐빌 때 문샷을 먼저 써요.')
            : h('p', '급하면 위쪽 모델 이름을 눌러 다른 곳의 모델로 바꿔서 다시 해 보세요.'),
        ),
      );
    } else if (d.code === 'model_error' && d.problems?.length > 1) {
      box.appendChild(h('ul.problems', d.problems.slice(0, 12).map((p) => h('li', h('b', PROVIDER_LABEL[p.provider] || p.provider), ' — ', p.message))));
    } else if (d.code === 'kimi_unavailable' && d.problems?.length) {
      box.appendChild(h('ul.problems', d.problems.map((p) => h('li', h('b', PROVIDER_LABEL[p.provider] || p.provider), ' — ', p.message))));
      box.appendChild(
        h(
          'div.error-help',
          h('p', '키미 K3.1 프로를 쓰려면 아래 중 하나가 필요해요:'),
          h(
            'ol',
            h('li', h('b', '엔비디아 무료 열쇠'), ' — build.nvidia.com 가입 → 키미 K3.1 프로 페이지 → 열쇠 만들기 → 설정에 넣기 (무료)'),
            h('li', h('b', '문샷 열쇠'), ' — platform.kimi.ai 에서 가입·충전 후 열쇠를 만들어 설정에 넣기 (유료, 가장 빠름)'),
            h('li', h('b', '클라우드플레어 통합 결제 충전'), ' — 대시보드 → 인공지능 → 인공지능 관문 → 크레딧 충전 (코드 수정 없이 바로 됨)'),
          ),
        ),
      );
    }
    box.appendChild(
      h(
        'div.error-actions',
        h('button.btn.sm', { type: 'button', onclick: () => this.cb.onRetry() }, icon('refresh', 14), '다시 시도'),
        d.code === 'kimi_unavailable' || d.code === 'model_error' || d.code === 'busy'
          ? h('button.btn.sm', { type: 'button', onclick: () => this.cb.onUseModel('@cf/qwen/qwen3.8-27b') }, '무료 모델(큐웬)로 다시')
          : null,
        d.code === 'kimi_unavailable' || d.code === 'missing_key' || d.code === 'model_error'
          ? h(
              'button.btn.sm.primary',
              { type: 'button', onclick: () => this.cb.onOpenSettings(d.provider || '') },
              icon('settings', 14),
              d.code === 'missing_key' ? '열쇠 넣기' : '설정 열기',
            )
          : null,
      ),
    );
    return box;
  }

  // ── 도구 카드 ──
  ensureCard(node, tc, index, streaming) {
    // 카드는 "메시지:순서"로 찾고, 도구 아이디가 생기면 아이디로도 찾을 수 있게 합니다.
    const key = `${node.m.id}:${index}`;
    let card = this.cards.get(key);
    if (!card) {
      const title = h('span.tool-title');
      const label = h('span.tool-label');
      const ic = h('span.tool-icon');
      const status = h('span.tool-status');
      const summary = h('span.tool-summary');
      const detail = h('div.tool-detail');
      const el = h(
        'details.tool',
        { ontoggle: () => el.open && this.fillDetail(card) },
        h('summary', ic, label, title, summary, status),
        detail,
      );
      card = { el, title, label, ic, status, summary, detail, tc, meta: null, name: null, result: null, nodeId: node.m.id };
      this.cards.set(key, card);
      node.tools.appendChild(el);
    }
    card.tc = tc;
    if (tc.id) this.cardById.set(tc.id, card);
    const name = tc.function?.name || '';
    if (card.name !== name || !card.meta) {
      card.name = name;
      card.meta = TOOL_META[name] || { icon: 'tool', label: name || '도구' };
      card.ic.replaceChildren(icon(card.meta.icon, 15));
      card.label.textContent = card.meta.label;
    }
    const args = tc.function?.arguments || '';
    const keyVal = card.meta.key ? partialJsonString(args, card.meta.key)?.value : '';
    let titleText = keyVal || '';
    if (tc.function?.name === 'move_file') {
      const to = partialJsonString(args, 'to')?.value;
      if (to) titleText += ' → ' + to;
    }
    card.title.textContent = titleText;
    if (streaming && !card.result) {
      card.el.classList.add('running');
      if (tc.function?.name === 'write_file') {
        const c = partialJsonString(args, 'content');
        card.summary.textContent = c ? `작성 중… ${c.value.split('\n').length}줄` : '준비 중…';
        if (c) this.cb.onLiveFile?.(keyVal, c.value);
      } else {
        card.summary.textContent = '준비 중…';
      }
      card.status.replaceChildren(h('span.spinner'));
    } else if (!card.result) {
      card.summary.textContent = '실행 대기';
      card.status.replaceChildren(h('span.spinner'));
    }
    if (card.el.open) this.fillDetail(card);
    return card;
  }

  applyToolResult(t) {
    const card = this.cardById.get(t.tool_call_id);
    if (!card) return;
    card.result = t;
    card.el.classList.toggle('running', t.status === 'running');
    card.el.classList.toggle('failed', t.status === 'error');
    card.summary.textContent = t.status === 'running' ? t.statusText || '실행 중…' : t.summary || '';
    if (t.status === 'running') card.status.replaceChildren(h('span.spinner'));
    else card.status.replaceChildren(icon(t.status === 'ok' ? 'check' : 'alert', 15));
    // 만든 파일 열기 단추
    if (t.files?.length && t.status !== 'running' && !card.el.querySelector('.tool-open')) {
      const open = h('button.tool-open', { type: 'button', title: '작업 공간에서 열기', onclick: (e) => { e.preventDefault(); this.cb.onOpenFile(t.files[0]); } }, '열기');
      card.el.querySelector('summary').insertBefore(open, card.status);
    }
    if (card.el.open) this.fillDetail(card);
  }

  toolOutput(t) {
    const card = this.cardById.get(t.tool_call_id);
    if (!card || !card.el.open) return;
    const pre = card.detail.querySelector('.tool-live');
    if (pre) {
      pre.textContent = (t.output || '').slice(-20000);
      pre.scrollTop = pre.scrollHeight;
    }
  }

  fillDetail(card) {
    const tc = card.tc;
    const name = tc.function?.name;
    const raw = tc.function?.arguments || '';
    let args = null;
    try {
      args = JSON.parse(raw);
    } catch {}
    const d = card.detail;
    d.textContent = '';
    const code = (text, lang) => {
      const pre = h('pre.tool-code');
      const c = h('code.hljs');
      if (text.length < 60000) c.innerHTML = highlight(text, lang);
      else c.textContent = text;
      pre.appendChild(c);
      return pre;
    };
    if (name === 'write_file') {
      const content = args?.content ?? partialJsonString(raw, 'content')?.value ?? '';
      const path = args?.path ?? partialJsonString(raw, 'path')?.value ?? '';
      d.appendChild(code(content.length > 200000 ? content.slice(0, 200000) + '\n…' : content, (/\.([a-z0-9]+)$/i.exec(path) || [])[1] || ''));
    } else if (name === 'edit_file' && args?.edits) {
      for (const e of args.edits) {
        d.appendChild(h('pre.diff', h('div.del', (e.old_text || '').split('\n').map((l) => '- ' + l).join('\n')), h('div.add', (e.new_text || '').split('\n').map((l) => '+ ' + l).join('\n'))));
      }
    } else if ((name === 'run_python' || name === 'run_javascript') && (args?.code || raw)) {
      d.appendChild(code(args?.code ?? partialJsonString(raw, 'code')?.value ?? '', name === 'run_python' ? 'python' : 'javascript'));
    } else if (args && Object.keys(args).length) {
      d.appendChild(h('pre.tool-args', JSON.stringify(args, null, 2).slice(0, 4000)));
    }
    const t = card.result;
    if (t?.status === 'running' && (name === 'run_python' || name === 'run_javascript' || name === 'build_project')) {
      d.appendChild(h('div.tool-sub', '출력 (실시간)'));
      const live = h('pre.tool-live', t.output || '');
      d.appendChild(live);
    } else if (t && t.status !== 'running') {
      d.appendChild(h('div.tool-sub', '결과'));
      d.appendChild(h('pre.tool-result', (t.content || '').slice(0, 30000)));
    }
  }

  /** 각 차례(사용자 → 답)의 마지막 답에만 바닥글을 보여 줍니다. */
  updateFooters() {
    const conv = this.conv;
    if (!conv) return;
    const msgs = conv.messages;
    let turnStart = -1;
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      if (m.role === 'user') turnStart = i;
      if (m.role !== 'assistant') continue;
      const node = this.nodes.get(m.id);
      if (!node) continue;
      // 이어지는 답이면 얼굴 숨기기
      let prev = i - 1;
      while (prev >= 0 && msgs[prev].role === 'tool') prev--;
      node.el.classList.toggle('cont', prev >= 0 && msgs[prev].role === 'assistant');
      let next = i + 1;
      while (next < msgs.length && msgs[next].role === 'tool') next++;
      const last = next >= msgs.length || msgs[next].role === 'user';
      node.footer.textContent = '';
      node.footer.hidden = !last || m.streaming || (!!conv.run && next >= msgs.length);
      if (node.footer.hidden) continue;
      // 이 차례 전체의 사용량 합계
      const turn = msgs.slice(turnStart + 1, next).filter((x) => x.role === 'assistant');
      const usage = turn.reduce(
        (u, x) => {
          u.prompt_tokens += x.meta?.usage?.prompt_tokens || 0;
          u.completion_tokens += x.meta?.usage?.completion_tokens || 0;
          u.ms += x.meta?.ms || 0;
          return u;
        },
        { prompt_tokens: 0, completion_tokens: 0, ms: 0 },
      );
      const model = findModel(m.meta?.model);
      const usd = turn.reduce((n, x) => n + (estimateCost(priceModel(findModel(x.meta?.model), x.meta?.provider, x.meta?.providerModel), x.meta?.usage, x.meta?.provider)?.usd || 0), 0);
      const cost = usd > 0 ? { usd, krw: Math.round(usd * 1450) } : null;
      // 상황별 자동이면 무슨 일로 판단했는지도 보여 줘요 (예: "→ 코딩: 키미 K3.1 프로 (엔비디아)").
      const taskTag = m.meta?.task && TASK_LABEL[m.meta.task] ? `${TASK_LABEL[m.meta.task]}: ` : '';
      const via = model.auto && m.meta?.providerModel
        ? ` → ${taskTag}${usedModel(m.meta).name} (${PROVIDER_LABEL[m.meta.provider] || m.meta.provider})`
        : m.meta?.provider && (model.kimi || (model.dynamic && !model.provider)) ? ` · ${PROVIDER_LABEL[m.meta.provider] || m.meta.provider}` : model.dynamic && model.provider && model.provider !== 'workers' ? ` · ${PROVIDER_LABEL[model.provider] || model.provider}` : '';
      const bits = [model.name + via];
      if (usage.prompt_tokens || usage.completion_tokens) bits.push(`입력 ${fmtTokens(usage.prompt_tokens)} · 출력 ${fmtTokens(usage.completion_tokens)}`);
      if (cost) bits.push(`약 ${cost.krw.toLocaleString()}원`);
      if (usage.ms) bits.push(fmtDuration(usage.ms));
      const userMsg = turnStart >= 0 ? msgs[turnStart] : null;
      node.footer.append(
        h('span.meta', bits.join(' · ')),
        h(
          'span.footer-actions',
          h('button.icon-btn.sm', { type: 'button', title: '답 복사', onclick: () => copyText(turn.map((x) => x.content).filter(Boolean).join('\n\n')) }, icon('copy', 15)),
          userMsg ? h('button.icon-btn.sm', { type: 'button', title: '다시 생성', onclick: () => this.cb.onRegenerate(userMsg) }, icon('refresh', 15)) : null,
        ),
      );
    }
  }
}

export { esc };
