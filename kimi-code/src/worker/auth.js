// 로그인: 주인 계정(아이디·비밀번호, 주인만 앎)과 시험용 계정(따로 떨어진 빈 공간)
//
// cfg:owner     {user, hash, salt, iterations, ver, created}  주인 계정. 처음 한 번 사이트에서 만듭니다.
// cfg:testlogin {enabled, ver}  시험용 계정 허용 여부 (주인이 설정에서 끄고 켬)
// 시험용 계정: 아이디 "test", 비밀번호는 서버 비밀값 ACCESS_PASSWORD.
//   시험용 계정은 대화·파일·설정이 주인과 완전히 따로라서 주인의 기록을 볼 수도, 지울 수도 없어요.
//   열쇠·비밀번호도 보거나 바꿀 수 없어요.

import { b64url, b64urlDecode, err, hmac, json, pbkdf2, safeEqual, sleep } from './util.js';

const COOKIE = 'kc_session';
const MAX_AGE = 60 * 24 * 3600; // 60일
const LOCK_LIMIT = 8; // 15분 동안 이만큼 틀리면 잠깐 막습니다
const TEST_USER = 'test';
const USER_RE = /^[a-zA-Z0-9가-힣_.-]{2,32}$/;
const dec = new TextDecoder();

function signingKey(env, role, ver) {
  const base = env.SESSION_SECRET || 'kc:' + (env.ACCESS_PASSWORD || '');
  return `${base}:${role}:v${ver || 0}`;
}

async function kvJson(env, key) {
  try {
    return await env.KV.get(key, 'json');
  } catch {
    return null;
  }
}

export const getOwner = (env) => kvJson(env, 'cfg:owner');
export async function getTestLogin(env) {
  return { enabled: true, ver: 0, ...((await kvJson(env, 'cfg:testlogin')) || {}) };
}

/** 처음 받은 비밀번호 (주인 계정을 만들 때 한 번 확인) */
async function checkInitialPassword(env, password) {
  const rec = await kvJson(env, 'cfg:password'); // 예전 방식으로 바꾼 비밀번호
  if (rec?.hash) {
    const h = await pbkdf2(password, rec.salt, rec.iterations);
    return safeEqual(h.hash, rec.hash);
  }
  return !!env.ACCESS_PASSWORD && safeEqual(password, env.ACCESS_PASSWORD);
}

async function makeCookie(env, role, ver, secure) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + MAX_AGE, v: ver, r: role })));
  const sig = b64url(await hmac(signingKey(env, role, ver), payload));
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

/** 로그인되어 있으면 { role: 'owner' | 'test', user }, 아니면 null */
export async function getSession(request, env) {
  const token = readCookie(request);
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  let data;
  try {
    data = JSON.parse(dec.decode(b64urlDecode(payload)));
  } catch {
    return null;
  }
  if (!data || typeof data.exp !== 'number' || data.exp < Date.now() / 1000) return null;
  let ver;
  let user;
  if (data.r === 'owner') {
    const owner = await getOwner(env);
    if (!owner) return null;
    ver = owner.ver || 0;
    user = owner.user;
  } else if (data.r === 'test') {
    const t = await getTestLogin(env);
    if (!t.enabled) return null;
    ver = t.ver || 0;
    user = TEST_USER;
  } else return null; // 예전 쿠키 (주인 계정을 만들기 전)
  if ((data.v || 0) !== ver) return null; // 비밀번호를 바꾸거나 시험용을 끄면 예전 로그인은 풀립니다
  const expect = b64url(await hmac(signingKey(env, data.r, ver), payload));
  return safeEqual(sig, expect) ? { role: data.r, user } : null;
}

function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || 'unknown';
}

async function lockCheck(env, request) {
  const key = 'lock:' + clientIp(request);
  const fails = Number((await env.KV.get(key)) || 0);
  return {
    locked: fails >= LOCK_LIMIT,
    fail: async () => {
      await env.KV.put(key, String(fails + 1), { expirationTtl: 15 * 60 });
      await sleep(700);
    },
    clear: async () => {
      if (fails) await env.KV.delete(key);
    },
  };
}

async function readBody(request) {
  try {
    return (await request.json()) || {};
  } catch {
    return null;
  }
}

const isSecure = (request) => new URL(request.url).protocol === 'https:';

/** 로그인 화면이 주인 계정이 있는지 묻습니다 (로그인 없이). */
export async function handleAccountState(env) {
  return json({ ownerExists: !!(await getOwner(env)) });
}

