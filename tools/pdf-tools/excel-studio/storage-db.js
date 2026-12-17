/**
 * SOLMATES Excel Studio - IndexedDB Local Workbook & Quiz Progress Persistence
 * Stores workbooks locally in the browser. Does NOT imply cloud sync across devices.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesExcelStorage = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DB_NAME = 'solmates_excel_studio_db';
  const DB_VERSION = 1;
  const STORE_WORKBOOKS = 'workbooks';
  const STORE_PROGRESS = 'progress';

  let _dbPromise = null;

  function openDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        return reject(new Error('IndexedDB is unavailable in this browser context.'));
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_WORKBOOKS)) {
          const store = db.createObjectStore(STORE_WORKBOOKS, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
          db.createObjectStore(STORE_PROGRESS, { keyPath: 'key' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error || new Error('Failed to open IndexedDB'));
    });
    return _dbPromise;
  }

  async function saveWorkbook(wb) {
    const record = {
      id: wb.id || ('wb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)),
      name: String(wb.name || 'Untitled Workbook').trim() || 'Untitled Workbook',
      updatedAt: Date.now(),
      createdAt: wb.createdAt || Date.now(),
      activeSheetIndex: wb.activeSheetIndex || 0,
      sheets: wb.sheets || [],
      charts: wb.charts || []
    };
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKBOOKS, 'readwrite');
      tx.objectStore(STORE_WORKBOOKS).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = (e) => reject(e.target.error || new Error('Save failed'));
    });
  }

  async function listWorkbooks() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKBOOKS, 'readonly');
      const req = tx.objectStore(STORE_WORKBOOKS).getAll();
      req.onsuccess = () => {
        const list = (req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(list);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function getWorkbook(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKBOOKS, 'readonly');
      const req = tx.objectStore(STORE_WORKBOOKS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function renameWorkbook(id, newName) {
    const existing = await getWorkbook(id);
    if (!existing) throw new Error('Workbook not found');
    existing.name = String(newName || existing.name).trim() || existing.name;
    return saveWorkbook(existing);
  }

  async function duplicateWorkbook(id) {
    const existing = await getWorkbook(id);
    if (!existing) throw new Error('Workbook not found');
    const copy = JSON.parse(JSON.stringify(existing));
    copy.id = 'wb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    copy.name = `${existing.name} (Copy)`;
    copy.createdAt = Date.now();
    return saveWorkbook(copy);
  }

  async function deleteWorkbook(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKBOOKS, 'readwrite');
      tx.objectStore(STORE_WORKBOOKS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function saveQuizProgress(progress) {
    const db = await openDB();
    const record = { key: 'quiz_state', updatedAt: Date.now(), data: progress };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROGRESS, 'readwrite');
      tx.objectStore(STORE_PROGRESS).put(record);
      tx.oncomplete = () => resolve(record.data);
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async function getQuizProgress() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_PROGRESS, 'readonly');
        const req = tx.objectStore(STORE_PROGRESS).get('quiz_state');
        req.onsuccess = () => resolve(req.result ? req.result.data : null);
        req.onerror = (e) => reject(e.target.error);
      });
    } catch (_) {
      return null;
    }
  }

  return {
    saveWorkbook,
    listWorkbooks,
    getWorkbook,
    renameWorkbook,
    duplicateWorkbook,
    deleteWorkbook,
    saveQuizProgress,
    getQuizProgress,
    LOCAL_STORAGE_NOTICE: 'Workbooks are saved locally inside this browser via IndexedDB. They do not sync across devices or browsers and will be cleared if browser site data is deleted. Always download important files as .XLSX backups.'
  };
}));
