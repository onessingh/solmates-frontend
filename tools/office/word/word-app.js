/**
 * SOLMATES Word Studio - Application Orchestrator
 */
(function (global) {
  const DEFAULT_HTML = `<h1>Welcome to SOLMATES Word Studio</h1>
<p>Create professional assignments, resumes, reports, and business letters 100% inside your browser.</p>
<div class="wd-callout"><strong>Quick Start:</strong> Edit this page directly, open <em>Templates (10)</em> for ready-made MBA/Job formats, use <em>Document Assistant</em> to insert SWOT/APA/tables, or click <strong>.DOCX</strong> above to download.</div>
<h2>Sample Project Checklist</h2>
<table>
  <thead><tr><th>Task</th><th>Owner</th><th>Status</th></tr></thead>
  <tbody>
    <tr><td>Draft Executive Summary</td><td>You</td><td>Ready</td></tr>
    <tr><td>Verify Formatting &amp; Export DOCX</td><td>SOLMATES Word</td><td>1-Click</td></tr>
  </tbody>
</table>`;

  const state = {
    activeView: 'editor',
    activeRibTab: 'home',
    activeAssistantTab: 'finder',
    currentDocId: null, // null = unsaved blank doc; not in recents until user edits/saves
    currentDocCreatedAt: null,
    zoom: 100,
    savedRange: null,
    autoSaveTimer: null,
    quizProgress: {},
    activeChallenge: null
  };

  function toast(msg, type) {
    let el = document.getElementById('wdToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wdToast';
      el.className = 'es-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.borderLeft = type === 'error' ? '4px solid #ef4444' : '4px solid #2563eb';
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function showModal(title, bodyHtml) {
    let backdrop = document.getElementById('wdModalBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'wdModalBackdrop';
      backdrop.className = 'es-modal-backdrop';
      backdrop.innerHTML = `<div class="es-modal">
        <div class="es-modal-header"><h3 id="wdModalTitle"></h3><button type="button" class="es-btn es-btn-sm" id="wdModalClose">Close</button></div>
        <div class="es-modal-body" id="wdModalBody"></div>
      </div>`;
      document.body.appendChild(backdrop);
      backdrop.querySelector('#wdModalClose').onclick = closeModal;
      backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };
    }
    document.getElementById('wdModalTitle').textContent = title;
    document.getElementById('wdModalBody').innerHTML = bodyHtml;
    document.body.classList.remove('sol-mob-sheet-open','sol-mob-menu-open');
    backdrop.classList.add('open');
  }

  function closeModal() {
    const b = document.getElementById('wdModalBackdrop');
    if (b) b.classList.remove('open');
  }

  function getEditorEl() {
    return document.getElementById('wdEditorPage');
  }

  function setSaveStatus(text, isDirty) {
    const badge = document.getElementById('wdSaveStatus');
    if (!badge) return;
    badge.textContent = text;
    badge.setAttribute('aria-label', 'Save status: ' + text);
    badge.classList.toggle('unsaved', !!isDirty);
  }

  function saveSelection() {
    const ed = getEditorEl();
    const sel = global.getSelection();
    if (!ed || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (ed.contains(range.commonAncestorContainer)) {
      state.savedRange = range.cloneRange();
    }
  }

  function restoreSelection() {
    const ed = getEditorEl();
    if (!ed) return;
    ed.focus();
    const sel = global.getSelection();
    if (state.savedRange && ed.contains(state.savedRange.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(state.savedRange);
    }
  }

  function syncWordRibbonState() {
    const ed = getEditorEl();
    const sel = global.getSelection();
    if (!ed) return;
    const liveNode = (sel && sel.anchorNode && ed.contains(sel.anchorNode)) ? sel.anchorNode : null;
    const savedNode = (!liveNode && state.savedRange && ed.contains(state.savedRange.commonAncestorContainer)) ? state.savedRange.commonAncestorContainer : null;
    if (!liveNode && !savedNode) {
      ['btnWdAddRow','btnWdAddCol','btnWdDelRow','btnWdDelCol','btnWdDelTable'].forEach((id) => {
        const b = document.getElementById(id); if (b) { b.disabled = true; b.classList.add('sol-disabled'); }
      });
      return;
    }
    const effNode = liveNode || savedNode;
    ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList'].forEach((cmd) => {
      const btn = document.querySelector(`[data-cmd="${cmd}"]`);
      if (btn) {
        try { btn.classList.toggle('active', document.queryCommandState(cmd)); } catch (_) {}
      }
    });
    const anchorEl = effNode.nodeType === 3 ? effNode.parentNode : effNode;
    const block = anchorEl && anchorEl.closest ? anchorEl.closest('h1,h2,h3,p,blockquote,pre,li') : null;
    const fmt = document.getElementById('wdBlockFormat');
    if (fmt && block) {
      const tag = block.tagName.toLowerCase();
      const val = ['h1','h2','h3','p','blockquote','pre'].includes(tag) ? tag : 'p';
      if ([...fmt.options].some((o) => o.value.toLowerCase() === val)) fmt.value = [...fmt.options].find((o) => o.value.toLowerCase() === val).value;
    }
    const inTable = !!(anchorEl && anchorEl.closest && anchorEl.closest('td, th'));
    ['btnWdAddRow','btnWdAddCol','btnWdDelRow','btnWdDelCol','btnWdDelTable'].forEach((id) => {
      const b = document.getElementById(id); if (b) { b.disabled = !inTable; b.classList.toggle('sol-disabled', !inTable); }
    });
    const hasTracked = !!ed.querySelector('.wd-track-ins, .wd-track-del, .wd-comment-mark');
    ['btnWdAcceptAll','btnWdRejectAll'].forEach((id) => {
      const b = document.getElementById(id); if (b) { b.disabled = !hasTracked; b.classList.toggle('sol-disabled', !hasTracked); }
    });
  }

  function execCmd(cmd, value) {
    restoreSelection();
    if (cmd === 'justifyCenter' || cmd === 'justifyLeft' || cmd === 'justifyRight' || cmd === 'justifyFull') {
      const sel0 = global.getSelection();
      const n0 = sel0 && sel0.anchorNode;
      const el0 = n0 && (n0.nodeType === 3 ? n0.parentNode : n0);
      const list = el0 && el0.closest ? el0.closest('ul, ol') : null;
      if (list && getEditorEl().contains(list)) {
        const align = cmd === 'justifyCenter' ? 'center' : (cmd === 'justifyRight' ? 'right' : (cmd === 'justifyFull' ? 'justify' : 'left'));
        list.style.textAlign = align;
        list.style.listStylePosition = align === 'center' ? 'inside' : 'outside';
        list.querySelectorAll('li').forEach((li) => { li.style.textAlign = align; });
        saveSelection(); syncWordRibbonState(); onEditorInput(); return;
      }
    }
    try {
      document.execCommand(cmd, false, value !== undefined ? value : null);
    } catch (e) {}
    saveSelection();
    syncWordRibbonState();
    onEditorInput();
  }

  function insertHtmlAtCursor(html) {
    restoreSelection();
    const ed = getEditorEl();
    const clean = global.WordBridge ? global.WordBridge.sanitizeHtml(html) : html;
    const sel = global.getSelection();
    if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      const anchorEl = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentNode : sel.anchorNode;
      const badBlock = anchorEl && anchorEl.closest ? anchorEl.closest('a, h1, h2, h3') : null;
      if (badBlock && ed.contains(badBlock) && /<table|<div|<p[ >]|<h[1-6]/i.test(clean)) {
        const pAfter = document.createElement('p');
        badBlock.after(pAfter);
        range.setStart(pAfter, 0); range.collapse(true);
      } else if (badBlock && badBlock.tagName === 'A') {
        range.setStartAfter(badBlock); range.collapse(true);
      }
      range.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = clean;
      const frag = document.createDocumentFragment();
      let lastNode = null;
      while (temp.firstChild) {
        lastNode = temp.firstChild;
        frag.appendChild(lastNode);
      }
      range.insertNode(frag);
      if (lastNode) {
        const after = document.createRange();
        after.setStartAfter(lastNode);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }
    } else {
      ed.insertAdjacentHTML('beforeend', clean);
    }
    saveSelection();
    onEditorInput();
  }

  function updateMetrics() {
    const ed = getEditorEl();
    if (!ed) return { words: 0, chars: 0, pages: 1 };
    const text = (ed.innerText || '').trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const chars = text.length;
    const breaks = ed.querySelectorAll('.wd-page-break').length;
    const pages = Math.max(1 + breaks, Math.ceil(Math.max(1, words) / 420));

    const wEl = document.getElementById('wdWordCount');
    const cEl = document.getElementById('wdCharCount');
    const pEl = document.getElementById('wdPageCount');
    if (wEl) wEl.textContent = words;
    if (cEl) cEl.textContent = chars;
    if (pEl) pEl.textContent = pages;
    return { words, chars, pages };
  }

  function onEditorInput() {
    updateMetrics();
    try { syncWordRibbonState(); } catch (_) {}
    setSaveStatus('Unsaved', true);
    clearTimeout(state.autoSaveTimer);
    state.autoSaveTimer = setTimeout(() => saveCurrentDoc(true), 1200);
  }

  async function saveCurrentDoc(silent) {
    const ed = getEditorEl();
    const nameInput = document.getElementById('wdDocNameInput');
    if (!ed) return;
    if (!state.currentDocId) {
      state.currentDocId = 'wd_' + Date.now() + '_' + Math.floor(Math.random() * 999);
      state.currentDocCreatedAt = new Date().toISOString();
    }
    const savingId = state.currentDocId;
    setSaveStatus('Saving...', true);
    const metrics = updateMetrics();
    try {
      const saved = await global.WordStorage.saveDoc({
        id: savingId,
        name: nameInput ? nameInput.value : 'Untitled Document',
        html: ed.innerHTML,
        pageBg: ed.style.background || ed.style.backgroundColor || '#ffffff',
        wordCount: metrics.words,
        charCount: metrics.chars,
        createdAt: state.currentDocCreatedAt
      });
      if (state.currentDocId !== savingId) return; // deleted/switched while saving; do not resurrect via meta/render
      state.currentDocId = saved.id;
      state.currentDocCreatedAt = saved.createdAt;
      await global.WordStorage.saveMeta('lastActiveDocId', saved.id);
      setSaveStatus('Saved locally', false);
      renderRecentDocs();
      if (!silent) toast('Document saved in browser IndexedDB.');
    } catch (e) {
      setSaveStatus('Save error', true);
      if (!silent) toast('Could not save document: ' + e.message, 'error');
    }
  }

  function isDarkPaperBg(bg) {
    const hexes = String(bg || '').match(/#[0-9a-f]{6}/gi);
    if (!hexes || !hexes.length) return false;
    let sum = 0;
    hexes.forEach((hx) => {
      sum += 0.299 * parseInt(hx.slice(1, 3), 16) + 0.587 * parseInt(hx.slice(3, 5), 16) + 0.114 * parseInt(hx.slice(5, 7), 16);
    });
    return (sum / hexes.length) < 138;
  }

  function applyWordPageBg(bg) {
    const ed = getEditorEl();
    if (!ed) return;
    ed.style.background = bg || '#ffffff';
    ed.style.color = isDarkPaperBg(bg) ? '#f8fafc' : '#0f172a';
  }

  function createNewDoc(name, html) {
    state.savedRange = null;
    state.currentDocId = 'wd_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    state.currentDocCreatedAt = new Date().toISOString();
    const nameInput = document.getElementById('wdDocNameInput');
    if (nameInput) nameInput.value = name || 'Untitled Document';
    const ed = getEditorEl();
    if (ed) {
      ed.innerHTML = html || '<p><br></p>';
      applyWordPageBg('#ffffff');
    }
    updateMetrics();
    saveCurrentDoc(true);
  }

  function resetToBlankDoc() {
    clearTimeout(state.autoSaveTimer);
    state.savedRange = null;
    state.currentDocId = null;
    state.currentDocCreatedAt = null;
    const nameInput = document.getElementById('wdDocNameInput');
    if (nameInput) nameInput.value = 'Untitled Document';
    const ed = getEditorEl();
    if (ed) {
      ed.innerHTML = '<p><br></p>';
      applyWordPageBg('#ffffff');
    }
    updateMetrics();
    setSaveStatus('Ready', false);
  }

  async function loadDocById(id) {
    const doc = await global.WordStorage.getDoc(id);
    if (!doc) { toast('Document not found.', 'error'); return; }
    state.savedRange = null;
    state.currentDocId = doc.id;
    state.currentDocCreatedAt = doc.createdAt;
    const nameInput = document.getElementById('wdDocNameInput');
    if (nameInput) nameInput.value = doc.name;
    const ed = getEditorEl();
    if (ed) {
      ed.innerHTML = doc.html || '<p></p>';
      applyWordPageBg(doc.pageBg || '#ffffff');
    }
    await global.WordStorage.saveMeta('lastActiveDocId', doc.id);
    updateMetrics();
    setSaveStatus('Saved locally', false);
    switchView('editor');
    toast('Opened "' + doc.name + '"');
  }

  function renderHomeTemplates(q) {
    const wrap = document.getElementById('wdHomeTemplatesGrid');
    if (!wrap || !global.WordData) return;
    const s = (q || '').trim().toLowerCase();
    const all = global.WordData.TEMPLATES || [];
    const list = (s ? all.filter((t) => (t.name + ' ' + t.category + ' ' + t.desc).toLowerCase().includes(s)) : all).slice(0, 6);
    if (!list.length) {
      wrap.innerHTML = '<div class="es-card"><p class="es-card-desc">No matching templates</p><div class="es-card-actions sol-card-actions-stack"><button type="button" class="es-btn es-btn-sm" onclick="window.wdApp.clearHomeSearch()">Clear search</button></div></div>';
      return;
    }
    wrap.innerHTML = list.map((tpl) => {
      const pageCount = tpl.pages || (tpl.html ? ((tpl.html.match(/wd-page-break/g) || []).length + 1) : 1);
      const badgeHtml = pageCount > 1 ? `<span class="wd-tpl-pagebadge">${pageCount} Pages</span>` : '';
      return `<div class="es-card">
      <div class="wd-tpl-preview" onclick="window.wdApp.openTemplate('${esc(tpl.id)}')">
        <div class="wd-tpl-preview-inner">${global.WordBridge ? global.WordBridge.sanitizeHtml(tpl.html) : tpl.html}</div>
        <div class="wd-tpl-preview-fade"></div>
        ${badgeHtml}
      </div>
      <div class="es-card-top" style="margin-top:4px;">
        <div>
          <div class="es-card-title">${esc(tpl.name)}</div>
          <span class="es-pill es-pill-blue">${esc(tpl.category)}</span>
        </div>
      </div>
      <div class="es-card-actions sol-card-actions-stack">
        <button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.openTemplate('${esc(tpl.id)}')">Open &amp; Edit</button>
        <button type="button" class="es-btn es-btn-sm" onclick="window.wdApp.downloadTemplate('${esc(tpl.id)}')">Download</button>
      </div>
    </div>`;
    }).join('');
  }

  async function renderRecentDocs(filterQuery) {
    const wrap = document.getElementById('wdRecentDocsList');
    if (!wrap) return;
    try {
      const q = (filterQuery || '').trim().toLowerCase();
      const raw = await global.WordStorage.listDocs();
      const list = q ? raw.filter((d) => (d.name || '').toLowerCase().includes(q)) : raw;
      if (!wrap.dataset.menuBound) { wrap.dataset.menuBound = '1'; document.addEventListener('click', () => document.querySelectorAll('.sol-recent-menu.open').forEach((m) => m.classList.remove('open'))); }
      if (!list.length) {
        wrap.innerHTML = `<div style="padding:18px; text-align:center; color:var(--es-muted); font-size:13px;">${q ? `No file named “${esc(q)}” was found.` : 'No saved files yet. Open a blank document or a template and it will appear here.'}</div>`;
        return;
      }
      wrap.innerHTML = list.map((doc) => {
        const dt = new Date(doc.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        return `<div class="es-card sol-recent-row">
          <span class="sol-recent-ic" aria-hidden="true">D</span>
          <div class="sol-recent-main">
            <div class="sol-recent-name" title="${esc(doc.name)}">${esc(doc.name)}</div>
            <div class="sol-recent-meta">${esc(dt)} · On this device</div>
          </div>
          <div class="sol-recent-actions">
            <button type="button" class="es-btn es-btn-word sol-recent-open" onclick="window.wdApp.loadDoc('${esc(doc.id)}')">Open</button>
            <button type="button" class="sol-recent-icon" title="Download" aria-label="Download ${esc(doc.name)}" onclick="window.wdApp.downloadDoc('${esc(doc.id)}')"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg></button>
            <button type="button" class="sol-recent-icon" title="Delete" aria-label="Delete ${esc(doc.name)}" onclick="window.wdApp.deleteDoc('${esc(doc.id)}')"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
            <span class="sol-recent-more-wrap">
              <button type="button" class="sol-recent-icon" title="More options" aria-label="More options for ${esc(doc.name)}" onclick="event.stopPropagation();window.wdApp.toggleRecentMenu(this)"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>
              <span class="sol-recent-menu">
                <button type="button" onclick="window.wdApp.renameDoc('${esc(doc.id)}')">Rename</button>
                <button type="button" onclick="window.wdApp.duplicateDoc('${esc(doc.id)}')">Duplicate</button>
              </span>
            </span>
          </div>
        </div>`;
      }).join('');
    } catch (e) {
      wrap.innerHTML = '<div class="es-card"><p class="es-card-desc">IndexedDB unavailable in this browser context.</p></div>';
    }
  }

  let wdFromPop = false;
  function switchView(viewName, ribTab) {
    const changed = state.activeView !== viewName;
    state.activeView = viewName;
    if (changed && !wdFromPop && global.history && global.history.pushState) {
      try { global.history.pushState({ wdView: viewName }, '', '#' + viewName); } catch (_) {}
    }
    wdFromPop = false;
    global.scrollTo(0, 0);
    if (viewName === 'editor' && ribTab) state.activeRibTab = ribTab;
    document.querySelectorAll('.es-view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + viewName));
    document.querySelectorAll('.es-nav-tab').forEach((t) => {
      const sameView = t.dataset.view === viewName;
      const sameRib = !t.dataset.ribtab || t.dataset.ribtab === state.activeRibTab;
      t.classList.toggle('active', sameView && sameRib);
    });
    if (viewName === 'editor') {
      document.querySelectorAll('.ms-rib-panel').forEach((p) => p.classList.toggle('active', p.id === 'wdRib-' + state.activeRibTab));
    }
    if (viewName === 'dashboard') renderRecentDocs();
  }

  function renderSidePane(q) {
    const body = document.getElementById('wdSidePaneBody');
    if (!body) return;
    if (!body.dataset.init || !document.getElementById('wdPaneItems')) {
      body.dataset.init = '1';
      body.innerHTML = `<button type="button" class="es-btn es-btn-sm" onclick="document.getElementById('wdSidePane').classList.remove('open')">&larr; Back to document</button><input type="text" id="wdPaneSearch" class="es-input" placeholder="Search Resume, SWOT, APA, Letter...">
        <div id="wdPaneItems" style="display:grid;gap:8px;"></div>`;
      body.querySelector('#wdPaneSearch').addEventListener('input', (e) => renderSidePane(e.target.value));
    }
    const s = (q || '').trim().toLowerCase();
    const list = global.WordData.ASSISTANT_TASKS.filter((t) => !s || (t.title + ' ' + t.keywords + ' ' + t.category).toLowerCase().includes(s));
    const listWrap = document.getElementById('wdPaneItems');
    if (listWrap) {
      listWrap.innerHTML = list.map((t) => `<div style="border:1px solid var(--es-border);border-radius:8px;padding:8px 10px;background:var(--es-bg);">
        <div style="font-weight:700;font-size:12.5px;margin-bottom:3px;">${esc(t.title)}</div>
        <div style="font-size:11.5px;color:var(--es-muted);margin-bottom:6px;">${esc(t.tip)}</div>
        <button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.insertTask('${esc(t.id)}')">Insert</button>
      </div>`).join('');
    }
  }

  function setAssistantTab(tab) {
    state.activeAssistantTab = tab;
    document.querySelectorAll('[data-atab]').forEach((b) => b.classList.toggle('active', b.dataset.atab === tab));
    document.querySelectorAll('.wd-asub').forEach((p) => { p.style.display = p.id === 'wdSub-' + tab ? 'block' : 'none'; });
  }

  function renderAssistantFinder(filterText) {
    const grid = document.getElementById('wdAssistantGrid');
    if (!grid) return;
    const q = (filterText || '').trim().toLowerCase();
    const items = global.WordData.ASSISTANT_TASKS.filter((t) => {
      if (!q) return true;
      return (t.title + ' ' + t.category + ' ' + t.keywords + ' ' + t.why).toLowerCase().includes(q);
    });
    if (!items.length) {
      grid.innerHTML = '<div class="es-card"><p class="es-card-desc">No matching document blocks found. Try keywords like "resume", "SWOT", "letter", "APA", or "table".</p></div>';
      return;
    }
    grid.innerHTML = items.map((t) => `<div class="es-card">
      <div class="wd-tpl-preview" onclick="window.wdApp.insertTask('${esc(t.id)}')" title="Click preview to insert block">
        <div class="wd-tpl-preview-inner">${t.insertHtml || ''}</div>
        <div class="wd-tpl-preview-fade"></div>
      </div>
      <div class="es-card-top">
        <div>
          <div class="es-card-title">${esc(t.title)}</div>
          <span class="es-pill es-pill-blue">${esc(t.category)}</span>
        </div>
      </div>
      <p class="es-card-desc"><strong>Why use it:</strong> ${esc(t.why)}</p>
      <p class="es-card-desc" style="color:var(--es-muted);"><strong>Pro Tip:</strong> ${esc(t.tip)}</p>
      <div class="es-card-actions">
        <button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.insertTask('${esc(t.id)}')">Insert into Document</button>
      </div>
    </div>`).join('');
  }

  function renderQuickStrip() {
    const strip = document.getElementById('wdQuickStrip');
    if (!strip || !global.WordData) return;
    strip.innerHTML = global.WordData.TEMPLATES.slice(0, 4).map((tpl) => `<div class="ms-quick-tile" style="cursor:pointer;" onclick="window.wdApp.openTemplate('${esc(tpl.id)}')">
      <div class="wd-tpl-preview" style="height:105px;margin-bottom:6px;">
        <div class="wd-tpl-preview-inner">${tpl.html || ''}</div>
        <div class="wd-tpl-preview-fade"></div>
      </div>
      <strong>${esc(tpl.name)}</strong>
      <div style="font-size:11px;color:var(--es-muted);margin-top:2px;">${esc(tpl.category)}</div>
    </div>`).join('') + `<div class="ms-quick-tile" style="cursor:pointer;justify-content:center;align-items:center;text-align:center;" onclick="window.wdApp.switchView('templates')">
      <strong>Explore All ${global.WordData.TEMPLATES.length} Templates</strong>
      <span style="margin-top:4px;">MBA, Resume, HR &amp; Business</span>
    </div>`;
  }

  function renderGenerators() {
    const wrap = document.getElementById('wdGeneratorsList');
    if (!wrap) return;
    wrap.innerHTML = global.WordData.GENERATORS.map((g) => {
      const sampleVals = {};
      g.fields.forEach((f) => { sampleVals[f.key] = f.placeholder || f.label; });
      return `<div class="es-card" data-gen-id="${esc(g.id)}">
      <div class="wd-tpl-preview" style="height:122px;" title="Live block layout preview">
        <div class="wd-tpl-preview-inner">${g.buildHtml(sampleVals)}</div>
        <div class="wd-tpl-preview-fade"></div>
      </div>
      <div class="es-card-title">${esc(g.name)}</div>
      <div style="display:grid; gap:8px; margin-top:4px;">
        ${g.fields.map((f) => `<div>
          <label style="display:block;font-size:11.5px;font-weight:600;margin-bottom:3px;">${esc(f.label)}</label>
          <input type="text" class="es-input" data-gfield="${esc(f.key)}" placeholder="${esc(f.placeholder)}">
        </div>`).join('')}
      </div>
      <div class="es-card-actions" style="margin-top:8px;">
        <button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.runGenerator('${esc(g.id)}')">Generate &amp; Insert into Document</button>
      </div>
    </div>`;
    }).join('');
  }

  let activeTplCat = 'ALL';
  function renderTemplates() {
    const wrap = document.getElementById('wdTemplatesGrid');
    const catsHost = document.getElementById('wdTplCats');
    const searchEl = document.getElementById('wdTplSearch');
    const countEl = document.getElementById('wdTplTotalCount');
    if (!wrap) return;

    const all = global.WordData.TEMPLATES;
    if (countEl) countEl.textContent = String(all.length);
    const tabBtn = document.getElementById('wdTabTemplatesBtn');
    if (tabBtn) tabBtn.textContent = `Templates (${all.length})`;

    if (catsHost) {
      const suiteCount = all.filter((t) => t.isMultiPagePack || (t.pages && t.pages >= 7)).length;
      const cats = ['ALL', 'SUITES', ...Array.from(new Set(all.map((t) => t.category)))];
      catsHost.innerHTML = cats.map((c) => {
        const label = c === 'ALL' ? `All (${all.length})` : (c === 'SUITES' ? `7–8 Page Suites (${suiteCount})` : c);
        return `<button type="button" class="es-pill-tab ${activeTplCat === c ? 'active' : ''}" data-wtcat="${esc(c)}">${esc(label)}</button>`;
      }).join('');
      catsHost.querySelectorAll('[data-wtcat]').forEach((btn) => {
        btn.onclick = () => { activeTplCat = btn.dataset.wtcat; renderTemplates(); };
      });
    }
    if (searchEl && !searchEl.dataset.bound) {
      searchEl.dataset.bound = '1';
      searchEl.addEventListener('input', renderTemplates);
    }

    const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const list = all.filter((tpl) => {
      if (activeTplCat === 'SUITES') {
        if (!tpl.isMultiPagePack && !(tpl.pages >= 7)) return false;
      } else if (activeTplCat !== 'ALL' && tpl.category !== activeTplCat) return false;
      if (!q) return true;
      return (tpl.name + ' ' + tpl.category + ' ' + tpl.desc).toLowerCase().includes(q);
    });

    const rc = document.getElementById('wdTplResultCount');
    if (rc) rc.textContent = list.length + (list.length === 1 ? ' template' : ' templates');
    const clr = document.getElementById('wdTplSearchClear');
    if (clr) clr.hidden = !q;
    if (!list.length) {
      wrap.innerHTML = '<div class="es-card"><p class="es-card-desc">No matching templates</p></div>';
      return;
    }

    wrap.innerHTML = list.map((tpl) => {
      const pageCount = tpl.pages || (tpl.html ? ((tpl.html.match(/wd-page-break/g) || []).length + 1) : 1);
      const badgeHtml = pageCount > 1 ? `<span class="wd-tpl-pagebadge">${pageCount} Pages</span>` : '';
      return `<div class="es-card">
      <div class="wd-tpl-preview" onclick="window.wdApp.openTemplate('${esc(tpl.id)}')">
        <div class="wd-tpl-preview-inner">${global.WordBridge ? global.WordBridge.sanitizeHtml(tpl.html) : tpl.html}</div>
        <div class="wd-tpl-preview-fade"></div>
        ${badgeHtml}
      </div>
      <div class="es-card-top" style="margin-top:4px;">
        <div>
          <div class="es-card-title">${esc(tpl.name)}</div>
          <span class="es-pill es-pill-blue">${esc(tpl.category)}</span>
          ${pageCount >= 7 ? '<span class="es-pill es-pill-amber" style="margin-left:4px;">Modern ' + pageCount + '-Page Pack</span>' : ''}
        </div>
      </div>
      <p class="es-card-desc">${esc(tpl.desc)}</p>
      <div class="es-card-actions sol-card-actions-stack">
        <button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.openTemplate('${esc(tpl.id)}')">Open &amp; Edit</button>
        <button type="button" class="es-btn es-btn-sm" onclick="window.wdApp.downloadTemplate('${esc(tpl.id)}')">Download</button>
      </div>
    </div>`;
    }).join('');
  }

  function renderLearn() {
    const wrap = document.getElementById('wdLearnGrid');
    if (!wrap) return;
    const previews = [
      '<div style="color:#0f2b46;font-weight:700;font-size:12px;border-bottom:1.5px solid #1d4ed8;">H1. Executive Heading</div><div style="color:#334155;">Structured body paragraph using <strong>Bold</strong> &amp; clean spacing.</div>',
      '<div style="color:#1d4ed8;font-weight:700;">• Key Takeaway Bullet</div><div>1. Step One Process &nbsp; 2. Step Two Review</div>',
      '<table class="sol-lq-grid"><tr><th>Metric</th><th>Q1</th><th>Q2</th></tr><tr><td>Revenue</td><td>₹18L</td><td><strong>₹24L</strong></td></tr></table>',
      '<div style="font-weight:700;color:#0f2b46;text-transform:uppercase;font-size:10px;">Single-Column ATS Standard</div><div style="border-left:3px solid #1d4ed8;padding-left:6px;">Experience • Education • Skills</div>',
      '<div style="font-size:10.5px;color:#475569;">End of Chapter 1</div><div style="border-top:1.5px dashed #1d4ed8;text-align:center;color:#1d4ed8;font-size:9.5px;font-weight:700;">— Page Break —</div><div style="font-size:10.5px;font-weight:700;">Chapter 2 Starts Cleanly</div>',
      '<div style="background:#eff6ff;border-left:3px solid #0f2b46;padding:4px 6px;"><strong>Executive Summary:</strong> APA (2026) cited report.</div>'
    ];
    wrap.innerHTML = global.WordData.LEARN_TOPICS.map((l, idx) => `<div class="es-card">
      <div class="sol-lq-preview" onclick="window.wdApp.switchView('editor')" title="Click preview to open Docs Editor">
        <div class="sol-lq-winbar">
          <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> A4 Guide Sample</span>
        </div>
        <div class="sol-lq-stage"><div class="sol-lq-docmini">${previews[idx % previews.length]}</div></div>
      </div>
      <div class="es-card-top">
        <div class="es-card-title">${esc(l.title)}</div>
        <span class="es-pill es-pill-amber">${esc(l.level)} • ${esc(l.time)}</span>
      </div>
      <p class="es-card-desc">${esc(l.summary)}</p>
      <ul style="margin:4px 0 0; padding-left:18px; font-size:12.5px; line-height:1.5;">
        ${l.points.filter((p) => !(global.innerWidth <= 768 && /ctrl|shortcut/i.test(p))).map((p) => `<li>${esc(p)}</li>`).join('')}
      </ul>
      <div class="es-card-actions sol-card-actions-stack"><button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.switchView('editor')">Open in Editor</button></div>
    </div>`).join('');
  }

  function renderQuiz() {
    const mcqWrap = document.getElementById('wdQuizMcqs');
    const chalWrap = document.getElementById('wdQuizChallenges');
    const letters = ['A', 'B', 'C', 'D'];
    if (mcqWrap) {
      let score = 0;
      const total = global.WordData.QUIZ_MCQS.length;
      global.WordData.QUIZ_MCQS.forEach((q, idx) => {
        if (state.quizProgress['q_' + idx] === q.answer) score++;
      });
      const pct = total ? Math.round((score / total) * 100) : 0;
      const scoreEl = document.getElementById('wdQuizScore');
      if (scoreEl) {
        scoreEl.innerHTML = `${score} / ${total} (${pct}%)<div class="sol-quiz-bar-track" style="min-width:140px;"><div class="sol-quiz-bar-fill" style="width:${pct}%"></div></div>`;
      }

      mcqWrap.innerHTML = global.WordData.QUIZ_MCQS.map((q, idx) => {
        const chosen = state.quizProgress['q_' + idx];
        const statusPill = chosen !== undefined
          ? `<span class="es-pill ${chosen === q.answer ? 'es-pill-green' : 'es-pill-amber'}">${chosen === q.answer ? 'Correct ✓' : 'Review'}</span>`
          : `<span class="es-pill es-pill-blue">${esc(q.level)}</span>`;
        return `<div class="es-card">
          <div class="es-card-top"><div class="es-card-title sol-quiz-q">Q${idx + 1}. ${esc(global.innerWidth <= 768 ? q.q.replace(/Ctrl\s*\+\s*[A-Z]/gi, 'the toolbar button') : q.q)}</div>${statusPill}</div>
          <div style="display:grid; gap:6px; margin-top:6px;">
            ${q.options.map((opt, oIdx) => {
              let cls = 'es-btn es-btn-sm sol-mcq-btn';
              if (chosen !== undefined) {
                if (oIdx === q.answer) cls += ' es-btn-green';
                else if (oIdx === chosen) cls += ' es-btn-danger';
              }
              return `<button type="button" class="${cls}" onclick="window.wdApp.answerQuiz(${idx}, ${oIdx})"><span class="sol-mcq-letter">${letters[oIdx] || oIdx + 1}</span><span>${esc(opt)}</span></button>`;
            }).join('')}
          </div>
          ${chosen !== undefined ? `<p class="es-card-desc" style="margin-top:6px;border-top:1px solid var(--es-border);padding-top:6px;"><strong>Explanation:</strong> ${esc(q.exp)}</p>` : ''}
        </div>`;
      }).join('');
    }
    if (chalWrap) {
      const cPreviews = [
        '<div style="color:#0f2b46;font-weight:700;font-size:12px;">H1: Executive Report Title</div><table class="sol-lq-grid"><tr><th>Metric</th><th>Value</th></tr><tr><td>ROI</td><td class="sol-chal-target">+24%</td></tr></table>',
        '<div style="font-size:10.5px;color:#334155;">Write <strong>30+ structured words</strong> inside A4 page with <strong>Bold emphasis</strong> &amp; clean hierarchy.</div>'
      ];
      chalWrap.innerHTML = global.WordData.QUIZ_CHALLENGES.map((c, idx) => `<div class="es-card">
        <div class="sol-lq-preview" onclick="window.wdApp.startChallenge('${esc(c.id)}')" title="Click to open interactive challenge">
          <div class="sol-lq-winbar">
            <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> Document Target Goal</span>
            <span>Interactive</span>
          </div>
          <div class="sol-lq-stage"><div class="sol-lq-docmini">${cPreviews[idx % cPreviews.length]}</div></div>
        </div>
        <div class="es-card-title">${esc(c.title)}</div>
        <p class="es-card-desc">${esc(c.instruction)}</p>
        <div class="es-card-actions">
          <button type="button" class="es-btn es-btn-sm es-btn-word" onclick="window.wdApp.startChallenge('${esc(c.id)}')">Try in Document Editor</button>
        </div>
      </div>`).join('');
    }
  }

  function insertTablePrompt() {
    showModal('Insert Table', `<div style="display:grid; gap:10px;">
      <div><label style="font-size:12px;font-weight:600;">Rows</label><input type="number" id="wdTblRows" class="es-input" value="3" min="1" max="20"></div>
      <div><label style="font-size:12px;font-weight:600;">Columns</label><input type="number" id="wdTblCols" class="es-input" value="3" min="1" max="10"></div>
      <button type="button" class="es-btn es-btn-word" id="wdBtnDoInsertTable">Insert Table</button>
    </div>`);
    document.getElementById('wdBtnDoInsertTable').onclick = () => {
      const r = Math.min(20, Math.max(1, parseInt(document.getElementById('wdTblRows').value, 10) || 3));
      const c = Math.min(10, Math.max(1, parseInt(document.getElementById('wdTblCols').value, 10) || 3));
      let html = '<table><thead><tr>';
      for (let j = 0; j < c; j++) html += `<th>Header ${j + 1}</th>`;
      html += '</tr></thead><tbody>';
      for (let i = 0; i < r - 1; i++) {
        html += '<tr>';
        for (let j = 0; j < c; j++) html += '<td>Cell</td>';
        html += '</tr>';
      }
      html += '</tbody></table><p></p>';
      closeModal();
      insertHtmlAtCursor(html);
    };
  }

  function tableMutate(action, optCell) {
    let cell = optCell || activeCellEl;
    if (!cell || !document.body.contains(cell)) {
      restoreSelection();
      const sel = global.getSelection();
      if (sel && sel.anchorNode) {
        const node = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentNode : sel.anchorNode;
        cell = node.closest ? node.closest('td, th') : null;
      }
    }
    if (!cell && activeBlockEl && activeBlockEl.tagName === 'TABLE') {
      cell = activeBlockEl.querySelector('td, th');
    }
    const row = cell ? cell.closest('tr') : null;
    const table = row ? row.closest('table') : null;
    if (!table || !row || !cell) { toast('Click or tap inside a table cell first.'); return; }

    const colIdx = cell.cellIndex;
    if (action === 'addRow' || action === 'addRowAbove') {
      const newRow = row.cloneNode(true);
      Array.from(newRow.children).forEach((c) => {
        const td = document.createElement('td');
        td.textContent = 'Cell';
        c.replaceWith(td);
      });
      if (action === 'addRowAbove') row.before(newRow);
      else row.after(newRow);
      activeCellEl = newRow.cells[Math.min(colIdx, newRow.cells.length - 1)] || cell;
    } else if (action === 'addCol') {
      Array.from(table.querySelectorAll('tr')).forEach((tr) => {
        const isHead = (tr.parentNode && tr.parentNode.tagName === 'THEAD') || (tr.cells[0] && tr.cells[0].tagName === 'TH');
        const el = document.createElement(isHead ? 'th' : 'td');
        el.textContent = isHead ? 'Column' : 'Cell';
        const ref = tr.children[colIdx];
        if (ref) ref.after(el); else tr.appendChild(el);
      });
    } else if (action === 'delRow') {
      const allRows = table.querySelectorAll('tr');
      if (allRows.length <= 1) {
        table.remove();
        activeCellEl = null;
        activeBlockEl = null;
      } else {
        const nextRow = row.nextElementSibling || row.previousElementSibling;
        row.remove();
        activeCellEl = nextRow ? (nextRow.cells[0] || null) : table.querySelector('td, th');
      }
    } else if (action === 'delCol') {
      const rows = Array.from(table.querySelectorAll('tr'));
      const maxCols = rows[0] ? rows[0].children.length : 0;
      if (maxCols <= 1) {
        table.remove();
        activeCellEl = null;
        activeBlockEl = null;
      } else {
        rows.forEach((tr) => {
          if (tr.children[colIdx]) tr.children[colIdx].remove();
        });
        activeCellEl = row.cells[Math.max(0, colIdx - 1)] || table.querySelector('td, th');
      }
    } else if (action === 'delTable') {
      table.remove();
      activeCellEl = null;
      activeBlockEl = null;
    }
    onEditorInput();
    updateBlockFloatBar(activeCellEl);
  }

  function showFindReplaceModal() {
    showModal('Find & Replace in Document', `<div style="display:grid; gap:10px;">
      <div><label style="font-size:12px;font-weight:600;">Find Text</label><input type="text" id="wdFindTxt" class="es-input" placeholder="Word or phrase to find"></div>
      <div><label style="font-size:12px;font-weight:600;">Replace With</label><input type="text" id="wdReplaceTxt" class="es-input" placeholder="Replacement text"></div>
      <button type="button" class="es-btn es-btn-word" id="wdBtnDoReplaceAll">Replace All Occurrences</button>
    </div>`);
    document.getElementById('wdBtnDoReplaceAll').onclick = () => {
      const find = document.getElementById('wdFindTxt').value;
      const rep = document.getElementById('wdReplaceTxt').value;
      if (!find) { toast('Enter text to find.', 'error'); return; }
      const ed = getEditorEl();
      let count = 0;
      const walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'g');
      nodes.forEach((tn) => {
        const matches = tn.nodeValue.match(regex);
        if (matches) {
          count += matches.length;
          tn.nodeValue = tn.nodeValue.replace(regex, rep);
        }
      });
      closeModal();
      onEditorInput();
      toast('Replaced ' + count + ' occurrence(s).');
    };
  }

  let activeBlockEl = null;
  let activeCellEl = null;

  function rgbToHex(col, fallback) {
    if (!col || col === 'transparent') return fallback || '#1d4ed8';
    if (/^#[0-9a-f]{6}$/i.test(col)) return col;
    const m = col.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return fallback || '#1d4ed8';
    return '#' + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('');
  }

  function updateBlockFloatBar(clickedTarget) {
    const bar = document.getElementById('wdBlockFloatBar');
    const ed = getEditorEl();
    if (!bar || !ed) return;
    let node = clickedTarget;
    if (!node) {
      const sel = global.getSelection();
      if (sel && sel.anchorNode && ed.contains(sel.anchorNode)) {
        node = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentNode : sel.anchorNode;
      }
    }
    if (!node || !ed.contains(node)) {
      activeBlockEl = null;
      activeCellEl = null;
      bar.classList.remove('show');
      return;
    }

    const clickedCell = node.closest ? node.closest('td, th') : null;
    if (clickedCell && ed.contains(clickedCell)) activeCellEl = clickedCell;
    else if (!node.closest || !node.closest('table')) activeCellEl = null;

    let block = null;
    let label = '';
    if (node.tagName === 'IMG') { block = node; label = 'Image'; }
    else if (node.tagName === 'HR') { block = node; label = node.classList.contains('wd-page-break') ? 'Page Break' : 'Divider Line'; }
    else if (node.closest) {
      block = node.closest('table') || node.closest('.wd-shape-block, .wd-callout, blockquote, .wd-toc-box, .wd-footnotes-box, .wd-equation');
      if (block) {
        if (block.tagName === 'TABLE') label = 'Table';
        else if (block.classList.contains('wd-shape-block')) label = 'Shape';
        else if (block.classList.contains('wd-toc-box')) label = 'Table of Contents';
        else if (block.classList.contains('wd-footnotes-box')) label = 'Footnotes';
        else if (block.classList.contains('wd-equation')) label = 'Equation';
        else label = 'Callout Box';
      }
    }

    if (!block || !ed.contains(block)) {
      activeBlockEl = null;
      bar.classList.remove('show');
      return;
    }

    activeBlockEl = block;
    let html = `<span>${label}</span>`;
    if (label === 'Table') {
      const cellBg = rgbToHex(activeCellEl ? getComputedStyle(activeCellEl).backgroundColor : '#ffffff', '#ffffff');
      html += `<button type="button" class="wd-float-btn" data-fblk="addRowAbove" title="Insert Row Above">+Row ↑</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="addRow" title="Insert Row Below">+Row ↓</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="addCol" title="Insert Column Right">+Col</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="delRow" title="Delete Active Row">-Row</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="delCol" title="Delete Active Column">-Col</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="shadeHdr">Header Navy</button>`;
      html += `<label class="wd-float-color" title="Selected Cell Fill Color">Cell <input type="color" id="wdCellFillPick" value="${cellBg}"></label>`;
    } else if (label === 'Shape') {
      const shBg = rgbToHex(getComputedStyle(block).backgroundColor, '#1d4ed8');
      const shFg = rgbToHex(getComputedStyle(block).color, '#ffffff');
      html += `<label class="wd-float-color" title="Shape Fill Color">Fill <input type="color" id="wdShapeBgPick" value="${shBg}"></label>`;
      html += `<label class="wd-float-color" title="Shape Text Color">Text <input type="color" id="wdShapeFgPick" value="${shFg}"></label>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="shSmall">S</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="shMed">M</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="shWide">Wide</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="shBorder">Border</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="dupBlock">⧉ Dup</button>`;
    } else if (label === 'Callout Box') {
      html += `<button type="button" class="wd-float-btn" data-fblk="calBlue">Blue</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="calGreen">Green</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="calAmber">Amber</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="dupBlock">⧉ Dup</button>`;
    } else if (label === 'Image') {
      html += `<button type="button" class="wd-float-btn" data-fblk="img35">35%</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="img65">65%</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="img100">100%</button>`;
      html += `<button type="button" class="wd-float-btn" data-fblk="imgCenter">Center</button>`;
    }
    html += `<button type="button" class="wd-float-btn del" data-fblk="remove">✕ Remove ${label}</button>`;
    bar.innerHTML = html;
    bar.classList.add('show');

    const shBgPick = bar.querySelector('#wdShapeBgPick');
    if (shBgPick) shBgPick.oninput = (e) => { if (activeBlockEl) { activeBlockEl.style.background = e.target.value; onEditorInput(); } };
    const shFgPick = bar.querySelector('#wdShapeFgPick');
    if (shFgPick) shFgPick.oninput = (e) => { if (activeBlockEl) { activeBlockEl.style.color = e.target.value; onEditorInput(); } };
    const cellFillPick = bar.querySelector('#wdCellFillPick');
    if (cellFillPick) cellFillPick.oninput = (e) => { if (activeCellEl) { activeCellEl.style.background = e.target.value; onEditorInput(); } };

    bar.querySelectorAll('[data-fblk]').forEach((btn) => {
      btn.onmousedown = (e) => e.preventDefault();
      btn.onclick = () => {
        const act = btn.dataset.fblk;
        if (act === 'remove' && activeBlockEl) {
          activeBlockEl.remove();
          activeBlockEl = null;
          activeCellEl = null;
          bar.classList.remove('show');
          onEditorInput();
          toast('Removed ' + label + '.');
        } else if (act === 'dupBlock' && activeBlockEl) {
          const cloneNode = activeBlockEl.cloneNode(true);
          activeBlockEl.after(cloneNode);
          activeBlockEl = cloneNode;
          onEditorInput();
          toast('Duplicated ' + label + '.');
        } else if (act === 'shadeHdr' && activeBlockEl && activeBlockEl.tagName === 'TABLE') {
          const row = activeBlockEl.rows[0];
          if (row) Array.from(row.cells).forEach((c) => { c.style.background = '#0f2b46'; c.style.color = '#ffffff'; c.style.fontWeight = '700'; });
          onEditorInput();
          toast('Applied Navy header row to table.');
        } else if (['addRow', 'addRowAbove', 'addCol', 'delRow', 'delCol'].includes(act)) {
          tableMutate(act, activeCellEl);
        } else if (act === 'shSmall' && activeBlockEl) {
          activeBlockEl.style.minWidth = '115px'; activeBlockEl.style.minHeight = '54px'; activeBlockEl.style.width = 'auto'; onEditorInput();
        } else if (act === 'shMed' && activeBlockEl) {
          activeBlockEl.style.minWidth = '180px'; activeBlockEl.style.minHeight = '80px'; activeBlockEl.style.width = 'auto'; onEditorInput();
        } else if (act === 'shWide' && activeBlockEl) {
          activeBlockEl.style.width = '100%'; activeBlockEl.style.minHeight = '84px'; onEditorInput();
        } else if (act === 'shBorder' && activeBlockEl) {
          activeBlockEl.style.border = activeBlockEl.style.border && !activeBlockEl.style.border.startsWith('0px') ? '' : '2.5px solid #0f172a';
          onEditorInput();
        } else if (act === 'calBlue' && activeBlockEl) {
          activeBlockEl.style.background = '#eff6ff'; activeBlockEl.style.borderLeftColor = '#2563eb'; activeBlockEl.style.color = '#1e3a8a'; onEditorInput();
        } else if (act === 'calGreen' && activeBlockEl) {
          activeBlockEl.style.background = '#ecfdf5'; activeBlockEl.style.borderLeftColor = '#059669'; activeBlockEl.style.color = '#065f46'; onEditorInput();
        } else if (act === 'calAmber' && activeBlockEl) {
          activeBlockEl.style.background = '#fffbeb'; activeBlockEl.style.borderLeftColor = '#d97706'; activeBlockEl.style.color = '#92400e'; onEditorInput();
        } else if (act === 'img35' && activeBlockEl) {
          activeBlockEl.style.width = '35%'; onEditorInput();
        } else if (act === 'img65' && activeBlockEl) {
          activeBlockEl.style.width = '65%'; onEditorInput();
        } else if (act === 'img100' && activeBlockEl) {
          activeBlockEl.style.width = '100%'; onEditorInput();
        } else if (act === 'imgCenter' && activeBlockEl) {
          activeBlockEl.style.display = 'block'; activeBlockEl.style.margin = '10px auto'; onEditorInput();
        }
      };
    });
  }

  function setupWordContextMenu(ed) {
    if (!ed) return;
    let menu = document.getElementById('wdCtxMenu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'wdCtxMenu';
      menu.className = 'es-ctx-menu';
      document.body.appendChild(menu);
      document.addEventListener('click', () => menu.classList.remove('open'));
    }
    ed.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      updateBlockFloatBar(e.target);
      const tbl = e.target.closest ? e.target.closest('table') : null;
      const cell = e.target.closest ? e.target.closest('td, th') : null;
      const shape = e.target.closest ? e.target.closest('.wd-shape-block, .wd-callout, blockquote') : null;
      const items = [
        ['bold', 'Bold Text', 'Ctrl+B'],
        ['italic', 'Italic Text', 'Ctrl+I'],
        ['clearFmt', 'Clear Formatting', '']
      ];
      if (tbl && cell) {
        items.push('sep',
          ['addRowAbove', '+ Insert Row Above', ''],
          ['addRow', '+ Insert Row Below', ''],
          ['addCol', '+ Insert Column Right', ''],
          ['delRow', '- Delete Row', ''],
          ['delCol', '- Delete Column', ''],
          ['shadeHdr', 'Shade Table Header Navy', ''],
          ['delTable', '✕ Delete Entire Table', '']
        );
      } else if (shape) {
        items.push('sep',
          ['dupShape', '⧉ Duplicate Box / Shape', ''],
          ['removeShape', '✕ Remove Box / Shape', '']
        );
      }
      items.push('sep',
        ['insShape', '+ Insert Colorful Shape (18)', ''],
        ['insTable', '+ Insert Table', ''],
        ['insPageBreak', '+ Insert Page Break', '']
      );
      menu.innerHTML = items.map((it) => it === 'sep'
        ? '<div class="es-ctx-sep"></div>'
        : `<button type="button" class="es-ctx-item" data-wctx="${it[0]}"><span>${it[1]}</span><span style="opacity:0.55;font-size:11px;">${it[2]}</span></button>`
      ).join('');
      menu.querySelectorAll('[data-wctx]').forEach((btn) => {
        btn.onmousedown = (ev) => ev.preventDefault();
        btn.onclick = () => {
          const act = btn.dataset.wctx;
          menu.classList.remove('open');
          if (act === 'bold') execCmd('bold');
          else if (act === 'italic') execCmd('italic');
          else if (act === 'clearFmt') execCmd('removeFormat');
          else if (['addRowAbove', 'addRow', 'addCol', 'delRow', 'delCol', 'delTable'].includes(act)) tableMutate(act, cell);
          else if (act === 'shadeHdr' && tbl && tbl.rows[0]) {
            Array.from(tbl.rows[0].cells).forEach((c) => { c.style.background = '#0f2b46'; c.style.color = '#ffffff'; c.style.fontWeight = '700'; });
            onEditorInput();
          } else if (act === 'dupShape' && shape) {
            const copy = shape.cloneNode(true);
            shape.after(copy);
            onEditorInput();
          } else if (act === 'removeShape' && shape) {
            shape.remove();
            updateBlockFloatBar(null);
            onEditorInput();
          } else if (act === 'insShape') document.getElementById('btnWdShapes')?.click();
          else if (act === 'insTable') document.getElementById('btnWdTable')?.click();
          else if (act === 'insPageBreak') document.getElementById('btnWdPageBreak')?.click();
        };
      });
      menu.style.left = Math.min(window.innerWidth - 215, e.clientX) + 'px';
      menu.style.top = Math.min(window.innerHeight - 340, e.clientY) + 'px';
      menu.classList.add('open');
    });
  }

  function bindUi() {
    const ed = getEditorEl();
    if (ed) {
      ed.addEventListener('input', onEditorInput);
      ed.addEventListener('keyup', () => { saveSelection(); syncWordRibbonState(); updateBlockFloatBar(); });
      ed.addEventListener('mouseup', () => { saveSelection(); syncWordRibbonState(); updateBlockFloatBar(); });
      ed.addEventListener('click', (ev) => updateBlockFloatBar(ev.target));
      ed.addEventListener('touchend', (ev) => {
        setTimeout(() => { saveSelection(); syncWordRibbonState(); updateBlockFloatBar(ev.target); }, 30);
      }, { passive: true });
      let wdLongPress = null;
      ed.addEventListener('touchstart', (ev) => {
        if (ev.touches.length !== 1) return;
        const t = ev.touches[0];
        const tgt = ev.target;
        clearTimeout(wdLongPress);
        wdLongPress = setTimeout(() => {
          tgt.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY
          }));
        }, 560);
      }, { passive: true });
      ed.addEventListener('touchmove', () => clearTimeout(wdLongPress), { passive: true });
      ed.addEventListener('touchend', () => clearTimeout(wdLongPress), { passive: true });
      ed.addEventListener('blur', saveSelection);
      setupWordContextMenu(ed);
    }

    document.querySelectorAll('.es-nav-tab').forEach((btn) => {
      btn.onclick = () => switchView(btn.dataset.view, btn.dataset.ribtab);
    });
    document.querySelectorAll('[data-atab]').forEach((btn) => {
      btn.onclick = () => setAssistantTab(btn.dataset.atab);
    });

    const nameInput = document.getElementById('wdDocNameInput');
    if (nameInput) nameInput.addEventListener('input', () => setSaveStatus('Unsaved', true));

    document.getElementById('btnWdNew').onclick = () => {
      createNewDoc('Untitled Document', '<p><br></p>');
      switchView('editor');
      toast('New document created.');
    };
    document.getElementById('btnDashNew').onclick = () => document.getElementById('btnWdNew').click();

    const fileInput = document.getElementById('wdFileInput');
    document.getElementById('btnWdUpload').onclick = () => fileInput.click();
    document.getElementById('btnDashUpload').onclick = () => fileInput.click();

    fileInput.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const imported = await global.WordBridge.importFile(file);
        createNewDoc(imported.name, imported.html);
        switchView('editor');
        toast('Imported "' + file.name + '" cleanly.');
        if (imported.warnings && imported.warnings.length) {
          showModal('Import Compatibility Notes', '<ul style="padding-left:18px;font-size:13px;line-height:1.5;">' + imported.warnings.map((w) => '<li>' + esc(w) + '</li>').join('') + '</ul>');
        }
      } catch (err) {
        toast(err.message || 'Upload failed', 'error');
      }
    };

    document.getElementById('btnWdSave').onclick = () => saveCurrentDoc(false);
    document.getElementById('btnWdExportDocx').onclick = async (e) => {
      if (e.currentTarget.disabled) return; e.currentTarget.disabled = true;
      try {
        const res = await global.WordBridge.exportDocx(document.getElementById('wdDocNameInput').value, getEditorEl().innerHTML);
        toast('Downloaded ' + res.fileName);
        if (res.warnings && res.warnings.length) {
          showModal('DOCX Export Notes', '<ul style="padding-left:18px;font-size:13px;">' + res.warnings.map((w) => '<li>' + esc(w) + '</li>').join('') + '</ul>');
        }
      } catch (err) {
        toast('DOCX export error: ' + err.message, 'error');
      } finally { document.getElementById('btnWdExportDocx').disabled = false; }
    };
    /* Print/PDF option removed: download only. */
    document.getElementById('btnWdExportHtml').onclick = () => {
      const res = global.WordBridge.exportHtml(document.getElementById('wdDocNameInput').value, getEditorEl().innerHTML);
      toast('Downloaded ' + res.fileName);
    };

    // Ribbon controls
    document.querySelectorAll('[data-cmd]').forEach((btn) => {
      btn.onmousedown = (e) => e.preventDefault();
      btn.onclick = () => execCmd(btn.dataset.cmd, btn.dataset.val);
    });
    document.getElementById('wdBlockFormat').onchange = (e) => execCmd('formatBlock', e.target.value);
    const wdFf = document.getElementById('wdFontFamily');
    if (global.SolFontGallery && wdFf) global.SolFontGallery.populateSelect(wdFf);
    wdFf.onchange = (e) => execCmd('fontName', e.target.value);
    document.getElementById('btnWdFontGallery').onclick = () => {
      global.SolFontGallery.open((stack, name) => {
        wdFf.value = stack;
        execCmd('fontName', stack);
        toast('Applied font: ' + name);
      }, 'SOLMATES Docs — 59 Visual Fonts');
    };
    document.querySelectorAll('.wd-style-tile[data-wstyle]').forEach((tile) => {
      tile.onmousedown = (e) => e.preventDefault();
      tile.onclick = () => {
        const st = tile.dataset.wstyle;
        if (st === 'normal') execCmd('formatBlock', 'P');
        else if (st === 'h1') execCmd('formatBlock', 'H1');
        else if (st === 'h2') execCmd('formatBlock', 'H2');
        else if (st === 'quote') execCmd('formatBlock', 'BLOCKQUOTE');
        else if (st === 'code') execCmd('formatBlock', 'PRE');
        else if (st === 'title') {
          restoreSelection();
          const txt = (global.getSelection() && !global.getSelection().isCollapsed) ? global.getSelection().toString() : 'Executive Title';
          insertHtmlAtCursor(`<h1 style="font-family:'Playfair Display',serif;font-size:30px;color:#0f2b46;">${esc(txt)}</h1>`);
        } else if (st === 'subtitle') {
          restoreSelection();
          const txt = (global.getSelection() && !global.getSelection().isCollapsed) ? global.getSelection().toString() : 'Document Subtitle';
          insertHtmlAtCursor(`<p style="color:#475569;font-style:italic;font-size:15px;">${esc(txt)}</p>`);
        } else if (st === 'gradient') {
          restoreSelection();
          const txt = (global.getSelection() && !global.getSelection().isCollapsed) ? global.getSelection().toString() : 'Gradient Heading';
          insertHtmlAtCursor(`<span class="wd-fx-gradient">${esc(txt)}</span>&nbsp;`);
        }
        toast('Applied style: ' + st.toUpperCase());
      };
    });
    function applyDocFontSizePt(pt) {
      restoreSelection();
      const sel = global.getSelection();
      const size = Math.max(8, Math.min(72, Number(pt) || 11));
      if (sel && !sel.isCollapsed && getEditorEl().contains(sel.anchorNode)) {
        insertHtmlAtCursor(`<span style="font-size:${size}pt;">${esc(sel.toString())}</span>`);
      } else {
        document.execCommand('fontSize', false, size <= 10 ? '2' : (size <= 14 ? '3' : (size <= 18 ? '4' : (size <= 24 ? '5' : (size <= 36 ? '6' : '7')))));
      }
      document.getElementById('wdFontSize').value = String(size);
    }
    const wdSizeSteps = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36, 48, 72];
    document.getElementById('wdFontSize').onchange = (e) => applyDocFontSizePt(e.target.value);
    document.getElementById('btnWdFontGrow').onclick = () => {
      const cur = Number(document.getElementById('wdFontSize').value) || 11;
      const nxt = wdSizeSteps.find((s) => s > cur) || 72;
      applyDocFontSizePt(nxt);
    };
    document.getElementById('btnWdFontShrink').onclick = () => {
      const cur = Number(document.getElementById('wdFontSize').value) || 11;
      const prev = wdSizeSteps.slice().reverse().find((s) => s < cur) || 8;
      applyDocFontSizePt(prev);
    };
    document.getElementById('btnWdShapes').onclick = () => {
      global.SolShapesGallery.open((sh, customLabel) => {
        insertHtmlAtCursor(global.SolShapesGallery.buildDocShapeHtml(sh, customLabel) + '&nbsp;');
        toast('Inserted "' + sh.name + '" shape.');
      }, 'SOLMATES Docs — 18 Visual Shapes');
    };
    function applyWordPageDims() {
      const page = getEditorEl();
      const orient = document.getElementById('wdOrientSelect')?.value || 'portrait';
      const pSize = document.getElementById('wdPageSizeSelect')?.value || 'a4';
      const dims = { a4: [794, 1120], letter: [816, 1056], legal: [816, 1344], a5: [560, 794] }[pSize] || [794, 1120];
      page.style.maxWidth = (orient === 'landscape' ? dims[1] : dims[0]) + 'px';
      page.style.minHeight = (orient === 'landscape' ? Math.min(dims[0], 740) : Math.min(dims[1], 920)) + 'px';
      let ps = document.getElementById('wdDynamicPrintPage');
      if (!ps) { ps = document.createElement('style'); ps.id = 'wdDynamicPrintPage'; document.head.appendChild(ps); }
      const cssSize = pSize === 'a4' ? 'A4' : (pSize === 'letter' ? 'letter' : (pSize === 'legal' ? 'legal' : 'A5'));
      ps.textContent = `@media print { @page { size: ${cssSize} ${orient}; margin: 12mm 14mm; } }`;
    }
    if (document.getElementById('wdPageSizeSelect')) document.getElementById('wdPageSizeSelect').onchange = applyWordPageDims;
    document.getElementById('wdTextColor').oninput = (e) => execCmd('foreColor', e.target.value);
    document.getElementById('wdHighlightColor').oninput = (e) => execCmd('hiliteColor', e.target.value);
    document.getElementById('btnWdNoHighlight').onclick = () => execCmd('hiliteColor', 'transparent');
    document.querySelectorAll('[data-wd-fore]').forEach((b) => {
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => { document.getElementById('wdTextColor').value = b.dataset.wdFore; execCmd('foreColor', b.dataset.wdFore); };
    });
    document.querySelectorAll('[data-wd-hilite]').forEach((b) => {
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => { document.getElementById('wdHighlightColor').value = b.dataset.wdHilite; execCmd('hiliteColor', b.dataset.wdHilite); };
    });
    global.addEventListener('keydown', (e) => {
      if (state.activeView !== 'editor') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveCurrentDoc(false); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); showFindReplaceModal(); }
    });
    document.getElementById('wdLineSpacing').onchange = (e) => {
      getEditorEl().style.lineHeight = e.target.value;
    };

    document.getElementById('btnWdTable').onclick = insertTablePrompt;
    document.getElementById('btnWdAddRow').onclick = () => tableMutate('addRow');
    document.getElementById('btnWdAddCol').onclick = () => tableMutate('addCol');
    document.getElementById('btnWdDelRow').onclick = () => tableMutate('delRow');
    document.getElementById('btnWdDelCol').onclick = () => tableMutate('delCol');
    document.getElementById('btnWdDelTable').onclick = () => tableMutate('delTable');
    document.getElementById('btnWdCallout').onclick = () => insertHtmlAtCursor('<div class="wd-callout"><strong>Key Note:</strong> Write highlighted note here...</div><p></p>');
    document.getElementById('btnWdDivider').onclick = () => insertHtmlAtCursor('<hr><p></p>');
    document.getElementById('btnWdPageBreak').onclick = () => insertHtmlAtCursor('<hr class="wd-page-break"><p></p>');
    document.getElementById('btnWdFindReplace').onclick = showFindReplaceModal;
    document.getElementById('btnWdTextEffects').onclick = () => {
      restoreSelection();
      const sel = global.getSelection();
      const pickedText = (sel && !sel.isCollapsed) ? sel.toString() : 'Styled Sample Heading';
      const effects = [
        { name: 'Navy-Gold Gradient', previewStyle: 'font-size:18px;', cls: 'wd-fx-gradient', sample: pickedText },
        { name: 'Outlined Display', previewStyle: 'font-size:18px;', cls: 'wd-fx-outline', sample: pickedText },
        { name: 'Soft Blue Glow', previewStyle: 'font-size:17px;', cls: 'wd-fx-glow', sample: pickedText },
        { name: '3D Drop Shadow', previewStyle: 'font-size:18px;', cls: 'wd-fx-shadow', sample: pickedText },
        { name: 'Small Caps Formal', previewStyle: 'font-size:15px;', cls: 'wd-fx-smallcaps', sample: pickedText },
        { name: 'Cursive Signature', previewStyle: "font-family:'Dancing Script',cursive;font-size:20px;color:#0f2b46;", style: "font-family:'Dancing Script',cursive;font-size:22px;color:#0f2b46;", sample: pickedText },
        { name: 'Editorial Serif (Playfair)', previewStyle: "font-family:'Playfair Display',serif;font-size:17px;font-weight:700;color:#0f172a;", style: "font-family:'Playfair Display',serif;font-size:20px;font-weight:700;", sample: pickedText },
        { name: 'Bold Poster (Bebas Neue)', previewStyle: "font-family:'Bebas Neue',sans-serif;font-size:20px;letter-spacing:1px;color:#0f2b46;", style: "font-family:'Bebas Neue',sans-serif;font-size:24px;letter-spacing:1.2px;", sample: pickedText },
        { name: 'Status Badge Pill', previewStyle: 'font-size:13px;', cls: 'wd-fx-pill', sample: pickedText },
        { name: 'Monospace Code Tag', previewStyle: 'font-size:13px;', cls: 'wd-fx-codepill', sample: pickedText }
      ];
      showModal('Word Text Styles & Typography Effects', `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;">
        ${effects.map((fx, i) => `<button type="button" class="es-btn" style="flex-direction:column;align-items:flex-start;padding:10px;height:auto;text-align:left;" data-wdfx="${i}">
          <span style="font-size:11px;color:var(--es-muted);margin-bottom:4px;">${esc(fx.name)}</span>
          <span class="${fx.cls || ''}" style="${fx.previewStyle || ''}">${esc(fx.sample)}</span>
        </button>`).join('')}
      </div>`);
      document.querySelectorAll('[data-wdfx]').forEach((btn) => {
        btn.onclick = () => {
          const fx = effects[Number(btn.dataset.wdfx)];
          closeModal();
          const attrs = [fx.cls ? `class="${fx.cls}"` : '', fx.style ? `style="${fx.style}"` : ''].filter(Boolean).join(' ');
          insertHtmlAtCursor(`<span ${attrs}>${esc(fx.sample)}</span>&nbsp;`);
          toast('Applied "' + fx.name + '" typography style.');
        };
      });
    };

    document.getElementById('wdChangeCase').onchange = (e) => {
      const mode = e.target.value;
      e.target.value = '';
      if (!mode) return;
      restoreSelection();
      const sel = global.getSelection();
      const raw = sel ? sel.toString() : '';
      if (!raw) { toast('Select some text inside the page first.'); return; }
      let rep = raw;
      if (mode === 'upper') rep = raw.toUpperCase();
      else if (mode === 'lower') rep = raw.toLowerCase();
      else if (mode === 'title') rep = raw.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
      else if (mode === 'sentence') rep = raw.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
      document.execCommand('insertText', false, rep);
      onEditorInput();
    };
    document.getElementById('btnWdDateStamp').onclick = () => {
      insertHtmlAtCursor('<span>' + new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + '</span>');
    };
    document.getElementById('btnWdHeaderBlock').onclick = () => {
      const ed = getEditorEl();
      const hdr = '<p style="text-align:right;font-size:12px;color:#64748b;border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin-bottom:16px;">Document Header — SOLMATES Word</p>';
      ed.insertAdjacentHTML('afterbegin', hdr);
      onEditorInput();
      toast('Added Document Header.');
    };
    document.getElementById('btnWdFooterBlock').onclick = () => {
      const ed = getEditorEl();
      const ftr = '<p style="text-align:center;font-size:12px;color:#64748b;border-top:1px solid #cbd5e1;padding-top:8px;margin-top:24px;">Page Footer — Prepared in SOLMATES Word</p>';
      ed.insertAdjacentHTML('beforeend', ftr);
      onEditorInput();
      toast('Added Document Footer.');
    };
    document.getElementById('wdMarginsSelect').onchange = (e) => {
      getEditorEl().style.padding = e.target.value;
    };
    document.getElementById('wdOrientSelect').onchange = () => {
      applyWordPageDims();
    };
    document.getElementById('wdColsSelect').onchange = (e) => {
      const page = getEditorEl();
      page.style.columnCount = e.target.value === '1' ? 'auto' : e.target.value;
      page.style.columnGap = e.target.value === '1' ? 'normal' : '28px';
      toast('Page Columns: ' + e.target.value);
    };
    document.getElementById('wdWatermarkSelect').onchange = (e) => {
      const page = getEditorEl();
      if (e.target.value) page.setAttribute('data-watermark', e.target.value);
      else page.removeAttribute('data-watermark');
      toast(e.target.value ? 'Watermark set: ' + e.target.value : 'Watermark removed.');
    };
    document.getElementById('wdPageBgSelect').onchange = (e) => {
      applyWordPageBg(e.target.value);
      onEditorInput();
      toast('Updated page color.');
    };
    if (document.getElementById('wdPageColorPicker')) {
      document.getElementById('wdPageColorPicker').oninput = (e) => {
        applyWordPageBg(e.target.value);
        onEditorInput();
      };
    }
    const openWordPageBgGallery = () => {
      const presets = [
        { name: 'Classic White', bg: '#ffffff' },
        { name: 'Warm Ivory', bg: '#fffbeb' },
        { name: 'Soft Sky', bg: '#f0f9ff' },
        { name: 'Mint Sage', bg: '#f0fdf4' },
        { name: 'Peach Cream', bg: '#fff7ed' },
        { name: 'Lavender Mist', bg: '#f5f3ff' },
        { name: 'Rose Blush', bg: '#fff1f2' },
        { name: 'Sky Gradient', bg: 'linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%)' },
        { name: 'Sunrise Tint', bg: 'linear-gradient(135deg, #fffbeb 0%, #ffedd5 100%)' },
        { name: 'Pastel Mint', bg: 'linear-gradient(135deg, #ffffff 0%, #d1fae5 100%)' },
        { name: 'Midnight Dark', bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' },
        { name: 'Forest Dark', bg: 'linear-gradient(135deg, #064e3b 0%, #0f766e 100%)' }
      ];
      showModal('Colorful Page Background Studio', `<div style="display:grid;gap:10px;">
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;">
          ${presets.map((p, i) => `<button type="button" class="es-btn" data-wdpbg="${i}" style="padding:0;overflow:hidden;border-radius:8px;display:flex;flex-direction:column;border:1.5px solid var(--es-border);">
            <div style="width:100%;height:34px;background:${esc(p.bg)};"></div>
            <span style="font-size:10.5px;font-weight:700;padding:4px 5px;width:100%;text-align:center;">${esc(p.name)}</span>
          </button>`).join('')}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--es-border);padding-top:10px;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;">Custom Color: <input type="color" id="wdModalCustomBg" value="#ffffff"></label>
          <button type="button" class="es-btn es-btn-sm" id="wdModalResetWhite">Reset to White</button>
        </div>
      </div>`);
      document.querySelectorAll('[data-wdpbg]').forEach((b) => {
        b.onclick = () => {
          applyWordPageBg(presets[Number(b.dataset.wdpbg)].bg);
          onEditorInput();
          closeModal();
          toast('Applied colorful page background.');
        };
      });
      document.getElementById('wdModalCustomBg').oninput = (e) => {
        applyWordPageBg(e.target.value);
        onEditorInput();
      };
      document.getElementById('wdModalResetWhite').onclick = () => {
        applyWordPageBg('#ffffff');
        onEditorInput();
        closeModal();
      };
    };
    if (document.getElementById('btnWdPageBgHome')) document.getElementById('btnWdPageBgHome').onclick = openWordPageBgGallery;
    if (document.getElementById('btnWdPageBgGallery')) document.getElementById('btnWdPageBgGallery').onclick = openWordPageBgGallery;
    document.getElementById('btnWdPageBorder').onclick = (e) => {
      const on = getEditorEl().classList.toggle('wd-page-bordered');
      e.currentTarget.classList.toggle('active', on);
      toast(on ? 'Page Border enabled.' : 'Page Border removed.');
    };
    document.getElementById('btnWdReadMode').onclick = (e) => {
      const on = document.body.classList.toggle('wd-read-mode');
      e.currentTarget.classList.toggle('active', on);
      let exitBtn = document.getElementById('wdExitReadBtn');
      if (on && !exitBtn) {
        exitBtn = document.createElement('button');
        exitBtn.id = 'wdExitReadBtn';
        exitBtn.type = 'button';
        exitBtn.className = 'es-btn es-btn-sm es-btn-word wd-exit-read-btn';
        exitBtn.textContent = 'Exit Read Mode';
        exitBtn.onclick = () => document.getElementById('btnWdReadMode').click();
        document.body.appendChild(exitBtn);
      }
      if (exitBtn) exitBtn.style.display = on ? 'inline-flex' : 'none';
    };
    document.getElementById('btnWdSymbol').onclick = () => {
      const syms = ['₹', '€', '£', '¥', '©', '®', '™', '±', '×', '÷', '≤', '≥', '≠', '≈', '→', '✓', '★', '•', '§', '°'];
      showModal('Insert Special Symbol', `<div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${syms.map((s) => `<button type="button" class="es-btn es-btn-sm" style="min-width:40px;font-size:15px;" data-wdsym="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>`);
      document.querySelectorAll('[data-wdsym]').forEach((b) => {
        b.onclick = () => {
          closeModal();
          insertHtmlAtCursor(b.dataset.wdsym);
        };
      });
    };
    document.getElementById('btnWdCoverPage').onclick = () => {
      const title = esc(document.getElementById('wdDocNameInput').value || 'Executive Project Report');
      const dt = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const coverHtml = `<div class="wd-callout" style="padding:36px 28px;border-left:6px solid #0f2b46;background:linear-gradient(135deg,#f8fafc,#eff6ff);margin-bottom:24px;">
        <p style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#185abd;font-weight:700;margin:0 0 8px;">Prepared in SOLMATES Docs</p>
        <h1 style="font-size:28px;margin:0 0 10px;color:#0f2b46;">${title}</h1>
        <p style="margin:0;color:#475569;font-size:14px;">Submitted by: Author Name &nbsp;|&nbsp; Date: ${dt}</p>
      </div><hr class="wd-page-break"><p></p>`;
      getEditorEl().insertAdjacentHTML('afterbegin', coverHtml);
      onEditorInput();
      toast('Inserted styled Cover Page at start of document.');
    };
    document.getElementById('btnWdDropCap').onclick = () => {
      restoreSelection();
      const sel = global.getSelection();
      if (!sel || !sel.anchorNode) { toast('Click inside a paragraph first.'); return; }
      const el = (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentNode : sel.anchorNode).closest('p');
      if (!el || !getEditorEl().contains(el) || !el.textContent.trim()) { toast('Place cursor inside a non-empty paragraph.'); return; }
      el.classList.toggle('wd-dropcap');
      onEditorInput();
      toast(el.classList.contains('wd-dropcap') ? 'Drop Cap applied.' : 'Drop Cap removed.');
    };
    document.getElementById('btnWdWordCountDlg').onclick = () => {
      const ed = getEditorEl();
      const txt = (ed.innerText || '').trim();
      const words = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
      const charsNoSp = txt.replace(/\s/g, '').length;
      const paras = ed.querySelectorAll('p, li, h1, h2, h3').length;
      const mins = Math.max(1, Math.ceil(words / 200));
      showModal('Word Count & Document Statistics', `<div style="display:grid;gap:8px;font-size:13.5px;">
        <div><strong>Words:</strong> ${words}</div>
        <div><strong>Characters (with spaces):</strong> ${txt.length}</div>
        <div><strong>Characters (no spaces):</strong> ${charsNoSp}</div>
        <div><strong>Paragraphs / Blocks:</strong> ${paras}</div>
        <div><strong>Estimated Reading Time:</strong> ~${mins} min</div>
      </div>`);
    };

    // Format Painter
    let wdPaintFormat = null;
    document.getElementById('btnWdFormatPainter').onclick = (e) => {
      restoreSelection();
      wdPaintFormat = {
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        color: document.queryCommandValue('foreColor')
      };
      e.currentTarget.classList.add('active');
      toast('Format copied! Select target text to apply.');
    };
    getEditorEl().addEventListener('mouseup', () => {
      if (!wdPaintFormat) return;
      const sel = global.getSelection();
      if (!sel || sel.isCollapsed) return;
      const fmt = wdPaintFormat;
      wdPaintFormat = null;
      document.getElementById('btnWdFormatPainter')?.classList.remove('active');
      if (fmt.bold !== document.queryCommandState('bold')) document.execCommand('bold');
      if (fmt.italic !== document.queryCommandState('italic')) document.execCommand('italic');
      if (fmt.underline !== document.queryCommandState('underline')) document.execCommand('underline');
      if (fmt.color) document.execCommand('foreColor', false, fmt.color);
      onEditorInput();
      toast('Applied copied text formatting.');
    });

    // Auto Table of Contents
    document.getElementById('btnWdInsertToc').onclick = () => {
      const ed = getEditorEl();
      const headings = Array.from(ed.querySelectorAll('h1, h2, h3')).filter((h) => !h.closest('.wd-toc-box'));
      if (!headings.length) { toast('Add Heading 1 / 2 / 3 in your document first.'); return; }
      const existingToc = ed.querySelector('.wd-toc-box');
      if (existingToc) existingToc.remove();
      const listItems = headings.map((h, i) => {
        const tag = h.tagName.toUpperCase();
        const pad = tag === 'H1' ? '0px' : (tag === 'H2' ? '16px' : '32px');
        return `<li style="margin-left:${pad};list-style:none;"><strong>${i + 1}.</strong> ${esc(h.innerText.trim())}</li>`;
      }).join('');
      const tocHtml = `<div class="wd-toc-box"><strong>Table of Contents</strong><ul>${listItems}</ul></div>`;
      ed.insertAdjacentHTML('afterbegin', tocHtml);
      onEditorInput();
      toast('Inserted updated Table of Contents (' + headings.length + ' headings).');
    };

    // Footnotes Inserter
    document.getElementById('btnWdFootnote').onclick = () => {
      showModal('Insert Footnote', `<div style="display:grid;gap:10px;">
        <div><label style="font-size:12px;font-weight:600;">Footnote Citation / Note Text</label>
        <input type="text" id="wdFnText" class="es-input" placeholder="e.g. RBI Annual Report 2026, p. 42"></div>
        <button type="button" class="es-btn es-btn-word" id="wdBtnAddFn">Insert Footnote</button>
      </div>`);
      document.getElementById('wdBtnAddFn').onclick = () => {
        const note = document.getElementById('wdFnText').value.trim();
        if (!note) return;
        const ed = getEditorEl();
        let fnBox = ed.querySelector('.wd-footnotes-box');
        if (!fnBox) {
          ed.insertAdjacentHTML('beforeend', '<div class="wd-footnotes-box"><strong>Footnotes</strong><ol></ol></div>');
          fnBox = ed.querySelector('.wd-footnotes-box');
        }
        const ol = fnBox.querySelector('ol');
        const num = ol.children.length + 1;
        ol.insertAdjacentHTML('beforeend', `<li>${esc(note)}</li>`);
        closeModal();
        insertHtmlAtCursor(`<sup style="color:#185abd;font-weight:700;">[${num}]</sup>`);
        toast('Inserted Footnote [' + num + '].');
      };
    };

    // Math Equation Inserter
    document.getElementById('btnWdEquation').onclick = () => {
      const presets = [
        ['Compound Annual Growth Rate (CAGR)', 'CAGR = (Ending Value / Beginning Value)^(1 / n) − 1'],
        ['Weighted Average Cost of Capital (WACC)', 'WACC = (E / V) × Re + (D / V) × Rd × (1 − Tc)'],
        ['Break-Even Point (Units)', 'BEP = Fixed Costs / (Selling Price − Variable Cost)'],
        ['Sample Standard Deviation (s)', 's = √[ Σ (xi − x̄)² / (n − 1) ]'],
        ['Quadratic Formula', 'x = [ −b ± √(b² − 4ac) ] / 2a']
      ];
      showModal('Insert Math / Finance Equation', `<div style="display:grid;gap:10px;">
        <div style="display:grid;gap:6px;">
          ${presets.map((p, idx) => `<button type="button" class="es-btn es-btn-sm" style="justify-content:space-between;text-align:left;" data-eqidx="${idx}"><span><strong>${esc(p[0])}</strong></span><code>${esc(p[1])}</code></button>`).join('')}
        </div>
        <div><label style="font-size:12px;font-weight:600;">Or Custom Equation</label>
        <input type="text" id="wdEqCustom" class="es-input" placeholder="e.g. ROI = (Net Profit / Investment) × 100"></div>
        <button type="button" class="es-btn es-btn-word" id="wdBtnInsertCustomEq">Insert Custom Equation</button>
      </div>`);
      document.querySelectorAll('[data-eqidx]').forEach((b) => {
        b.onclick = () => {
          const eq = presets[Number(b.dataset.eqidx)][1];
          closeModal();
          insertHtmlAtCursor(`<div class="wd-equation">${esc(eq)}</div><p></p>`);
        };
      });
      document.getElementById('wdBtnInsertCustomEq').onclick = () => {
        const val = document.getElementById('wdEqCustom').value.trim();
        if (!val) return;
        closeModal();
        insertHtmlAtCursor(`<div class="wd-equation">${esc(val)}</div><p></p>`);
      };
    };

    // Review Comment + Track Changes (Accept / Reject All)
    let trackChangesOn = false;
    document.getElementById('btnWdComment').onclick = () => {
      showModal('Add Review Comment', `<div style="display:grid;gap:10px;">
        <div><label style="font-size:12px;font-weight:600;">Reviewer Note</label>
        <input type="text" id="wdCmtInput" class="es-input" placeholder="e.g. Please verify Q4 figures with Finance"></div>
        <button type="button" class="es-btn es-btn-word" id="wdBtnAddCmt">Insert Comment</button>
      </div>`);
      document.getElementById('wdBtnAddCmt').onclick = () => {
        const c = document.getElementById('wdCmtInput').value.trim();
        if (!c) return;
        closeModal();
        insertHtmlAtCursor(`<span class="wd-comment-mark" title="Review Comment">💬 ${esc(c)}</span>&nbsp;`);
      };
    };
    document.getElementById('btnWdTrackChanges').onclick = (e) => {
      trackChangesOn = !trackChangesOn;
      e.currentTarget.classList.toggle('active', trackChangesOn);
      toast(trackChangesOn ? 'Track Changes ON: new text highlights green.' : 'Track Changes OFF.');
    };
    getEditorEl().addEventListener('beforeinput', (e) => {
      if (!trackChangesOn) return;
      if (e.inputType === 'insertText' && e.data) {
        e.preventDefault();
        insertHtmlAtCursor(`<span class="wd-track-ins">${esc(e.data)}</span>`);
      } else if ((e.inputType === 'deleteContentBackward' || e.inputType === 'deleteContentForward')) {
        const sel = global.getSelection();
        if (sel && !sel.isCollapsed) {
          e.preventDefault();
          const txt = sel.toString();
          insertHtmlAtCursor(`<del class="wd-track-del">${esc(txt)}</del>`);
        }
      }
    });
    document.getElementById('btnWdAcceptAll').onclick = () => {
      const ed = getEditorEl();
      ed.querySelectorAll('.wd-track-del').forEach((n) => n.remove());
      ed.querySelectorAll('.wd-track-ins').forEach((n) => n.replaceWith(document.createTextNode(n.textContent)));
      ed.querySelectorAll('.wd-comment-mark').forEach((n) => n.remove());
      onEditorInput();
      toast('Accepted all tracked changes & cleared resolved comments.');
    };
    document.getElementById('btnWdRejectAll').onclick = () => {
      const ed = getEditorEl();
      ed.querySelectorAll('.wd-track-ins').forEach((n) => n.remove());
      ed.querySelectorAll('.wd-track-del').forEach((n) => n.replaceWith(document.createTextNode(n.textContent)));
      onEditorInput();
      toast('Rejected all tracked insertions/deletions.');
    };

    // Mail Merge Lite (CSV rows -> personalized bulk letters)
    document.getElementById('btnWdMailMerge').onclick = () => {
      showModal('Mail Merge (Client-Side Bulk Letters)', `<div style="display:grid;gap:10px;font-size:12.5px;">
        <p style="margin:0;color:var(--es-muted);">Use placeholders like <code>{{Name}}</code> and <code>{{Company}}</code> inside your Word document, then paste comma-separated rows below:</p>
        <textarea id="wdMmCsv" class="es-input" rows="5">Name,Company,Role\nAarav Sharma,Horizon Tech,Business Analyst\nNeha Verma,Apex Consulting,Strategy Intern</textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="es-btn es-btn-word" id="wdBtnRunMm">Preview &amp; Export Merged Letters (.HTML)</button>
        </div>
        <div id="wdMmPreview" style="max-height:200px;overflow:auto;border:1px solid var(--es-border);border-radius:8px;padding:8px;display:none;"></div>
      </div>`);
      document.getElementById('wdBtnRunMm').onclick = () => {
        const raw = document.getElementById('wdMmCsv').value.trim();
        const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2) { toast('Provide header row + at least 1 data row.', 'error'); return; }
        const headers = lines[0].split(',').map((h) => h.trim());
        const tplHtml = getEditorEl().innerHTML;
        const docs = lines.slice(1).map((row) => {
          const vals = row.split(',').map((v) => v.trim());
          let out = tplHtml;
          headers.forEach((h, idx) => {
            const re = new RegExp(`\\{\\{\\s*${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'gi');
            out = out.replace(re, esc(vals[idx] || ''));
          });
          return `<div style="page-break-after:always;padding-bottom:24px;border-bottom:2px dashed #cbd5e1;margin-bottom:24px;">${out}</div>`;
        });
        const prev = document.getElementById('wdMmPreview');
        prev.innerHTML = `<strong>Generated ${docs.length} personalized document(s):</strong><hr>` + docs.join('');
        prev.style.display = 'block';
        global.WordBridge.exportHtml('MailMerge_Bundle', docs.join(''));
        toast('Exported ' + docs.length + ' merged documents as HTML.');
      };
    };

    const imgInput = document.getElementById('wdImgInput');
    document.getElementById('btnWdImage').onclick = () => imgInput.click();
    imgInput.onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => insertHtmlAtCursor(`<img src="${reader.result}" alt="Inserted image"><p></p>`);
      reader.readAsDataURL(f);
    };

    document.getElementById('btnWdLink').onclick = () => {
      const selText = (global.getSelection() && !global.getSelection().isCollapsed) ? global.getSelection().toString() : '';
      showModal('Insert Hyperlink', `<div style="display:grid; gap:10px;">
        <div><label style="font-size:12px;font-weight:600;">Display text</label><input type="text" id="wdLinkText" class="es-input" placeholder="Link text" value="${esc(selText)}"></div>
        <div><label style="font-size:12px;font-weight:600;">URL</label><input type="url" id="wdLinkUrl" class="es-input" placeholder="https://example.com"></div>
        <button type="button" class="es-btn es-btn-word" id="wdBtnApplyLink">Insert Link</button>
      </div>`);
      document.getElementById('wdBtnApplyLink').onclick = () => {
        const url = document.getElementById('wdLinkUrl').value.trim();
        const text = document.getElementById('wdLinkText').value.trim() || url;
        closeModal();
        if (url) insertHtmlAtCursor(`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>&nbsp;`);
      };
    };

    document.getElementById('wdZoomSelect').onchange = (e) => {
      state.zoom = Number(e.target.value) || 100;
      const page = getEditorEl();
      if (page) page.style.transform = state.zoom === 100 ? 'none' : `scale(${state.zoom / 100})`;
      const vz = document.getElementById('wdViewZoomSelect');
      if (vz) vz.value = String(state.zoom);
    };
    if (document.getElementById('wdViewZoomSelect')) {
      document.getElementById('wdViewZoomSelect').onchange = (e) => {
        const zs = document.getElementById('wdZoomSelect');
        if (zs) { zs.value = e.target.value; zs.dispatchEvent(new Event('change')); }
      };
    }

    // Design Themes (Live H1/H2/Table/Callout palette transform)
    function applyWordTheme(primary, accent, soft) {
      const ed = getEditorEl();
      if (!ed) return;
      ed.querySelectorAll('h1').forEach((h) => { h.style.color = primary; });
      ed.querySelectorAll('h2').forEach((h) => { h.style.color = accent; h.style.borderBottomColor = soft; });
      ed.querySelectorAll('th').forEach((th) => { th.style.background = soft; th.style.color = primary; });
      ed.querySelectorAll('.wd-callout').forEach((c) => { c.style.borderLeftColor = accent; c.style.background = soft; });
      onEditorInput();
      toast('Applied document color theme.');
    }
    if (document.getElementById('btnWdThemeNavy')) document.getElementById('btnWdThemeNavy').onclick = () => applyWordTheme('#0f2b46', '#1d4ed8', '#eff6ff');
    if (document.getElementById('btnWdThemeEmerald')) document.getElementById('btnWdThemeEmerald').onclick = () => applyWordTheme('#064e3b', '#059669', '#ecfdf5');
    if (document.getElementById('btnWdThemeCrimson')) document.getElementById('btnWdThemeCrimson').onclick = () => applyWordTheme('#881337', '#be123c', '#fff1f2');
    if (document.getElementById('btnWdThemeIndigo')) document.getElementById('btnWdThemeIndigo').onclick = () => applyWordTheme('#312e81', '#4f46e5', '#eef2ff');

    if (document.getElementById('wdParaSpaceSelect')) {
      document.getElementById('wdParaSpaceSelect').onchange = (e) => {
        getEditorEl().querySelectorAll('p, li').forEach((p) => { p.style.marginBottom = e.target.value; });
        onEditorInput();
        toast('Updated paragraph spacing.');
      };
    }

    if (document.getElementById('btnWdApaCite')) {
      document.getElementById('btnWdApaCite').onclick = () => {
        showModal('Insert APA 7th Reference', `<div style="display:grid;gap:8px;">
          <input type="text" id="wdApaAuthor" class="es-input" placeholder="Author (e.g. Sharma, R.)" value="Sharma, R.">
          <input type="text" id="wdApaYear" class="es-input" placeholder="Year (e.g. 2026)" value="2026">
          <input type="text" id="wdApaTitle" class="es-input" placeholder="Book / Article Title" value="Digital Strategy & Productivity">
          <input type="text" id="wdApaSource" class="es-input" placeholder="Publisher / Journal" value="Harvard Business Review">
          <button type="button" class="es-btn es-btn-word" id="wdBtnAddApaNow">Insert Reference</button>
        </div>`);
        document.getElementById('wdBtnAddApaNow').onclick = () => {
          const a = document.getElementById('wdApaAuthor').value.trim() || 'Author, A.';
          const y = document.getElementById('wdApaYear').value.trim() || '2026';
          const t = document.getElementById('wdApaTitle').value.trim() || 'Work Title';
          const s = document.getElementById('wdApaSource').value.trim() || 'Journal';
          closeModal();
          insertHtmlAtCursor(`<p>${esc(a)} (${esc(y)}). <em>${esc(t)}</em>. ${esc(s)}.</p>`);
          toast('Inserted APA 7th reference.');
        };
      };
    }

    if (document.getElementById('wdRulerMarginRange')) {
      document.getElementById('wdRulerMarginRange').oninput = (e) => {
        const px = Number(e.target.value) || 48;
        getEditorEl().style.padding = `${Math.max(20, Math.round(px * 0.75))}px ${px}px`;
      };
    }
    if (document.getElementById('btnWdToggleRuler')) {
      document.getElementById('btnWdToggleRuler').onclick = (e) => {
        const r = document.getElementById('wdRulerBar');
        if (!r) return;
        const show = r.style.display === 'none';
        r.style.display = show ? 'flex' : 'none';
        e.currentTarget.classList.toggle('active', show);
      };
    }
    if (document.getElementById('btnWdViewPrint') && document.getElementById('btnWdViewWeb')) {
      document.getElementById('btnWdViewPrint').onclick = () => {
        getEditorEl().classList.remove('wd-web-layout');
        document.getElementById('btnWdViewPrint').classList.add('active');
        document.getElementById('btnWdViewWeb').classList.remove('active');
      };
      document.getElementById('btnWdViewWeb').onclick = () => {
        getEditorEl().classList.add('wd-web-layout');
        document.getElementById('btnWdViewWeb').classList.add('active');
        document.getElementById('btnWdViewPrint').classList.remove('active');
      };
    }
    if (document.getElementById('btnWdOutlinePane')) {
      document.getElementById('btnWdOutlinePane').onclick = () => {
        const sidePane = document.getElementById('wdSidePane');
        const body = document.getElementById('wdSidePaneBody');
        const titleEl = sidePane?.querySelector('.ms-task-pane-head span');
        if (!sidePane || !body) return;
        if (titleEl) titleEl.textContent = 'Navigation Outline';
        const headings = Array.from(getEditorEl().querySelectorAll('h1, h2, h3'));
        body.innerHTML = headings.length
          ? headings.map((h, i) => `<button type="button" class="es-btn es-btn-sm" style="justify-content:flex-start;text-align:left;padding-left:${h.tagName === 'H1' ? 8 : (h.tagName === 'H2' ? 18 : 28)}px;" data-hdjump="${i}">${esc(h.innerText.trim() || 'Heading')}</button>`).join('')
          : '<p style="font-size:12px;color:var(--es-muted);">Add Heading 1/2/3 inside your document to jump quickly here.</p>';
        body.querySelectorAll('[data-hdjump]').forEach((b) => {
          b.onclick = () => {
            const target = headings[Number(b.dataset.hdjump)];
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          };
        });
        sidePane.classList.add('open');
      };
    }

    const searchInput = document.getElementById('wdAssistantSearch');
    if (searchInput) searchInput.addEventListener('input', () => renderAssistantFinder(searchInput.value));

    const paneBtn = document.getElementById('btnWdQuickAssist');
    const closePaneBtn = document.getElementById('btnCloseWdPane');
    const sidePane = document.getElementById('wdSidePane');
    if (paneBtn && sidePane) {
      paneBtn.onclick = () => {
        const titleEl = sidePane.querySelector('.ms-task-pane-head span');
        if (titleEl) titleEl.textContent = 'Quick Insert Blocks';
        renderSidePane('');
        sidePane.classList.toggle('open');
      };
    }
    if (closePaneBtn && sidePane) closePaneBtn.onclick = () => sidePane.classList.remove('open');
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function init() {
    if (global.lucide && global.lucide.createIcons) global.lucide.createIcons();
    const noticeEl = document.getElementById('wdStorageNotice');
    if (noticeEl && global.WordStorage) noticeEl.textContent = global.WordStorage.getStorageNotice();

    bindUi();
    renderQuickStrip();
    renderAssistantFinder('');
    renderGenerators();
    renderTemplates();
    renderLearn();

    let restored = false;
    try {
      const savedQuiz = await global.WordStorage.getMeta('quizProgress');
      if (savedQuiz) state.quizProgress = savedQuiz;
      const lastId = await global.WordStorage.getMeta('lastActiveDocId');
      if (lastId) {
        const doc = await global.WordStorage.getDoc(lastId);
        if (doc) {
          state.currentDocId = doc.id;
          state.currentDocCreatedAt = doc.createdAt;
          document.getElementById('wdDocNameInput').value = doc.name;
          getEditorEl().innerHTML = doc.html || DEFAULT_HTML;
          applyWordPageBg(doc.pageBg || '#ffffff');
          restored = true;
        }
      }
    } catch (e) {}

    if (!restored) {
      // Blank scratch doc only in memory. Persisting a seed here made the
      // last recent item undeletable: it came back on every reload.
      resetToBlankDoc();
    }

    const hashView = (global.location.hash || '').replace('#', '');
    const validViews = ['dashboard','editor','assistant','templates','learn','quiz'];
    const startDirect = new URLSearchParams(global.location.search).get('open') === 'editor';
    switchView(validViews.includes(hashView) ? hashView : (startDirect ? 'editor' : 'dashboard'), 'home');
    global.addEventListener('popstate', (e) => {
      const v = (e.state && e.state.wdView) || (global.location.hash || '').replace('#', '') || 'dashboard';
      wdFromPop = true;
      switchView(validViews.includes(v) ? v : 'dashboard', state.activeRibTab);
    });
    const tplClear = document.getElementById('wdTplSearchClear');
    if (tplClear) tplClear.onclick = () => { const i = document.getElementById('wdTplSearch'); if (i) { i.value = ''; renderTemplates(); i.focus(); } };
    updateMetrics();
    setSaveStatus(state.currentDocId ? 'Saved locally' : 'Ready', false);
    renderQuiz();
    renderHomeTemplates('');
    renderRecentDocs();
    const homeSearch = document.getElementById('wdHomeSearch');
    if (homeSearch && !homeSearch.dataset.bound) {
      homeSearch.dataset.bound = '1';
      homeSearch.addEventListener('input', () => {
        const c = document.getElementById('wdHomeSearchClear');
        if (c) c.hidden = !homeSearch.value;
        renderHomeTemplates(homeSearch.value);
      });
      const homeClear = document.getElementById('wdHomeSearchClear');
      if (homeClear) homeClear.onclick = () => { homeSearch.value = ''; homeClear.hidden = true; renderHomeTemplates(''); homeSearch.focus(); };
    }
  }

  global.wdApp = {
    switchView,
    setAssistantTab,
    loadDoc: loadDocById,
    renameDoc: async (id) => {
      const doc = await global.WordStorage.getDoc(id);
      if (!doc) return;
      showModal('Rename Document', `<div style="display:grid;gap:10px;">
        <input type="text" id="wdRenameVal" class="es-input" value="${esc(doc.name)}">
        <button type="button" class="es-btn es-btn-word" id="wdBtnDoRename">Save Name</button>
      </div>`);
      document.getElementById('wdBtnDoRename').onclick = async () => {
        const nv = document.getElementById('wdRenameVal').value.trim();
        if (!nv) return;
        doc.name = nv;
        await global.WordStorage.saveDoc(doc);
        if (state.currentDocId === id) document.getElementById('wdDocNameInput').value = nv;
        closeModal();
        renderRecentDocs();
        toast('Renamed document.');
      };
    },
    duplicateDoc: async (id) => {
      await global.WordStorage.duplicateDoc(id);
      renderRecentDocs();
      toast('Document duplicated.');
    },
    deleteDoc: async (id) => {
      showModal('Delete Document?', `<p style="font-size:13px;margin:0 0 12px;">Are you sure you want to permanently remove this locally saved document?</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="es-btn es-btn-sm" onclick="document.getElementById('wdModalBackdrop').classList.remove('open')">Cancel</button>
          <button type="button" class="es-btn es-btn-sm es-btn-danger" id="wdConfirmDel">Delete</button>
        </div>`);
      document.getElementById('wdConfirmDel').onclick = async () => {
        const wasCurrent = state.currentDocId === id;
        if (wasCurrent) clearTimeout(state.autoSaveTimer); // pending autosave must not resurrect it
        await global.WordStorage.deleteDoc(id);
        closeModal();
        if (wasCurrent) resetToBlankDoc();
        try {
          const lastId = await global.WordStorage.getMeta('lastActiveDocId');
          if (lastId === id) await global.WordStorage.saveMeta('lastActiveDocId', null);
        } catch (e) {}
        await renderRecentDocs();
        toast('Document deleted.');
      };
    },
    clearHomeSearch: () => { const i = document.getElementById('wdHomeSearch'); if (i) { i.value = ''; const c = document.getElementById('wdHomeSearchClear'); if (c) c.hidden = true; renderHomeTemplates(''); renderRecentDocs(''); } },
    toggleRecentMenu: (btn) => { const m = btn.parentNode.querySelector('.sol-recent-menu'); const was = m && m.classList.contains('open'); document.querySelectorAll('.sol-recent-menu.open').forEach((x) => x.classList.remove('open')); if (m && !was) m.classList.add('open'); },
    downloadDoc: async (id) => { const doc = await global.WordStorage.getDoc(id); if (!doc) return; const res = await global.WordBridge.exportDocx(doc.name, doc.html || '<p></p>'); toast('Downloaded ' + res.fileName); },
    downloadTemplate: async (tplId) => { const tpl = global.WordData.TEMPLATES.find((t) => t.id === tplId); if (!tpl) return; const res = await global.WordBridge.exportDocx(tpl.name, tpl.html); toast('Downloaded ' + res.fileName); },
    openTemplate: (tplId) => {
      const tpl = global.WordData.TEMPLATES.find((t) => t.id === tplId);
      if (!tpl) return;
      createNewDoc(tpl.name, tpl.html);
      switchView('editor');
      toast('Loaded template: ' + tpl.name);
    },
    insertTask: (taskId) => {
      const task = global.WordData.ASSISTANT_TASKS.find((t) => t.id === taskId);
      if (!task) return;
      document.getElementById('wdSidePane')?.classList.remove('open');
      switchView('editor');
      setTimeout(() => {
        insertHtmlAtCursor(task.insertHtml);
        toast('Inserted "' + task.title + '" into document.');
      }, 40);
    },
    runGenerator: (genId) => {
      const gen = global.WordData.GENERATORS.find((g) => g.id === genId);
      const card = document.querySelector(`[data-gen-id="${genId}"]`);
      if (!gen || !card) return;
      const values = {};
      card.querySelectorAll('[data-gfield]').forEach((inp) => { values[inp.dataset.gfield] = inp.value; });
      const html = gen.buildHtml(values);
      switchView('editor');
      setTimeout(() => {
        insertHtmlAtCursor(html);
        toast('Inserted generated block.');
      }, 40);
    },
    answerQuiz: async (qIdx, optIdx) => {
      state.quizProgress['q_' + qIdx] = optIdx;
      try { await global.WordStorage.saveMeta('quizProgress', state.quizProgress); } catch (e) {}
      renderQuiz();
    },
    startChallenge: (cid) => {
      const ch = global.WordData.QUIZ_CHALLENGES.find((c) => c.id === cid);
      if (!ch) return;
      state.activeChallenge = ch;
      const banner = document.getElementById('wdChallengeBanner');
      const txt = document.getElementById('wdChallengeText');
      if (banner && txt) {
        txt.innerHTML = '<strong>' + esc(ch.title) + ':</strong> ' + esc(ch.instruction);
        banner.style.display = 'flex';
      }
      switchView('editor');
    },
    checkChallenge: () => {
      if (!state.activeChallenge) return;
      const res = state.activeChallenge.check(getEditorEl());
      toast(res.msg, res.passed ? 'ok' : 'error');
    }
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
