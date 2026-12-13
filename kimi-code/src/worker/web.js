// 인공지능이 웹을 읽을 수 있게 해 주는 부분 (페이지 읽기, 검색)
// CPU 시간을 아끼려고 HTML 정리는 브라우저가 하고, 여기서는 받아서 넘기기만 합니다.

import { err, json } from './util.js';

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

export async function handleFetch(request, env, selfHost) {
  let body;
  try {
    body = await request.json();
  } catch {
    return err('잘못된 요청이에요.');
  }
  let u;
  try {
    u = new URL(String(body?.url || ''));
  } catch {
    return err('주소가 올바르지 않아요.');
  }
  if (!/^https?:$/.test(u.protocol)) return err('http 또는 https 주소만 읽을 수 있어요.');
  if (blockedHost(u, selfHost)) return err('이 주소는 읽을 수 없어요.');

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
    if (!isText) {
      return json({ status: res.status, url: res.url, contentType: type, binary: true, size: bytes.length, text: '' });
    }
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return json({ status: res.status, url: res.url, contentType: type, truncated, text });
  } catch (e) {
    return err(ctrl.signal.aborted ? '페이지가 20초 안에 응답하지 않았어요.' : '페이지를 읽지 못했어요: ' + String(e?.message || e), 502);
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

export async function handleSearch(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return err('잘못된 요청이에요.');
  }
  const q = String(body?.query || '').trim().slice(0, 300);
  if (!q) return err('검색어가 없어요.');
  try {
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
    if (!results.length) return json({ results: [], note: '검색 결과를 가져오지 못했어요. fetch_url 로 알려진 문서 주소를 직접 읽어 보세요.' });
    return json({ results });
  } catch (e) {
    return err('검색하지 못했어요: ' + String(e?.message || e), 502);
  }
}
