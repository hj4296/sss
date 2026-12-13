// 모델 응답 다듬기 (서버와 화면이 같이 씁니다)

/** 망가진 도구 인자 JSON 을 되살려 봅니다. */
export function parseToolArgs(text) {
  if (text && typeof text === 'object') return text;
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

/** 본문 안의 <think>…</think> 를 생각 글로 떼어 냅니다. */
export function splitThink(text) {
  const s = String(text || '');
  if (!s.includes('<think>') && !s.includes('</think>')) return { content: s, reasoning: '' };
  let reasoning = '';
  let content = s.replace(/<think>([\s\S]*?)(<\/think>|$)/g, (_, t) => {
    reasoning += t;
    return '';
  });
  // 여는 태그 없이 닫는 태그만 있는 경우 (앞부분 전체가 생각)
  const close = content.indexOf('</think>');
  if (close >= 0) {
    reasoning += content.slice(0, close);
    content = content.slice(close + 8);
  }
  return { content: content.replace(/^\s+/, ''), reasoning: reasoning.trim() };
}
