
// [Fix] Bypass Web Push permission checks in Native App to force Native Firebase flow
(function() {
  try {
    const isTWA = window.matchMedia('(display-mode: standalone)').matches || 
                  (typeof window.isMedianApp === 'function' && window.isMedianApp()) || 
                  !!localStorage.getItem('solmates_fcm_token') || 
                  document.referrer.includes('android-app://');
    if (isTWA) {
      if (typeof window.Notification === 'undefined') window.Notification = {};
      window.Notification.requestPermission = function() { return Promise.resolve('granted'); };
      Object.defineProperty(Notification, 'permission', { get: () => 'granted', configurable: true });
    }
  } catch(e) {}
})();

// Robust Storage Fallback (v113.6)
(function() {
  let storageSupported = true;
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
  } catch (e) {
    storageSupported = false;
  }

  if (!storageSupported) {
    console.warn('[STORAGE] localStorage/sessionStorage is blocked or throwing. Falling back to memory storage.');
    const createMemoryStorage = () => {
      const store = {};
      return {
        getItem: function(key) {
          return key in store ? store[key] : null;
        },
        setItem: function(key, value) {
          store[key] = String(value);
        },
        removeItem: function(key) {
          delete store[key];
        },
        clear: function() {
          for (let key in store) delete store[key];
        },
        key: function(index) {
          const keys = Object.keys(store);
          return keys[index] || null;
        },
        get length() {
          return Object.keys(store).length;
        }
      };
    };

    try {
      Object.defineProperty(window, 'localStorage', {
        value: createMemoryStorage(),
        writable: true,
        configurable: true
      });
      Object.defineProperty(window, 'sessionStorage', {
        value: createMemoryStorage(),
        writable: true,
        configurable: true
      });
    } catch (err) {
      // Direct assignment fallback
      try {
        window.localStorage = createMemoryStorage();
        window.sessionStorage = createMemoryStorage();
      } catch (err2) {
        console.error('[STORAGE] Critical: Could not redefine storage objects', err2);
      }
    }
  }
  // Define backward compatibility aliases
  window.safeStorage = window.localStorage;
  window.safeSessionStorage = window.sessionStorage;
})();
window.SOL_APP_VERSION = '138.0';

// Completely hide dark mode from printers
window.addEventListener('beforeprint', function() {
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = 'light';
    const darkStyle = document.getElementById('solmates-dark-style');
    if (darkStyle) darkStyle.disabled = true;
});
window.addEventListener('afterprint', function() {
    const savedTheme = localStorage.getItem('solmates_theme');
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.style.colorScheme = 'dark';
        const darkStyle = document.getElementById('solmates-dark-style');
        if (darkStyle) darkStyle.disabled = false;
    }
});
// Floating Mobile Debug Console (v113.2)
(function() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('debug') === 'true' || localStorage.getItem('solmates_debug') === 'true') {
    localStorage.setItem('solmates_debug', 'true');
    
    // Create UI overlay
    const container = document.createElement('div');
    container.id = 'sol-debug-console';
    container.style = 'position:fixed;bottom:0;left:0;right:0;height:180px;background:rgba(0,0,0,0.85);color:#00ff00;font-family:monospace;font-size:10px;overflow-y:auto;z-index:999999;padding:10px;border-top:2px solid #ff3b30;pointer-events:auto;user-select:text !important;-webkit-user-select:text !important;';
    
    const header = document.createElement('div');
    header.style = 'font-weight:bold;margin-bottom:5px;color:#ff9500;display:flex;justify-content:space-between;';
    header.innerHTML = '<span>SOLMATES DEBUG CONSOLE</span><button onclick="localStorage.removeItem(\'solmates_debug\');document.getElementById(\'sol-debug-console\').remove();" style="background:red;color:white;border:none;padding:2px 5px;cursor:pointer;">Disable</button>';
    container.appendChild(header);
    
    const logList = document.createElement('div');
    logList.id = 'sol-debug-logs';
    container.appendChild(logList);
    
    const appendToLogs = (text, color) => {
      const p = document.createElement('p');
      p.style.color = color;
      p.style.margin = '2px 0';
      p.style.whiteSpace = 'pre-wrap';
      p.innerText = text;
      logList.appendChild(p);
      container.scrollTop = container.scrollHeight;
    };
    
    if (document.body) {
      document.body.appendChild(container);
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        document.body.appendChild(container);
      });
    }
    
    const origLog = console.log;
    const origError = console.error;
    const origWarn = console.warn;
    
    window.onerror = function(msg, url, lineNo, columnNo, error) {
      appendToLogs('[CRASH] ' + msg + '\n  at ' + url + ':' + lineNo + ':' + (columnNo || 0), '#ff3b30');
      if (origError) origError(msg, url, lineNo);
      return false;
    };
    
    console.error = function(...args) {
      appendToLogs('[ERROR] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '), '#ff9500');
      if (origError) origError.apply(console, args);
    };

    console.warn = function(...args) {
      appendToLogs('[WARN] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '), '#ffcc00');
      if (origWarn) origWarn.apply(console, args);
    };

    console.log = function(...args) {
      appendToLogs('[LOG] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '), '#00ff00');
      if (origLog) origLog.apply(console, args);
    };
  }
})();

