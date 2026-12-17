/**
 * SOLMATES PowerPoint Studio - IndexedDB Persistence Manager
 * 100% local browser storage (no server sync).
 */
(function (global) {
  const DB_NAME = 'solmates_ppt_studio_db';
  const DB_VERSION = 1;
  const STORE_DECKS = 'decks';
  const STORE_META = 'meta';

  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB is not supported in this browser.'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_DECKS)) {
          const store = db.createObjectStore(STORE_DECKS, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error || new Error('IndexedDB failed'));
    });
    return dbPromise;
  }

  async function saveDeck(deck) {
    const db = await openDb();
    const clean = {
      id: deck.id || ('pp_' + Date.now()),
      name: String(deck.name || 'Untitled Presentation').trim() || 'Untitled Presentation',
      themeId: deck.themeId || 'navy',
      slides: Array.isArray(deck.slides) ? deck.slides : [],
      updatedAt: new Date().toISOString(),
      createdAt: deck.createdAt || new Date().toISOString()
    };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      tx.objectStore(STORE_DECKS).put(clean);
      tx.oncomplete = () => resolve(clean);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function getDeck(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readonly');
      const req = tx.objectStore(STORE_DECKS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function listDecks() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readonly');
      const req = tx.objectStore(STORE_DECKS).getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        rows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(rows);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function deleteDeck(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      tx.objectStore(STORE_DECKS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function duplicateDeck(id) {
    const orig = await getDeck(id);
    if (!orig) return null;
    const copy = JSON.parse(JSON.stringify(orig));
    copy.id = 'pp_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    copy.name = orig.name + ' (Copy)';
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = new Date().toISOString();
    return saveDeck(copy);
  }

  async function saveMeta(key, value) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({ key, value });
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function getMeta(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  function getStorageNotice() {
    return 'Presentations are saved locally inside this browser (IndexedDB). Zero backend server upload is used. Files do NOT sync across devices/browsers — always download important decks as .PPTX or PDF.';
  }

  global.PptStorage = {
    saveDeck,
    getDeck,
    listDecks,
    deleteDeck,
    duplicateDeck,
    saveMeta,
    getMeta,
    getStorageNotice
  };
})(window);
