// 인공지능이 웹을 읽을 수 있게 해 주는 부분 (페이지 읽기, 검색)
// 서버 작업실이 직접 부릅니다. HTML 정리는 클라우드플레어 내장 HTMLRewriter 로 합니다.

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const MAX_BYTES = 3 * 1024 * 1024;

function blockedHost(u, selfHost) {
  const h = u.hostname.toLowerCase();
  if (h === selfHost) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h.endsWith('.local')) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return true;
  if (h.startsWith('[')) return true; // IPv6 직접 주소는 막습니다
  return false;
}

async function readLimited(res) {
  const reader = res.body?.getReader();
  if (!reader) return { bytes: new Uint8Array(), truncated: false };
  const chunks = [];
  let size = 0;
  let truncated = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    if (size > MAX_BYTES) {
      truncated = true;
      try {
        await reader.cancel();
      } catch {}
      break;
    }
  }
  const out = new Uint8Array(Math.min(size, MAX_BYTES));
  let off = 0;
  for (const c of chunks) {
    const part = c.subarray(0, Math.min(c.length, out.length - off));
    out.set(part, off);
    off += part.length;
    if (off >= out.length) break;
  }
  return { bytes: out, truncated };
}

/** 주소를 읽어 옵니다. { status, url, contentType, binary, size, truncated, text } */
export async function fetchUrl(urlText, selfHost) {
  let u;
  try {
    u = new URL(String(urlText || ''));
  } catch {
    throw new Error('주소가 올바르지 않아요.');
  }
  if (!/^https?:$/.test(u.protocol)) throw new Error('http 또는 https 주소만 읽을 수 있어요.');
  if (blockedHost(u, selfHost)) throw new Error('이 주소는 읽을 수 없어요.');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(u.toString(), {
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/json,text/plain,*/*;q=0.8', 'accept-language': 'ko,en;q=0.8' },
      redirect: 'follow',
      signal: ctrl.signal,
    });
    const type = res.headers.get('content-type') || '';
    const { bytes, truncated } = await readLimited(res);
    const isText = /text|json|xml|javascript|yaml|toml|csv|x-sh|x-python|gradle|properties/i.test(type) || !type;
    if (!isText) return { status: res.status, url: res.url, contentType: type, binary: true, size: bytes.length, text: '' };
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return { status: res.status, url: res.url, contentType: type, truncated, text };
  } catch (e) {
    throw new Error(ctrl.signal.aborted ? '페이지가 20초 안에 응답하지 않았어요.' : '페이지를 읽지 못했어요: ' + String(e?.message || e));
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(s) {
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 덕덕고 검색 결과 { results: [{title,url,snippet}], note? } */
export async function searchWeb(query) {
  const q = String(query || '').trim().slice(0, 300);
  if (!q) throw new Error('검색어가 없어요.');
  const res = await fetch('https://html.duckduckgo.com/html/', {
    method: 'POST',
    headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded', 'accept-language': 'ko,en;q=0.8' },
    body: 'q=' + encodeURIComponent(q) + '&kl=wt-wt',
  });
  const html = await res.text();
  const results = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/g;
  let m;
  while ((m = re.exec(html)) && results.length < 10) {
    let href = m[1].replace(/&amp;/g, '&');
    const uddg = /[?&]uddg=([^&]+)/.exec(href);
    if (uddg) href = decodeURIComponent(uddg[1]);
    if (href.startsWith('//')) href = 'https:' + href;
    if (/duckduckgo\.com\/y\.js/.test(href)) continue; // 광고
    results.push({ title: decodeEntities(m[2]), url: href, snippet: decodeEntities(m[3] || '') });
  }
  if (!results.length) return { results: [], note: '검색 결과를 가져오지 못했어요. fetch_url 로 알려진 문서 주소를 직접 읽어 보세요.' };
  return { results };
}

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'" };
function decodeText(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (all, name) => {
    if (name[0] === '#') {
      const n = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      try {
        return String.fromCodePoint(n);
      } catch {
        return all;
      }
    }
    return ENTITY[name.toLowerCase()] ?? all;
  });
}

/** HTML 을 읽기 쉬운 마크다운으로 (HTMLRewriter 사용) */
export async function htmlToMarkdown(html, baseUrl) {
  if (html.length > 1_500_000) html = html.slice(0, 1_500_000);
  const out = [];
  let skip = 0;
  let pre = 0;
  let inTitle = false;
  let title = '';
  const abs = (u) => {
    try {
      return new URL(u, baseUrl).toString();
    } catch {
      return u;
    }
  };
  const onEnd = (e, fn) => {
    if (e.selfClosing || e.canHaveContent === false) return false;
    try {
      e.onEndTag(fn);
      return true;
    } catch {
      return false;
    }
  };
  const wrap = (before, after) => ({
    element(e) {
      if (skip) return;
      out.push(before);
      onEnd(e, () => {
        if (!skip) out.push(after);
      });
    },
  });
  let rw = new HTMLRewriter()
    .on('title', {
      element(e) {
        inTitle = true;
        onEnd(e, () => {
          inTitle = false;
        });
      },
      text(t) {
        title += t.text;
      },
    })
    .on('script,style,noscript,svg,iframe,canvas,template,nav,footer,aside,form,button,select,dialog', {
      element(e) {
        if (onEnd(e, () => skip--)) skip++;
      },
    });
  for (let i = 1; i <= 6; i++) rw = rw.on('h' + i, wrap('\n\n' + '#'.repeat(i) + ' ', '\n\n'));
  rw = rw
    .on('p,div,section,article,main,header,ul,ol,table,blockquote,dl,figure,dt,dd', wrap('\n', '\n'))
    .on('li', wrap('\n- ', ''))
    .on('tr', wrap('\n| ', ''))
    .on('td,th', wrap('', ' | '))
    .on('br', { element() { if (!skip) out.push('\n'); } })
    .on('pre', {
      element(e) {
        if (skip) return;
        out.push('\n\n```\n');
        if (onEnd(e, () => { pre--; if (!skip) out.push('\n```\n\n'); })) pre++;
      },
    })
    .on('code', { element(e) { if (!skip && !pre) wrap('`', '`').element(e); } })
    .on('a[href]', {
      element(e) {
        if (skip) return;
        const href = e.getAttribute('href') || '';
        if (!href || href.startsWith('#') || /^javascript:/i.test(href)) return;
        out.push('[');
        onEnd(e, () => { if (!skip) out.push(`](${abs(href)})`); });
      },
    })
    .on('img[alt]', { element(e) { const alt = e.getAttribute('alt'); if (!skip && alt) out.push(`[그림: ${alt}]`); } })
    .onDocument({
      text(t) {
        if (skip || inTitle || !t.text) return;
        let s = decodeText(t.text);
        if (!pre) s = s.replace(/\s+/g, ' ');
        out.push(s);
      },
    });
  await rw.transform(new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })).arrayBuffer();
  const text = out
    .join('')
    .replace(/\[\s*\]\([^)]*\)/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { title: decodeText(title).replace(/\s+/g, ' ').trim(), text };
}
