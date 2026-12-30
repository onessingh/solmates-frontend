/**
 * SOLMATES API Client - Complete Fixed Version
 * REMOVED: Custom cache-control headers causing CORS issues
 */

/* ========== CONSOLE BLACKOUT DISABLED (Allows Debugging) ========== */
/*
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
  const dummy = () => {};
  console.log = dummy;
  console.debug = dummy;
  console.info = dummy;
  console.warn = dummy;
  console.error = dummy;
  console.table = dummy;
  console.time = dummy;
  console.timeEnd = dummy;
}
*/

/* ========== INSPECTOR BLOCKER DISABLED (Allows F12 / Right-Click) ========== */
/*
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
  document.addEventListener('keydown', function(e) {
    if (e.keyCode == 123) { // F12
      e.preventDefault();
      return false;
    }
    if (e.ctrlKey && e.shiftKey && (e.keyCode == 73 || e.keyCode == 74)) { // Ctrl+Shift+I or J
      e.preventDefault();
      return false;
    }
    if (e.ctrlKey && e.keyCode == 85) { // Ctrl+U (View Source)
      e.preventDefault();
      return false;
    }
  });
  document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
    return false;
  });
}
*/

const _API_CONFIG_ERROR_MSG = 'âŒ PRODUCTION_API_URL not configured! Edit config.js and set window.PRODUCTION_API_URL to your backend URL.';

const getAPIBaseURL = () => {
  if (window.API_CONFIG && window.API_CONFIG.baseURL) {
    return window.API_CONFIG.baseURL;
  }

  const hostname = window.location.hostname;

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:3000/api';
  }

  if (!window.PRODUCTION_API_URL || window.PRODUCTION_API_URL === 'YOUR_BACKEND_URL_HERE/api') {
    console.error(_API_CONFIG_ERROR_MSG);

    const showConfigError = () => {
      if (!document.body) return;
      document.body.innerHTML = `
        <div style="
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          text-align: center;
          font-family: Arial, sans-serif;
          padding: 40px;
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
          max-width: 500px;
        ">
          <div style="font-size: 64px; margin-bottom: 20px;">âš ï¸</div>
          <h2 style="color: #dc3545; margin-bottom: 16px;">Configuration Error</h2>
          <p style="color: #666; margin-bottom: 24px;">
            The application is not properly configured for production.
          </p>
          <div style="
            background: #f8f9fa;
            border-left: 4px solid #dc3545;
            padding: 16px;
            text-align: left;
            border-radius: 4px;
            margin-bottom: 24px;
          ">
            <strong>Administrator:</strong> Edit <code>config.js</code> and set
            <code>PRODUCTION_API_URL</code> to your backend URL.
          </div>
          <p style="color: #999; font-size: 14px;">
            For assistance, contact the system administrator.
          </p>
        </div>
      `;
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', showConfigError);
    } else {
      showConfigError();
    }

    return '__UNCONFIGURED__';
  }

  return window.PRODUCTION_API_URL;
};

const API_BASE_URL = getAPIBaseURL();
// [v116.4] Reduced from 60s to 10s â€” 60s caused 3-4 min mobile freeze on Render cold starts
const REQUEST_TIMEOUT = 25000;

