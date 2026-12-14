// 모델 고르기 창: 검색, 추천, 연결처별 묶음
import { MODELS } from '../models.js';
import { loadCatalog, on, state } from '../store.js';
import { FREE_LABEL, PROVIDER_BY_ID } from '../../shared/providers.js';
import { h, icon, toast } from './dom.js';

const TAG_LABEL = { code: '코딩', agent: '에이전트', think: '깊은 생각', fast: '빠름', korean: '한국어' };

export function ctxLabel(n) {
  if (!n) return '';
  if (n >= 1_000_000) return `문맥 ${Math.round(n / 100_000) / 10}M`;
  return `문맥 ${Math.round(n / 1000)}K`;
}

/** 모델 한 줄 */
export function modelItem(m, cur, onPick) {
  return h(
    'button.model-item' + (m.id === cur ? '.active' : ''),
    { type: 'button', title: m.providerModel || m.id, onclick: () => onPick(m) },
    h(
      'div.model-line',
      h('b', m.name),
      m.badge ? h('span.tag.accent', m.badge) : null,
      m.free ? h('span.tag.free', m.tier === 'tier' ? '무료 한도' : '무료') : null,
      m.paidPlan ? h('span.tag', '유료 요금제') : !m.free && m.dynamic ? h('span.tag.paid', '유료') : null,
      ...(m.tags || []).slice(0, 2).map((t) => (TAG_LABEL[t] ? h('span.tag', TAG_LABEL[t]) : null)),
      m.vision ? h('span.tag', '그림') : null,
      m.tools === false ? h('span.tag.warn', '도구 못 씀') : null,
      m.id === cur ? icon('check', 15) : null,
    ),
    h('div.model-desc', [m.maker && !String(m.desc || '').startsWith(m.maker) ? m.maker : '', m.desc, ctxLabel(m.ctx)].filter(Boolean).join(' · ')),
  );
}

function matches(m, words) {
  if (!words.length) return true;
  const hay = `${m.name} ${m.id} ${m.maker} ${m.desc} ${m.free ? '무료 free' : '유료'} ${(m.tags || []).map((t) => TAG_LABEL[t] || t).join(' ')} ${m.vision ? '그림' : ''}`.toLowerCase();
  return words.every((w) => hay.includes(w));
}

export function buildModelPicker({ current, onPick, onOpenSettings }) {
  const search = h('input.input.mm-search', { type: 'search', placeholder: '모델 찾기 (이름, 회사, "무료", "코딩"…)', spellcheck: false });
  const refreshBtn = h('button.icon-btn', { type: 'button', title: '목록 새로 불러오기' }, icon('refresh', 16));
  const list = h('div.mm-list');
  const opened = new Set(['auto', 'kimi']); // 펼친 묶음
  const pick = (m) => onPick(m);

  const groups = () =>
    state.catalog?.groups || [
      { id: 'auto', name: '자동', ready: true, models: MODELS.filter((m) => m.auto) },
      { id: 'kimi', name: '키미 K3.1 프로', ready: true, models: MODELS.filter((m) => m.kimi) },
      { id: 'workers', name: '클라우드플레어', free: 'free', ready: true, models: MODELS.filter((m) => !m.kimi && !m.auto) },
    ];

  // 지금 고른 모델이 든 묶음은 펼쳐 둡니다.
  for (const g of groups()) if (g.models.some((m) => m.id === current)) opened.add(g.id);

  function render() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const out = [];
    if (state.catalogLoading) out.push(h('div.mm-note', h('span.spinner'), ' 연결한 곳에서 모델 목록을 불러오는 중…'));

    if (!words.length) {
      // 추천: 키미 + 쓸 수 있는 곳의 코딩 추천 모델
      const rec = [];
      for (const g of groups()) {
        if (!g.ready) continue;
        // 키미는 맨 위 키미 묶음으로 쓰면 되니, 다른 곳의 키미는 추천에서 빼요.
        for (const m of g.models) if (m.auto || m.kimi || (m.recommended && !(m.dynamic && /kimi-k3/i.test(m.id)))) rec.push(m);
      }
      const seen = new Set();
      // 자동·키미 먼저, 나머지는 코딩 실력 순, 같으면 무료 먼저
      const pin = (m) => (m.auto ? 0 : m.kimi ? 1 : 2);
      rec.sort((a, b) => pin(a) - pin(b) || (a.rank ?? 999) - (b.rank ?? 999) || (b.free ? 1 : 0) - (a.free ? 1 : 0));
      const top = rec.filter((m) => !seen.has(m.id) && seen.add(m.id)).slice(0, 16);
      out.push(h('div.mm-head', h('b', '코딩 추천'), h('span.muted.sm', '바로 쓸 수 있는 것 중에서')), ...top.map((m) => modelItem(m, current, pick)));
    }

    let total = 0;
    for (const g of groups()) {
      const p = PROVIDER_BY_ID[g.id];
      const ms = g.models.filter((m) => matches(m, words));
      if (words.length && !ms.length) continue;
      total += ms.length;
      const open = words.length ? true : opened.has(g.id);
      const head = h(
        'button.mm-group' + (open ? '.open' : ''),
        {
          type: 'button',
          onclick: () => {
            if (opened.has(g.id)) opened.delete(g.id);
            else opened.add(g.id);
            render();
          },
        },
        icon(open ? 'chevronDown' : 'chevronRight', 15),
        h('b', g.name),
        g.badge || g.free ? h('span.tag' + (g.free === 'paid' ? '.paid' : '.free'), g.badge || FREE_LABEL[g.free]) : null,
        h('span.muted.sm', g.ready ? `${g.models.length}개` : '열쇠 없음'),
      );
      out.push(head);
      if (!open) continue;
      if (!g.ready) {
        out.push(
          h(
            'div.mm-locked',
            h('p', p?.intro || ''),
            h('button.btn.sm.primary', { type: 'button', onclick: () => onOpenSettings(g.id) }, icon('settings', 14), '열쇠 넣기'),
          ),
        );
        continue;
      }
      if (g.error) out.push(h('div.mm-note.error-text', '목록을 불러오지 못했어요: ', g.error));
      if (!ms.length && !g.error) out.push(h('div.mm-note', '쓸 수 있는 모델이 없어요.'));
      const LIMIT = words.length ? 60 : 300;
      out.push(...ms.slice(0, LIMIT).map((m) => modelItem(m, current, pick)));
      if (ms.length > LIMIT) out.push(h('div.mm-note', `… ${ms.length - LIMIT}개 더 있어요. 검색으로 좁혀 보세요.`));
    }
    if (words.length && !total) out.push(h('div.mm-note', '찾는 모델이 없어요. 다른 말로 찾거나, 설정에서 연결처 열쇠를 넣어 보세요.'));
    list.replaceChildren(...out);
  }

  search.oninput = render;
  refreshBtn.onclick = async () => {
    refreshBtn.disabled = true;
    try {
      await loadCatalog('all');
      toast('모델 목록을 새로 불러왔어요.', 'ok');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      refreshBtn.disabled = false;
    }
  };
  const off = on('catalog', () => render());
  if (!state.catalog && !state.catalogLoading) loadCatalog().catch(() => {});

  const menu = h('div.menu.model-menu.mm', h('div.mm-top', search, refreshBtn), list);
  menu._cleanup = off;
  render();
  setTimeout(() => search.focus(), 0);
  return menu;
}