/**
 * SOLMATES Production API Configuration
 * HIGH FIX #4: Environment-based configuration for production deployment
 * 
 * =============================================================================
 * DEPLOYMENT INSTRUCTIONS - READ CAREFULLY BEFORE DEPLOYING
 * =============================================================================
 * 
 * 1. BEFORE DEPLOYMENT: Replace 'YOUR_BACKEND_URL_HERE' with your actual backend URL
 * 2. Include this file BEFORE api-client.js in ALL HTML files
 * 3. Ensure the URL does NOT have a trailing slash
 * 
 * =============================================================================
 * EXAMPLE CONFIGURATIONS
 * =============================================================================
 * 
 * Render.com:
 *   window.PRODUCTION_API_URL = 'YOUR_BACKEND_URL_HERE/api';
 * 
 * Heroku:
 *   window.PRODUCTION_API_URL = 'https://solmates-api.herokuapp.com/api';
 * 
 * Railway:
 *   window.PRODUCTION_API_URL = 'https://solmates-backend.up.railway.app/api';
 * 
 * AWS/DigitalOcean/Custom:
 *   window.PRODUCTION_API_URL = 'https://api.solmates.com/api';
 * 
 * Vercel with Proxy (requires vercel.json configuration):
 *   window.PRODUCTION_API_URL = '/api';
 * 
 * =============================================================================
 * CONFIGURATION
 * =============================================================================
 */

// âš ï¸  REPLACE THIS WITH YOUR ACTUAL BACKEND URL BEFORE DEPLOYMENT
// Examples:
// - Render: 'https://solmates-backend-w27e.onrender.com/api'
// - Heroku: 'https://solmates-api.herokuapp.com/api'
// - Railway: 'https://solmates-backend.up.railway.app/api'

// Production backend URLs — Cloudflare Verified Custom Domains
window.BACKEND_PRIMARY_URL = 'https://api.solmates.in';
window.BACKEND_SECONDARY_URL = 'https://api-backup.solmates.in';

