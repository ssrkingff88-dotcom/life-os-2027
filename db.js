// db.js — IndexedDB storage layer (offline first)
const DB_NAME = 'lifeos2027';
const DB_VERSION = 9;
export const STORES = ['events', 'tasks', 'goals', 'habits', 'habitLogs', 'people', 'briefs', 'notes', 'archive', 'media', 'checkins', 'reviews', 'matches', 'memories', 'money', 'arrivals', 'worklog', 'masters', 'engDays', 'words', 'writings', 'revisions', 'jar', 'gratitude', 'settings', 'meta'];
const KEYPATH = { events: 'id', tasks: 'id', goals: 'id', habits: 'id', habitLogs: 'id', people: 'id', briefs: 'id', notes: 'id', archive: 'id', media: 'id', checkins: 'id', reviews: 'id', matches: 'id', memories: 'id', money: 'id', arrivals: 'id', worklog: 'id', masters: 'id', engDays: 'id', words: 'id', writings: 'id', revisions: 'id', jar: 'id', gratitude: 'id', settings: 'key', meta: 'key' };

let _db = null;

export function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      STORES.forEach((s) => {
        if (!db.objectStoreNames.contains(s)) {
          db.createObjectStore(s, { keyPath: KEYPATH[s] });
        }
      });
    };
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function tx(store, mode) {
  return _db.transaction(store, mode).objectStore(store);
}

export function all(store) {
  return new Promise((res, rej) => {
    const r = tx(store, 'readonly').getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
}

export function get(store, key) {
  return new Promise((res, rej) => {
    const r = tx(store, 'readonly').get(key);
    r.onsuccess = () => res(r.result || null);
    r.onerror = () => rej(r.error);
  });
}

export function put(store, rec) {
  return new Promise((res, rej) => {
    const r = tx(store, 'readwrite').put(rec);
    r.onsuccess = () => res(rec);
    r.onerror = () => rej(r.error);
  });
}

export function del(store, key) {
  return new Promise((res, rej) => {
    const r = tx(store, 'readwrite').delete(key);
    r.onsuccess = () => res(true);
    r.onerror = () => rej(r.error);
  });
}

export function bulkPut(store, arr) {
  return new Promise((res, rej) => {
    const t = _db.transaction(store, 'readwrite');
    const os = t.objectStore(store);
    arr.forEach((rec) => os.put(rec));
    t.oncomplete = () => res(arr.length);
    t.onerror = () => rej(t.error);
  });
}

export function clearStore(store) {
  return new Promise((res, rej) => {
    const r = tx(store, 'readwrite').clear();
    r.onsuccess = () => res(true);
    r.onerror = () => rej(r.error);
  });
}

export async function getSettings() {
  const rec = await get('settings', 'app');
  return rec ? rec.value : null;
}

export async function setSettings(patch) {
  const cur = (await getSettings()) || {};
  const next = { ...cur, ...patch };
  await put('settings', { key: 'app', value: next });
  return next;
}

export async function metaGet(key) {
  const rec = await get('meta', key);
  return rec ? rec.value : null;
}

export async function metaSet(key, value) {
  await put('meta', { key, value });
}
