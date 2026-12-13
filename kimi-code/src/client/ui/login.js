// 로그인 화면
import { api } from '../api.js';
import { h } from './dom.js';

export function showLogin(root, onDone) {
  const input = h('input.input.lg', { type: 'password', placeholder: '비밀번호', autocomplete: 'current-password', autofocus: true });
  const msg = h('p.login-msg');
  const btn = h('button.btn.primary.lg', { type: 'submit' }, '들어가기');
  const form = h(
    'form.login-card',
    {
      onsubmit: async (e) => {
        e.preventDefault();
        if (!input.value) return;
        btn.disabled = true;
        msg.textContent = '';
        try {
          await api('login', { method: 'POST', body: { password: input.value } });
          onDone();
        } catch (err) {
          msg.textContent = err.message;
          input.select();
        } finally {
          btn.disabled = false;
        }
      },
    },
    h('div.login-logo', 'K'),
    h('h1', '키미 코드'),
    h('p.muted', '나만 쓰는 코딩 작업실'),
    input,
    btn,
    msg,
  );
  root.replaceChildren(h('div.login', form));
  setTimeout(() => input.focus(), 50);
}
