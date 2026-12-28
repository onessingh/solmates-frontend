/**
 * SOLMATES Office Shared Home Hub Shell
 * Provides Design-Studio-grade Desktop Sidebar + Mobile Top Header & Bottom Dock
 * whenever Docs, Sheets, or Slides is outside the active Editor workspace.
 */
(function (global) {
  const APP_CONFIG = {
    'ms-app-word': {
      key: 'docs',
      label: 'Docs',
      brandHtml: 'SOLMATES <i>Docs</i>',
      createLabel: 'New Document',
      countWord: 'document',
      apiName: 'wdApp',
      nav: [
        { id: 'dashboard', label: 'Home', icon: 'home' },
        { id: 'templates', label: 'Templates', icon: 'layout-template' },
        { id: 'assistant', label: 'Assistant', icon: 'sparkles' },
        { id: 'learn', label: 'Learn', icon: 'graduation-cap' },
        { id: 'quiz', label: 'Quiz', icon: 'award' }
      ],
      listFn: () => global.WordStorage ? global.WordStorage.listDocs() : Promise.resolve([])
    },
    'ms-app-excel': {
      key: 'sheets',
      label: 'Sheets',
      brandHtml: 'SOLMATES <i>Sheets</i>',
      createLabel: 'New Workbook',
      countWord: 'workbook',
      apiName: 'esApp',
      nav: [
        { id: 'dashboard', label: 'Home', icon: 'home' },
        { id: 'templates', label: 'Templates', icon: 'layout-template' },
        { id: 'formulas', label: 'Formulas', icon: 'calculator' },
        { id: 'learn', label: 'Learn', icon: 'graduation-cap' },
        { id: 'quiz', label: 'Quiz', icon: 'award' }
      ],
      listFn: () => global.SolmatesExcelStorage ? global.SolmatesExcelStorage.listWorkbooks() : Promise.resolve([])
    },
    'ms-app-ppt': {
      key: 'slides',
      label: 'Slides',
      brandHtml: 'SOLMATES <i>Slides</i>',
      createLabel: 'New Deck',
      countWord: 'deck',
      apiName: 'ppApp',
      nav: [
        { id: 'dashboard', label: 'Home', icon: 'home' },
        { id: 'templates', label: 'Templates', icon: 'layout-template' },
        { id: 'assistant', label: 'Assistant', icon: 'sparkles' },
        { id: 'learn', label: 'Learn', icon: 'graduation-cap' },
        { id: 'quiz', label: 'Quiz', icon: 'award' }
      ],
      listFn: () => global.PptStorage ? global.PptStorage.listDecks() : Promise.resolve([])
    }
  };

  function getConfig() {
    for (const cls of Object.keys(APP_CONFIG)) {
      if (document.body.classList.contains(cls)) return APP_CONFIG[cls];
    }
    return null;
  }

  function logoSvg() {
    return `<svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true">
      <defs>
        <linearGradient id="solHubBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f2b46"/>
          <stop offset="100%" stop-color="#0071e3"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#solHubBg)"/>
      <circle cx="48" cy="16" r="5" fill="#f6d57a"/>
      <path d="M21 24h22v6H27v5h14v6H27v8h-6z" fill="#ffffff"/>
    </svg>`;
  }

  function getActiveView() {
    const active = document.querySelector('.es-view.active');
    if (!active || !active.id) return 'dashboard';
    return active.id.replace(/^view-/, '');
  }

  function updateShellState() {
    const cfg = getConfig();
    if (!cfg) return;
    const view = getActiveView();
    const isEditor = view === 'editor';
    document.body.classList.toggle('sol-hub-mode', !isEditor);
    document.querySelectorAll('.sol-hub-nav-btn, .sol-hub-dock-btn').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.hubview === view);
    });
  }

  function updateCount(cfg) {
    const foot = document.getElementById('solHubCountText');
    if (!foot || !cfg || typeof cfg.listFn !== 'function') return;
    Promise.resolve(cfg.listFn())
      .then((rows) => {
        const n = Array.isArray(rows) ? rows.length : 0;
        foot.textContent = `${n} ${cfg.countWord}${n === 1 ? '' : 's'} saved on this device`;
      })
      .catch(() => {});
  }

  function triggerNew() {
    const btn = document.getElementById('btnDashNew');
    if (btn) btn.click();
  }

  function goView(cfg, viewId) {
    const api = global[cfg.apiName];
    if (api && typeof api.switchView === 'function') {
      api.switchView(viewId, 'home');
    }
    updateShellState();
    updateCount(cfg);
  }

  function mountShell() {
    const cfg = getConfig();
    const main = document.querySelector('main.es-main');
    if (!cfg || !main || document.getElementById('solHubSidebar')) return;

    // Mobile compact header (Design Studio style)
    const mobHead = document.createElement('header');
    mobHead.id = 'solHubMobHead';
    mobHead.className = 'sol-hub-mob-head';
    mobHead.innerHTML = `
      <a class="sol-hub-mob-brand" href="#home" id="solHubMobBrand">${logoSvg()}<span>${cfg.brandHtml}</span></a>
      <div class="sol-hub-mob-acts">
        <a href="/tools/#office" class="sol-hub-mob-office">Office Suite</a>
        <button type="button" id="solHubMobNew" class="sol-hub-mob-new"><i data-lucide="plus" style="width:15px;height:15px;"></i> Create</button>
      </div>
    `;
    document.body.insertBefore(mobHead, main);

    // Desktop Sidebar + Phone Bottom Dock
    const side = document.createElement('aside');
    side.id = 'solHubSidebar';
    side.className = 'sol-hub-side';
    side.innerHTML = `
      <a class="sol-hub-logo" href="#home" id="solHubLogo">${logoSvg()}<span>${cfg.brandHtml}</span></a>
      <button type="button" id="solHubSideNew" class="sol-hub-create" aria-label="${cfg.createLabel}" title="${cfg.createLabel}">
        <i data-lucide="plus" style="width:18px;height:18px;"></i>
        <span>${cfg.createLabel}</span>
      </button>
      <nav class="sol-hub-nav" aria-label="Workspace Navigation">
        ${cfg.nav.map((n) => `
          <button type="button" class="sol-hub-nav-btn" data-hubview="${n.id}">
            <i data-lucide="${n.icon}" style="width:18px;height:18px;"></i>
            <span>${n.label}</span>
          </button>
        `).join('')}
        <a href="/tools/#office" class="sol-hub-office-link">
          <i data-lucide="arrow-left" style="width:17px;height:17px;"></i>
          <span>Back to Office Suite</span>
        </a>
      </nav>
      <div class="sol-hub-foot">
        <i data-lucide="hard-drive" style="width:14px;height:14px;"></i>
        <span id="solHubCountText">Saved locally on this device</span>
      </div>
    `;
    document.body.insertBefore(side, main);

    document.getElementById('solHubLogo').onclick = (e) => { e.preventDefault(); goView(cfg, 'dashboard'); };
    document.getElementById('solHubMobBrand').onclick = (e) => { e.preventDefault(); goView(cfg, 'dashboard'); };
    document.getElementById('solHubSideNew').onclick = triggerNew;
    document.getElementById('solHubMobNew').onclick = triggerNew;

    side.querySelectorAll('.sol-hub-nav-btn').forEach((btn) => {
      btn.onclick = () => goView(cfg, btn.dataset.hubview);
    });

    // Mobile quick shortcut bindings
    document.querySelectorAll('[data-hub-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.hubAction;
        const api = global[cfg.apiName];
        if (act === 'new') triggerNew();
        else if (act === 'upload') document.getElementById('btnDashUpload')?.click();
        else if (act === 'resume') goView(cfg, 'editor');
        else if (act.startsWith('view:')) goView(cfg, act.slice(5));
        else if (act.startsWith('tpl:') && api?.openTemplate) api.openTemplate(act.slice(4));
        else if (act.startsWith('tab:') && api?.setFormulaTab) {
          goView(cfg, 'formulas');
          api.setFormulaTab(act.slice(4));
        } else if (act.startsWith('atab:') && api?.setAssistantTab) {
          goView(cfg, 'assistant');
          api.setAssistantTab(act.slice(5));
        }
      });
    });

    // Observe view transitions automatically
    const observer = new MutationObserver(() => {
      updateShellState();
      if (getActiveView() === 'dashboard') updateCount(cfg);
    });
    document.querySelectorAll('.es-view').forEach((v) => {
      observer.observe(v, { attributes: true, attributeFilter: ['class'] });
    });

    if (global.lucide && global.lucide.createIcons) global.lucide.createIcons();
    updateShellState();
    updateCount(cfg);
  }

  document.addEventListener('DOMContentLoaded', mountShell);
  global.SolOfficeHub = { updateShellState, updateCount: () => { const c = getConfig(); if (c) updateCount(c); } };
})(window);
