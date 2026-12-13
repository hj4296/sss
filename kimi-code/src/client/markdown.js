// 마크다운 → 안전한 HTML (코드 색칠, 복사·저장 단추)
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import { Marked } from 'marked';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const LANG_ALIAS = { gradle: 'groovy', kts: 'kotlin', mcmeta: 'json', jsonc: 'json', sh: 'bash', zsh: 'bash', shell: 'bash', console: 'bash', vue: 'xml', svelte: 'xml', mcfunction: 'plaintext', toml: 'ini' };

export function highlight(code, lang) {
  const l = LANG_ALIAS[lang] || lang;
  try {
    if (l && hljs.getLanguage(l)) return hljs.highlight(code, { language: l, ignoreIllegals: true }).value;
    if (code.length < 4000) return hljs.highlightAuto(code).value;
  } catch {}
  return esc(code);
}

const marked = new Marked({ gfm: true, breaks: false });
marked.use({
  renderer: {
    code({ text, lang }) {
      const language = String(lang || '').trim().split(/\s+/)[0].toLowerCase();
      return (
        `<div class="codeblock"><div class="codeblock-head"><span class="codeblock-lang">${esc(language || '코드')}</span>` +
        `<span class="codeblock-actions"><button type="button" class="cb-btn" data-act="save-code" title="작업 공간에 파일로 저장">파일로 저장</button>` +
        `<button type="button" class="cb-btn" data-act="copy-code" title="복사">복사</button></span></div>` +
        `<pre><code class="hljs" data-lang="${esc(language)}">${highlight(text, language)}</code></pre></div>`
      );
    },
  },
});

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('href')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export function renderMarkdown(text) {
  const html = marked.parse(String(text || ''));
  return DOMPurify.sanitize(html, { ADD_ATTR: ['data-act', 'data-lang', 'target'], FORBID_TAGS: ['style', 'form', 'input', 'textarea', 'select', 'iframe'] });
}

export { esc };
