// Storage backends behind one async interface: get(key) -> string|null, set(key, str), del(key).

export class MemoryBackend {
  constructor() { this.name = 'memory'; this.persistent = false; this.store = new Map(); }
  async get(k) { return this.store.has(k) ? this.store.get(k) : null; }
  async set(k, v) { this.store.set(k, String(v)); }
  async del(k) { this.store.delete(k); }
}

export class LocalStorageBackend {
  constructor(storage = globalThis.localStorage, prefix = 'tfw:') {
    this.name = 'localStorage'; this.persistent = true; this.storage = storage; this.prefix = prefix;
  }
  async get(k) { return this.storage.getItem(this.prefix + k); }
  async set(k, v) { this.storage.setItem(this.prefix + k, String(v)); }
  async del(k) { this.storage.removeItem(this.prefix + k); }
}

export class IndexedDBBackend {
  constructor(idb = globalThis.indexedDB, dbName = 'the_forgotten_workshop', store = 'saves') {
    this.name = 'indexedDB'; this.persistent = true; this.idb = idb; this.dbName = dbName; this.storeName = store; this.dbp = null;
  }
  #open() {
    if (this.dbp) return this.dbp;
    this.dbp = new Promise((resolve, reject) => {
      if (!this.idb) { reject(new Error('indexedDB unavailable')); return; }
      let req;
      try { req = this.idb.open(this.dbName, 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(this.storeName)) db.createObjectStore(this.storeName); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('idb open failed'));
      req.onblocked = () => reject(new Error('idb blocked'));
    });
    return this.dbp;
  }
  async #tx(mode, fn) {
    const db = await this.#open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, mode);
      const st = tx.objectStore(this.storeName);
      let result;
      const req = fn(st);
      if (req) req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => resolve(result === undefined ? null : result);
      tx.onerror = () => reject(tx.error || new Error('idb tx failed'));
      tx.onabort = () => reject(tx.error || new Error('idb tx aborted'));
    });
  }
  async get(k) { const v = await this.#tx('readonly', (s) => s.get(k)); return v == null ? null : String(v); }
  async set(k, v) { await this.#tx('readwrite', (s) => s.put(String(v), k)); }
  async del(k) { await this.#tx('readwrite', (s) => s.delete(k)); }
}

/** Probe: real write -> read-back -> delete. Returns true only if the backend round-trips. */
export async function probeBackend(backend) {
  const key = '__probe__';
  const val = 'probe:' + Date.now().toString(36);
  try {
    await withTimeout(backend.set(key, val), 2500);
    const back = await withTimeout(backend.get(key), 2500);
    await withTimeout(backend.del(key), 2500);
    return back === val;
  } catch {
    return false;
  }
}

function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}
