// 설정 창
import { api } from '../api.js';
import { MODELS, REASONING_LABEL } from '../models.js';
import { loadSettings, setPrefs, state } from '../store.js';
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
export function openSettings({ onLogout, initialTab = 'kimi' } = {}) {
  const s = state.settings || {};
  const p = state.prefs;

  const section = (id, title, ...children) => h('section.set-section', { 'data-sec': id }, h('h3', title), ...children);
  const field = (label, input, help) => h('label.field', h('span.label', label), input, help ? h('span.help', help) : null);
  const row = (...c) => h('div.row', ...c);

  // ── 키미 연결 ──
  const statusBox = h('div.status-box');
  const routeSel = h('select.select', ROUTES.map(([v, l]) => h('option', { value: v, selected: (s.route_pref || 'auto') === v }, l)));

  const testStatus = async () => {
    statusBox.replaceChildren(h('div.muted', h('span.spinner'), ' 연결을 하나씩 시험하는 중… (1분쯤 걸릴 수 있어요)'));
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

  // 연결할 곳 하나 (열쇠·모델 이름 칸과 저장 단추)
  const providerCard = ({ id, title, badge, intro, steps, keyHolder, modelHolder, extra = [] }) => {
    const cur = s[id] || {};
    const keyInput = h('input.input', { type: 'password', placeholder: cur.configured ? `저장됨: ${cur.masked}` : keyHolder, autocomplete: 'off', spellcheck: false });
    const modelInput = h('input.input', { value: cur.model || '', placeholder: modelHolder, spellcheck: false });
    const state0 = h('span.prov-state' + (cur.configured ? '.on' : ''), cur.configured ? '열쇠 있음' : '열쇠 없음');
    const clearBtn = h('button.btn.danger', { type: 'button', hidden: !cur.configured, onclick: () => save(true) }, '열쇠 지우기');
    const save = async (clear = false) => {
      const body = { [`${id}_model`]: modelInput.value.trim(), route_pref: routeSel.value };
      for (const x of extra) body[x.key] = x.input.value.trim();
      if (clear) body[`${id}_key`] = null;
      else if (keyInput.value.trim()) body[`${id}_key`] = keyInput.value.trim();
      try {
        await api('settings', { method: 'PUT', body });
        await loadSettings();
        const now = state.settings[id] || {};
        keyInput.value = '';
        keyInput.placeholder = now.configured ? `저장됨: ${now.masked}` : keyHolder;
        state0.textContent = now.configured ? '열쇠 있음' : '열쇠 없음';
        state0.classList.toggle('on', !!now.configured);
        clearBtn.hidden = !now.configured;
        toast(clear ? '열쇠를 지웠어요.' : '저장했어요. "연결 시험"으로 확인해 보세요.', 'ok');
      } catch (e) {
        toast(e.message, 'error');
      }
    };
    return h(
      'details.prov-card',
      { open: id === 'nvidia' && !cur.configured && !s.moonshot?.configured && !s.openrouter?.configured },
      h('summary', h('b', title), badge ? h('span.prov-badge', badge) : null, state0),
      h('p.help', intro),
      h('ol.prov-steps', steps.map((x) => h('li', x))),
      field('API 열쇠', keyInput, '열쇠는 서버에만 저장되고 화면으로 다시 나오지 않아요.'),
      field('모델 이름 바꾸기', modelInput, '보통은 비워 두세요.'),
      ...extra.map((x) => field(x.label, x.input, x.help)),
      row(h('button.btn.primary', { type: 'button', onclick: () => save(false) }, '저장'), clearBtn),
    );
  };

  const moonshotBase = h('input.input', { value: s.moonshot?.base || 'https://api.moonshot.ai/v1', spellcheck: false });

  const kimi = section(
    'kimi',
    '키미 K3.1 프로 연결',
    h('p.help', '아래 중 하나에 열쇠를 넣으면 키미를 쓸 수 있어요. 돈 없이 쓰려면 엔비디아 무료가 가장 쉬워요. 여러 개를 넣으면 "자동"이 되는 길을 차례로 써요.'),
    row(h('button.btn', { type: 'button', onclick: testStatus }, icon('refresh', 15), '연결 시험'), h('span.muted.sm', '아주 짧게 불러 봐요')),
    statusBox,
    providerCard({
      id: 'nvidia',
      title: '엔비디아',
      badge: '무료',
      intro: '엔비디아가 키미 K3.1 프로를 무료로 열어 둔 곳이에요. 분당 약 40번까지 부를 수 있어서 혼자 쓰기엔 넉넉해요. 시험·개발용이라 가끔 느리거나 붐빌 수 있어요.',
      steps: [
        h('span', h('b', 'build.nvidia.com'), ' 에 들어가 가입하거나 로그인해요 (휴대폰 인증이 필요할 수 있어요).'),
        h('span', '위쪽 검색에서 ', h('b', 'kimi-k3.1-pro'), ' 를 찾아 모델 페이지를 열어요.'),
        h('span', h('b', 'Get API Key'), ' (또는 오른쪽 코드 옆 열쇠 만들기) 를 눌러 ', h('code', 'nvapi-'), ' 로 시작하는 열쇠를 복사해요.'),
        '아래 칸에 붙여 넣고 저장한 뒤, 위의 "연결 시험"을 눌러요.',
      ],
      keyHolder: 'nvapi-…',
      modelHolder: 'moonshotai/kimi-k3.1-pro (비우면 기본값)',
    }),
    providerCard({
      id: 'moonshot',
      title: '문샷 (키미 공식)',
      badge: '유료 · 가장 빠름',
      intro: '키미를 만든 곳의 공식 연결이에요. 가장 빠르고 안정적이에요. 100만 토큰당 입력 2달러, 출력 10달러예요.',
      steps: [
        h('span', h('b', 'platform.kimi.ai'), ' 에 가입해요.'),
        '결제(Billing)에서 충전해요 (최소 1달러).',
        h('span', 'API 열쇠(API Keys)에서 새 열쇠를 만들어 ', h('code', 'sk-'), ' 로 시작하는 값을 복사해요.'),
        '아래 칸에 붙여 넣고 저장해요.',
      ],
      keyHolder: 'sk-…',
      modelHolder: 'kimi-k3.1-pro (비우면 기본값)',
      extra: [{ key: 'moonshot_base', label: '연결 주소', input: moonshotBase, help: '국제판 기본값. 중국판이면 https://api.moonshot.cn/v1' }],
    }),
    providerCard({
      id: 'openrouter',
      title: '오픈라우터',
      badge: '유료',
      intro: '여러 모델을 한 열쇠로 쓰는 곳이에요. 이미 오픈라우터 잔액이 있으면 편해요.',
      steps: [h('span', h('b', 'openrouter.ai'), ' 에 가입하고 충전해요.'), h('span', '열쇠(Keys)에서 ', h('code', 'sk-or-'), ' 로 시작하는 열쇠를 만들어요.'), '아래 칸에 붙여 넣고 저장해요.'],
      keyHolder: 'sk-or-…',
      modelHolder: 'moonshotai/kimi-k3.1-pro (비우면 기본값)',
    }),
    h(
      'details.guide',
      h('summary', '클라우드플레어로 쓰기 (열쇠 없이)'),
      h(
        'ol',
        h('li', h('b', '통합 결제'), ' — 클라우드플레어 대시보드 → 인공지능(AI) → 인공지능 관문(AI Gateway) → 크레딧(Credits)에서 충전하면 코드 수정 없이 바로 돼요.'),
        h('li', h('b', '직접 실행'), ' — 계정에 사용 권한이 열리면 자동으로 써요. 지금 계정에는 키미가 아직 없어요.'),
      ),
    ),
    field('연결 방식', routeSel, '보통은 "자동"으로 두세요.'),
    row(
      h(
        'button.btn',
        {
          type: 'button',
          onclick: async () => {
            try {
              await api('settings', { method: 'PUT', body: { route_pref: routeSel.value } });
              await loadSettings();
              toast('연결 방식을 저장했어요.', 'ok');
            } catch (e) {
              toast(e.message, 'error');
            }
          },
        },
        '연결 방식 저장',
      ),
    ),
  );

  // ── 기본 동작 ──
  const modelSel = h('select.select', MODELS.map((m) => h('option', { value: m.id, selected: p.model === m.id }, m.name)));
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
    field('한 번에 쓸 수 있는 최대 단계 수', steps, '도구를 쓰고 다시 생각하는 횟수의 상한이에요.'),
    h(
      'p.help',
      '생각 정도는 입력창 아래에서 모델마다 고를 수 있어요. 키미는 ',
      MODELS[0].reasoning.map((r) => REASONING_LABEL[r]).join(' / '),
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
  const ghRepo = h('input.input', { value: s.github?.repo || '', placeholder: '내아이디/kimi-builds' });
  const ghStatus = h('div.status-box');
  const saveGh = async (clear = false) => {
    const body = { github_repo: clear ? null : ghRepo.value.trim() };
    if (clear) body.github_token = null;
    else if (ghToken.value.trim()) body.github_token = ghToken.value.trim();
    try {
      await api('settings', { method: 'PUT', body });
      await loadSettings();
      ghToken.value = '';
      if (!clear && state.settings.github.configured && state.settings.github.repo) {
        ghStatus.replaceChildren(h('div.muted', h('span.spinner'), ' 저장소와 빌드 설정을 준비하는 중…'));
        const r = await api('build/setup', { method: 'POST' });
        ghStatus.replaceChildren(h('div.status-row.ok', h('b', '✅ 준비 완료'), h('span', `${r.repo || state.settings.github.repo} (${r.private === false ? '공개' : '비공개'} 저장소)`)));
      } else {
        toast(clear ? '지웠어요.' : '저장했어요.', 'ok');
      }
    } catch (e) {
      ghStatus.replaceChildren(h('div.error-text', e.message));
    }
  };
  const github = section(
    'github',
    '깃허브 빌드 (마인크래프트 모드 jar 만들기)',
    h('p.help', '설정하면 인공지능이 build_project 도구로 깃허브 액션에서 진짜로 빌드하고, 만들어진 jar 를 작업 공간에 넣어 줘요. 오류가 나면 로그를 보고 스스로 고쳐요. 개인 계정은 비공개 저장소도 한 달 2000분 무료예요.'),
    h(
      'details.guide',
      h('summary', '토큰 만드는 법'),
      h(
        'ol',
        h('li', 'github.com → 오른쪽 위 프로필 → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic)'),
        h('li', '권한(scope)에서 ', h('b', 'repo'), ' 와 ', h('b', 'workflow'), ' 를 체크하고 만들기'),
        h('li', '토큰을 아래에 붙여 넣고, 저장소 이름(예: 내아이디/kimi-builds)을 적고 저장 → 없으면 비공개로 자동으로 만들어요'),
      ),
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

  const sections = [kimi, behavior, custom, github, security];
  const nav = h(
    'nav.set-nav',
    [
      ['kimi', '키미 연결'],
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
  show(initialTab);
  if (initialTab === 'kimi') testStatus();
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
