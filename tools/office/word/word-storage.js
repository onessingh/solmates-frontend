/**
 * SOLMATES Word Studio - IndexedDB Persistence Manager
 * 100% local browser storage (no server sync).
 */
(function (global) {
  const DB_NAME = 'solmates_word_studio_db';
  const DB_VERSION = 1;
  const STORE_DOCS = 'documents';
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
        if (!db.objectStoreNames.contains(STORE_DOCS)) {
          const store = db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error || new Error('IndexedDB failed')); };
    });
    return dbPromise;
  }

  async function saveDoc(doc) {
    const db = await openDb();
    const clean = {
      id: doc.id || ('wd_' + Date.now()),
      name: String(doc.name || 'Untitled Document').trim() || 'Untitled Document',
      html: typeof doc.html === 'string' ? doc.html : '<p></p>',
      pageBg: doc.pageBg || '#ffffff',
      wordCount: Number(doc.wordCount || 0),
      charCount: Number(doc.charCount || 0),
      updatedAt: new Date().toISOString(),
      createdAt: doc.createdAt || new Date().toISOString()
    };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readwrite');
      tx.objectStore(STORE_DOCS).put(clean);
      tx.oncomplete = () => resolve(clean);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function getDoc(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readonly');
      const req = tx.objectStore(STORE_DOCS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function listDocs() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readonly');
      const req = tx.objectStore(STORE_DOCS).getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        rows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(rows);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function deleteDoc(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readwrite');
      tx.objectStore(STORE_DOCS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function duplicateDoc(id) {
    const orig = await getDoc(id);
    if (!orig) return null;
    const copy = Object.assign({}, orig, {
      id: 'wd_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: orig.name + ' (Copy)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return saveDoc(copy);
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
    return 'Documents are saved locally inside this browser (IndexedDB). They work offline with zero server uploads, but will NOT sync across devices/browsers and may be cleared if browser site data is deleted. Always download important files as .DOCX or PDF.';
  }

  global.WordStorage = {
    saveDoc,
    getDoc,
    listDocs,
    deleteDoc,
    duplicateDoc,
    saveMeta,
    getMeta,
    getStorageNotice
  };
})(window);
