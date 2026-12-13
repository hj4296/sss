// 모델 응답 스트림 해석기
// 클라우드플레어 워커스 AI·문샷 모두 오픈에이아이 호환 조각(chat.completion.chunk)을 보내지만
// 조금씩 다릅니다. 여기서 한 가지 모양으로 맞춥니다.
//   - 생각 글: delta.reasoning_content 또는 delta.reasoning (둘 다 오면 하나만)
//   - 본문 안의 <think>...</think> 도 생각 글로 나눔
//   - 도구 호출: index 별로 이어 붙임
//   - 사용량: 가장 큰 값 (워커스 AI 는 조각마다 조금씩 + 마지막에 합계)
//   - 옛 형식 { response: "..." } 은 choices 가 한 번도 안 왔을 때만 씀

export class ThinkSplitter {
  constructor() {
    this.mode = 'text';
    this.pending = '';
  }
  push(chunk) {
    let s = this.pending + chunk;
    this.pending = '';
    const out = [];
    while (s) {
      const tag = this.mode === 'text' ? '<think>' : '</think>';
      const i = s.indexOf(tag);
      if (i >= 0) {
        if (i > 0) out.push([this.mode, s.slice(0, i)]);
        s = s.slice(i + tag.length);
        this.mode = this.mode === 'text' ? 'think' : 'text';
        continue;
      }
      let keep = 0;
      for (let k = Math.min(tag.length - 1, s.length); k > 0; k--) {
        if (tag.startsWith(s.slice(-k))) {
          keep = k;
          break;
        }
      }
      if (s.length - keep > 0) out.push([this.mode, s.slice(0, s.length - keep)]);
      this.pending = s.slice(s.length - keep);
      s = '';
    }
    return out;
  }
  flush() {
    const p = this.pending;
    this.pending = '';
    return p ? [[this.mode, p]] : [];
  }
}

export class ChatAccumulator {
  constructor(onEvent = () => {}) {
    this.onEvent = onEvent;
    this.content = '';
    this.reasoning = '';
    this.toolCalls = []; // {id, type, function:{name, arguments}}
    this.finish = null;
    this.usage = null;
    this.error = null;
    this.sawChoices = false;
    this.splitter = new ThinkSplitter();
    this.buf = '';
  }

  _text(t) {
    for (const [kind, piece] of this.splitter.push(t)) this._emit(kind, piece);
  }
  _emit(kind, piece) {
    if (!piece) return;
    if (kind === 'think') {
      this.reasoning += piece;
      this.onEvent({ type: 'think', text: piece });
    } else {
      this.content += piece;
      this.onEvent({ type: 'text', text: piece });
    }
  }

  _usage(u) {
    if (!u || typeof u !== 'object') return;
    const total = u.total_tokens ?? (u.prompt_tokens || 0) + (u.completion_tokens || 0);
    const prev = this.usage ? this.usage.total_tokens ?? 0 : -1;
    if (total >= prev && (u.prompt_tokens || 0) >= (this.usage?.prompt_tokens || 0)) {
      this.usage = {
        prompt_tokens: u.prompt_tokens || 0,
        completion_tokens: u.completion_tokens || 0,
        total_tokens: total,
        cached_tokens: u.prompt_tokens_details?.cached_tokens ?? u.cached_tokens ?? 0,
      };
    }
  }

