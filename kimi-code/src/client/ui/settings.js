// 설정 창
import { api } from '../api.js';
import { MODELS, REASONING_LABEL } from '../models.js';
import { loadSettings, setPrefs, state } from '../store.js';
import { h, icon, modal, toast } from './dom.js';

const ROUTES = [
  ['auto', '자동 (되는 길을 차례로 시도)'],
  ['moonshot', '문샷 직접 연결만'],
  ['workers', '클라우드플레어 직접 실행만'],
  ['unified', '클라우드플레어 통합 결제만'],
];

export function openSettings({ onLogout, initialTab = 'kimi' } = {}) {
  const s = state.settings || {};
  const p = state.prefs;

  const section = (id, title, ...children) => h('section.set-section', { 'data-sec': id }, h('h3', title), ...children);
  const field = (label, input, help) => h('label.field', h('span.label', label), input, help ? h('span.help', help) : null);
  const row = (...c) => h('div.row', ...c);

  // ── 키미 연결 ──
  const statusBox = h('div.status-box');
  const keyInput = h('input.input', { type: 'password', placeholder: s.moonshot?.configured ? `저장됨: ${s.moonshot.masked}` : 'sk-…', autocomplete: 'off' });
  const baseInput = h('input.input', { value: s.moonshot?.base || 'https://api.moonshot.ai/v1' });
  const modelInput = h('input.input', { value: s.moonshot?.model || '', placeholder: 'kimi-k3.1-pro (비우면 기본값)' });
  const routeSel = h('select.select', ROUTES.map(([v, l]) => h('option', { value: v, selected: (s.route_pref || 'auto') === v }, l)));

  const testStatus = async () => {
    statusBox.replaceChildren(h('div.muted', h('span.spinner'), ' 세 가지 연결을 시험하는 중…'));
    try {
      const { results } = await api('status', { method: 'POST' });
      const label = { moonshot: '문샷 직접', workers: '클라우드플레어 직접', unified: '클라우드플레어 통합 결제' };
      statusBox.replaceChildren(
        ...results.map((r) => h('div.status-row.' + (r.ok ? 'ok' : 'bad'), h('b', (r.ok ? '✅ ' : '❌ ') + label[r.provider]), h('span', String(r.message || '').replace(/^클라우드플레어 (직접 실행|통합 결제):\s*/, '')))),
      );
    } catch (e) {
      statusBox.replaceChildren(h('div.error-text', e.message));
    }
  };

  const saveKimi = async (clear = false) => {
    const body = { moonshot_base: baseInput.value.trim(), moonshot_model: modelInput.value.trim(), route_pref: routeSel.value };
    if (clear) body.moonshot_key = null;
    else if (keyInput.value.trim()) body.moonshot_key = keyInput.value.trim();
    try {
      await api('settings', { method: 'PUT', body });
      await loadSettings();
      keyInput.value = '';
      keyInput.placeholder = state.settings.moonshot.configured ? `저장됨: ${state.settings.moonshot.masked}` : 'sk-…';
      toast(clear ? '열쇠를 지웠어요.' : '저장했어요.', 'ok');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const kimi = section(
    'kimi',
    '키미 K3.1 프로 연결',
    h(
      'p.help',
      '키미는 세 가지 길로 쓸 수 있어요. "자동"이면 되는 길을 차례로 찾아요. 지금 계정 상태는 아래 "연결 시험"으로 확인하세요.',
    ),
    row(h('button.btn', { type: 'button', onclick: testStatus }, icon('refresh', 15), '연결 시험'), h('span.muted.sm', '아주 짧게 불러 봐요 (거의 무료)')),
    statusBox,
    h(
      'details.guide',
      h('summary', '키미를 쓰려면 어떻게 하나요?'),
      h(
        'ol',
        h('li', h('b', '문샷 열쇠 (가장 확실)'), ' — platform.moonshot.ai 가입 → 충전 → API 열쇠 만들기 → 아래 칸에 붙여 넣고 저장. 열쇠는 서버에만 저장되고 화면으로 다시 나오지 않아요.'),
        h('li', h('b', '클라우드플레어 통합 결제'), ' — 클라우드플레어 대시보드 → 인공지능(AI) → 인공지능 관문(AI Gateway) → 크레딧(Credits)에서 충전. 충전만 하면 코드 수정 없이 바로 돼요.'),
        h('li', h('b', '클라우드플레어 직접 실행'), ' — 계정에 사용 권한이 열려야 해요 (워커 유료 요금제 등). 열리면 자동으로 써요.'),
      ),
    ),
    field('문샷 API 열쇠', keyInput),
    h('div.grid2', field('연결 주소', baseInput, '국제판 기본값. 중국판이면 https://api.moonshot.cn/v1'), field('모델 이름 바꾸기', modelInput)),
    field('연결 방식', routeSel),
    row(
      h('button.btn.primary', { type: 'button', onclick: () => saveKimi(false) }, '저장'),
      s.moonshot?.configured ? h('button.btn.danger', { type: 'button', onclick: () => saveKimi(true) }, '열쇠 지우기') : null,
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

  // ── 보안 ──
  const cur = h('input.input', { type: 'password', autocomplete: 'current-password' });
  const next = h('input.input', { type: 'password', autocomplete: 'new-password', placeholder: '8자 이상' });
  const security = section(
    'security',
    '보안',
    h('div.grid2', field('지금 비밀번호', cur), field('새 비밀번호', next)),
    row(
      h(
        'button.btn',
        {
          type: 'button',
          onclick: async () => {
            try {
              await api('password', { method: 'POST', body: { current: cur.value, next: next.value } });
              cur.value = next.value = '';
              toast('비밀번호를 바꿨어요. 다른 기기는 다시 로그인해야 해요.', 'ok', 5000);
            } catch (e) {
              toast(e.message, 'error');
            }
          },
        },
        '비밀번호 바꾸기',
      ),
      h('button.btn.danger', { type: 'button', onclick: () => onLogout?.() }, icon('logout', 15), '로그아웃'),
    ),
  );

  const sections = [kimi, behavior, custom, github, security];
  const nav = h(
    'nav.set-nav',
    [
      ['kimi', '키미 연결'],
      ['behavior', '기본 동작'],
      ['custom', '나만의 지시'],
      ['github', '깃허브 빌드'],
      ['security', '보안'],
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
