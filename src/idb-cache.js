// IndexedDB Snapshot Mirror for ManageMoney (prevents 5MB localStorage quota loss)
(function initIdbSnapshotBridge() {
  const DB_NAME = 'mm_offline_db_v1';
  const STORE_NAME = 'snapshots';

  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('No IDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IDB open failed'));
    });
  }

  window.mmSaveIdbSnapshot = async function mmSaveIdbSnapshot(key, payload) {
    if (!key || !payload) return;
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ savedAt: Date.now(), data: payload }, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {}
  };

  window.mmLoadIdbSnapshot = async function mmLoadIdbSnapshot(key) {
    if (!key) return null;
    try {
      const db = await openDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return rec && rec.data ? rec.data : null;
    } catch {
      return null;
    }
  };

  window.mmSaveIdbQueue = async function mmSaveIdbQueue(queue) {
    return window.mmSaveIdbSnapshot('mm_pending_queue_v1', Array.isArray(queue) ? queue : []);
  };

  window.mmLoadIdbQueue = async function mmLoadIdbQueue() {
    const data = await window.mmLoadIdbSnapshot('mm_pending_queue_v1');
    return Array.isArray(data) ? data : [];
  };
})();