  handleObject(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.error) {
      this.error = typeof obj.error === 'string' ? obj.error : obj.error.message || JSON.stringify(obj.error);
      this.onEvent({ type: 'error', message: this.error });
      return;
    }
    if (obj.usage) this._usage(obj.usage);
    if (Array.isArray(obj.choices)) {
      this.sawChoices = true;
      for (const choice of obj.choices) {
        if (choice.usage) this._usage(choice.usage);
        const d = choice.delta || choice.message || {};
        const think = typeof d.reasoning_content === 'string' && d.reasoning_content ? d.reasoning_content : d.reasoning;
        if (typeof think === 'string' && think) this._emit('think', think);
        if (typeof d.content === 'string' && d.content) this._text(d.content);
        else if (typeof choice.text === 'string' && choice.text) this._text(choice.text);
        if (Array.isArray(d.tool_calls)) {
          for (const tc of d.tool_calls) this._tool(tc);
        }
        if (choice.finish_reason) this.finish = choice.finish_reason;
      }
      return;
    }
    if (!this.sawChoices && typeof obj.response === 'string' && obj.response) this._text(obj.response);
    if (!this.sawChoices && Array.isArray(obj.tool_calls)) {
      // 옛 워커스 AI 형식: { tool_calls: [{ name, arguments }] }
      for (const tc of obj.tool_calls) {
        this._tool({
          index: this.toolCalls.length,
          id: tc.id,
          function: { name: tc.name ?? tc.function?.name, arguments: typeof tc.arguments === 'string' ? tc.arguments : JSON.stringify(tc.arguments ?? {}) },
        });
      }
    }
  }

  _tool(tc) {
    const index = typeof tc.index === 'number' ? tc.index : this.toolCalls.length;
    let cur = this.toolCalls[index];
    if (!cur) {
      cur = this.toolCalls[index] = { id: '', type: 'function', function: { name: '', arguments: '' } };
    }
    if (tc.id) cur.id = tc.id;
    const fn = tc.function || {};
    if (fn.name) {
      // 이름을 조각마다 다시 보내는 곳도 있어서, 같은 이름이면 이어 붙이지 않습니다.
      if (!cur.function.name) cur.function.name = fn.name;
      else if (fn.name !== cur.function.name) cur.function.name += fn.name;
    }
    if (typeof fn.arguments === 'string') cur.function.arguments += fn.arguments;
    else if (fn.arguments && typeof fn.arguments === 'object') cur.function.arguments += JSON.stringify(fn.arguments);
    this.onEvent({ type: 'tool', index, call: cur });
  }

  /** 받은 바이트(글자) 조각을 넣습니다. */
  push(textChunk) {
    this.buf += textChunk;
    let idx;
    while ((idx = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, idx);
      this.buf = this.buf.slice(idx + 1);
      this._line(line);
    }
  }

  _line(raw) {
    const line = raw.trim();
    if (!line || line.startsWith(':')) return;
    if (!line.startsWith('data:')) {
      // 스트림이 아니라 JSON 한 덩어리로 온 경우
      if (line.startsWith('{')) {
        try {
          this.handleObject(JSON.parse(line));
        } catch {}
      }
      return;
    }
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    let obj;
    try {
      obj = JSON.parse(payload);
    } catch {
      return;
    }
    this.handleObject(obj);
  }

  end() {
    if (this.buf) {
      this._line(this.buf);
      this.buf = '';
    }
    for (const [kind, piece] of this.splitter.flush()) this._emit(kind, piece);
    // 아이디 없는 도구 호출에 아이디를 붙이고 빈 칸은 뺍니다.
    this.toolCalls = this.toolCalls.filter(Boolean).map((tc, i) => ({
      ...tc,
      id: tc.id || `call_${Date.now().toString(36)}_${i}`,
    }));
    return {
      content: this.content,
      reasoning: this.reasoning,
      tool_calls: this.toolCalls.filter((t) => t.function.name),
      finish: this.finish,
      usage: this.usage,
      error: this.error,
    };
  }
}

/** 쓰는 중인 JSON 에서 문자열 값을 너그럽게 꺼냅니다 (파일 작성 실시간 보기용). */
export function partialJsonString(src, key) {
  const m = new RegExp('"' + key + '"\\s*:\\s*"').exec(src);
  if (!m) return null;
  let i = m.index + m[0].length;
  let out = '';
  while (i < src.length) {
    const c = src[i];
    if (c === '"') return { value: out, done: true };
    if (c === '\\') {
      const n = src[i + 1];
      if (n === undefined) break;
      if (n === 'u') {
        const hex = src.substr(i + 2, 4);
        if (hex.length < 4) break;
        out += String.fromCharCode(parseInt(hex, 16));
        i += 6;
        continue;
      }
      out += { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' }[n] ?? n;
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  return { value: out, done: false };
}

/** 망가진 도구 인자 JSON 을 되살려 봅니다. */
export function parseToolArgs(text) {
  const s = String(text || '').trim();
  if (!s) return {};
  try {
    return JSON.parse(s);
  } catch {}
  // 코드 블록으로 감싼 경우
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(s);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {}
  }
  // 앞뒤에 군더더기가 붙은 경우
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try {
      return JSON.parse(s.slice(a, b + 1));
    } catch {}
  }
  throw new Error('도구 인자가 올바른 JSON 이 아니에요 (출력이 잘렸을 수 있어요).');
}
