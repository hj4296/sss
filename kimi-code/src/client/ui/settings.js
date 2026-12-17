// 설정 창
import { api } from '../api.js';
import { findModel, MODELS, REASONING_LABEL } from '../models.js';
import { loadCatalog, loadSettings, setPrefs, state } from '../store.js';
import { FREE_LABEL, PROVIDERS } from '../../shared/providers.js';
import { h, icon, modal, toast } from './dom.js';

const ROUTES = [
  ['auto', '자동 (열쇠가 있는 길부터 차례로 시도)'],
  ['nvidia', '엔비디아 무료만'],
  ['moonshot', '문샷 직접 연결만'],
  ['openrouter', '오픈라우터만'],
  ['workers', '클라우드플레어 직접 실행만'],
  ['unified', '클라우드플레어 통합 결제만'],
];

const ROUTE_LABEL = {
  moonshot: '문샷 직접',
  nvidia: '엔비디아 무료',
  openrouter: '오픈라우터',
  workers: '클라우드플레어 직접',
  unified: '클라우드플레어 통합 결제',
};
export function openSettings({ onLogout, initialTab = 'models', focusProvider = '' } = {}) {
  const s = state.settings || {};
  const p = state.prefs;
  const owner = (state.account?.role || 'owner') === 'owner';
  const provs = s.providers || {};
  const kimiCfg = s.kimi || {};

  const section = (id, title, ...children) => h('section.set-section', { 'data-sec': id }, h('h3', title), ...children);
  const field = (label, input, help) => h('label.field', h('span.label', label), input, help ? h('span.help', help) : null);
  const row = (...c) => h('div.row', ...c);

  const saveSettings = async (body, msg = '저장했어요.') => {
    await api('settings', { method: 'PUT', body });
    await loadSettings();
    if (msg) toast(msg, 'ok');
  };

  // ── 키미 연결 시험 ──
  const statusBox = h('div.status-box');
  const routeSel = h('select.select', ROUTES.map(([v, l]) => h('option', { value: v, selected: (kimiCfg.route_pref || 'auto') === v }, l)));

  const testStatus = async () => {
    statusBox.replaceChildren(h('div.muted', h('span.spinner'), ' 키미 연결을 하나씩 시험하는 중… (1분쯤 걸릴 수 있어요)'));
    try {
      const { results } = await api('status', { method: 'POST' });
      statusBox.replaceChildren(
        ...results.map((r) =>
          h('div.status-row.' + (r.ok ? 'ok' : r.missing ? 'none' : 'bad'), h('b', (r.ok ? '✅ ' : r.missing ? '⚪ ' : '❌ ') + (ROUTE_LABEL[r.provider] || r.provider)), h('span', String(r.message || ''))),
        ),
      );
    } catch (e) {
      statusBox.replaceChildren(h('div.error-text', e.message));
    }
  };

  // 안내 한 줄: 조각이 여러 개면 빈칸 없이 붙은 조각(이름·단추)을 굵게 보여 줘요.
  const stepLine = (parts) =>
    h('li', parts.map((t) => (parts.length > 1 && t === t.trim() && t.trim() ? h('b', t) : t)));

  // 연결처 하나 (열쇠 칸, 저장, 지우기)
  const providerCard = (pv) => {
    const cur = provs[pv.id] || {};
    const keyInput = h('input.input', { type: 'password', placeholder: cur.configured ? `저장됨: ${cur.masked}` : pv.keyHint || '열쇠', autocomplete: 'off', spellcheck: false });
    const baseInput = pv.custom ? h('input.input', { value: s.custom_base || '', placeholder: 'https://api.example.com/v1', spellcheck: false }) : null;
    const state0 = h('span.prov-state' + (cur.configured ? '.on' : ''), cur.configured ? '열쇠 있음' : '열쇠 없음');
    const clearBtn = h('button.btn.danger', { type: 'button', hidden: !cur.configured, onclick: () => save(true) }, '열쇠 지우기');
    const save = async (clear = false) => {
      const body = {};
      if (baseInput) body.custom_base = clear ? null : baseInput.value.trim();
      if (clear) body[`${pv.id}_key`] = null;
      else if (keyInput.value.trim()) body[`${pv.id}_key`] = keyInput.value.trim();
      if (!Object.keys(body).length) return toast('열쇠를 넣어 주세요.', 'error');
      try {
        await saveSettings(body, '');
        const now = state.settings.providers?.[pv.id] || {};
        keyInput.value = '';
        keyInput.placeholder = now.configured ? `저장됨: ${now.masked}` : pv.keyHint || '열쇠';
        state0.textContent = now.configured ? '열쇠 있음' : '열쇠 없음';
        state0.classList.toggle('on', !!now.configured);
        clearBtn.hidden = !now.configured;
        toast(clear ? '열쇠를 지웠어요.' : `저장했어요. ${pv.name} 모델 목록을 불러오는 중…`, 'ok');
        if (!clear) {
          const data = await loadCatalog(pv.id).catch((e) => toast(e.message, 'error'));
          const g = data?.groups?.find((x) => x.id === pv.id);
          if (g?.error) toast(`${pv.name}: 목록을 못 불러왔어요 — ${g.error}`, 'error', 8000);
          else if (g) toast(`${pv.name} 모델 ${g.models.length}개를 쓸 수 있어요. 위쪽 모델 이름을 눌러 골라 보세요.`, 'ok', 6000);
        } else loadCatalog(pv.id).catch(() => {});
      } catch (e) {
        toast(e.message, 'error');
      }
    };
    const card = h(
      'details.prov-card',
      { open: pv.id === focusProvider, 'data-prov': pv.id },
      h('summary', h('b', pv.name), h('span.prov-badge' + (pv.free === 'paid' ? '.paid' : ''), pv.badge || FREE_LABEL[pv.free]), state0),
      h('p.help', pv.intro),
      pv.warn ? h('p.help', '⚠️ ' + pv.warn) : null,
      h('ol.prov-steps', pv.steps.map(stepLine)),
      baseInput ? field('연결 주소', baseInput, '오픈AI 방식 주소. 보통 /v1 로 끝나요.') : null,
      field('API 열쇠', keyInput, '열쇠는 서버에만 저장되고 화면으로 다시 나오지 않아요. 이 대화창이나 다른 곳에 붙여 넣지 마세요.'),
      row(h('button.btn.primary', { type: 'button', onclick: () => save(false) }, '저장'), clearBtn),
    );
    return card;
  };

  const groupTitle = (t, d) => h('div.prov-group', h('b', t), d ? h('span.help', d) : null);
  const freeProvs = PROVIDERS.filter((x) => x.free !== 'paid');
  const paidProvs = PROVIDERS.filter((x) => x.free === 'paid');

  // 키미 고급 설정
  const kimiInputs = {
    moonshot_base: h('input.input', { value: kimiCfg.moonshot_base || 'https://api.moonshot.ai/v1', spellcheck: false }),
    nvidia_model: h('input.input', { value: kimiCfg.nvidia_model || '', placeholder: 'moonshotai/kimi-k3.1-pro', spellcheck: false }),
    moonshot_model: h('input.input', { value: kimiCfg.moonshot_model || '', placeholder: 'kimi-k3.1-pro', spellcheck: false }),
    openrouter_model: h('input.input', { value: kimiCfg.openrouter_model || '', placeholder: 'moonshotai/kimi-k3.1-pro', spellcheck: false }),
  };
  const kimiAdvanced = h(
    'details.guide',
    h('summary', '키미 고급 설정 (보통은 그대로 두세요)'),
    field('연결 방식', routeSel, '"자동"이면 열쇠가 있는 곳부터 차례로 써요.'),
    field('엔비디아 키미 모델 이름', kimiInputs.nvidia_model, '비우면 기본값'),
    field('문샷 키미 모델 이름', kimiInputs.moonshot_model, '비우면 기본값'),
    field('오픈라우터 키미 모델 이름', kimiInputs.openrouter_model, '비우면 기본값'),
    field('문샷 연결 주소', kimiInputs.moonshot_base, '국제판 기본값. 중국판이면 https://api.moonshot.cn/v1'),
    row(
      h(
        'button.btn',
        {
          type: 'button',
          onclick: async () => {
            const body = { route_pref: routeSel.value };
            for (const [k, input] of Object.entries(kimiInputs)) body[k] = input.value.trim() || null;
            try {
              await saveSettings(body);
            } catch (e) {
              toast(e.message, 'error');
            }
          },
        },
        '키미 설정 저장',
      ),
    ),
  );

  const models = owner
    ? section(
        'models',
        '모델 연결',
        h(
          'p.help',
          '아래에서 열쇠를 넣은 곳의 모델이 모두 모델 고르기 목록에 나와요 (설명·무료 여부 포함). ',
          h('b', '키미'),
          '는 엔비디아 열쇠 하나로 무료로 써요. 클라우드플레어 모델은 열쇠 없이 하루 무료량 안에서 늘 써요.',
        ),
        groupTitle('무료로 쓸 수 있는 곳', '대부분 카드 없이 가입만 하면 돼요. 카드나 인증이 필요한 곳은 이름 옆에 적혀 있어요.'),
        ...freeProvs.map(providerCard),
        groupTitle('유료 (충전해서 쓰는 곳)'),
        ...paidProvs.map(providerCard),
        groupTitle('키미 연결 시험'),
        row(h('button.btn', { type: 'button', onclick: testStatus }, icon('refresh', 15), '키미 연결 시험'), h('span.muted.sm', '키미를 아주 짧게 불러 봐요')),
        statusBox,
        kimiAdvanced,
        h(
          'details.guide',
          h('summary', '클라우드플레어로 키미 쓰기 (열쇠 없이)'),
          h(
            'ol',
            h('li', h('b', '통합 결제'), ' — 클라우드플레어 대시보드 → 인공지능(AI) → 인공지능 관문(AI Gateway) → 크레딧(Credits)에서 충전하면 코드 수정 없이 바로 돼요.'),
            h('li', h('b', '직접 실행'), ' — 계정에 사용 권한이 열리면 자동으로 써요. 지금 계정에는 키미가 아직 없어요.'),
          ),
        ),
      )
    : section('models', '모델 연결', h('p.help', '시험용 계정은 열쇠를 보거나 바꿀 수 없어요. 주인이 넣어 둔 연결의 모델은 그대로 쓸 수 있어요.'));

  // ── 기본 동작 ──
  const modelSel = h('select.select');
  const fillModels = () => {
    const groups = (state.catalog?.groups || [{ name: '기본', ready: true, models: MODELS }]).filter((g) => g.ready && g.models.length);
    const opts = groups.map((g) => h('optgroup', { label: g.name }, g.models.map((m) => h('option', { value: m.id, selected: p.model === m.id }, m.name + (m.free ? ' (무료)' : '')))));
    if (!groups.some((g) => g.models.some((m) => m.id === p.model))) opts.unshift(h('option', { value: p.model, selected: true }, findModel(p.model).name));
    modelSel.replaceChildren(...opts);
  };
  fillModels();
  modelSel.onchange = () => setPrefs({ model: modelSel.value });
  const toggle = (key, label, help) => {
    const input = h('input', { type: 'checkbox', checked: !!p[key], onchange: () => setPrefs({ [key]: input.checked }) });
    return h('label.switch-row', input, h('span.switch'), h('span', h('b', label), help ? h('span.help', help) : null));
  };
  const steps = h('input.input.sm', { type: 'number', min: 5, max: 200, value: p.maxSteps, onchange: () => setPrefs({ maxSteps: Math.min(200, Math.max(5, Number(steps.value) || 60)) }) });
  const behavior = section(
    'behavior',
    '기본 동작',
    field('기본 모델', modelSel),
    toggle('agent', '에이전트 모드 (도구 사용)', '파일 만들기·고치기, 코드 실행, 미리보기를 인공지능이 직접 해요.'),
    toggle('webTools', '웹 읽기·검색 허용', '최신 버전 확인, 문서 읽기에 써요.'),
    toggle('enterToSend', 'Enter 로 보내기', '끄면 Ctrl+Enter 로 보내요.'),
    toggle('autoTitle', '대화 제목 자동으로 짓기'),
    toggle('fallback', '한도에 걸리거나 붐비면 다른 무료 모델로 넘어가기', '고른 모델을 못 쓰게 되면 기다리지 않고, 열쇠를 넣은 무료 연결처의 코딩 잘하는 모델로 바로 이어서 해요.'),
    field('한 번에 쓸 수 있는 최대 단계 수', steps, '도구를 쓰고 다시 생각하는 횟수의 상한이에요.'),
    h(
      'p.help',
      '생각 정도는 입력창 아래에서 모델마다 고를 수 있어요. 키미는 ',
      findModel('kimi-k3.1-pro').reasoning.map((r) => REASONING_LABEL[r]).join(' / '),
      ' 중에서 고르고, 코딩은 "최대"가 가장 정확해요.',
    ),
  );

  // ── 사용자 지시 ──
  const ci = h('textarea.input', { rows: 6, placeholder: '예: 자바 코드는 항상 주석을 한국어로 달아 줘. 답은 짧게.' });
  ci.value = p.customInstructions || '';
  const custom = section(
    'custom',
    '나만의 지시',
    h('p.help', '모든 대화에서 인공지능이 지켜요.'),
    ci,
    row(h('button.btn.primary', { type: 'button', onclick: () => { setPrefs({ customInstructions: ci.value }); toast('저장했어요.', 'ok'); } }, '저장')),
  );

  // ── 깃허브 빌드 ──
  const ghToken = h('input.input', { type: 'password', placeholder: s.github?.configured ? `저장됨: ${s.github.masked}` : 'github_pat_… 또는 ghp_…', autocomplete: 'off' });
  const ghRepo = h('input.input', { value: s.github?.repo || '', placeholder: '비우면 내아이디/kimi-builds 를 자동으로 만들어요' });
  const ghStatus = h('div.status-box');
  const saveGh = async (clear = false) => {
    const body = { github_repo: clear ? null : ghRepo.value.trim() || null };
    if (clear) body.github_token = null;
    else if (ghToken.value.trim()) body.github_token = ghToken.value.trim();
    try {
      await api('settings', { method: 'PUT', body });
      await loadSettings();
      ghToken.value = '';
      if (!clear && state.settings.github.configured) {
        ghStatus.replaceChildren(h('div.muted', h('span.spinner'), ' 저장소와 빌드 설정을 준비하는 중…'));
        const r = await api('build/setup', { method: 'POST' });
        ghStatus.replaceChildren(
          h('div.status-row.ok', h('b', '✅ 준비 완료'), h('span', `${r.repo || state.settings.github.repo} (${r.private === false ? '공개' : '비공개'} 저장소) · 이제 "jar 로 빌드해 줘"라고 하면 돼요`)),
        );
      } else {
        toast(clear ? '지웠어요.' : '저장했어요.', 'ok');
      }
    } catch (e) {
      ghStatus.replaceChildren(h('div.error-text', e.message));
    }
  };
  const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo,workflow&description=kimi-code-build';
  const github = section(
    'github',
    '깃허브 빌드 (jar 등 진짜 빌드)',
    h(
      'p.help',
      '인공지능은 마인크래프트 모드 같은 자바 프로젝트를 직접 컴파일할 기계가 없어서, 깃허브의 무료 빌드 기계(깃허브 액션)를 빌려 써요. 토큰을 한 번만 넣으면 인공지능이 직접 빌드하고, 오류가 나면 로그를 보고 스스로 고친 뒤, 만들어진 jar 를 작업 공간에 넣어 줘요.',
    ),
    h('p.help', '빌드 기계에는 자바(8~25), 그래들, 메이븐, 노드, 파이썬, 고, 러스트, 닷넷, C/C++ 도구가 다 있어요. 개인 계정은 비공개 저장소도 한 달 2000분 무료예요.'),
    h(
      'ol.prov-steps',
      h('li', h('a', { href: TOKEN_URL, target: '_blank', rel: 'noopener' }, h('b', '여기를 눌러 깃허브 토큰 만들기 페이지 열기')), ' (깃허브에 로그인해 있어야 해요). 필요한 권한 ', h('b', 'repo'), ' 와 ', h('b', 'workflow'), ' 가 미리 체크돼 있어요.'),
      h('li', '맨 아래 ', h('b', 'Generate token'), ' 을 누르고, 나온 ', h('code', 'ghp_'), ' 로 시작하는 토큰을 바로 복사해요 (창을 닫으면 다시 못 봐요).'),
      h('li', '아래 칸에 붙여 넣고 ', h('b', '저장하고 준비'), ' 를 눌러요. 빌드용 비공개 저장소는 자동으로 만들어져요.'),
    ),
    field('깃허브 토큰', ghToken),
    field('빌드용 저장소', ghRepo),
    row(
      h('button.btn.primary', { type: 'button', onclick: () => saveGh(false) }, '저장하고 준비'),
      s.github?.configured ? h('button.btn.danger', { type: 'button', onclick: () => saveGh(true) }, '지우기') : null,
    ),
    ghStatus,
  );

  // ── 계정 ──
  const acct = state.account || {};
  const security =
    acct.role === 'test'
      ? section(
          'security',
          '계정',
          h('p.help', '지금은 ', h('b', '시험용 계정'), '이에요. 주인의 대화·파일과 완전히 따로라서 주인 기록은 보이지 않고, 열쇠나 비밀번호도 보거나 바꿀 수 없어요.'),
          row(h('button.btn.danger', { type: 'button', onclick: () => onLogout?.() }, icon('logout', 15), '로그아웃')),
        )
      : accountSection(section, field, row, acct, onLogout);

  const sections = [models, behavior, custom, github, security];
  const nav = h(
    'nav.set-nav',
    [
      ['models', '모델 연결'],
      ['behavior', '기본 동작'],
      ['custom', '나만의 지시'],
      ['github', '깃허브 빌드'],
      ['security', '계정'],
    ].map(([id, label]) =>
      h('button', { type: 'button', 'data-sec': id, onclick: () => show(id) }, label),
    ),
  );
  const show = (id) => {
    for (const sec of sections) sec.hidden = sec.dataset.sec !== id;
    for (const b of nav.children) b.classList.toggle('active', b.dataset.sec === id);
  };
  const m = modal({ title: '설정', body: h('div.settings', nav, h('div.set-body', sections)), wide: true });
  show(initialTab === 'kimi' ? 'models' : initialTab);
  if (focusProvider) setTimeout(() => m.box.querySelector(`[data-prov="${focusProvider}"]`)?.scrollIntoView({ block: 'center' }), 50);
  return m;
}