/** 주인 계정 만들기 (처음 한 번, 처음 받은 비밀번호가 있어야 함) */
export async function handleSetup(request, env) {
  if (await getOwner(env)) return err('주인 계정이 이미 있어요. 로그인해 주세요.', 409);
  const lock = await lockCheck(env, request);
  if (lock.locked) return err('너무 여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.', 429);
  const body = await readBody(request);
  if (!body) return err('잘못된 요청이에요.');
  const user = String(body.user || '').trim();
  const password = String(body.password || '');
  if (!(await checkInitialPassword(env, String(body.current || '')))) {
    await lock.fail();
    return err('처음 받은 비밀번호가 맞지 않아요.', 401);
  }
  const problem = checkNew(env, user, password);
  if (problem) return err(problem);
  const h = await pbkdf2(password);
  const owner = { user, ...h, ver: 1, created: Date.now() };
  await env.KV.put('cfg:owner', JSON.stringify(owner));
  await lock.clear();
  return json({ ok: true, user }, 200, { 'set-cookie': await makeCookie(env, 'owner', owner.ver, isSecure(request)) });
}

function checkNew(env, user, password) {
  if (user !== undefined && user !== null) {
    if (!USER_RE.test(user)) return '아이디는 2~32자의 한글·영문·숫자·_.- 로 만들어 주세요.';
    if (user.toLowerCase() === TEST_USER || user === '시험') return '그 아이디는 시험용이라 쓸 수 없어요.';
  }
  if (password !== undefined && password !== null) {
    if (password.length < 8) return '비밀번호는 8자 이상이어야 해요.';
    if (env.ACCESS_PASSWORD && password === env.ACCESS_PASSWORD) return '처음 받은 비밀번호와 다른 비밀번호로 정해 주세요.';
  }
  return '';
}

export async function handleLogin(request, env) {
  const lock = await lockCheck(env, request);
  if (lock.locked) return err('너무 여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.', 429);
  const body = await readBody(request);
  if (!body) return err('잘못된 요청이에요.');
  const owner = await getOwner(env);
  if (!owner) return err('먼저 주인 계정을 만들어 주세요.', 409, { needSetup: true });
  const user = String(body.user || '').trim();
  const password = String(body.password || '');
  if (user && password) {
    if (user.toLowerCase() === owner.user.toLowerCase()) {
      const h = await pbkdf2(password, owner.salt, owner.iterations);
      if (safeEqual(h.hash, owner.hash)) {
        await lock.clear();
        return json({ ok: true, role: 'owner' }, 200, { 'set-cookie': await makeCookie(env, 'owner', owner.ver || 0, isSecure(request)) });
      }
    } else if (user.toLowerCase() === TEST_USER) {
      const t = await getTestLogin(env);
      if (t.enabled && env.ACCESS_PASSWORD && safeEqual(password, env.ACCESS_PASSWORD)) {
        await lock.clear();
        return json({ ok: true, role: 'test' }, 200, { 'set-cookie': await makeCookie(env, 'test', t.ver || 0, isSecure(request)) });
      }
    }
  }
  await lock.fail();
  return err('아이디나 비밀번호가 맞지 않아요.', 401);
}

export function handleLogout() {
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
}

/** 계정 정보 보기·바꾸기 (바꾸기는 주인만) */
export async function handleAccount(request, env, session) {
  if (request.method === 'GET') {
    const out = { role: session.role, user: session.user };
    if (session.role === 'owner') out.testLogin = { enabled: (await getTestLogin(env)).enabled };
    return json(out);
  }
  if (request.method !== 'PUT') return err('지원하지 않는 방식이에요.', 405);
  if (session.role !== 'owner') return err('시험용 계정은 계정 설정을 바꿀 수 없어요.', 403);
  const body = await readBody(request);
  if (!body) return err('잘못된 요청이에요.');

  // 시험용 계정 켜고 끄기 (끄면 이미 들어와 있던 시험용 로그인도 바로 풀려요)
  if (typeof body.testLogin === 'boolean') {
    const t = await getTestLogin(env);
    if (t.enabled !== body.testLogin) {
      await env.KV.put('cfg:testlogin', JSON.stringify({ enabled: body.testLogin, ver: (t.ver || 0) + 1 }));
    }
    if (body.user === undefined && body.password === undefined) return json({ ok: true });
  }

  // 아이디·비밀번호 바꾸기 (지금 비밀번호 확인)
  const owner = await getOwner(env);
  const lock = await lockCheck(env, request);
  if (lock.locked) return err('너무 여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.', 429);
  const h0 = await pbkdf2(String(body.current || ''), owner.salt, owner.iterations);
  if (!safeEqual(h0.hash, owner.hash)) {
    await lock.fail();
    return err('지금 비밀번호가 맞지 않아요.', 401);
  }
  const user = body.user != null && String(body.user).trim() !== owner.user ? String(body.user).trim() : null;
  const password = body.password ? String(body.password) : null;
  const problem = checkNew(env, user, password);
  if (problem) return err(problem);
  const next = { ...owner };
  if (user) next.user = user;
  if (password) {
    Object.assign(next, await pbkdf2(password));
    next.ver = (owner.ver || 0) + 1; // 다른 기기의 로그인은 풀려요
  }
  await env.KV.put('cfg:owner', JSON.stringify(next));
  await lock.clear();
  return json({ ok: true, user: next.user }, 200, password ? { 'set-cookie': await makeCookie(env, 'owner', next.ver, isSecure(request)) } : {});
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