// Smart Active Backend Resolution
(function() {
  function getActiveBackend() {
    try {
      const saved = sessionStorage.getItem('solmates_active_backend');
      if (saved && (saved === window.BACKEND_SECONDARY_URL || saved === window.BACKEND_PRIMARY_URL)) {
        return saved;
      }
    } catch(e) {}
    return window.BACKEND_PRIMARY_URL;
  }

  function setActiveBackend(backendUrl) {
    try {
      sessionStorage.setItem('solmates_active_backend', backendUrl);
    } catch(e) {}
    window.RENDER_BACKEND_URL = backendUrl;
    window.PRODUCTION_API_URL = backendUrl + '/api';
    if (window.solmatesAPI) {
      window.solmatesAPI.baseURL = backendUrl + '/api';
    }
  }

  const initialActive = getActiveBackend();
  window.PRODUCTION_API_URL = initialActive + '/api';
  window.RENDER_BACKEND_URL = initialActive;

  // Background recovery probe: If currently on backup backend, check if primary is back up every 3 minutes
  if (initialActive === window.BACKEND_SECONDARY_URL) {
    setTimeout(async function probePrimaryRecovery() {
      try {
        const probeRes = await fetch(`${window.BACKEND_PRIMARY_URL}/api/live?_probe=${Date.now()}`, { cache: 'no-store' });
        if (probeRes.ok) {
          console.log('[Solmates Recovery] Primary backend is healthy again. Resuming primary backend.');
          setActiveBackend(window.BACKEND_PRIMARY_URL);
          return;
        }
      } catch(e) {}
      setTimeout(probePrimaryRecovery, 180000);
    }, 180000);
  }

  // Global Transparent Fetch Interceptor for Instant Failover (Primary -> Secondary)
  if (typeof window.fetch === 'function') {
    const origFetch = window.fetch;
    window.fetch = async function(resource, init) {
      let urlStr = '';
      if (typeof resource === 'string') {
        urlStr = resource;
      } else if (resource && resource.url) {
        urlStr = resource.url;
      }

      const isApiCall = urlStr.startsWith('/api/') || 
                         urlStr.includes('api.solmates.in') || 
                         urlStr.includes('api-backup.solmates.in');

      if (!isApiCall) {
        return origFetch.apply(this, arguments);
      }

      const currentActive = getActiveBackend();

      // If already on backup, route relative or primary calls directly to backup
      let targetUrl = urlStr;
      if (targetUrl.startsWith('/api/')) {
        targetUrl = `${currentActive}${targetUrl}`;
      } else if (currentActive === window.BACKEND_SECONDARY_URL && targetUrl.includes(window.BACKEND_PRIMARY_URL)) {
        targetUrl = targetUrl.replace(window.BACKEND_PRIMARY_URL, window.BACKEND_SECONDARY_URL);
      }

      const makeRequest = (u) => {
        if (typeof resource === 'string') {
          return origFetch.call(this, u, init);
        } else {
          return origFetch.call(this, new Request(u, init || resource));
        }
      };

      try {
        const response = await makeRequest(targetUrl);

        // Check if primary backend failed (502, 503, 504, 521-524)
        const isBackendSuspendedOrDown = [502, 503, 504, 520, 521, 522, 523, 524].includes(response.status);
        if (isBackendSuspendedOrDown && targetUrl.includes(window.BACKEND_PRIMARY_URL) && window.BACKEND_SECONDARY_URL) {
          console.warn(`[Solmates Auto-Failover] Primary returned HTTP ${response.status}. Switching to backup: ${window.BACKEND_SECONDARY_URL}`);
          setActiveBackend(window.BACKEND_SECONDARY_URL);
          const fallbackUrl = targetUrl.replace(window.BACKEND_PRIMARY_URL, window.BACKEND_SECONDARY_URL);
          return await makeRequest(fallbackUrl);
        }

        return response;
      } catch (networkErr) {
        // Network timeout / connection drop
        if (targetUrl.includes(window.BACKEND_PRIMARY_URL) && window.BACKEND_SECONDARY_URL) {
          console.warn(`[Solmates Auto-Failover] Primary network error (${networkErr.message}). Switching to backup: ${window.BACKEND_SECONDARY_URL}`);
          setActiveBackend(window.BACKEND_SECONDARY_URL);
          const fallbackUrl = targetUrl.replace(window.BACKEND_PRIMARY_URL, window.BACKEND_SECONDARY_URL);
          return await makeRequest(fallbackUrl);
        }
        throw networkErr;
      }
    };
  }
})();

// For local development, comment out the line above and api-client.js
// will auto-detect localhost:3000 automatically.

// For local development, this will auto-detect localhost
// For production, you MUST set the URL above

/**
 * Alternative: Set via window.API_CONFIG for advanced configuration
 * 
 * window.API_CONFIG = {
 *   baseURL: 'https://api.solmates.com/api',
 *   timeout: 30000
 * };
 */

/**
 * =============================================================================
 * DEPLOYMENT VERIFICATION
 * =============================================================================
 * 
 * After deployment, verify:
 * 1. Open browser developer console
 * 2. Check for errors related to API calls
 * 3. Verify content loads dynamically
 * 4. Test admin login
 * 5. No CORS errors appear
 * 
 * If you see "PRODUCTION_API_URL not configured" error:
 *   â†’ You forgot to update this file with your backend URL
 * 
 * If you see CORS errors:
 *   â†’ Check backend FRONTEND_URL environment variable matches your frontend domain
 * 
 * =============================================================================
 */


