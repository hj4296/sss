// 로그인 화면: 주인 계정이 없으면 처음 한 번 만들고, 있으면 아이디·비밀번호로 들어가요.
import { api } from '../api.js';
import { h } from './dom.js';

export async function showLogin(root, onDone) {
  let ownerExists = true;
  try {
    ownerExists = (await api('account/state')).ownerExists;
  } catch {}
  root.replaceChildren(h('div.login', ownerExists ? loginForm(onDone) : setupForm(onDone)));
  setTimeout(() => root.querySelector('input')?.focus(), 50);
}

function card(title, sub, fields, btn, msg, onsubmit) {
  return h(
    'form.login-card',
    { onsubmit },
    h('div.login-logo', 'K'),
    h('h1', title),
    h('p.muted', sub),
    ...fields,
    btn,
    msg,
  );
}

function loginForm(onDone) {
  const user = h('input.input.lg', { type: 'text', placeholder: '아이디', autocomplete: 'username', autocapitalize: 'off', spellcheck: false });
  const pw = h('input.input.lg', { type: 'password', placeholder: '비밀번호', autocomplete: 'current-password' });
  const msg = h('p.login-msg');
  const btn = h('button.btn.primary.lg', { type: 'submit' }, '들어가기');
  return card('키미 코드', '나만 쓰는 코딩 작업실', [user, pw], btn, msg, async (e) => {
    e.preventDefault();
    if (!user.value.trim() || !pw.value) {
      msg.textContent = '아이디와 비밀번호를 넣어 주세요.';
      return;
    }
    btn.disabled = true;
    msg.textContent = '';
    try {
      await api('login', { method: 'POST', body: { user: user.value.trim(), password: pw.value } });
      onDone();
    } catch (err) {
      if (err.data?.needSetup) return location.reload();
      msg.textContent = err.message;
      pw.select();
    } finally {
      btn.disabled = false;
    }
  });
}

function setupForm(onDone) {
  const current = h('input.input.lg', { type: 'password', placeholder: '처음 받은 비밀번호', autocomplete: 'off' });
  const user = h('input.input.lg', { type: 'text', placeholder: '새 아이디 (2~32자)', autocomplete: 'username', autocapitalize: 'off', spellcheck: false });
  const pw = h('input.input.lg', { type: 'password', placeholder: '새 비밀번호 (8자 이상)', autocomplete: 'new-password' });
  const pw2 = h('input.input.lg', { type: 'password', placeholder: '새 비밀번호 한 번 더', autocomplete: 'new-password' });
  const msg = h('p.login-msg');
  const btn = h('button.btn.primary.lg', { type: 'submit' }, '주인 계정 만들기');
  const form = card(
    '주인 계정 만들기',
    '처음 한 번만 해요. 아이디와 비밀번호는 서버에 암호로 바꿔 저장돼서 아무도(만든 사람도) 볼 수 없어요.',
    [current, user, pw, pw2],
    btn,
    msg,
    async (e) => {
      e.preventDefault();
      if (pw.value !== pw2.value) {
        msg.textContent = '새 비밀번호 두 개가 달라요.';
        pw2.select();
        return;
      }
      btn.disabled = true;
      msg.textContent = '';
      try {
        await api('account/setup', { method: 'POST', body: { current: current.value, user: user.value.trim(), password: pw.value } });
        onDone();
      } catch (err) {
        msg.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    },
  );
  form.classList.add('setup');
  return form;
}