function accountSection(section, field, row, acct, onLogout) {
  const cur = h('input.input', { type: 'password', autocomplete: 'current-password' });
  const newUser = h('input.input', { value: acct.user || '', autocomplete: 'username', spellcheck: false });
  const next = h('input.input', { type: 'password', autocomplete: 'new-password', placeholder: '바꾸지 않으려면 비워 두세요' });
  const next2 = h('input.input', { type: 'password', autocomplete: 'new-password' });
  const testToggle = h('input', { type: 'checkbox' });
  const testRow = h(
    'label.switch-row',
    testToggle,
    h('span.switch'),
    h(
      'span',
      h('b', '시험용 계정 허용'),
      h(
        'span.help',
        '인공지능(클로드)이 사이트를 고친 뒤 확인할 때 쓰는 계정이에요. 주인의 대화·파일과 완전히 따로인 빈 공간이라 주인 기록은 볼 수도 지울 수도 없어요. 끄면 바로 막혀요.',
      ),
    ),
  );
  api('account')
    .then((a) => (testToggle.checked = !!a.testLogin?.enabled))
    .catch(() => {});
  testToggle.onchange = async () => {
    try {
      await api('account', { method: 'PUT', body: { testLogin: testToggle.checked } });
      toast(testToggle.checked ? '시험용 계정을 켰어요.' : '시험용 계정을 껐어요. 시험용 로그인은 바로 풀려요.', 'ok');
    } catch (e) {
      testToggle.checked = !testToggle.checked;
      toast(e.message, 'error');
    }
  };
  const save = async () => {
    if (next.value && next.value !== next2.value) return toast('새 비밀번호 두 개가 달라요.', 'error');
    try {
      const r = await api('account', { method: 'PUT', body: { current: cur.value, user: newUser.value.trim(), password: next.value || undefined } });
      if (r.user) acct.user = r.user;
      cur.value = next.value = next2.value = '';
      toast('바꿨어요.' + (r.user ? ` 아이디: ${r.user}` : '') , 'ok', 5000);
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  return section(
    'security',
    '계정',
    h('p.help', '주인 계정: ', h('b', acct.user || ''), '. 아이디와 비밀번호는 암호로 바꿔 저장돼서 아무도 볼 수 없어요.'),
    h('div.grid2', field('아이디', newUser), field('지금 비밀번호', cur, '바꿀 때 꼭 넣어야 해요')),
    h('div.grid2', field('새 비밀번호', next), field('새 비밀번호 한 번 더', next2)),
    row(h('button.btn.primary', { type: 'button', onclick: save }, '저장')),
    testRow,
    row(h('button.btn.danger', { type: 'button', onclick: () => onLogout?.() }, icon('logout', 15), '로그아웃')),
  );
}
