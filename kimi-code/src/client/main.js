// 시작점: 로그인 확인 → 앱 열기
import './styles.css';
import { api, setUnauthorizedHandler } from './api.js';
import { loadCatalog, loadSettings, state } from './store.js';
import { startApp } from './ui/app.js';
import { toast } from './ui/dom.js';
import { showLogin } from './ui/login.js';

const root = document.getElementById('root');
document.documentElement.dataset.theme = state.prefs.theme || 'dark';

let started = false;

async function boot() {
  let authed = false;
  try {
    const me = await api('me');
    state.account = { role: me.role || 'owner', user: me.user || '' };
    authed = true;
  } catch (e) {
    if (e.status !== 401) {
      root.replaceChildren(document.createTextNode('서버에 연결하지 못했어요: ' + e.message));
      return;
    }
  }
  if (!authed) return showLogin(root, () => location.reload());
  try {
    await loadSettings();
  } catch (e) {
    toast('설정을 불러오지 못했어요: ' + e.message, 'error');
  }
  started = true;
  startApp(root, { onLogout: logout });
  loadCatalog().catch(() => {}); // 모델 목록은 뒤에서 불러와요.
}

async function logout() {
  try {
    await api('logout', { method: 'POST' });
  } catch {}
  location.reload();
}

setUnauthorizedHandler(() => {
  if (!started) return;
  toast('로그인이 풀렸어요. 다시 들어가 주세요.', 'error', 5000);
  setTimeout(() => location.reload(), 1500);
});

boot();
