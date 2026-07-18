/* =====================================================================
   NEXA — Offline database layer (IndexedDB)
   A tiny promise-based wrapper. All business data is stored 100% locally
   so the POS keeps working with no internet connection.
   ===================================================================== */
const DB = (() => {
  const NAME = 'nexa_db';
  const VERSION = 1;
  const STORES = [
    'products', 'categories', 'sales', 'customers', 'suppliers',
    'expenses', 'stockMoves', 'users', 'purchases', 'payments', 'settings', 'logs'
  ];
  let _db = null;

  function open() {
    return new Promise((resolve, reject) => {
      if (_db) return resolve(_db);
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        STORES.forEach((s) => {
          if (!db.objectStoreNames.contains(s)) {
            const key = s === 'settings' ? 'key' : 'id';
            db.createObjectStore(s, { keyPath: key });
          }
        });
      };
      req.onsuccess = () => { _db = req.result; resolve(_db); };
      req.onerror = () => reject(req.error);
    });
  }

  function tx(store, mode = 'readonly') {
    return open().then((db) => db.transaction(store, mode).objectStore(store));
  }

  const api = {
    async put(store, val) {
      const os = await tx(store, 'readwrite');
      return new Promise((res, rej) => {
        const r = os.put(val); r.onsuccess = () => res(val); r.onerror = () => rej(r.error);
      });
    },
    async bulk(store, arr) {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction(store, 'readwrite');
        arr.forEach((v) => t.objectStore(store).put(v));
        t.oncomplete = () => res(true); t.onerror = () => rej(t.error);
      });
    },
    async get(store, id) {
      const os = await tx(store);
      return new Promise((res, rej) => {
        const r = os.get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
    },
    async all(store) {
      const os = await tx(store);
      return new Promise((res, rej) => {
        const r = os.getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error);
      });
    },
    async del(store, id) {
      const os = await tx(store, 'readwrite');
      return new Promise((res, rej) => {
        const r = os.delete(id); r.onsuccess = () => res(true); r.onerror = () => rej(r.error);
      });
    },
    async clear(store) {
      const os = await tx(store, 'readwrite');
      return new Promise((res, rej) => {
        const r = os.clear(); r.onsuccess = () => res(true); r.onerror = () => rej(r.error);
      });
    },
    // Settings helpers (key/value)
    async setting(key, val) {
      if (val === undefined) {
        const r = await api.get('settings', key); return r ? r.value : undefined;
      }
      return api.put('settings', { key, value: val });
    },
    // Full backup / restore
    async exportAll() {
      const out = { meta: { app: 'Nexa', version: VERSION, exportedAt: Date.now() }, data: {} };
      for (const s of STORES) out.data[s] = await api.all(s);
      return out;
    },
    async importAll(json) {
      for (const s of STORES) {
        if (!json.data[s]) continue;
        await api.clear(s);
        await api.bulk(s, json.data[s]);
      }
      return true;
    },
    async wipe() { for (const s of STORES) await api.clear(s); return true; },
    stores: STORES
  };
  return api;
})();
window.DB = DB;