class SolmatesAPI {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.adminToken = localStorage.getItem('solmates_admin_token');
    this.inFlightRequests = new Map();
    this.ttlCache = new Map(); // 30s Short Memory TTL Cache
    this._cacheClear(''); // Wipe old sessionStorage/local cache on client init

    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      console.log('✅ API Client initialized:', this.baseURL);
    }
    if (window.SOL_CACHE && typeof window.SOL_CACHE.applySnapshot === 'function') {
      window.SOL_CACHE.applySnapshot();
    }
  }

  isReady() {
    return true; // Constructor is synchronous, it's ready once instantiated
  }

  /**
   * v83.32: Persistent Device Fingerprint
   */
  getDeviceId() {
    let deviceId = localStorage.getItem('solmates_device_id');
    if (!deviceId) {
      deviceId = 'sol_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem('solmates_device_id', deviceId);
    }
    return deviceId;
  }

  // ========== CORE REQUEST METHOD ==========
  async request(endpoint, options = {}, timeoutMs = REQUEST_TIMEOUT) {
    const method = (options.method || 'GET').toUpperCase();
    if (method === 'GET' && !options.force) {
      const reqKey = `${endpoint}`;
      
      // 1. Check Short TTL Cache (3s for normal users, 0s for Admins)
      const isLoggedAdmin = !!(this.adminToken || localStorage.getItem('solmates_admin_token'));
      const cached = this.ttlCache.get(reqKey);
      if (!isLoggedAdmin && cached && (Date.now() - cached.timestamp < 3000)) {
        return Promise.resolve(cached.data);
      }

      // 2. Check In-Flight Request Deduplication
      if (this.inFlightRequests.has(reqKey)) {
        return this.inFlightRequests.get(reqKey);
      }

      const reqPromise = this._executeRequest(endpoint, options, timeoutMs)
        .then(data => {
          this.ttlCache.set(reqKey, { timestamp: Date.now(), data });
          return data;
        })
        .finally(() => {
          this.inFlightRequests.delete(reqKey);
        });

      this.inFlightRequests.set(reqKey, reqPromise);
      return reqPromise;
    }

    // Mutations (POST/PUT/DELETE) clear short TTL cache and in-flight requests AFTER mutation completes
    if (method !== 'GET') {
      const result = await this._executeRequest(endpoint, options, timeoutMs);
      this.ttlCache.clear();
      this.inFlightRequests.clear();
      if (typeof this._cacheClear === 'function') {
        this._cacheClear('');
      }
      return result;
    }

    return this._executeRequest(endpoint, options, timeoutMs);
  }

  async _executeRequest(endpoint, options = {}, timeoutMs = REQUEST_TIMEOUT) {
    if (this.baseURL === '__UNCONFIGURED__') {
      throw new Error('API not configured. Please check configuration.');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    let storedToken = localStorage.getItem('solmates_admin_token') || this.adminToken || '';
    if (storedToken) {
      storedToken = storedToken.trim();
      if ((storedToken.startsWith('"') && storedToken.endsWith('"')) || (storedToken.startsWith("'") && storedToken.endsWith("'"))) {
        storedToken = storedToken.slice(1, -1).trim();
      }
      storedToken = storedToken.replace(/^Bearer\s+/i, '').trim();
    }
    this.adminToken = (storedToken && storedToken !== 'null' && storedToken !== 'undefined') ? storedToken : null;

    const isGet = !options.method || options.method.toUpperCase() === 'GET';
    const isMutation = !isGet;

    if (this.adminToken && !options.skipAuth) {
      headers['Authorization'] = `Bearer ${this.adminToken}`;
    }

    let url = `${this.baseURL}${endpoint}`;

    const config = {
      ...options,
      headers,
      signal: controller.signal,
    };

    if (isGet) {
      // Force all browser requests to revalidate with Cloudflare Edge instead of caching on device disk
      config.cache = 'no-cache';
      headers['Cache-Control'] = 'no-cache';
      headers['Pragma'] = 'no-cache';

      const isLoggedAdmin = !!(this.adminToken || localStorage.getItem('solmates_admin_token'));
      if (options.adminForce || isLoggedAdmin) {
        url += (url.includes('?') ? '&' : '?') + 'admin_force=true';
      }
    }

    try {
      const response = await fetch(url, config);
      clearTimeout(timeoutId);

      let data;
      const rawText = await response.text();
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (_) {
        data = { error: rawText || `HTTP ${response.status}` };
      }

      if (!response.ok) {
        // [Auto-Failover] If primary backend fails (502, 503, 504, 520-524), switch to backup and retry
        const isBackendDown = [502, 503, 504, 520, 521, 522, 523, 524].includes(response.status);
        if (isBackendDown && window.BACKEND_SECONDARY_URL && !url.includes(window.BACKEND_SECONDARY_URL)) {
          console.warn(`[Solmates API] Primary backend returned ${response.status}. Switching to backup: ${window.BACKEND_SECONDARY_URL}`);
          this.baseURL = `${window.BACKEND_SECONDARY_URL}/api`;
          window.PRODUCTION_API_URL = this.baseURL;
          window.RENDER_BACKEND_URL = window.BACKEND_SECONDARY_URL;
          try { sessionStorage.setItem('solmates_active_backend', window.BACKEND_SECONDARY_URL); } catch(_) {}
          let retryUrl = `${this.baseURL}${endpoint}`;
          if (isGet && (options.adminForce || isLoggedAdmin)) {
            retryUrl += (retryUrl.includes('?') ? '&' : '?') + 'admin_force=true';
          }
          const retryRes = await fetch(retryUrl, { ...config, signal: undefined });
          let retryData;
          const retryRaw = await retryRes.text();
          try { retryData = retryRaw ? JSON.parse(retryRaw) : {}; } catch (_) { retryData = { error: retryRaw || `HTTP ${retryRes.status}` }; }
          if (retryRes.ok) return retryData;
          data = retryData;
          response = retryRes;
        }

        let errorMsg = data.error || 'API request failed';
        if (data.details) {
          if (Array.isArray(data.details)) {
            errorMsg += ' â€” ' + data.details.map(d => d.message || d).join('; ');
          } else if (typeof data.details === 'string') {
            errorMsg += ' â€” ' + data.details;
          }
        }

        const error = new Error(errorMsg);
        error.status = response.status;
        error.details = data.details;

        if (response.status === 401) {
          this.adminToken = null;
          localStorage.removeItem('solmates_admin_token');
          localStorage.removeItem('solmates_admin_logged_in');

          if (window.location.pathname.includes('/admin/')) {
            alert('Session expired. Please login again.');
            window.location.href = '/';
          }
        }

        throw error;
      }

      if (options.method && options.method.toUpperCase() !== 'GET') {
        const isSolMutation = endpoint && (endpoint.startsWith('/sol') || endpoint.includes('/recycle-bin/restore'));
        if (isSolMutation) {
          if (window.SOL_CACHE && typeof window.SOL_CACHE.clear === 'function') {
            window.SOL_CACHE.clear();
            window.SOL_CACHE.prefetch(true);
          }
          try {
            localStorage.setItem('_sol_admin_mutation', String(Date.now()));
          } catch (e) {}
        }
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);
      // [Auto-Failover] Network error / timeout on primary backend
      if (window.BACKEND_SECONDARY_URL && !url.includes(window.BACKEND_SECONDARY_URL)) {
        console.warn(`[Solmates API] Primary backend error (${error.message}). Retrying on backup: ${window.BACKEND_SECONDARY_URL}`);
        this.baseURL = `${window.BACKEND_SECONDARY_URL}/api`;
        window.PRODUCTION_API_URL = this.baseURL;
        window.RENDER_BACKEND_URL = window.BACKEND_SECONDARY_URL;
        try { sessionStorage.setItem('solmates_active_backend', window.BACKEND_SECONDARY_URL); } catch(_) {}
        let retryUrl = `${this.baseURL}${endpoint}`;
        if (isGet && (options.adminForce || isLoggedAdmin)) {
          retryUrl += (retryUrl.includes('?') ? '&' : '?') + 'admin_force=true';
        }
        try {
          const retryRes = await fetch(retryUrl, { ...config, signal: undefined });
          let retryData;
          const retryRaw = await retryRes.text();
          try { retryData = retryRaw ? JSON.parse(retryRaw) : {}; } catch (_) { retryData = { error: retryRaw || `HTTP ${retryRes.status}` }; }
          if (retryRes.ok) return retryData;
          throw new Error(retryData.error || `HTTP ${retryRes.status}`);
        } catch (retryErr) {
          throw retryErr;
        }
      }
      if (error.name === 'AbortError') {
        throw new Error('Request timeout - please try again');
      }
      throw error;
    }
  }

  // ========== FILE UPLOAD METHOD ==========
  async uploadFile(endpoint, formData, options = {}) {
    if (this.baseURL === '__UNCONFIGURED__') {
      throw new Error('API not configured. Please check configuration.');
    }

    const getTargetUrl = (base) => {
      const clean = (base || '').replace(/\/api\/?$/, '') || 'http://localhost:3000';
      return `${clean}/api${endpoint}`;
    };

    let url = getTargetUrl(this.baseURL || window.PRODUCTION_API_URL);
    const token = localStorage.getItem('solmates_admin_token');
    const headers = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      let response = await fetch(url, {
        method: options.method || 'POST',
        headers,
        body: formData
      });

      const isBackendDown = [502, 503, 504, 520, 521, 522, 523, 524].includes(response.status);
      if (isBackendDown && window.BACKEND_SECONDARY_URL && !url.includes(window.BACKEND_SECONDARY_URL)) {
        console.warn(`[Solmates Upload] Primary backend returned ${response.status}. Switching upload to backup: ${window.BACKEND_SECONDARY_URL}`);
        this.baseURL = `${window.BACKEND_SECONDARY_URL}/api`;
        window.PRODUCTION_API_URL = this.baseURL;
        window.RENDER_BACKEND_URL = window.BACKEND_SECONDARY_URL;
        try { sessionStorage.setItem('solmates_active_backend', window.BACKEND_SECONDARY_URL); } catch(_) {}
        url = getTargetUrl(this.baseURL);
        response = await fetch(url, {
          method: options.method || 'POST',
          headers,
          body: formData
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      if (window.SOL_CACHE && typeof window.SOL_CACHE.clear === 'function') {
        window.SOL_CACHE.clear();
        window.SOL_CACHE.prefetch(true);
      }

      return data;
    } catch (error) {
      if (window.BACKEND_SECONDARY_URL && !url.includes(window.BACKEND_SECONDARY_URL)) {
        console.warn(`[Solmates Upload] Primary backend error (${error.message}). Retrying upload on backup: ${window.BACKEND_SECONDARY_URL}`);
        this.baseURL = `${window.BACKEND_SECONDARY_URL}/api`;
        window.PRODUCTION_API_URL = this.baseURL;
        window.RENDER_BACKEND_URL = window.BACKEND_SECONDARY_URL;
        try { sessionStorage.setItem('solmates_active_backend', window.BACKEND_SECONDARY_URL); } catch(_) {}
        try {
          const backupUrl = getTargetUrl(this.baseURL);
          const retryRes = await fetch(backupUrl, {
            method: options.method || 'POST',
            headers,
            body: formData
          });
          const retryData = await retryRes.json();
          if (!retryRes.ok) throw new Error(retryData.error || 'Upload failed');
          return retryData;
        } catch (retryErr) {
          throw retryErr;
        }
      }
      console.error('Upload error:', error);
      throw error;
    }
  }

  // ========== ADMIN METHODS ==========
  async adminLogin(adminId, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ adminId, password }),
      skipAuth: true,
    });

    if (data.success) {
      this.adminToken = data.token;
      localStorage.setItem('solmates_admin_token', data.token);
      localStorage.setItem('solmates_admin_logged_in', 'true');
    }

    return data;
  }

  async verifyAdminToken() {
    if (!this.adminToken) return { valid: false };

    try {
      const data = await this.request('/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ token: this.adminToken }),
        skipAuth: true,
      });

      if (!data.valid) {
        this.adminToken = null;
        localStorage.removeItem('solmates_admin_token');
      }

      return data;
    } catch (error) {
      if (error.status === 401) {
        this.adminToken = null;
        localStorage.removeItem('solmates_admin_token');
        return { valid: false };
      }
      console.warn('Backend unreachable or temporarily blocked during token verify - keeping token');
      return { valid: true, networkError: true };
    }
  }

  async adminLogout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.adminToken = null;
      localStorage.removeItem('solmates_admin_token');
      localStorage.removeItem('solmates_admin_logged_in');
      localStorage.removeItem('homepage_admin_login');
      sessionStorage.removeItem('admin_session');
    }
  }

  isAdminLoggedIn() {
    let freshToken = localStorage.getItem('solmates_admin_token') || this.adminToken || '';
    if (freshToken) {
      freshToken = freshToken.trim();
      if ((freshToken.startsWith('"') && freshToken.endsWith('"')) || (freshToken.startsWith("'") && freshToken.endsWith("'"))) {
        freshToken = freshToken.slice(1, -1).trim();
      }
      freshToken = freshToken.replace(/^Bearer\s+/i, '').trim();
    }
    this.adminToken = (freshToken && freshToken !== 'null' && freshToken !== 'undefined') ? freshToken : null;
    return !!this.adminToken;
  }

  clearAdminSession() {
    this.adminToken = null;
    localStorage.removeItem('solmates_admin_token');
    localStorage.removeItem('solmates_admin_logged_in');
  }

  getAdminAuthHeader() {
    if (this.isAdminLoggedIn() && this.adminToken) {
      return { 'Authorization': `Bearer ${this.adminToken}` };
    }
    return {};
  }

  // ========== NOTIFICATION BROADCAST ==========
  async broadcastGreeting(title, message, semester) {
    return await this.request('/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify({ title, message, semester })
    }, 120000); // [Fix] 45 seconds timeout for backend cold starts
  }

  // ========== CONTENT METHODS ==========
  async getContent(type, semester = null, subject = null, folderId = null) {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (subject) params.append('subject', subject);
    if (folderId) params.append('folderId', folderId);

    const queryString = params.toString();
    const url = `/content/${type}${queryString ? '?' + queryString : ''}`;
    return await this.request(url);
  }

  async addContent(type, data, semester = null, subject = null) {
    return await this.request(`/admin/content/${type}`, {
      method: 'POST',
      body: JSON.stringify({ data, semester, subject }),
    });
  }

  async updateContent(type, id, data, semester = null, subject = null) {
    return await this.request(`/admin/content/${type}/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ data, semester, subject }),
    });
  }

  async deleteContent(type, id) {
    return await this.request(`/admin/content/${type}/${id}`, {
      method: 'DELETE',
    });
  }

  // ========== YOUTUBE METHODS ==========
  async getYouTubeVideos(semester = null, subject = null) {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (subject) params.append('subject', subject);

    const queryString = params.toString();
    return await this.request(`/youtube${queryString ? '?' + queryString : ''}`);
  }

  async addYouTubeVideo(videoData) {
    return await this.request('/admin/youtube', {
      method: 'POST',
      body: JSON.stringify(videoData),
    });
  }

  async updateYouTubeVideo(id, videoData) {
    return await this.request(`/admin/youtube/${id}`, {
      method: 'PUT',
      body: JSON.stringify(videoData),
    });
  }

  async deleteYouTubeVideo(id) {
    return await this.request(`/admin/youtube/${id}`, {
      method: 'DELETE',
    });
  }

  async importYouTubePlaylist(url, category, semester, folderId = null, createFolder = false, customFolderName = null, deleteOriginalId = null) {
    return await this.request('/sol/youtube/import-playlist', {
      method: 'POST',
      body: JSON.stringify({ url, category, semester, folderId, createFolder, customFolderName, deleteOriginalId }),
    });
  }

  async resortYouTubePlaylist(playlistUrl, category, semester, folderId = null) {
    return await this.request('/sol/youtube/resort-playlist', {
      method: 'POST',
      body: JSON.stringify({ playlistUrl, category, semester, folderId }),
    });
  }

  // ========== SEMESTER LINKS ==========
  async getSemesterLinks() {
    return await this.request('/semester-links');
  }

  async updateSemesterLink(semester, link, title = '') {
    const semStr = String(semester);
    const linkStr = (typeof link === 'object' && link !== null) ? (link.link || '') : String(link || '');
    return await this.request('/admin/semester-links', {
      method: 'POST',
      body: JSON.stringify({ semester: semStr, link: linkStr, title: title || '' }),
    });
  }

  async updateDriveLink(semester, linkData) {
    const semStr = String(semester);
    const linkStr = linkData === null ? 'null' : JSON.stringify(linkData);
    return await this.request('/admin/semester-links', {
      method: 'POST',
      body: JSON.stringify({ semester: `drive_${semStr}`, link: linkStr }),
    });
  }

  // â”€â”€ Cache helpers (30s TTL) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  getCache(key) {
    try {
      const raw = sessionStorage.getItem('solcache_v3_' + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || parsed.data._bulk) return null;
      // 15-second strict TTL check
      if (parsed.ts && (Date.now() - parsed.ts > 15000)) {
        sessionStorage.removeItem('solcache_v3_' + key);
        return null;
      }
      return parsed.data;
    } catch { return null; }
  }
  setCache(key, data) {
    if (!data) return;
    try { 
      sessionStorage.setItem('solcache_v3_' + key, JSON.stringify({ ts: Date.now(), data })); 
    } catch { }
  }
  _cacheClear(prefix) {
    try {
      if (this.ttlCache) this.ttlCache.clear();
      if (this.inFlightRequests) this.inFlightRequests.clear();
      const searchPrefix = prefix ? 'solcache_v3_' + prefix : 'solcache_v3_';
      if (this._ytIndexMem) this._ytIndexMem.clear();
      Object.keys(sessionStorage).forEach(k => { if (k.startsWith('sol_yt_index_')) sessionStorage.removeItem(k); });
      Object.keys(sessionStorage).forEach(k => {
        if (k.startsWith(searchPrefix)) sessionStorage.removeItem(k);
      });
      if (window.SOL_CACHE && typeof window.SOL_CACHE.clear === 'function') {
        window.SOL_CACHE.clear();
      }
    } catch (e) { console.warn('Cache clear error:', e); }
  }

  // ========== SOL METHODS ==========
  async getSOLContent(category, semester, folderId = null, skipCache = true) {
    const params = new URLSearchParams();
    if (folderId) params.append('folderId', folderId);
    const queryString = params.toString();
    const result = await this.request(`/sol/${category}/${semester}${queryString ? '?' + queryString : ''}`);
    return result;
  }

  // Scoped + cached YouTube search.
  // The old fallback scanned every category/semester/folder on every
  // search (hundreds of backend requests). Now search stays inside the
  // current category + semester (+ subject folder subtree when open),
  // builds a small index once, and reuses it from sessionStorage for
  // 15 minutes — repeat searches make zero backend requests.
  // The broken /sol/search/youtube endpoint (HTTP 500, route absent in
  // solmates-backend) is no longer called at all.
  async _ytSearchIndex(category, semester, folderId) {
    const TTL = 15 * 60 * 1000;
    const key = `sol_yt_index_v1044_${category}_${semester}_${folderId || 'root'}`;
    if (!this._ytIndexMem) this._ytIndexMem = new Map();
    const mem = this._ytIndexMem.get(key);
    if (mem && Date.now() - mem.ts < TTL) return mem.data;
    if (mem && mem.promise) return mem.promise;
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.data && Date.now() - parsed.ts < TTL) {
          this._ytIndexMem.set(key, parsed);
          return parsed.data;
        }
      }
    } catch (e) { /* ignore */ }

    const build = (async () => {
      // One folders request for this category+semester only.
      let allFolders = [];
      try {
        const r = await this.getSOLFolders(category, semester, null, false, true);
        allFolders = (r && r.data) ? r.data : [];
      } catch (e) { /* empty index */ }
      const clean = n => String(n || '').replace(/\[(FOLDER|TOPIC_FOLDER|HIDDEN|LOCKED)\]/gi, '').trim();
      // Scope: subject folder subtree when a folder is open, else the
      // whole current semester (never other semesters/categories).
      let scoped = allFolders;
      if (folderId) {
        const byParent = new Map();
        allFolders.forEach(f => {
          const p = String(f.parentId || '');
          if (!byParent.has(p)) byParent.set(p, []);
          byParent.get(p).push(f);
        });
        scoped = [];
        const queue = allFolders.filter(f => String(f.id) === String(folderId));
        const seen = new Set();
        while (queue.length) {
          const f = queue.shift();
          if (!f || seen.has(String(f.id))) continue;
          seen.add(String(f.id));
          scoped.push(f);
          (byParent.get(String(f.id)) || []).forEach(c => queue.push(c));
        }
        if (!scoped.length) scoped = [{ id: folderId, name: '' }];
      }
      const folders = scoped
        .filter(f => f && f.id && !String(f.name || '').includes('LOCKED'))
        .map(f => ({ id: f.id, name: f.name, parentId: f.parentId || null, isLocked: !!f.isLocked }));
      const videos = [];
      const seenVideo = new Set();
      const addVideos = (items, location) => {
        (items || []).forEach(v => {
          const k = `${v.id || ''}|${v.videoUrl || v.link || v.url || ''}|${location || ''}`;
          if (seenVideo.has(k)) return;
          seenVideo.add(k);
          videos.push({
            id: v.id, title: v.title || v.subject || '', subject: v.subject || '',
            videoUrl: v.videoUrl || v.link || v.url || '', location: location || ''
          });
        });
      };
      const jobs = folders.map(f => () =>
        this.getSOLContent(category, semester, f.id, false)
          .then(r => addVideos(r && r.data, clean(f.name)))
          .catch(() => {}));
      if (!folderId) {
        jobs.unshift(() => this.getSOLContent(category, semester, null, false)
          .then(r => addVideos(r && r.data, ''))
          .catch(() => {}));
      }
      // Parallel with a modest cap so first search is fast without
      // flooding the backend.
      for (let i = 0; i < jobs.length; i += 10) {
        await Promise.all(jobs.slice(i, i + 10).map(fn => fn()));
      }
      const data = { folders, videos };
      const entry = { ts: Date.now(), data };
      this._ytIndexMem.set(key, entry);
      try { sessionStorage.setItem(key, JSON.stringify(entry)); } catch (e) { /* quota */ }
      return data;
    })();
    this._ytIndexMem.set(key, { ts: 0, promise: build });
    try { return await build; }
    catch (e) { this._ytIndexMem.delete(key); throw e; }
  }

  // Frontend-only static search index (data/youtube-search-index.json),
  // served + cached by Cloudflare Pages. Normal searches make ZERO
  // backend requests. Regenerate with
  // scripts/generate-youtube-search-index.mjs after adding many videos;
  // forgetting is safe — a missing index falls back to the scoped
  // backend search above, and an index older than 7 days background-
  // merges fresh videos into the session cache.
  async _ytStaticIndex() {
    if (this._ytStaticMem) return this._ytStaticMem;
    if (this._ytStaticPromise) return this._ytStaticPromise;
    this._ytStaticPromise = (async () => {
      const res = await fetch('/data/youtube-search-index.json?v=v1044');
      if (!res.ok) throw new Error('index HTTP ' + res.status);
      const raw = await res.json();
      const folders = (raw.folders || []).map(f => ({
        id: f[0], name: f[1], parentId: f[2] || null, category: f[3], semester: f[4]
      }));
      const videos = (raw.videos || []).map(v => ({
        id: v[0], title: v[1], videoUrl: v[2], location: v[3],
        category: v[4], semester: v[5], folderId: v[6] || '', subject: v[7] || ''
      }));
      const data = { folders, videos, generatedAt: raw.generatedAt || null };
      this._ytStaticMem = data;
      return data;
    })();
    try { return await this._ytStaticPromise; }
    catch (e) { this._ytStaticPromise = null; throw e; }
  }

  async searchYouTubeContent(query, scope = {}) {
    const category = scope.category || 'youtube';
    const semester = scope.semester || 1;
    const folderId = scope.folderId || null;
    const tokens = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return { success: true, folders: [], videos: [] };
    const matches = (item) => {
      const hay = `${item.name || ''} ${item.title || ''} ${item.subject || ''} ${item.location || ''}`.toLowerCase();
      return tokens.every(t => hay.includes(t));
    };

    // Session-merged fresh videos (from a stale-index background refresh)
    let merged = null;
    try {
      const rawMerged = sessionStorage.getItem(`sol_yt_merged_v1044_${category}_${semester}_${folderId || 'root'}`);
      if (rawMerged) merged = JSON.parse(rawMerged);
    } catch (e) { /* ignore */ }

    try {
      const index = await this._ytStaticIndex();
      const inScope = (item) =>
        item.category === category && String(item.semester) === String(semester);
      let folders = index.folders.filter(inScope);
      let videos = index.videos.filter(inScope);
      if (folderId) {
        // Keep only the open subject folder's subtree.
        const byParent = new Map();
        folders.forEach(f => {
          const p = String(f.parentId || '');
          if (!byParent.has(p)) byParent.set(p, []);
          byParent.get(p).push(f);
        });
        const subtree = new Set();
        const queue = folders.filter(f => String(f.id) === String(folderId));
        while (queue.length) {
          const f = queue.shift();
          if (!f || subtree.has(String(f.id))) continue;
          subtree.add(String(f.id));
          (byParent.get(String(f.id)) || []).forEach(c => queue.push(c));
        }
        if (subtree.size) {
          folders = folders.filter(f => subtree.has(String(f.id)));
          videos = videos.filter(v => subtree.has(String(v.folderId || '')));
        }
      }
      if (merged && merged.videos) {
        const seen = new Set(videos.map(v => `${v.id}|${v.videoUrl}|${v.location}`));
        merged.videos.forEach(v => {
          const k = `${v.id}|${v.videoUrl}|${v.location}`;
          if (!seen.has(k)) { seen.add(k); videos.push(v); }
        });
      }
      // Stale index: refresh in background once, merge for next search.
      const age = index.generatedAt ? Date.now() - new Date(index.generatedAt).getTime() : Infinity;
      if (age > 7 * 24 * 60 * 60 * 1000 && !this._ytMergeStarted) {
        this._ytMergeStarted = true;
        this._ytSearchIndex(category, semester, folderId)
          .then(fresh => {
            try {
              sessionStorage.setItem(
                `sol_yt_merged_v1044_${category}_${semester}_${folderId || 'root'}`,
                JSON.stringify({ ts: Date.now(), videos: fresh.videos }));
            } catch (e) { /* quota */ }
          })
          .catch(() => {});
      }
      return {
        success: true,
        folders: folders.filter(matches),
        videos: videos.filter(matches),
        fallback: false,
        staticIndex: true,
        scoped: true
      };
    } catch (e) {
      // Index missing/unreachable: scoped + session-cached backend search.
      const index = await this._ytSearchIndex(category, semester, folderId);
      return {
        success: true,
        folders: index.folders.filter(matches),
        videos: index.videos.filter(matches),
        fallback: true,
        scoped: true
      };
    }
  }

  async addSOLItem(category, semester, data) {
    this._cacheClear(`content_${category}`);
    this._cacheClear(`folders_${category}`); // Clear folders too as a safeguard
    return await this.request(`/sol/${category}/${semester}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ========== FOLDER METHODS ==========
  async getSOLFolders(category, semester, parentId = null, skipCache = true, all = false) {
    const params = new URLSearchParams();
    if (parentId) params.append('parentId', parentId);
    if (all) params.append('all', 'true');
    const queryString = params.toString();
    const result = await this.request(`/sol/folders/${category}/${semester}${queryString ? '?' + queryString : ''}`);
    return result;
  }

  async addSOLFolder(folderData) {
    this._cacheClear('');
    try { localStorage.removeItem('solmates_mba_locks_cache'); } catch(e){}
    return await this.request('/sol/folders', {
      method: 'POST',
      body: JSON.stringify(folderData),
    });
  }

  async updateSOLFolder(id, folderData) {
    this._cacheClear('');
    try { localStorage.removeItem('solmates_mba_locks_cache'); } catch(e){}
    return await this.request(`/sol/folders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(folderData),
    });
  }

  async toggleSOLFolderLock(id) {
    this._cacheClear('');
    try { localStorage.removeItem('solmates_mba_locks_cache'); } catch(e){}
    if (window.SOL_CACHE && typeof window.SOL_CACHE.clear === 'function') {
      window.SOL_CACHE.clear();
    }
    return await this.request(`/sol/folders/${id}/lock`, {
      method: 'PUT'
    });
  }

  async deleteSOLFolder(id) {
    this._cacheClear('');
    try { localStorage.removeItem('solmates_mba_locks_cache'); } catch(e){}
    return await this.request(`/sol/folders/${id}`, {
      method: 'DELETE',
    });
  }



  async updateSOLItem(category, semester, id, data) {
    this._cacheClear(`content_${category}`);
    this._cacheClear(`folders_${category}`);
    return await this.request(`/sol/${category}/${semester}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSOLItem(category, semester, id) {
    this._cacheClear(`content_${category}`);
    this._cacheClear(`folders_${category}`);
    return await this.request(`/sol/${category}/${semester}/${id}`, {
      method: 'DELETE',
    });
  }

  async togglePinSOLItem(category, semester, id) {
    this._cacheClear('');
    return await this.request(`/sol/${category}/${semester}/${id}/pin`, {
      method: 'PUT',
    });
  }

  async reorderBulkSOL(type, ids, semester = 'all', category = null, folderId = null) {
    // [v88.9.x] Aggressive Cache Invalidation: Clear ALL SOL-related data!
    this._cacheClear(''); // Pass empty string to clear all 'solcache_*' keys
    return await this.request('/sol/reorder-bulk', {
      method: 'POST',
      body: JSON.stringify({ type, items: ids, semester, category, folderId }),
    });
  }

  // ========== PYQ INTELLIGENT ANALYZER ==========
  async getPyqAnalysis(semester, folderId) {
    return await this.request(`/sol/pyq-analyzer/${semester}/${folderId}`);
  }

  async generatePyqAnalysis(semester, folderId, payload = {}) {
    return await this.request(`/sol/pyq-analyzer/${semester}/${folderId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }, 180000); // 3 minutes timeout for AI analysis
  }

  async getSubjectPyqItems(semester, folderId) {
    return await this.request(`/sol/pyq-analyzer/${semester}/${folderId}/items`);
  }

  // ========== CHATBOT ==========
  async sendChatMessage(message, history = []) {
    return await this.request('/chatbot', {
      method: 'POST',
      body: JSON.stringify({ message, history, skipRag: true }),
      skipAuth: true,
    }, 120000);
  }

  // ========== RESUME BUILDER ==========
  async createResumeDraft(data, template) {
    return await this.request('/resume', {
      method: 'POST',
      body: JSON.stringify({ data, template }),
    });
  }

  async getResumeDraft(id) {
    return await this.request(`/resume/${id}`);
  }

  async updateResumeDraft(id, data, template) {
    return await this.request(`/resume/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ data, template }),
    });
  }

  async downloadResumePdf(id) {
    const base = this.baseURL || (window.PRODUCTION_API_URL || 'http://localhost:3000/api');
    const url = `${base}/resume/${id}/pdf`;
    const token = localStorage.getItem('solmates_admin_token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error('Failed to generate PDF');

    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  // ========== CAREER TEST METHODS ==========
  /**
   * Start a new career test
   */
  async startCareerTest(currentField, desiredField, experienceLevel) {
    return await this.request(`/career-test/start`, {
      method: 'POST',
      body: JSON.stringify({
        currentField: currentField || '',
        desiredField,
        expLevel: experienceLevel
      }),
    }, 120000);
  }

  /**
   * Submit answers for a career test
   */
  async submitCareerTest(sessionId, answers) {
    return await this.request(`/career-test/submit/${sessionId}`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  }

  /**
   * Get career test result
   */
  async getCareerTestResult(sessionId) {
    return await this.request(`/career-test/result/${sessionId}`);
  }

  /**
   * Analyze resume for career field detection
   */
  async analyzeResumeCareer(file) {
    const formData = new FormData();
    formData.append('resume', file);

    return await this.uploadFile('/career-test/analyze-resume', formData);
  }

  // ========== UNIFIED AI TOOLS METHODS ==========
  async generateAIToolData(toolType, userData = {}) {
    return await this.request('/ai-tools/generate', {
      method: 'POST',
      body: JSON.stringify({ toolType, ...userData }),
    }, 120000);
  }

  async submitAIToolResult(sessionId, answers) {
    return await this.request('/ai-tools/submit', {
      method: 'POST',
      body: JSON.stringify({ sessionId, answers }),
    }, 120000);
  }

  async explainAnswer(question, answer, context = 'General') {
    return await this.request('/ai-tools/explain', {
      method: 'POST',
      body: JSON.stringify({ question, answer, context }),
    }, 120000);
  }

  // ========== INTERVIEW METHODS ==========
  async startInterview(field, difficulty) {
    return await this.request('/interview/start', {
      method: 'POST',
      body: JSON.stringify({ field, difficulty }),
    }, 120000);
  }

  async analyzeResumeInterview(file) {
    const formData = new FormData();
    formData.append('resume', file);

    return await this.uploadFile('/interview/analyze-resume', formData);
  }

  async getInterviewQuestions(sessionId) {
    return await this.request(`/interview/questions?id=${sessionId}`);
  }

  async submitInterviewFeedback(sessionId, questionId, answer, rating) {
    return await this.request('/interview/feedback', {
      method: 'POST',
      body: JSON.stringify({ sessionId, questionId, answer, rating }),
    });
  }

  // ========== STUDY PLAN METHODS ==========
  async createStudyPlan(goals, availableHoursPerDay, examDate) {
    return await this.request('/study-plan', {
      method: 'POST',
      body: JSON.stringify({ goals, availableHoursPerDay, examDate }),
    });
  }

  async getStudyPlan(id) {
    return await this.request(`/study-plan/${id}`);
  }

  async updateStudyPlan(id, updates) {
    return await this.request(`/study-plan/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // ========== TOOLS METHODS ==========
  async removeBackground(file) {
    const formData = new FormData();
    formData.append('image', file);

    return await this.uploadFile('/tools/remove-background', formData);
  }

  async convertFile(file, operation) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('operation', operation);

    return await this.uploadFile('/tools/convert', formData);
  }

  async compressFile(file, level, options = {}) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('level', level || 'medium');

    if (options.targetWidth) formData.append('targetWidth', String(options.targetWidth));
    if (options.targetHeight) formData.append('targetHeight', String(options.targetHeight));
    if (options.scalePercent) formData.append('scalePercent', String(options.scalePercent));

    return await this.uploadFile('/tools/compress', formData);
  }

  // ========== PUSH NOTIFICATION METHODS (v83.0) ==========
  
  /**
   * Helper to convert VAPID public key
   */
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async subscribeToPush(semesters = null, force = false) {
    if (!semesters) {
        const savedSem = localStorage.getItem('solmates_active_semester');
        semesters = savedSem ? [savedSem] : ['all'];
    }
    
    const semArr = Array.isArray(semesters) ? semesters : [semesters];
    const payloadSig = JSON.stringify(semArr);
    const lastSubTime = localStorage.getItem('solmates_push_sub_time');
    const lastSubPayload = localStorage.getItem('solmates_push_sub_payload');

    if (!force && lastSubPayload === payloadSig && lastSubTime && (Date.now() - parseInt(lastSubTime, 10)) < 24 * 60 * 60 * 1000) {
      return { success: true, cached: true };
    }

    const deviceId = this.getDeviceId();
    const fcmToken = localStorage.getItem('solmates_fcm_token') || localStorage.getItem('sol_fcm_token');
    
    if (!fcmToken) {
        throw new Error('FCM Token not found. Notifications require the Android App.');
    }

    const res = await this.request('/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/dummy-' + fcmToken.substring(0, 32) },
        fcmToken: fcmToken,
        deviceId,
        semesters: semArr,
        metadata: {
          isApp: true,
          platform: navigator.platform,
          userAgent: navigator.userAgent
        }
      })
    });

    try {
      localStorage.setItem('solmates_push_sub_time', String(Date.now()));
      localStorage.setItem('solmates_push_sub_payload', payloadSig);
    } catch(e) {}

    return res;
  }

  async silentPushTokenRefresh() {
    const fcmToken = localStorage.getItem('solmates_fcm_token') || localStorage.getItem('sol_fcm_token');
    if (!fcmToken) return;
    try {
      let semesters = null;
      const savedSem = localStorage.getItem('sol_subscribed_sems');
      if (savedSem) {
        try { semesters = JSON.parse(savedSem); } catch (e) {}
      }
      await this.subscribeToPush(semesters);
    } catch (error) {
      console.warn('Silent push sync failed:', error);
    }
  }

  async unsubscribeFromPush() {
    const fcmToken = localStorage.getItem('solmates_fcm_token') || localStorage.getItem('sol_fcm_token');
    if (fcmToken) {
      return await this.request('/notifications/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fcm/send/dummy-' + fcmToken.substring(0, 32) })
      });
    }
    return { success: true };
  }

  async getPushSubscription() {
    return null;
  }


  // ========== RECYCLE BIN METHODS (v85.0) ==========
  async getRecycleBin() {
    return await this.request('/admin/recycle-bin');
  }

  async restoreFromBin(id) {
    // Clear caches to ensure restored items appear
    this._cacheClear('');
    return await this.request(`/admin/recycle-bin/restore/${id}`, {
      method: 'POST'
    });
  }

  async permanentDeleteFromBin(id) {
    return await this.request(`/admin/recycle-bin/${id}`, {
      method: 'DELETE'
    });
  }

  // ========== SITE SETTINGS METHODS ==========
  async getSiteSettings() {
    return await this.request('/sol/settings');
  }

  async updateSiteSettings(activeAcademicYear) {
    this._cacheClear('');
    return await this.request('/sol/settings', {
      method: 'POST',
      body: JSON.stringify({ activeAcademicYear })
    });
  }
}

// =====================================================
// Socket base URL builder
// =====================================================
window.getSocketBaseURL = function () {
  const apiURL = window.PRODUCTION_API_URL || 'http://localhost:3000/api';
  try {
    const url = new URL(apiURL);
    return url.origin;
  } catch (e) {
    if (window.RENDER_BACKEND_URL) return window.RENDER_BACKEND_URL;
    return window.location.origin;
  }
};

// Initialize global API client
window.solmatesAPI = new SolmatesAPI();

window.addConnectionStatusDot = function (socket) {
  if (!socket) return;

  const dot = document.createElement('div');
  dot.id = '_conn_status_dot';
  dot.title = 'Real-time connection status';
  dot.style.cssText = 'position:fixed;bottom:12px;right:12px;width:10px;height:10px;border-radius:50%;background:#ef4444;z-index:9999;transition:background 0.5s;box-shadow:0 0 0 2px rgba(255,255,255,0.8);';

  document.body.appendChild(dot);

  socket.on('connect', () => {
    dot.style.background = '#10b981';
    dot.title = 'Connected';
  });

  socket.on('disconnect', () => {
    dot.style.background = '#ef4444';
    dot.title = 'Disconnected';
  });

  socket.on('connect_error', () => {
    dot.style.background = '#f59e0b';
    dot.title = 'Connecting...';
  });

  if (socket.connected) dot.style.background = '#10b981';
};

// Global Real-Time Socket.IO Invalidation Hub (v105)
(function initGlobalSocketListener() {
  function startSocket(ioLib) {
    if (!ioLib) return;
    try {
      const socketUrl = window.getSocketBaseURL ? window.getSocketBaseURL() : (window.RENDER_BACKEND_URL || window.location.origin);
      const socket = ioLib(socketUrl, {
        transports: ['polling', 'websocket'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000
      });
      window._solGlobalSocket = socket;

      function handleInvalidation(payload) {
        if (window.SOL_CACHE && typeof window.SOL_CACHE.clear === 'function') {
          window.SOL_CACHE.clear();
          if (typeof window.SOL_CACHE.prefetch === 'function') {
            window.SOL_CACHE.prefetch(true);
          }
        }
        if (window.solmatesAPI && typeof window.solmatesAPI._cacheClear === 'function') {
          window.solmatesAPI._cacheClear('');
        }
        try {
          localStorage.removeItem('solmates_mba_locks_cache');
          localStorage.removeItem('_sol_all_content_data');
          localStorage.removeItem('_sol_all_content_etag');
          localStorage.removeItem('_sol_last_fetch_timestamp');
        } catch(e){}
        window.dispatchEvent(new CustomEvent('sol:locks-invalidated', { detail: payload }));
        window.dispatchEvent(new CustomEvent('sol:cache_invalidated', { detail: payload }));
        window.dispatchEvent(new CustomEvent('sol:content-updated', { detail: payload }));
      }

      socket.on('sol:cache_invalidated', handleInvalidation);
      socket.on('sol:locks-invalidated', handleInvalidation);
      socket.on('content:updated', handleInvalidation);
      socket.on('sol:updated', handleInvalidation);
    } catch(e) {}
  }

  // --- Universal Real-Time Live Re-Render Listener for ALL Database Pages ---
  const triggerPageRefresh = () => {
    try {
      if (typeof window.refreshSubjects === 'function') window.refreshSubjects();
      else if (typeof window.loadSubjects === 'function') window.loadSubjects(true);
      if (typeof window.loadContent === 'function') window.loadContent(true);
      if (typeof window.loadData === 'function') window.loadData();
      if (typeof window.loadNotifications === 'function') window.loadNotifications();
      if (typeof window.loadDataFromAPI === 'function') window.loadDataFromAPI();
      if (typeof window.loadAlerts === 'function') window.loadAlerts();
      if (typeof window.loadAwareness === 'function') window.loadAwareness();
    } catch (e) {}
  };

  window.addEventListener('sol:cache_invalidated', triggerPageRefresh);
  window.addEventListener('sol:content-updated', triggerPageRefresh);

  if (typeof window.io !== 'undefined') {
    startSocket(window.io);
  } else if (typeof document !== 'undefined' && document.head) {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.7.2/socket.io.js';
    s.onload = () => { if (typeof window.io !== 'undefined') startSocket(window.io); };
    document.head.appendChild(s);
  }
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SolmatesAPI };
}
// --- Push Notification Auto-Migration & Silent Resync (v3) ---
(async function() {
  setTimeout(async () => {
    try {
      const manual = localStorage.getItem('sol_subscribed_sems');
      const isEnabled = localStorage.getItem('sol_notif_enabled') === 'true';
      
      if (manual && isEnabled) {
        let uiSelected = JSON.parse(manual);
        let pushSelected = [...uiSelected];
        if (uiSelected.includes('all')) {
          pushSelected = ['all', '0', '1', '2', '3', '4'];
        } else {
          if (!pushSelected.includes('0')) pushSelected.push('0');
          // if (!pushSelected.includes('all')) pushSelected.push('all'); // Removed to respect user filters
        }

        // Silent Resync bounded to once per 7 days (604800000 ms)
        const lastSync = localStorage.getItem('sol_push_last_sync');
        const now = Date.now();
        if (!lastSync || now - parseInt(lastSync) > 604800000) {
          if (window.solmatesAPI && window.solmatesAPI.subscribeToPush) {
             await window.solmatesAPI.subscribeToPush(pushSelected).catch(() => null);
             localStorage.setItem('sol_push_last_sync', now.toString());
             console.log('[PUSH] Silent token resync completed.');
          }
        }

        if (typeof window.syncNativePushTags === 'function') {
          window.syncNativePushTags(pushSelected);
        }
        localStorage.setItem('sol_push_migrated_v3', 'true');
      }
    } catch (e) {
      console.warn('[PUSH] Migration/Resync skip:', e);
    }
  }, 2500);
})();




// --- SECURITY & ANTI-SCRAPING MODULE ---
(function() {
    // 1. Block Right Click
    document.addEventListener('contextmenu', event => event.preventDefault());

    // 2. Block Keyboard Shortcuts (F12, Ctrl+Shift+I/J/C, Ctrl+U)
    document.onkeydown = function(e) {
        if (e.keyCode === 123) return false; // F12
        if (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)) {
            return false; // Ctrl+Shift+I/J/C
        }
        if (e.ctrlKey && (e.keyCode === 85 || e.keyCode === 83)) {
            return false; // Ctrl+U (View Source), Ctrl+S (Save)
        }
    };

    // 3. DevTools freeze trap (slows down reverse engineering)
    setInterval(function() {
        const before = new Date().getTime();
        /* debugger trap removed */
        const after = new Date().getTime();
        if (after - before > 100) {
            // DevTools is open and paused the debugger
            // We can optionally clear the body or redirect
        }
    }, 2000);
})();

// --- STRICT ANTI-SCRAPING MODULE ---
(function() {
    // 1. Block Right Click
    document.addEventListener('contextmenu', event => event.preventDefault());

    // 2. Block Keyboard Shortcuts
    document.onkeydown = function(e) {
        if (e.keyCode === 123 || (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)) || (e.ctrlKey && (e.keyCode === 85 || e.keyCode === 83))) {
            return false;
        }
    };

    // 3. DevTools Detector (Size difference + Debugger Trap)
    const detect = function() {
        let devtoolsOpen = false;
        const threshold = 160;
        
        // Detect via screen size difference (DevTools takes up space)
        // DevTools size detection removed to fix Ctrl+ Zoom bugs

        // Detect via performance profile
        /* second trap removed */

        if (devtoolsOpen) {
            // Nuke the page completely if they try to bypass
            document.body.innerHTML = "<h1 style='color:red;text-align:center;margin-top:20%;'>Security Violation: Access Denied.</h1>";
            document.head.innerHTML = "";
            window.location.replace("about:blank");
        }
    };

    setInterval(detect, 1000);
})();


window.solmatesBadWords = ['fuck', 'shit', 'bitch', 'asshole', 'sex', 'porn', 'dick', 'pussy', 'slut', 'whore', 'cunt', 'bastard', 'chutiya', 'chutiye', 'chutya', 'madarchod', 'bhenchod', 'behenchod', 'bhenchodd', 'bsdk', 'bhosdike', 'bhosdi', 'randi', 'raand', 'gandu', 'gand', 'gaand', 'jhant', 'jhantu', 'kutta', 'kamina', 'harami', 'lover', 'fucker', 'motherfucker', 'bc', 'mc', '4uck', 'suck', 'xxx', 'xnxx', 'hamster', 'lund', 'lauda', 'lawda', 'lodu', 'loda', 'chod', 'chodu', 'mother', 'father', 'nude', 'naked', 'boobs', 'tits', 'booty', 'ass', 'chut', 'choot', 'chuut', 'bhur', 'muth', 'mutth', 'land', 'lannd', 'tatay', 'tatte', 'tatta', 'jhaant', 'hijra', 'chhakka', 'burbak', 'bhadwa', 'bhadwe', 'bhadwi', 'muthiya', 'mutthal', 'muthal', 'kutiya', 'kuttiya', 'kutti'];

window.solmatesCheckProfanity = function(text) {
    if(!text) return false;
    // Basic bad words
    let lowerText = text.toLowerCase()
        .replace(/0/g, 'o')
        .replace(/1/g, 'i')
        .replace(/3/g, 'e')
        .replace(/4/g, 'a')
        .replace(/5/g, 's')
        .replace(/@/g, 'a');
        
    // Deep match (don't allow word parts either if it's very short)
    for (let word of window.solmatesBadWords) {
        if (lowerText.includes(word)) {
            // Ignore false positives for 'chut' like 'chutney', 'parachute', 'shut'
            if (word === 'chut' && (lowerText.includes('chutney') || lowerText.includes('parachute') || lowerText === 'shut')) continue;
            if (word === 'ass' && (lowerText.includes('class') || lowerText.includes('pass') || lowerText.includes('glass') || lowerText.includes('mass') || lowerText.includes('assassin') || lowerText.includes('assign') || lowerText.includes('assist'))) continue;
            return true;
        }
    }
    return false;
};

window.solmatesPromptNickname = function() {
    let name = "";
    while(true) {
        name = prompt("Please enter your nickname to play:");
        if (!name) return null; // Cancelled
        name = name.trim();
        if (/[*#$!^%~@?&]/.test(name)) {
            alert("Characters like * # $ ! ^ % ~ @ ? & are not allowed.");
            continue;
        }
        if (window.solmatesCheckProfanity(name)) {
            alert("Please choose a clean and appropriate nickname.");
            continue;
        }
        if (name.length > 15) {
            alert("Nickname must be 15 characters or less.");
            continue;
        }
        return name;
    }
};







/* ========== SOLMATES UNIVERSAL AD LIFECYCLE ========== */
(function() {
    function initSolAdBanner() {
        const banners = document.querySelectorAll('.sol-ad-banner');
        if (!banners.length) return;

        banners.forEach(banner => {
            const ins = banner.querySelector('ins.adsbygoogle');
            if (!ins) return;

            if (!ins.getAttribute('data-adsbygoogle-status') && !ins.__adPushed) {
                const nextScript = ins.nextElementSibling;
                const hasInlineScript = nextScript && nextScript.tagName === 'SCRIPT' && nextScript.textContent.includes('adsbygoogle');
                if (!hasInlineScript) {
                    ins.__adPushed = true;
                    try {
                        (window.adsbygoogle = window.adsbygoogle || []).push({});
                    } catch(e) {}
                }
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSolAdBanner);
    } else {
        initSolAdBanner();
    }

    window.addEventListener('pageshow', function(event) {
        if (event.persisted) {
            initSolAdBanner();
        }
    });
})();
