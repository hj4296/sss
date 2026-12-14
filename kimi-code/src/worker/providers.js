// 연결처 하나를 부를 준비 (주소, 열쇠, 머리글)
import { keyName, PROVIDER_BY_ID } from '../shared/providers.js';

export function providerConfig(secrets, id) {
  const p = PROVIDER_BY_ID[id];
  if (!p) return null;
  const key = secrets[keyName(id)] || '';
  let base = p.base;
  if (id === 'moonshot' && secrets.moonshot_base) base = secrets.moonshot_base;
  if (id === 'nvidia' && secrets.nvidia_base) base = secrets.nvidia_base; // 시험용 (가짜 서버)
  if (id === 'custom') base = secrets.custom_base || '';
  const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json', ...(p.headers ? p.headers(key) : {}) };
  if (id === 'openrouter') headers['x-title'] = 'Kimi Code';
  return { ...p, key, base: String(base || '').replace(/\/+$/, ''), headers, ready: !!key && !!base };
}
