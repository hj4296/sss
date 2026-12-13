// 서버와 이야기하는 부분

export const BASE = new URL('.', location.href).pathname; // '/' 또는 '/__kimi-test/'

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function api(path, { method = 'GET', body, headers = {}, raw = false, signal } = {}) {
  const res = await fetch(BASE + 'api/' + path, {
    method,
    credentials: 'same-origin',
    headers: {
      'x-kimi': '1',
      ...(body !== undefined && typeof body !== 'string' ? { 'content-type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    signal,
  });
  if (raw && res.ok) return res;
  if (!res.ok) {
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (res.status === 401 && path !== 'login' && path !== 'me') onUnauthorized();
    throw new ApiError(data?.error || `요청 실패 (${res.status})`, res.status, data);
  }
  const type = res.headers.get('content-type') || '';
  return type.includes('json') ? res.json() : res.text();
}