// ========== NUCLEAR LOCKDOWN MODE (v89.0 Security) ========== 

// 1. SILENCE CONSOLE: Wipe all logs so they don't see any data
if (false) { // Set to true for production
    if (typeof console !== "undefined") {
        const dummy = () => {};
        console.log = dummy;
        console.warn = dummy;
        console.error = dummy;
        console.info = dummy;
        console.debug = dummy;
    }
}

// 2. BLOCK INSPECTION SHORTCUTS & RIGHT CLICK
if (typeof document !== "undefined") {
    // Disable Right Click
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Disable Selection (Total Lockdown v112.0)
    document.onselectstart = (e) => e.preventDefault();
    if (document.body) {
        document.body.onselectstart = (e) => e.preventDefault();
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            if (document.body) document.body.onselectstart = (e) => e.preventDefault();
        });
    }

    document.addEventListener('keydown', function(e) {
        // Prevent F12 (123)
        if (e.key === 'F12' || e.keyCode === 123) {
            e.preventDefault();
            return false;
        }
        // Prevent Ctrl+Shift+I / J / C (Inspect Tools)
        if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) {
            e.preventDefault();
            return false;
        }
        // Prevent Ctrl+U (View Source)
        if (e.ctrlKey && (e.key === 'U' || e.key === 'u')) {
            e.preventDefault();
            return false;
        }
        // Prevent Ctrl+S (Save Page)
        if (e.ctrlKey && (e.key === 'S' || e.key === 's')) {
            e.preventDefault();
            return false;
        }
    });

    // 3. DEVTOOLS DETERRENT: Pauses the debugger if console is open
    /* 
    setInterval(function() {
        const startTime = performance.now();
        // debugger removed 
        if (performance.now() - startTime > 100) {
            // User likely focused the debugger
            window.location.reload(); 
        }
    }, 1000);
    */
    // 4. [v111.9] GLOBAL SEARCH SUPPRESSION: Nuclear Fallback
    (function () {
        const inject = () => {
          // A. Inject notranslate meta
          if (!document.querySelector('meta[name="google"][content="notranslate"]')) {
              const meta = document.createElement('meta');
              meta.name = 'google';
              meta.content = 'notranslate';
              document.head.appendChild(meta);
          }
          // B. Global lockdown CSS: force the current version on every
          // page. Pages still carry old static links (?v=v955); leaving
          // those in place kept phones on the stale cached stylesheet
          // with the broken card layout, so upgrade the existing link.
          var lockdownHref = '/css/global-lockdown.css?v=103';
          var lockdownLink = document.querySelector('link[href*="global-lockdown.css"]');
          if (!lockdownLink) {
              lockdownLink = document.createElement('link');
              lockdownLink.rel = 'stylesheet';
              document.head.appendChild(lockdownLink);
          }
          if (!lockdownLink.href.endsWith(lockdownHref)) {
              lockdownLink.href = lockdownHref;
          }
          // B2. Force service-worker update from every page (registration
          // used to live only on home/notification, so an old worker
          // could keep serving stale CSS elsewhere). New worker
          // skipWaiting + clients.claim + deletes old caches; reload
          // once when it takes control so fresh CSS applies at once.
          if ('serviceWorker' in navigator && !window.__solSwForceV1050) {
              window.__solSwForceV1050 = true;
              var hadController = !!navigator.serviceWorker.controller;
              navigator.serviceWorker.addEventListener('controllerchange', function () {
                  try {
                      if (hadController && !sessionStorage.getItem('sol_sw_v1050_reloaded')) {
                          sessionStorage.setItem('sol_sw_v1050_reloaded', '1');
                          window.location.reload();
                      }
                  } catch (e) {}
              });
              navigator.serviceWorker.register('/sw.js?v=v1050')
                  .then(function (reg) { return reg.update(); })
                  .catch(function () {});
          }
          // C. & D. Inject E-Notepad only if not on awareness page
          if (!window.location.pathname.includes('/awareness')) {
              if (!document.querySelector('link[href*="floating-notepad.css"]')) {
                  const link = document.createElement('link');
                  link.rel = 'stylesheet';
                  link.href = '/css/floating-notepad.css?v=98';
                  document.head.appendChild(link);
              }
              if (!document.querySelector('script[src*="floating-notepad.js"]')) {
                  const script = document.createElement('script');
                  script.src = '/js/floating-notepad.js?v=98';
                  script.defer = true;
                  document.head.appendChild(script);
              }
          }
          // E. Dynamically manage theme-color meta tags for PWA/TWS status bar
          const updateThemeColor = (theme) => {
              const isDark = theme === 'dark';
              const osIsDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
              const color = osIsDark ? '#0f172a' : '#ffffff';
              const metaTheme = document.getElementById('theme-color-meta');
    if (metaTheme) {
        metaTheme.setAttribute('content', color);
    }
          };
          updateThemeColor(localStorage.getItem('solmates_theme'));


    // Keep AdSense ad-intent chips/links out of cards and grids: a chip
    // inside a card pushes its text (e.g. "View Subjects") out of place.
    // google-anno-skip is Google's documented opt-out for ad intents;
    // banner/anchor ads in reserved/empty space are unaffected.
    if (!window.__solAnnoSkipInit) {
      window.__solAnnoSkipInit = true;
      // Narrow on purpose: only individual cards. Marking whole grids /
      // containers / nav opted the entire page out of ad intents and ads
      // stopped showing anywhere; chips only need keeping out of cards.
      var skipSel = '.main-option-card, .category-card, .subject-card,' +
        ' .notification-card, .live-session-card, .timetable-card, .card.sem';
      var markSkip = function (root) {
        try {
          if (root && root.nodeType === 1 && root.matches && root.matches(skipSel) &&
              !root.classList.contains('sol-ad-banner') &&
              !(root.querySelector && root.querySelector('.sol-ad-banner'))) {
            root.classList.add('google-anno-skip');
          }
          var scope = (root && root.querySelectorAll) ? root : document;
          scope.querySelectorAll(skipSel).forEach(function (el) {
            if (el.classList.contains('sol-ad-banner')) return;
            if (el.querySelector && el.querySelector('.sol-ad-banner')) return;
            el.classList.add('google-anno-skip');
          });
        } catch (e) {}
      };

      // Reserve the bottom banner space up front (also in global-lockdown.css;
      // repeated here so pages with an older cached stylesheet still hold
      // the space and content below the banner never jumps when it fills).
      try {
        var st = document.createElement('style');
        st.textContent = '.sol-ad-banner{min-height:300px!important}' +
          '@media(max-width:768px){.sol-ad-banner{min-height:320px!important}}';
        // Markup ships data-full-width-responsive="false", which limits
        // fill on phone widths. Flip not-yet-pushed manual slots to true.
        document.querySelectorAll('.sol-ad-banner ins.adsbygoogle:not([data-adsbygoogle-status])')
          .forEach(function (ins) { ins.setAttribute('data-full-width-responsive', 'true'); });
        (document.head || document.documentElement).appendChild(st);
      } catch (e) {}
      markSkip(document);
      document.addEventListener('DOMContentLoaded', function () { markSkip(document); });
      // Cards rendered later (folders, subjects, notifications) get marked
      // as soon as they appear, before ad intents can scan them.
      try {
        new MutationObserver(function (muts) {
          muts.forEach(function (m) {
            m.addedNodes.forEach(function (n) { if (n.nodeType === 1) markSkip(n); });
          });
        }).observe(document.documentElement, { childList: true, subtree: true });
      } catch (e) {}
    }

    // Keep floating buttons clear of ads while scrolling:
    // 1) In-page ad boxes: shift the button up so it stops above the ad
    //    (never covers it, AdSense-safe) instead of sliding behind it.
    // 2) Google anchor (sticky bottom) ad: the ad itself is NEVER
    //    modified or hidden (AdSense policy). Only our own elements move:
    //    floating buttons shift above the anchor bar and the page gets
    //    bottom padding (--sol-anchor-h) equal to the anchor height, so
    //    the last content / Advertisement box can scroll fully clear.
    if (!window.__solAdAvoidInit) {
      window.__solAdAvoidInit = true;
      var floatSel = '#queryFloatBtn, #sol-notepad-minimized-icon, .floating-chat, #sol-chat-bubble';
      var adSel = '.sol-ad-banner, ins.adsbygoogle, .google-auto-placed';
      var anchorSel = 'ins.adsbygoogle[data-anchor-status], ins.adsbygoogle[data-anchor-shown], .google-auto-placed, div[id^="google_ads_iframe"], iframe[id^="aswift_"]';
      var rafPending = false;
      function fixedAncestor(el) {
        var n = el;
        for (var i = 0; i < 5 && n && n !== document.body; i++) {
          if (window.getComputedStyle(n).position === 'fixed') return n;
          n = n.parentElement;
        }
        return null;
      }
      function anchorHeight() {
        var h = 0;
        document.querySelectorAll(anchorSel).forEach(function (el) {
          if (el.closest && (el.closest('#google-vignette, [data-google-vignette]') || el.closest('.sol-ad-banner'))) return;
          var fx = fixedAncestor(el);
          if (!fx) return;
          var r = fx.getBoundingClientRect();
          // Bottom anchor bar: fixed, hugging the viewport bottom, bar-sized
          // (a full-screen vignette is far taller and excluded by the cap).
          if (r.height >= 28 && r.height <= 180 && r.width > 120 &&
              r.bottom >= window.innerHeight - 6 && r.top > window.innerHeight / 2) {
            h = Math.max(h, Math.round(r.height + Math.max(0, window.innerHeight - r.bottom)));
          }
        });
        return h;
      }
      function avoidAds() {
        rafPending = false;
        var anchorH = anchorHeight();
        document.documentElement.style.setProperty('--sol-anchor-h', anchorH + 'px');
        document.documentElement.classList.toggle('sol-anchor-on', anchorH > 0);
        var ads = [];
        document.querySelectorAll(adSel).forEach(function (ad) {
          if (ad.closest && ad.closest('#google-vignette, [data-google-vignette]')) return;
          if (fixedAncestor(ad)) return; // anchor/fixed ads handled above
          var r = ad.getBoundingClientRect();
          if (r.height > 40 && r.width > 40 && r.bottom > 0 && r.top < window.innerHeight) ads.push(r);
        });
        document.querySelectorAll(floatSel).forEach(function (el) {
          if (el.classList.contains('is-dragging')) return;
          var cur = parseFloat(el.style.getPropertyValue('--sol-ad-avoid-y')) || 0;
          var r = el.getBoundingClientRect();
          var baseTop = r.top - cur, baseBottom = r.bottom - cur;
          var shift = 0, hide = false;
          // Anchor bar: lift any floating button that sits in its zone
          // fully above it, whichever side the bar spans.
          if (anchorH > 0 && baseBottom > window.innerHeight - anchorH - 12) {
            var anchorNeed = (window.innerHeight - anchorH - 12) - baseBottom;
            if (baseTop + anchorNeed < 64) hide = true;
            else shift = Math.min(shift, anchorNeed);
          }
          ads.forEach(function (a) {
            var hOverlap = r.left < a.right - 8 && r.right > a.left + 8;
            var vOverlap = baseTop < a.bottom + 12 && baseBottom > a.top - 12;
            if (hOverlap && vOverlap) {
              var need = (a.top - 12) - baseBottom; // negative: move up
              if (baseTop + need < 64) hide = true;
              else shift = Math.min(shift, need);
            }
          });
          el.style.setProperty('--sol-ad-avoid-y', shift + 'px');
          el.classList.toggle('sol-ad-avoid-hidden', hide);
        });
      }
      function queueAvoid() {
        if (!rafPending) { rafPending = true; requestAnimationFrame(avoidAds); }
      }
      window.addEventListener('scroll', queueAvoid, { passive: true });
      window.addEventListener('resize', queueAvoid);
      setInterval(queueAvoid, 600); // anchor/ads load, resize or close late
      queueAvoid();
    }

          
          // Intercept theme changes globally
          const originalSetItem = localStorage.setItem;
          localStorage.setItem = function(key, value) {
              originalSetItem.apply(this, arguments);
              if (key === 'solmates_theme') updateThemeColor(value);
          };
        };
        if (document.head) inject();
        else document.addEventListener('DOMContentLoaded', inject);
    })();
}











