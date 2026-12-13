// 코드 편집기 (코드미러 6)
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { indentUnit } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView, keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { basicSetup } from 'codemirror';

function langFor(path) {
  const ext = (/\.([a-z0-9]+)$/i.exec(path || '')?.[1] || '').toLowerCase();
  if (['js', 'mjs', 'cjs'].includes(ext)) return javascript();
  if (ext === 'jsx') return javascript({ jsx: true });
  if (ext === 'ts') return javascript({ typescript: true });
  if (ext === 'tsx') return javascript({ typescript: true, jsx: true });
  if (ext === 'py') return python();
  if (['java', 'kt', 'kts', 'gradle', 'groovy'].includes(ext)) return java();
  if (['html', 'htm', 'svg', 'xml'].includes(ext)) return html();
  if (['css', 'scss', 'less'].includes(ext)) return css();
  if (['json', 'mcmeta', 'jsonc'].includes(ext)) return json();
  if (['md', 'markdown'].includes(ext)) return markdown();
  return [];
}

const lightTheme = EditorView.theme({}, { dark: false });

export class CodeEditor {
  constructor(parent, { onChange } = {}) {
    this.lang = new Compartment();
    this.theme = new Compartment();
    this.readOnly = new Compartment();
    this.onChange = onChange;
    this.silent = false;
    this.view = new EditorView({
      parent,
      state: this.makeState('', ''),
    });
  }

  makeState(doc, path) {
    return EditorState.create({
      doc,
      extensions: [
        basicSetup,
        keymap.of([indentWithTab]),
        indentUnit.of('    '),
        EditorView.lineWrapping,
        this.lang.of(langFor(path)),
        this.theme.of(document.documentElement.dataset.theme === 'light' ? lightTheme : oneDark),
        this.readOnly.of(EditorState.readOnly.of(false)),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !this.silent) this.onChange?.(u.state.doc.toString());
        }),
      ],
    });
  }

  open(path, doc) {
    this.path = path;
    this.silent = true;
    this.view.setState(this.makeState(doc, path));
    this.silent = false;
  }

  /** 내용만 바꿉니다 (인공지능이 쓰는 중일 때 등). 커서 위치는 끝으로. */
  setDoc(doc, { scrollEnd = false } = {}) {
    const cur = this.view.state.doc.toString();
    if (cur === doc) return;
    this.silent = true;
    this.view.dispatch({ changes: { from: 0, to: cur.length, insert: doc } });
    this.silent = false;
    if (scrollEnd) this.view.dispatch({ effects: EditorView.scrollIntoView(this.view.state.doc.length) });
  }

  setReadOnly(on) {
    this.view.dispatch({ effects: this.readOnly.reconfigure(EditorState.readOnly.of(on)) });
  }

  refreshTheme() {
    this.view.dispatch({ effects: this.theme.reconfigure(document.documentElement.dataset.theme === 'light' ? lightTheme : oneDark) });
  }

  get value() {
    return this.view.state.doc.toString();
  }
}
