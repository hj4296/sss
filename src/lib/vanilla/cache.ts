/**
 * 버전별로 받은 텍스처를 브라우저(IndexedDB)에 보관해서 다음 방문 때 바로 열리게 합니다.
 * 저장이 막힌 환경(시크릿 창 등)에서는 조용히 건너뜁니다.
 */

const DB_NAME = 'pixelforge'
const STORE = 'vanilla-assets'
const SCHEMA = 'v1'
const KEEP = 3

export interface CachedAssets {
  key: string
  savedAt: number
  versionId: string
  files: [string, Uint8Array][]
  ko: Record<string, string> | null
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'key' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE))
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

export const cacheKey = (versionId: string) => `${SCHEMA}:${versionId}`

export async function loadCached(versionId: string): Promise<CachedAssets | null> {
  try {
    const db = await openDb()
    const row = await tx<CachedAssets | undefined>(db, 'readonly', (s) => s.get(cacheKey(versionId)))
    db.close()
    return row ?? null
  } catch {
    return null
  }
}

export async function saveCached(entry: CachedAssets): Promise<void> {
  try {
    const db = await openDb()
    await tx(db, 'readwrite', (s) => s.put(entry))
    const all = await tx<CachedAssets[]>(db, 'readonly', (s) => s.getAll())
    const old = all.sort((a, b) => b.savedAt - a.savedAt).slice(KEEP)
    for (const o of old) await tx(db, 'readwrite', (s) => s.delete(o.key))
    db.close()
  } catch {
    /* 저장 실패는 무시 (다음에 다시 받음) */
  }
}
