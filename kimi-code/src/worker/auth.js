// 나만 쓰는 사이트: 비밀번호 한 개로 로그인하고, 서명된 쿠키로 확인합니다.

import { b64url, b64urlDecode, err, hmac, json, pbkdf2, safeEqual, sleep } from './util.js';

const COOKIE = 'kc_session';
const MAX_AGE = 30 * 24 * 3600; // 30일
const LOCK_LIMIT = 8; // 15분 동안 이만큼 틀리면 잠깐 막습니다
const dec = new TextDecoder();

function signingKey(env, ver) {
  const base = env.SESSION_SECRET || 'kc:' + (env.ACCESS_PASSWORD || '');
  return base + ':v' + (ver || 0);
}

async function passwordRecord(env) {
  try {
    return await env.KV.get('cfg:password', 'json');
  } catch {
    return null;
  }
}

async function checkPassword(env, password) {
  const rec = await passwordRecord(env);
  if (rec?.hash) {
    const h = await pbkdf2(password, rec.salt, rec.iterations);
    return { ok: safeEqual(h.hash, rec.hash), ver: rec.ver || 0 };
  }
  if (!env.ACCESS_PASSWORD) return { ok: false, ver: 0, missing: true };
  return { ok: safeEqual(password, env.ACCESS_PASSWORD), ver: 0 };
}

async function makeCookie(env, ver, secure) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + MAX_AGE, v: ver })));
  const sig = b64url(await hmac(signingKey(env, ver), payload));
  return `${COOKIE}=${payload}.${sig}; Path=/; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Strict; Max-Age=${MAX_AGE}`;
}

function readCookie(request) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === COOKIE) return rest.join('=');
  }
  return '';
}

/** 로그인되어 있으면 true */
export async function isAuthed(request, env) {
  const token = readCookie(request);
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  let data;
  try {
    data = JSON.parse(dec.decode(b64urlDecode(payload)));
  } catch {
    return false;
  }
  if (!data || typeof data.exp !== 'number' || data.exp < Date.now() / 1000) return false;
  const rec = await passwordRecord(env);
  const ver = rec?.ver || 0;
  if ((data.v || 0) !== ver) return false; // 비밀번호를 바꾸면 예전 로그인은 모두 풀립니다
  const expect = b64url(await hmac(signingKey(env, ver), payload));
  return safeEqual(sig, expect);
}

function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || 'unknown';
}

export async function handleLogin(request, env) {
  const ip = clientIp(request);
  const lockKey = 'lock:' + ip;
  const fails = Number((await env.KV.get(lockKey)) || 0);
  if (fails >= LOCK_LIMIT) return err('너무 여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.', 429);

  let body;
  try {
    body = await request.json();
  } catch {
    return err('잘못된 요청이에요.');
  }
  const password = String(body?.password || '');
  const res = await checkPassword(env, password);
  if (res.missing) return err('서버에 비밀번호(ACCESS_PASSWORD)가 아직 설정되지 않았어요.', 500);
  if (!password || !res.ok) {
    await env.KV.put(lockKey, String(fails + 1), { expirationTtl: 15 * 60 });
    await sleep(700);
    return err('비밀번호가 맞지 않아요.', 401);
  }
  if (fails) await env.KV.delete(lockKey);
  const secure = new URL(request.url).protocol === 'https:';
  return json({ ok: true }, 200, { 'set-cookie': await makeCookie(env, res.ver, secure) });
}

export function handleLogout() {
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
}

export async function handlePasswordChange(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return err('잘못된 요청이에요.');
  }
  const current = String(body?.current || '');
  const next = String(body?.next || '');
  if (next.length < 8) return err('새 비밀번호는 8자 이상이어야 해요.');
  const res = await checkPassword(env, current);
  if (!res.ok) {
    await sleep(700);
    return err('지금 비밀번호가 맞지 않아요.', 401);
  }
  const h = await pbkdf2(next);
  const ver = (res.ver || 0) + 1;
  await env.KV.put('cfg:password', JSON.stringify({ ...h, ver }));
  const secure = new URL(request.url).protocol === 'https:';
  // 이 기기는 새 비밀번호로 바로 다시 로그인시켜 둡니다.
  return json({ ok: true }, 200, { 'set-cookie': await makeCookie(env, ver, secure) });
}

/** 쿠키 외에 다른 사이트에서 몰래 보내는 요청을 막습니다. */
export function sameOrigin(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  const origin = request.headers.get('origin');
  const host = new URL(request.url).host;
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return request.headers.get('x-kimi') === '1';
}
