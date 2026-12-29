/**
 * SOLMATES Excel Studio - Main Application Controller
 */
(function () {
  'use strict';

  const G = window.SolmatesGridEditor;
  const Plugins = window.SolmatesExcelPlugins;
  const Catalog = window.SolmatesFormulaCatalog;
  const TaskFinder = window.SolmatesTaskFinder;
  const GenApi = window.SolmatesFormulaGenerators;
  const TemplatesApi = window.SolmatesTemplates;
  const LearnQuiz = window.SolmatesLearnQuiz;
  const Storage = window.SolmatesExcelStorage;
  const XlsxBridge = window.SolmatesXlsxBridge;
  const ChartsMgr = window.SolmatesChartsManager;

  let controller = null;
  let catalogWithCompat = [];
  let activeView = 'editor';
  let activeRibbonTab = 'home';
  let activeFormulaTab = 'finder';
  let activeTaskCat = 'ALL';
  let activeLibCat = 'ALL';
  let activeExplainerFormula = 'SUM';
  let activeChallenge = null;
  let quizState = { answered: {}, challengesDone: {} };
  let autoSaveTimer = null;
  let activeChartConfig = null;

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function showToast(msg, isError = false) {
    const el = document.getElementById('esToast');
    if (!el) return;
    el.textContent = msg;
    el.style.background = isError ? '#dc2626' : '#0f2b46';
    el.style.display = 'block';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.style.display = 'none'; }, 3400);
  }

  function switchRibbonTab(rib) {
    activeRibbonTab = rib || 'home';
    document.querySelectorAll('.ms-rib-panel').forEach(p => p.classList.toggle('active', p.id === `excelRib-${activeRibbonTab}`));
  }

  let _histInit = false;
  function switchView(viewName, ribTab, fromHistory) {
    const _changed = activeView !== viewName;
    activeView = viewName;
    if (!fromHistory && _histInit && _changed) {
      try { history.pushState({ view: viewName, rib: ribTab || activeRibbonTab }, '', '#' + viewName); } catch (_) {}
    }
    if (_changed) window.scrollTo(0, 0);
    if (viewName === 'editor' && ribTab) activeRibbonTab = ribTab;
    document.querySelectorAll('.es-nav-tab').forEach(b => {
      const sameView = b.dataset.view === viewName;
      const sameRib = !b.dataset.ribtab || b.dataset.ribtab === activeRibbonTab;
      b.classList.toggle('active', sameView && sameRib);
    });
    if (viewName === 'editor') switchRibbonTab(activeRibbonTab);
    document.querySelectorAll('.es-view').forEach(v => v.classList.toggle('active', v.id === `view-${viewName}`));
    if (viewName === 'editor' && controller) {
      controller.render();
      updateSelectionBar();
    }
    if (viewName === 'dashboard') refreshRecentWorkbooks();
    if (viewName === 'formulas') renderFormulaCenter();
    if (viewName === 'templates') renderTemplatesView();
    if (viewName === 'learn') renderLearnView();
    if (viewName === 'quiz') renderQuizView();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function scheduleAutoSave() {
    const badge = document.getElementById('esSaveStatus');
    if (badge) badge.textContent = 'Saving...';
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(async () => {
      try {
        const wbRef = controller.workbook;
        const snap = controller.serializeWorkbook();
        const saved = await Storage.saveWorkbook(snap);
        if (controller.workbook !== wbRef) return; // deleted/switched while saving
        controller.workbook.id = saved.id;
        if (badge) badge.textContent = 'Saved locally';
      } catch (e) {
        if (badge) badge.textContent = 'Local save warning';
      }
    }, 650);
  }

  async function saveWorkbookNow(showFeedback = true) {
    try {
      const wbRef = controller.workbook;
      const snap = controller.serializeWorkbook();
      const saved = await Storage.saveWorkbook(snap);
      if (controller.workbook !== wbRef) return saved; // deleted/switched while saving
      controller.workbook.id = saved.id;
      const badge = document.getElementById('esSaveStatus');
      if (badge) badge.textContent = 'Saved locally';
      if (showFeedback) showToast(`Saved "${saved.name}" to browser storage`);
      return saved;
    } catch (e) {
      showToast('Save failed: ' + e.message, true);
      return null;
    }
  }

  let copiedPaintFormat = null;

  function updateSelectionBar() {
    if (!controller) return;
    if (copiedPaintFormat) {
      const pFmt = copiedPaintFormat;
      copiedPaintFormat = null;
      document.getElementById('btnFormatPainter')?.classList.remove('active');
      if (pFmt.style && Object.keys(pFmt.style).length) controller.applyStyle(pFmt.style);
      if (pFmt.numFmt) controller.applyNumberFormat(pFmt.numFmt);
      showToast('Painted cell format.');
    }
    const refStr = controller.getSelectionRefStr();
    const nameBox = document.getElementById('esNameBox');
    if (nameBox && document.activeElement !== nameBox) nameBox.value = refStr;

    const sel = controller.getNormSel();
    const sIdx = controller.workbook.activeSheetIndex;
    const raw = controller.getRawValue(sIdx, sel.activeR, sel.activeC);
    const fxInput = document.getElementById('esFormulaInput');
    if (fxInput && document.activeElement !== fxInput) {
      fxInput.value = (raw === null || raw === undefined) ? '' : String(raw);
    }

    // Live SUM / AVG / COUNT status bar across selection
    let sum = 0, count = 0, nonEmpty = 0;
    for (let r = sel.r1; r <= sel.r2; r++) {
      for (let c = sel.c1; c <= sel.c2; c++) {
        const val = controller.getEvaluatedValue(sIdx, r, c);
        if (val !== '' && val !== null && val !== undefined) nonEmpty++;
        if (typeof val === 'number' && Number.isFinite(val)) {
          sum += val;
          count++;
        }
      }
    }
    const statusStats = document.getElementById('esSelectionStats');
    if (statusStats) {
      statusStats.textContent = count > 1
        ? `Count: ${nonEmpty} | Num Count: ${count} | Sum: ${Math.round(sum * 100) / 100} | Avg: ${Math.round((sum / count) * 100) / 100}`
        : `Cell ${refStr}`;
    }

    // Highlight active formatting toolbar states
    const st = controller.activeSheet.styles[`${sel.activeR}:${sel.activeC}`] || {};
    const fmt = controller.activeSheet.formats[`${sel.activeR}:${sel.activeC}`] || 'general';
    document.getElementById('btnFmtBold')?.classList.toggle('active', Boolean(st.bold));
    document.getElementById('btnFmtItalic')?.classList.toggle('active', Boolean(st.italic));
    document.getElementById('btnFmtUnderline')?.classList.toggle('active', Boolean(st.underline));
    document.getElementById('btnFmtStrike')?.classList.toggle('active', Boolean(st.strike));
    document.getElementById('btnFmtWrap')?.classList.toggle('active', Boolean(st.wrap));
    document.getElementById('btnAlignLeft')?.classList.toggle('active', st.align === 'left');
    document.getElementById('btnAlignCenter')?.classList.toggle('active', st.align === 'center');
    document.getElementById('btnAlignRight')?.classList.toggle('active', st.align === 'right');
    document.getElementById('btnVAlignTop')?.classList.toggle('active', st.vAlign === 'top');
    document.getElementById('btnVAlignMid')?.classList.toggle('active', st.vAlign === 'middle');
    document.getElementById('btnVAlignBot')?.classList.toggle('active', st.vAlign === 'bottom');
    const ffEl = document.getElementById('esFontFamily');
    if (ffEl) ffEl.value = st.fontFamily || 'Inter, sans-serif';
    const fsEl = document.getElementById('esFontSize');
    if (fsEl) fsEl.value = String(st.fontSize || 12);
    const numFmtEl = document.getElementById('esNumFormat');
    if (numFmtEl) numFmtEl.value = fmt;

    const protectBtn = document.getElementById('btnProtectSheet');
    if (protectBtn) {
      const isProt = Boolean(controller.activeSheet && controller.activeSheet.protected);
      protectBtn.classList.toggle('active', isProt);
      protectBtn.textContent = isProt ? '🔒 Unprotect Sheet' : 'Protect Sheet';
    }

    renderSheetTabs();
    // Auto-refresh active live chart if open
    if (activeChartConfig && document.getElementById('esSideDrawer')?.classList.contains('open') && document.getElementById('esChartCanvas')) {
      try {
        ChartsMgr.renderChart(document.getElementById('esChartCanvas'), activeChartConfig, (si, r, c) => controller.getEvaluatedValue(si, r, c), document.documentElement.classList.contains('dark'));
      } catch (_) {}
    }
    const floatBox = document.getElementById('esFloatChartBox');
    const floatCanvas = document.getElementById('esFloatChartCanvas');
    if (floatBox && floatBox.classList.contains('open') && floatCanvas && activeChartConfig) {
      try {
        ChartsMgr.renderChart(floatCanvas, activeChartConfig, (si, r, c) => controller.getEvaluatedValue(si, r, c), document.documentElement.classList.contains('dark'));
      } catch (_) {}
    }
  }

  function renderSheetTabs() {
    const host = document.getElementById('esSheetTabs');
    if (!host || !controller) return;
    host.innerHTML = '';
    controller.workbook.sheets.forEach((s, idx) => {
      const btn = document.createElement('div');
      btn.className = 'es-sheet-tab' + (idx === controller.workbook.activeSheetIndex ? ' active' : '');
      btn.innerHTML = `<span class="es-sheet-title">${esc(s.name)}</span>`;
      btn.onclick = () => controller.switchSheet(idx);
      btn.ondblclick = (e) => {
        e.stopPropagation();
        const nm = prompt('Rename worksheet:', s.name);
        if (nm) controller.renameSheet(idx, nm);
      };
      host.appendChild(btn);
    });
  }

  function insertFormulaIntoEditor(formulaStr, jumpToEditor = true) {
    if (!controller) { showToast('Open a sheet first, then insert the formula.', true); return; }
    if (!formulaStr) { showToast('The formula is empty.', true); return; }
    const sel = controller.getNormSel();
    const addr = G.addrToStr(sel.activeR, sel.activeC);
    const existing = controller.getCellRaw ? controller.getCellRaw(sel.activeR, sel.activeC) : '';
    if (existing && String(existing).trim() && !confirm(`Cell ${addr} already contains "${existing}".\nReplace it with this formula?\n${formulaStr}`)) return;
    if (jumpToEditor) switchView('editor');
    controller.setCellRaw(sel.activeR, sel.activeC, formulaStr);
    showToast(`Formula added to cell ${addr}: ${formulaStr}`);
  }

  function loadSampleFormulaInEditor(entry) {
    if (!controller || !entry) return;
    const data = (entry.example && entry.example.sampleData) ? entry.example.sampleData.map(r => r.slice()) : [['Value'], [10], [20]];
    const formulaRow = data.length;
    const targetFormula = entry.example?.formula || `=${entry.name}()`;
    // Put label + live formula right below the sample table
    const formulaRowArr = ['Result ->', targetFormula];
    while (formulaRowArr.length < (data[0] ? data[0].length : 2)) formulaRowArr.push('');
    data.push(formulaRowArr);

    controller.loadWorkbook({
      name: `${entry.name} Example`,
      sheets: [{
        name: 'Example',
        data,
        styles: { '0:0': { bold: true, bg: '#0f2b46', color: '#fff' }, '0:1': { bold: true, bg: '#0f2b46', color: '#fff' }, [`${formulaRow}:0`]: { bold: true }, [`${formulaRow}:1`]: { bold: true, bg: '#ecfdf5', color: '#065f46' } }
      }]
    });
    document.getElementById('esWbNameInput').value = controller.workbook.name;
    switchView('editor');
    controller.selectAddressOrRange(`B${formulaRow + 1}`);
    showToast(`Loaded "${entry.name}" live example in Spreadsheet Editor`);
  }

  // ========== DASHBOARD ==========
  const TPL_CAT_MAP = { 'Academic': 'Academic & MBA', 'Academic & HR': 'Academic & MBA', 'Personal Finance': 'Personal & Tax', 'HR & Recruitment': 'HR & Payroll', 'Operations': 'Inventory & Ops', 'Business & Tax': 'Business & Finance' };
  const tplCat = (t) => TPL_CAT_MAP[t.category] || t.category;
  const TPL_SYN = { marksheet:'marks result grade', 'mark sheet':'marks result', payslip:'salary payroll', 'salary slip':'salary payroll', cashflow:'cash flow', pnl:'profit loss', 'profit and loss':'profit loss p&l', 'gst invoice':'gst', 'gst bill':'gst', 'attendance register':'attendance', 'stock tracker':'inventory stock', 'emi calculator':'emi loan', 'loan calculator':'loan emi', 'roas calculator':'roas ads', 'cgpa calculator':'cgpa sgpa', 'sgpa calculator':'sgpa cgpa', result:'marks result', bill:'invoice gst', khata:'ledger account', tankhwah:'salary payroll', haziri:'attendance' };
  function tplScore(tpl, q) {
    q = (q || '').trim().toLowerCase(); if (!q) return 1;
    let expanded = q; Object.keys(TPL_SYN).forEach(k => { if (q.includes(k)) expanded += ' ' + TPL_SYN[k]; });
    const hay = (tpl.name + ' ' + tplCat(tpl) + ' ' + tpl.desc + ' ' + tpl.id.replace(/-/g, ' ') + ' ' + (tpl.sheets || []).map(x => x.name).join(' ')).toLowerCase();
    const squashed = hay.replace(/[^a-z0-9]/g, '');
    const tokens = expanded.split(/[^a-z0-9&]+/).filter(w => w.length > 1 && !['the','for','and','sheet','template','calculator'].includes(w));
    if (!tokens.length) return hay.includes(q) ? 1 : 0;
    let score = 0;
    for (const tok of tokens) {
      const hit = tok.length <= 3 ? new RegExp('\\b' + tok + '\\b').test(hay) : hay.includes(tok);
      if (hit) score += tpl.name.toLowerCase().includes(tok) ? 3 : 1;
      else if (squashed.includes(tok.replace(/[^a-z0-9]/g, ''))) score += 1;
    }
    // exact phrase in name ranks first (e.g. gst -> GST template on top)
    if (tpl.name.toLowerCase().includes(q)) score += 10;
    return score >= Math.min(tokens.length, 2) ? score : 0;
  }
  const tplMatches = (tpl, q) => tplScore(tpl, q) > 0;
  function renderHomeTemplates(filterQ) {
    const grid = document.getElementById('esHomeTemplatesGrid');
    if (!grid || !TemplatesApi) return;
    const q = (filterQ || '').trim().toLowerCase();
    const all = TemplatesApi.TEMPLATES || [];
    const list = (q ? all.map(t => [tplScore(t, q), t]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1]) : all.filter(t => !t.isMultiPagePack).slice(0, 6)).slice(0, 6);
    if (!list.length) {
      grid.innerHTML = '<div class="es-card"><p class="es-card-desc">No matching spreadsheet templates.</p></div>';
      return;
    }
    grid.innerHTML = list.map(tpl => {
      const nSheets = (tpl.sheets && tpl.sheets.length) || 1;
      return `
      <div class="es-card">
        ${buildExcelMiniPreviewHtml(tpl)}
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px; gap:6px; flex-wrap:wrap;">
          <span class="es-tag es-tag-blue">${esc(tplCat(tpl))}</span>
          <span style="font-size:11px;font-weight:700;color:var(--es-muted);">${nSheets > 1 ? `${nSheets} Sheets` : `${(tpl.sheets?.[0]?.data?.length || 1) - 1} rows`}</span>
        </div>
        <h3 class="sol-tpl-title">${esc(tpl.name)}</h3>
        <div class="sol-tpl-actions">
          <button class="es-btn es-btn-green sol-tpl-btn" onclick="window.esApp.openTemplate('${esc(tpl.id)}')">Use Template</button>
        </div>
      </div>`;
    }).join('');
  }

  async function refreshRecentWorkbooks(filterQ) {
    const listEl = document.getElementById('esRecentWorkbooksList');
    if (!listEl) return;
    if (!listEl.dataset.menuBound) { listEl.dataset.menuBound = '1'; document.addEventListener('click', () => document.querySelectorAll('.sol-recent-menu.open').forEach(m => m.classList.remove('open'))); }
    try {
      const q = (filterQ !== undefined && filterQ !== null ? filterQ : (document.getElementById('esHomeSearch')?.value || '')).trim().toLowerCase();
      const raw = await Storage.listWorkbooks();
      const workbooks = q ? raw.filter(w => (w.name || '').toLowerCase().includes(q)) : raw;
      if (!workbooks.length) {
        listEl.innerHTML = `<div style="padding:18px; text-align:center; color:var(--es-muted); font-size:13px;">${q ? `No file named “${esc(q)}” was found.` : 'No saved files yet. Open a blank sheet or a template and it will appear here.'}</div>`;
        return;
      }
      listEl.innerHTML = workbooks.map(wb => {
        const dt = new Date(wb.updatedAt || Date.now()).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
        const sheetCount = (wb.sheets && wb.sheets.length) || 1;
        const firstData = (wb.sheets && wb.sheets[0] && wb.sheets[0].data) || [['A', 'B'], ['', '']];
        const previewRows = firstData.slice(0, 4);
        const colCnt = Math.max(2, Math.min(4, (previewRows[0] && previewRows[0].length) || 3));
        return `
          <div class="es-card" style="padding:12px;">
            <div class="sol-lq-preview" onclick="window.esApp.openSavedWb('${esc(wb.id)}')" title="Click preview to open workbook">
              <div class="sol-lq-winbar">
                <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> ${esc(wb.sheets?.[0]?.name || 'Sheet1')}</span>
                <span>${sheetCount} sheet(s)</span>
              </div>
              <div class="sol-lq-stage">
                <table class="sol-lq-grid">
                  <thead><tr><th>#</th>${Array.from({ length: colCnt }, (_, ci) => `<th>${String.fromCharCode(65 + ci)}</th>`).join('')}</tr></thead>
                  <tbody>
                    ${previewRows.map((rArr, ri) => `<tr><th>${ri + 1}</th>${Array.from({ length: colCnt }, (_, ci) => `<td>${esc(rArr?.[ci] ?? '')}</td>`).join('')}</tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="sol-recent-main">
              <div class="sol-recent-name" title="${esc(wb.name)}">${esc(wb.name)}</div>
              <div class="sol-recent-meta">Updated ${esc(dt)} · On this device</div>
            </div>
            <div class="sol-recent-actions">
              <button class="es-btn es-btn-green sol-recent-open" onclick="window.esApp.openSavedWb('${esc(wb.id)}')">Open</button>
              <button class="sol-recent-icon" title="Download" aria-label="Download ${esc(wb.name)}" onclick="window.esApp.downloadSavedWb('${esc(wb.id)}')"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg></button>
              <button class="sol-recent-icon" title="Delete" aria-label="Delete ${esc(wb.name)}" onclick="window.esApp.deleteSavedWb('${esc(wb.id)}', '${esc(wb.name)}')"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
              <span class="sol-recent-more-wrap">
                <button class="sol-recent-icon" title="More options" aria-label="More options for ${esc(wb.name)}" onclick="event.stopPropagation();document.querySelectorAll('.sol-recent-menu.open').forEach(m=>{if(m!==this.nextElementSibling)m.classList.remove('open')});this.nextElementSibling.classList.toggle('open')"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>
                <span class="sol-recent-menu">
                  <button onclick="window.esApp.renameSavedWb('${esc(wb.id)}', '${esc(wb.name)}')">Rename</button>
                  <button onclick="window.esApp.dupSavedWb('${esc(wb.id)}')">Make a copy</button>
                </span>
              </span>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      listEl.innerHTML = `<div class="es-notice-banner">Could not read local IndexedDB workbooks: ${esc(e.message)}</div>`;
    }
  }

  // ========== FORMULA CENTER ==========
  function renderFormulaCenter() {
    document.querySelectorAll('.es-fc-tab').forEach(b => b.classList.toggle('active', b.dataset.fctab === activeFormulaTab));
    document.querySelectorAll('.es-fc-panel').forEach(p => p.style.display = (p.id === `fc-${activeFormulaTab}`) ? 'block' : 'none');
    if (activeFormulaTab === 'finder') renderTaskFinder();
    else if (activeFormulaTab === 'generator') renderGeneratorsView();
    else if (activeFormulaTab === 'library') renderFormulaLibrary();
    else if (activeFormulaTab === 'explainer') renderFormulaExplainer(activeExplainerFormula);
  }

  function renderTaskFinder() {
    const catsEl = document.getElementById('esTaskCats');
    const resultsEl = document.getElementById('esTaskResults');
    const query = document.getElementById('esTaskSearchInput')?.value || '';

    if (catsEl) {
      catsEl.innerHTML = `<button class="es-pill-btn ${activeTaskCat === 'ALL' ? 'active' : ''}" onclick="window.esApp.setTaskCat('ALL')">All Work Categories</button>` +
        TaskFinder.TASK_CATEGORIES.map(c => `<button class="es-pill-btn ${activeTaskCat === c.id ? 'active' : ''}" onclick="window.esApp.setTaskCat('${c.id}')">${esc(c.label)}</button>`).join('');
    }

    let matches = query.trim() ? TaskFinder.searchTasks(query) : TaskFinder.TASKS.slice();
    if (!query.trim() && activeTaskCat !== 'ALL') matches = matches.filter(t => t.categoryId === activeTaskCat);

    if (!matches.length) {
      resultsEl.innerHTML = `<div class="es-section-box" style="text-align:center;">No exact task matched "${esc(query)}". Try keywords like <strong>profit</strong>, <strong>percentage</strong>, <strong>gst</strong>, <strong>emi</strong>, <strong>attendance</strong>, <strong>duplicate</strong>, or <strong>rank</strong>.</div>`;
      return;
    }

    resultsEl.innerHTML = matches.map(task => {
      const cat = TaskFinder.TASK_CATEGORIES.find(c => c.id === task.categoryId);
      return `
        <div class="es-section-box">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <span class="es-tag es-tag-blue">${esc(cat ? cat.label : task.categoryId)}</span>
              <h3 style="margin:6px 0 2px; font-size:17px;">${esc(task.title)}</h3>
              <p style="margin:0; font-size:13px; color:var(--es-muted);">${esc(task.summary)}</p>
            </div>
          </div>
          <div class="es-cards-grid">
            ${task.formulas.map(fm => `
              <div class="es-card" style="box-shadow:none; background:var(--es-surface-2);">
                <div class="sol-lq-preview" title="Formula preview">
                  <div class="sol-lq-winbar">
                    <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> ${esc(fm.name)}</span>
                    <span>Output: ${esc(fm.expectedResult)}</span>
                  </div>
                  <div class="sol-lq-stage">
                    <div class="sol-lq-fxbar">fx ${esc(fm.formula)}</div>
                    ${fm.sampleData ? `<table class="sol-lq-grid">
                      ${fm.sampleData.slice(0, 3).map((r, ri) => `<tr>${r.map(cell => ri === 0 ? `<th>${esc(cell)}</th>` : `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}
                    </table>` : `<div style="font-size:11px;color:#047857;font-weight:700;">Expected: ${esc(fm.expectedResult)}</div>`}
                  </div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <strong>${esc(fm.name)}</strong>
                  <span class="es-tag">Recommended</span>
                </div>
                <div style="font-size:12.5px; color:var(--es-muted);">${esc(fm.whySuitable)}</div>
                <div style="font-size:11.5px;"><strong>Syntax:</strong> <code>${esc(fm.syntax)}</code></div>
                <div style="font-size:11.5px;">
                  <strong>Arguments:</strong> ${(fm.args || []).map(a => `<code>${esc(a.name)}</code>: ${esc(a.desc)}`).join(' • ')}
                </div>
                <div style="font-size:11.5px; color:var(--es-muted);"><strong>Example:</strong> ${esc(fm.practicalExample)}</div>
                ${fm.alternatives?.length ? `<div style="font-size:11px; color:var(--es-muted);"><strong>Alternatives:</strong> ${esc(fm.alternatives.join(', '))}</div>` : ''}
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
                  <button class="es-btn es-btn-sm" onclick="window.esApp.copyText('${esc(fm.formula.replace(/'/g, "\\'"))}')">Copy</button>
                  <button class="es-btn es-btn-sm es-btn-green" onclick="window.esApp.insertFormula('${esc(fm.formula.replace(/'/g, "\\'"))}')">Insert in sheet</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderGeneratorsView() {
    const grid = document.getElementById('esGeneratorsGrid');
    if (!grid) return;
    grid.innerHTML = GenApi.GENERATORS.map(g => {
      const defaults = {};
      g.fields.forEach(f => defaults[f.key] = f.defaultVal);
      const initialFormula = g.generate(defaults);
      return `
        <details class="es-card es-gen-card" data-gen-id="${esc(g.id)}">
          <summary style="cursor:pointer;list-style:none;"><h4 style="margin:0; font-size:15px;display:inline;">${esc(g.title)}</h4>
          <p style="margin:4px 0 0; font-size:12px; color:var(--es-muted);">${esc(g.desc)}</p>
          <span style="font-size:11px;color:#047857;font-weight:700;">Tap to open ▾</span></summary>
          <div style="display:flex; flex-direction:column; gap:7px; margin:4px 0;">
            ${g.fields.map(fld => `
              <label style="font-size:11.5px; font-weight:600; display:flex; flex-direction:column; gap:3px;">
                ${esc(fld.label)}
                ${fld.type === 'select'
                  ? `<select class="es-select-mini es-gen-input" data-gen="${esc(g.id)}" data-key="${esc(fld.key)}" style="height:32px; width:100%;">${fld.options.map(o => `<option value="${esc(o)}" ${o === fld.defaultVal ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
                  : `<input type="text" class="es-search-input es-gen-input" data-gen="${esc(g.id)}" data-key="${esc(fld.key)}" value="${esc(fld.defaultVal)}" style="padding:6px 10px; font-size:12.5px; min-width:0;">`
                }
              </label>
            `).join('')}
          </div>
          <div style="font-size:11px; color:var(--es-muted);">${esc(g.note)}</div>
          <div class="sol-lq-fxbar" id="gen-preview-${esc(g.id)}" style="margin:6px 0;">${esc(initialFormula)}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="es-btn es-btn-sm" onclick="window.esApp.copyGen('${esc(g.id)}')">Copy</button>
            <button class="es-btn es-btn-sm es-btn-green" onclick="window.esApp.insertGen('${esc(g.id)}')">Insert in selected cell</button>
          </div>
        </details>
      `;
    }).join('');

    grid.querySelectorAll('.es-gen-input').forEach(inp => {
      inp.oninput = inp.onchange = () => {
        const gid = inp.dataset.gen;
        const g = GenApi.GENERATORS.find(x => x.id === gid);
        if (!g) return;
        const vals = {};
        grid.querySelectorAll(`.es-gen-input[data-gen="${gid}"]`).forEach(el => { vals[el.dataset.key] = el.value; });
        const out = document.getElementById(`gen-preview-${gid}`);
        if (out) out.textContent = g.generate(vals);
      };
    });
  }

  function renderFormulaLibrary() {
    const catsEl = document.getElementById('esLibCats');
    const gridEl = document.getElementById('esLibGrid');
    const q = (document.getElementById('esLibSearchInput')?.value || '').trim().toLowerCase();

    if (catsEl) {
      catsEl.innerHTML = `<button class="es-pill-btn ${activeLibCat === 'ALL' ? 'active' : ''}" onclick="window.esApp.setLibCat('ALL')">All 12 Categories (${catalogWithCompat.length})</button>` +
        Catalog.CATEGORIES.map(c => `<button class="es-pill-btn ${activeLibCat === c.id ? 'active' : ''}" onclick="window.esApp.setLibCat('${c.id}')">${esc(c.name)}</button>`).join('');
    }

    const filtered = catalogWithCompat.filter(f => {
      if (activeLibCat !== 'ALL' && f.category !== activeLibCat) return false;
      if (!q) return true;
      const hay = (f.name + ' ' + f.summary + ' ' + f.syntax + ' ' + (f.difficulty || '')).toLowerCase();
      return q.split(/\s+/).every(w => hay.includes(w));
    });

    gridEl.innerHTML = filtered.map(item => {
      const cat = Catalog.CATEGORIES.find(c => c.id === item.category);
      const isOk = item.compatibility.status === 'verified';
      return `
        <div class="es-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <strong style="font-size:15px; color:var(--es-accent);">${esc(item.name)}</strong>
            <span class="es-tag ${isOk ? '' : 'es-tag-warn'}">${isOk ? 'Works in Sheets' : 'Check first'}</span>
          </div>
          <div style="font-size:11.5px; color:var(--es-muted);">${esc(cat ? cat.name : item.category)} • ${esc(item.difficulty)}</div>
          <p style="margin:0; font-size:12.5px; line-height:1.45;">${esc(item.summary)}</p>
          <div class="es-code-box" style="font-size:11.5px;">${esc(item.syntax)}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto;">
            <button class="es-btn es-btn-sm es-btn-primary" onclick="window.esApp.openExplainer('${esc(item.name)}')">Explain + Example</button>
            <button class="es-btn es-btn-sm" onclick="window.esApp.copyText('${esc(item.example.formula.replace(/'/g, "\\'"))}')">Copy</button>
            <button class="es-btn es-btn-sm es-btn-green" onclick="window.esApp.insertFormula('${esc(item.example.formula.replace(/'/g, "\\'"))}')">Insert in cell</button>
          </div>
        </div>
      `;
    }).join('') || `<div class="es-section-box">No formulas match "${esc(q)}".</div>`;
  }

  function renderFormulaExplainer(formulaName) {
    const host = document.getElementById('esExplainerHost');
    if (!host) return;
    const item = catalogWithCompat.find(f => f.name === formulaName) || catalogWithCompat[0];
    if (!item) return;
    activeExplainerFormula = item.name;
    const cat = Catalog.CATEGORIES.find(c => c.id === item.category);
    const isOk = item.compatibility.status === 'verified';

    host.innerHTML = `
      <div class="es-section-box">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
          <div>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="es-tag es-tag-blue">${esc(cat ? cat.name : item.category)}</span>
              <span class="es-tag">${esc(item.difficulty)}</span>
              <span class="es-tag ${isOk ? '' : 'es-tag-warn'}">${esc(item.compatibility.label)}</span>
            </div>
            <h2 style="margin:8px 0 4px; font-size:24px;">=${esc(item.name)}(...)</h2>
            <p style="margin:0; font-size:14px; color:var(--es-muted);">${esc(item.summary)}</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="search" class="es-search-input" style="max-width:170px;padding:7px 10px;" placeholder="Search formula" aria-label="Formula search" oninput="var q=this.value.toLowerCase();this.nextElementSibling.querySelectorAll('option').forEach(function(o){o.hidden=q&&o.value.toLowerCase().indexOf(q)<0})">
            <select class="es-select-mini" style="height:34px;" onchange="window.esApp.openExplainer(this.value)">
              ${catalogWithCompat.map(f => `<option value="${esc(f.name)}" ${f.name === item.name ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
            </select>
            <button class="es-btn" onclick="window.esApp.copyText('${esc(item.example.formula.replace(/'/g, "\\'"))}')">Copy</button>
            <button class="es-btn es-btn-green" onclick="window.esApp.tryFormula('${esc(item.name)}')">Open example sheet</button>
          </div>
        </div>

        ${!isOk ? `
          <div class="es-notice-banner">
            <strong>Engine Compatibility Info:</strong> ${esc(item.compatibility.reason)}<br>
            <strong>Recommended Working Alternative:</strong> ${esc(item.compatibility.alternative)}
          </div>
        ` : ''}

        <button class="es-btn es-btn-sm" style="margin-bottom:10px;" onclick="window.esApp.setFormulaTab('library')">← Back to Library</button>
        <div class="es-cards-grid">
          <div class="es-card" style="box-shadow:none; background:var(--es-surface-2);">
            <h4 style="margin:0;">Syntax & Arguments</h4>
            <div class="es-code-box">${esc(item.syntax)}</div>
            <ul style="margin:6px 0; padding-left:18px; font-size:12.5px; line-height:1.5;">
              ${item.args.length ? item.args.map(a => `<li><code>${esc(a.name)}</code>: ${esc(a.desc)}</li>`).join('') : '<li>No arguments required.</li>'}
            </ul>
            <h4 style="margin:8px 0 4px;">Step-by-Step Usage</h4>
            <ol style="margin:0; padding-left:18px; font-size:12.5px; line-height:1.5;">
              ${item.steps.map(s => `<li>${esc(s)}</li>`).join('')}
            </ol>
          </div>

          <div class="es-card" style="box-shadow:none; background:var(--es-surface-2);">
            <h4 style="margin:0;">Practical Example & Sample Output</h4>
            <table class="es-sample-table">
              ${item.example.sampleData.map((r, ri) => `<tr>${r.map(c => ri === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
            </table>
            <div class="es-code-box">${esc(item.example.formula)}</div>
            <div style="font-size:13px;"><strong>Expected Output:</strong> <span class="es-tag">${esc(item.example.expectedResult)}</span></div>
            <h4 style="margin:10px 0 4px;">Common Errors & Solutions</h4>
            <ul style="margin:0; padding-left:18px; font-size:12px; line-height:1.45;">
              ${item.commonErrors.map(e => `<li><strong>${esc(e.error)}</strong> — ${esc(e.cause)} <em>Fix:</em> ${esc(e.fix)}</li>`).join('')}
            </ul>
            ${item.alternatives?.length ? `<div style="font-size:12px; margin-top:6px;"><strong>Related / Alternatives:</strong> ${item.alternatives.map(a => `<span class="es-tag es-tag-blue" style="margin-right:4px;">${esc(a)}</span>`).join('')}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  // ========== TEMPLATES VIEW (100 Templates + Live Sheet Previews + Search/Filter) ==========
  let activeTplCat = 'ALL';
  function buildExcelMiniPreviewHtml(tpl) {
    const sh = tpl.sheets && tpl.sheets[0];
    if (!sh || !Array.isArray(sh.data)) return '';
    const rows = sh.data.slice(0, 5);
    const maxCols = Math.min(4, Math.max(1, (rows[0] || []).length));
    const hdrStyle = (sh.styles && sh.styles['0:0']) || {};
    const hdrBg = hdrStyle.bg || '#107c41';
    let letters = '<tr class="ms-xls-colletters">';
    for (let c = 0; c < maxCols; c++) letters += `<th>${String.fromCharCode(65 + c)}</th>`;
    letters += '</tr>';
    const body = rows.map((r, rIdx) => {
      const cls = rIdx === 0 ? ' class="ms-xls-hdr"' : '';
      let tds = '';
      for (let c = 0; c < maxCols; c++) {
        const val = r[c] === undefined || r[c] === null ? '' : String(r[c]);
        const isFx = rIdx > 0 && val.startsWith('=');
        const st = rIdx === 0 ? ` style="background:${esc(hdrBg)};"` : '';
        tds += `<td${cls ? '' : (isFx ? ' class="ms-xls-fx"' : '')}${st} title="${esc(val)}">${esc(val)}</td>`;
      }
      return `<tr${cls}>${tds}</tr>`;
    }).join('');
    let sheetStrip = '';
    if (tpl.sheets.length > 1) {
      const shown = tpl.sheets.slice(0, 3).map((s, idx) => `<span class="ms-xls-sheettab ${idx === 0 ? 'active' : ''}">${esc(s.name)}</span>`).join('');
      const extra = tpl.sheets.length > 3 ? `<span style="color:#64748b;font-weight:700;">+${tpl.sheets.length - 3} tabs</span>` : '';
      sheetStrip = `<div class="ms-xls-sheetbar">${shown}${extra}</div>`;
    }
    return `<div class="ms-xls-preview" onclick="window.esApp.openTemplate('${esc(tpl.id)}')"><table><thead>${letters}</thead><tbody>${body}</tbody></table>${sheetStrip}</div>`;
  }

  function renderTemplatesView() {
    const grid = document.getElementById('esTemplatesGrid');
    const catsHost = document.getElementById('esTplCats');
    const searchEl = document.getElementById('esTplSearch');
    const countEl = document.getElementById('esTplTotalCount');
    if (!grid) return;

    const all = TemplatesApi.TEMPLATES;
    if (countEl) countEl.textContent = String(all.length);
    const tabBtn = document.getElementById('esTabTemplatesBtn');
    if (tabBtn) tabBtn.textContent = `Templates (${all.length})`;

    if (catsHost) {
      const suiteCount = all.filter(t => t.isMultiPagePack || (t.sheets && t.sheets.length >= 7)).length;
      const cats = ['ALL', 'SUITES', ...Array.from(new Set(all.map(t => tplCat(t))))];
      catsHost.innerHTML = cats.map(c => {
        const label = c === 'ALL' ? `All (${all.length})` : (c === 'SUITES' ? `Large packs, 7–8 sheets (${suiteCount})` : `${c} (${all.filter(t => tplCat(t) === c).length})`);
        return `<button type="button" class="es-pill-btn ${activeTplCat === c ? 'active' : ''}" data-tcat="${esc(c)}">${esc(label)}</button>`;
      }).join('');
      catsHost.querySelectorAll('[data-tcat]').forEach(btn => {
        btn.onclick = () => { activeTplCat = btn.dataset.tcat; renderTemplatesView(); };
      });
    }
    if (searchEl && !searchEl.dataset.bound) {
      searchEl.dataset.bound = '1';
      searchEl.addEventListener('input', renderTemplatesView);
    }

    const q = (searchEl?.value || '').trim().toLowerCase();
    const filtered = all.map(tpl => [tplScore(tpl, q), tpl]).filter(([sc, tpl]) => {
      if (activeTplCat === 'SUITES') { if (!tpl.isMultiPagePack && (!tpl.sheets || tpl.sheets.length < 7)) return false; }
      else if (activeTplCat !== 'ALL' && tplCat(tpl) !== activeTplCat) return false;
      return sc > 0;
    }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const clearBtn = document.getElementById('esTplClearSearch');
    if (clearBtn) clearBtn.style.display = q ? 'grid' : 'none';
    const rc = document.getElementById('esTplResultCount');
    if (rc) rc.textContent = q ? `${filtered.length} templates found for “${q}”` : `${filtered.length} template`;

    if (!filtered.length) {
      grid.innerHTML = `<div class="es-card"><p class="es-card-desc">No templates found for “${esc(q)}”. Try another word — such as budget, salary, GST, or attendance.</p></div>`;
      return;
    }

    grid.innerHTML = filtered.map(tpl => {
      const nSheets = (tpl.sheets && tpl.sheets.length) || 1;
      return `
      <div class="es-card">
        ${buildExcelMiniPreviewHtml(tpl)}
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px; gap:6px; flex-wrap:wrap;">
          <span class="es-tag es-tag-blue">${esc(tplCat(tpl))}</span>
          <span style="font-size:11px;font-weight:700;color:${nSheets >= 7 ? '#059669' : 'var(--es-muted)'};">${nSheets > 1 ? `${nSheets} sheets together` : `${(tpl.sheets?.[0]?.data?.length || 1) - 1} rows`}</span>
        </div>
        <h3 class="sol-tpl-title">${esc(tpl.name)}</h3>
        <p class="sol-tpl-desc">${esc(tpl.desc)}</p>
        <div class="sol-tpl-actions">
          <button class="es-btn es-btn-green sol-tpl-btn" onclick="window.esApp.openTemplate('${esc(tpl.id)}')">Open &amp; Edit</button>
          <button class="es-btn sol-tpl-btn sol-tpl-download" onclick="window.esApp.downloadTemplate('${esc(tpl.id)}')"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg><span>Download</span></button>
        </div>
      </div>
    `;
    }).join('');
  }

  // ========== LEARN VIEW ==========
  function renderLearnView() {
    const host = document.getElementById('esLearnGrid');
    if (!host) return;
    const q = (document.getElementById('esLearnSearch')?.value || '').trim().toLowerCase();
    const diff = document.getElementById('esLearnDiff')?.value || 'ALL';
    const items = LearnQuiz.LEARN_MODULES.filter(m => {
      if (diff !== 'ALL' && m.difficulty !== diff) return false;
      if (!q) return true;
      const hay = (m.title + ' ' + m.summary + ' ' + m.lessons.join(' ') + ' ' + m.difficulty + ' ' + m.tryFormula).toLowerCase().replace(/\s*\+\s*/g, '+');
      return q.replace(/\s*\+\s*/g, '+').split(/\s+/).every(w => hay.includes(w));
    });
    const samplePreviews = {
      beginners: [['Item', 'Qty', 'Total'], ['Course', '2', '=B2*$B$1']],
      'basic-to-advanced': [['Name', 'Score', 'Status'], ['Neha', '84', 'Pass']],
      'practical-examples': [['Cost', 'Sell', 'Profit %'], ['800', '1000', '25%']],
      shortcuts: [['Ctrl+C / Ctrl+V', 'Copy/Paste'], ['Ctrl+D / F2', 'Fill / Edit']],
      'data-management': [['Raw Name', 'Cleaned'], ['  aMit  ', 'Amit']],
      'charts-reports': [['Zone', 'Sales'], ['North', '₹48L']],
      'business-excel': [['Loan', 'Rate', 'EMI'], ['5,00,000', '9%', '₹22,842']],
      'mba-students': [['Weight', 'Score', 'Weighted'], ['0.4', '85', '=SUMPRODUCT']],
      'business-analysts': [['Month', 'Revenue'], ['Q4', '+24.5%']],
      'office-jobs': [['Emp', 'Att %', 'Bonus'], ['Rahul', '96%', 'Eligible']]
    };
    host.innerHTML = items.map(m => {
      const rows = samplePreviews[m.id] || [['Input A', 'Input B', 'Formula'], ['100', '20', m.tryFormula]];
      return `
      <div class="es-card">
        <div class="sol-lq-preview" title="Example preview">
          <div class="sol-lq-winbar">
            <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> Live Formula Sandbox</span>
            <span>Example</span>
          </div>
          <div class="sol-lq-stage">
            <div class="sol-lq-fxbar">fx ${esc(m.tryFormula)}</div>
            <table class="sol-lq-grid">
              <thead><tr><th>#</th>${rows[0].map((_, ci) => `<th>${String.fromCharCode(65 + ci)}</th>`).join('')}</tr></thead>
              <tbody>
                <tr><th>1</th>${rows[0].map(c => `<td><strong>${esc(c)}</strong></td>`).join('')}</tr>
                <tr><th>2</th>${rows[1].map((c, ci) => `<td class="${ci === rows[1].length - 1 ? 'sol-chal-target' : ''}">${esc(c)}</td>`).join('')}</tr>
              </tbody>
            </table>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="es-tag">${esc(m.difficulty)}</span>
          <span style="font-size:11.5px; color:var(--es-muted);">${esc(m.duration)}</span>
        </div>
        <h3 style="margin:0; font-size:16px;">${esc(m.title)}</h3>
        <p style="margin:0; font-size:12.5px; color:var(--es-muted);">${esc(m.summary)}</p>
        <details class="es-learn-acc"><summary style="cursor:pointer;font-weight:700;font-size:13px;padding:6px 0;">Open lesson (${m.lessons.length} points) ▾</summary>
        <ul style="margin:4px 0; padding-left:18px; font-size:12.5px; line-height:1.45;">
          ${m.lessons.map(l => `<li>${esc(l)}</li>`).join('')}
        </ul></details>
        <button class="es-btn es-btn-sm es-btn-green" onclick="window.esApp.insertFormula('${esc(m.tryFormula.replace(/'/g, "\\'"))}')">Insert example formula in cell</button>
      </div>`;
    }).join('') || `<div class="es-section-box">No learning modules match your filter.</div>`;
  }

  // ========== QUIZ VIEW ==========
  function renderQuizView() {
    const level = document.getElementById('esQuizLevel')?.value || 'ALL';
    const mcqHost = document.getElementById('esQuizMcqs');
    const chalHost = document.getElementById('esQuizChallenges');
    const scoreBox = document.getElementById('esQuizScoreBanner');

    const totalMcqs = LearnQuiz.QUIZ_MCQS.length;
    const correctMcqs = LearnQuiz.QUIZ_MCQS.filter(q => quizState.answered[q.id] === q.correct).length;
    const attemptedMcqs = Object.keys(quizState.answered).length;
    const chalDone = Object.values(quizState.challengesDone).filter(Boolean).length;
    const pct = totalMcqs ? Math.round((correctMcqs / totalMcqs) * 100) : 0;

    if (scoreBox) {
      scoreBox.innerHTML = `
        <div><strong>Score:</strong> ${correctMcqs} / ${totalMcqs} MCQs Correct (${attemptedMcqs} attempted • ${pct}%) &nbsp;|&nbsp;
        <strong>Practical Grid Challenges Passed:</strong> ${chalDone} / ${LearnQuiz.PRACTICAL_CHALLENGES.length}</div>
        <div class="sol-quiz-bar-track"><div class="sol-quiz-bar-fill" style="width:${pct}%"></div></div>
      `;
    }

    const letters = ['A', 'B', 'C', 'D'];
    const mcqs = LearnQuiz.QUIZ_MCQS.filter(q => level === 'ALL' || q.level === level);
    mcqHost.innerHTML = mcqs.map((q, idx) => {
      const picked = quizState.answered[q.id];
      const hasPicked = picked !== undefined;
      return `
        <div class="es-card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="es-tag es-tag-blue">Q${idx + 1} • ${esc(q.level)}</span>
            <span class="es-tag ${hasPicked ? (picked === q.correct ? '' : 'es-tag-warn') : ''}">${hasPicked ? (picked === q.correct ? 'Correct ✓' : 'Needs Review') : 'Not Attempted'}</span>
          </div>
          <div style="font-weight:700; font-size:13.5px; line-height:1.45;">${esc(q.question)}</div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${q.options.map((opt, oi) => {
              let style = '';
              if (hasPicked) {
                if (oi === q.correct) style = 'background:rgba(16,185,129,0.16); border-color:#10b981;';
                else if (oi === picked) style = 'background:rgba(239,68,68,0.14); border-color:#ef4444;';
              }
              return `<button class="es-btn sol-mcq-btn" style="${style}" onclick="window.esApp.answerQuiz('${esc(q.id)}', ${oi})"><span class="sol-mcq-letter">${letters[oi] || oi + 1}</span><span>${esc(opt)}</span></button>`;
            }).join('')}
          </div>
          ${hasPicked ? `<div style="font-size:12px; color:var(--es-muted); border-top:1px solid var(--es-border); padding-top:6px;"><strong>Explanation:</strong> ${esc(q.explanation)}</div>` : ''}
        </div>
      `;
    }).join('');

    const chals = LearnQuiz.PRACTICAL_CHALLENGES.filter(c => level === 'ALL' || c.level === level);
    chalHost.innerHTML = chals.map(c => {
      const rows = (c.sheet && c.sheet.data) ? c.sheet.data.slice(0, 4) : [];
      const colCount = rows[0] ? Math.min(5, rows[0].length) : 2;
      const tr = c.targetCell ? c.targetCell.row : -1;
      const tc = c.targetCell ? c.targetCell.col : -1;
      return `
      <div class="es-card">
        <div class="sol-lq-preview" onclick="window.esApp.launchChallenge('${esc(c.id)}')" title="Click preview to open live challenge grid">
          <div class="sol-lq-winbar">
            <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> Practical Grid Preview</span>
            <span>Target: ${G.addrToStr(tr >= 0 ? tr : 0, tc >= 0 ? tc : 0)}</span>
          </div>
          <div class="sol-lq-stage">
            <table class="sol-lq-grid">
              <thead><tr><th>#</th>${Array.from({ length: colCount }, (_, ci) => `<th>${String.fromCharCode(65 + ci)}</th>`).join('')}</tr></thead>
              <tbody>
                ${rows.map((rArr, ri) => `<tr><th>${ri + 1}</th>${Array.from({ length: colCount }, (_, ci) => {
                  const isTarget = ri === tr && ci === tc;
                  return `<td class="${isTarget ? 'sol-chal-target' : ''}">${esc(isTarget ? '? Formula' : rArr[ci])}</td>`;
                }).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="es-tag">${esc(c.level)}</span>
          ${quizState.challengesDone[c.id] ? '<span class="es-tag">Passed ✓</span>' : '<span style="font-size:11px;color:var(--es-muted);">Live Graded</span>'}
        </div>
        <h4 style="margin:0;">${esc(c.title)}</h4>
        <p style="margin:0; font-size:12.5px; color:var(--es-muted);">${esc(c.prompt)}</p>
        <div style="font-size:11.5px; color:var(--es-muted);"><strong>Hint:</strong> ${esc(c.hint)}</div>
        <button class="es-btn es-btn-green" onclick="window.esApp.launchChallenge('${esc(c.id)}')">Launch Practical Exercise</button>
      </div>`;
    }).join('');
  }

  // ========== EDITOR SIDE DRAWER (Finder / Chart) ==========
  function openDrawer(mode, title) {
    const drawer = document.getElementById('esSideDrawer');
    const titleEl = document.getElementById('esDrawerTitle');
    const body = document.getElementById('esDrawerBody');
    if (!drawer || !body) return;
    titleEl.textContent = title;
    drawer.classList.add('open');

    if (mode === 'finder') {
      body.innerHTML = `
        <input type="text" id="esQuickFinderInp" class="es-search-input" style="width:100%; margin-bottom:10px;" placeholder="What do you want to calculate? (e.g. profit, gst, emi)">
        <div id="esQuickFinderList" style="display:flex; flex-direction:column; gap:8px;"></div>
      `;
      const renderQuick = (q) => {
        const hits = TaskFinder.searchTasks(q).slice(0, 8);
        document.getElementById('esQuickFinderList').innerHTML = hits.map(t => {
          const f = t.formulas[0];
          return `
            <div class="es-card" style="padding:10px; box-shadow:none;">
              <strong style="font-size:13px;">${esc(t.title)}</strong>
              <div style="font-size:11.5px; color:var(--es-muted);">${esc(f.whySuitable)}</div>
              <div class="es-code-box" style="font-size:11.5px;">${esc(f.formula)}</div>
              <div style="display:flex; gap:6px;">
                <button class="es-btn es-btn-sm es-btn-green" onclick="window.esApp.insertFormula('${esc(f.formula.replace(/'/g, "\\'"))}', false)">Insert at Active Cell</button>
                <button class="es-btn es-btn-sm" onclick="window.esApp.copyText('${esc(f.formula.replace(/'/g, "\\'"))}')">Copy</button>
              </div>
            </div>
          `;
        }).join('');
      };
      renderQuick('');
      document.getElementById('esQuickFinderInp').oninput = (e) => renderQuick(e.target.value);
    } else if (mode === 'charts') {
      const defaultRange = controller.getSelectionRefStr().includes(':') ? controller.getSelectionRefStr() : 'A1:B6';
      activeChartConfig = activeChartConfig || {
        type: 'column',
        range: defaultRange,
        sheetIndex: controller.workbook.activeSheetIndex,
        title: 'Spreadsheet Chart',
        xLabel: '',
        yLabel: '',
        showLegend: true
      };
      activeChartConfig.range = defaultRange;
      activeChartConfig.sheetIndex = controller.workbook.activeSheetIndex;

      body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
          <label style="font-size:12px; font-weight:600;">Chart Type
            <select id="esChartType" class="es-select-mini" style="width:100%; height:32px; margin-top:2px;">
              <option value="column">Column Chart</option>
              <option value="bar">Bar Chart (Horizontal)</option>
              <option value="line">Line Chart</option>
              <option value="area">Area Chart</option>
              <option value="pie">Pie Chart</option>
              <option value="doughnut">Doughnut Chart</option>
              <option value="scatter">Scatter Plot</option>
            </select>
          </label>
          <label style="font-size:12px; font-weight:600;">Data Range (e.g. A1:C6)
            <input id="esChartRange" class="es-search-input" style="width:100%; padding:6px 10px; font-size:12.5px;" value="${esc(activeChartConfig.range)}">
          </label>
          <label style="font-size:12px; font-weight:600;">Chart Title
            <input id="esChartTitle" class="es-search-input" style="width:100%; padding:6px 10px; font-size:12.5px;" value="${esc(activeChartConfig.title)}">
          </label>
          <div style="display:flex; gap:6px;">
            <input id="esChartX" class="es-search-input" style="padding:6px 8px; font-size:12px; min-width:0;" placeholder="X-Axis Label" value="${esc(activeChartConfig.xLabel || '')}">
            <input id="esChartY" class="es-search-input" style="padding:6px 8px; font-size:12px; min-width:0;" placeholder="Y-Axis Label" value="${esc(activeChartConfig.yLabel || '')}">
          </div>
          <label style="font-size:12px; display:flex; align-items:center; gap:6px;">
            <input type="checkbox" id="esChartLegend" ${activeChartConfig.showLegend !== false ? 'checked' : ''}> Show Legend
          </label>
          <div style="display:flex; gap:6px;">
            <button class="es-btn es-btn-green" id="esRenderChartBtn" style="flex:1;">Render / Update Chart</button>
            <button class="es-btn" id="esDownloadChartBtn">PNG</button>
          </div>
        </div>
        <div style="height:260px; position:relative; border:1px solid var(--es-border); border-radius:10px; padding:8px; background:var(--es-surface-2);">
          <canvas id="esChartCanvas"></canvas>
        </div>
      `;

      document.getElementById('esChartType').value = activeChartConfig.type || 'column';
      const draw = () => {
        activeChartConfig = {
          type: document.getElementById('esChartType').value,
          range: document.getElementById('esChartRange').value.trim(),
          sheetIndex: controller.workbook.activeSheetIndex,
          title: document.getElementById('esChartTitle').value,
          xLabel: document.getElementById('esChartX').value,
          yLabel: document.getElementById('esChartY').value,
          showLegend: document.getElementById('esChartLegend').checked
        };
        try {
          ChartsMgr.renderChart(document.getElementById('esChartCanvas'), activeChartConfig, (si, r, c) => controller.getEvaluatedValue(si, r, c), document.documentElement.classList.contains('dark'));
          controller.workbook.charts = [activeChartConfig];
          scheduleAutoSave();
        } catch (err) {
          showToast(err.message, true);
        }
      };
      document.getElementById('esRenderChartBtn').onclick = draw;
      document.getElementById('esChartType').onchange = draw;
      document.getElementById('esDownloadChartBtn').onclick = () => ChartsMgr.downloadChartPng(document.getElementById('esChartCanvas'));
      draw();
    }
  }

  // ========== MODALS (Data Management & Import Warnings) ==========
  function showModal(title, htmlContent) {
    document.getElementById('esModalTitle').textContent = title;
    document.getElementById('esModalBody').innerHTML = htmlContent;
    document.getElementById('esModalBackdrop').classList.add('open');
  }
  function closeModal() {
    document.getElementById('esModalBackdrop').classList.remove('open');
  }

  function openFindReplaceModal() {
    showModal('Find & Replace', `
      <div style="display:flex; flex-direction:column; gap:10px;">
        <label style="font-size:12.5px; font-weight:600;">Find Text
          <input id="frFind" class="es-search-input" style="width:100%; padding:8px; margin-top:4px;" placeholder="Enter value or formula text">
        </label>
        <label style="font-size:12.5px; font-weight:600;">Replace With
          <input id="frReplace" class="es-search-input" style="width:100%; padding:8px; margin-top:4px;" placeholder="Replacement text">
        </label>
        <label style="font-size:12.5px; display:flex; align-items:center; gap:6px;">
          <input type="checkbox" id="frMatchCase"> Match Case
        </label>
        <div id="frStatus" style="font-size:12px; color:var(--es-muted);"></div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="es-btn es-btn-primary" id="btnFrNext">Find Next</button>
          <button class="es-btn" id="btnFrOne">Replace Current</button>
          <button class="es-btn es-btn-green" id="btnFrAll">Replace All</button>
        </div>
      </div>
    `);
    const run = (mode) => {
      const f = document.getElementById('frFind').value;
      const rep = document.getElementById('frReplace').value;
      const mc = document.getElementById('frMatchCase').checked;
      const res = controller.findAndReplace(f, rep, { matchCase: mc, mode });
      document.getElementById('frStatus').textContent = mode === 'replaceAll'
        ? `Replaced ${res.count} cell(s).`
        : (res.count ? `Match ${res.current} of ${res.count} at ${res.address}` : 'No matches found.');
    };
    document.getElementById('btnFrNext').onclick = () => run('findNext');
    document.getElementById('btnFrOne').onclick = () => run('replaceOne');
    document.getElementById('btnFrAll').onclick = () => run('replaceAll');
  }

  function openPivotTableModal() {
    const s = controller.activeSheet;
    const sIdx = controller.workbook.activeSheetIndex;
    const headers = [];
    const maxCols = s.data[0] ? s.data[0].length : 0;
    for (let c = 0; c < maxCols; c++) {
      const val = String(s.data[0][c] ?? '').trim();
      if (val) headers.push({ c, name: val });
    }
    if (headers.length < 2) {
      showToast('Add at least 2 column headers in Row 1 to create a PivotTable.', true);
      return;
    }
    const optsHtml = headers.map(h => `<option value="${h.c}">${esc(h.name)} (${G.colToLetter(h.c)})</option>`).join('');
    showModal('Create Summary PivotTable', `
      <div style="display:grid; gap:10px; font-size:13px;">
        <label style="font-weight:600;">Row Group Field (Category)
          <select id="pvRowCol" class="es-select-mini" style="width:100%;height:36px;margin-top:4px;">${optsHtml}</select>
        </label>
        <label style="font-weight:600;">Value Field (Numeric Metric)
          <select id="pvValCol" class="es-select-mini" style="width:100%;height:36px;margin-top:4px;">${optsHtml}</select>
        </label>
        <label style="font-weight:600;">Summarize By
          <select id="pvAgg" class="es-select-mini" style="width:100%;height:36px;margin-top:4px;">
            <option value="SUM">Sum</option>
            <option value="AVERAGE">Average</option>
            <option value="COUNT">Count</option>
            <option value="MAX">Max</option>
            <option value="MIN">Min</option>
          </select>
        </label>
        <button type="button" class="es-btn es-btn-green" id="btnBuildPivotNow">Build PivotTable Sheet</button>
      </div>
    `);
    document.getElementById('pvValCol').value = String(headers[headers.length - 1].c);
    document.getElementById('btnBuildPivotNow').onclick = () => {
      const rCol = parseInt(document.getElementById('pvRowCol').value, 10);
      const vCol = parseInt(document.getElementById('pvValCol').value, 10);
      const agg = document.getElementById('pvAgg').value;
      const groups = new Map();
      for (let r = 1; r < s.data.length; r++) {
        const keyRaw = controller.getEvaluatedValue(sIdx, r, rCol);
        const key = String(keyRaw ?? '').trim();
        if (!key) continue;
        const vRaw = controller.getEvaluatedValue(sIdx, r, vCol);
        const num = typeof vRaw === 'number' ? vRaw : parseFloat(String(vRaw ?? '').replace(/[^0-9.-]/g, ''));
        if (!groups.has(key)) groups.set(key, []);
        if (Number.isFinite(num) || agg === 'COUNT') groups.get(key).push(Number.isFinite(num) ? num : 1);
      }
      if (!groups.size) { showToast('No data rows found to summarize.', true); return; }

      const outRows = [[`${s.data[0][rCol]} (Pivot Row)`, `${agg} of ${s.data[0][vCol]}`, 'Row Count']];
      groups.forEach((nums, k) => {
        let calc = 0;
        if (agg === 'COUNT') calc = nums.length;
        else if (agg === 'SUM') calc = nums.reduce((a, b) => a + b, 0);
        else if (agg === 'AVERAGE') calc = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
        else if (agg === 'MAX') calc = nums.length ? Math.max(...nums) : 0;
        else if (agg === 'MIN') calc = nums.length ? Math.min(...nums) : 0;
        outRows.push([k, Math.round(calc * 100) / 100, nums.length]);
      });
      const lastDataRow = outRows.length;
      outRows.push(['Grand Total', `=${agg === 'COUNT' ? 'SUM' : agg}(B2:B${lastDataRow})`, `=SUM(C2:C${lastDataRow})`]);

      controller.addSheet();
      const newIdx = controller.workbook.activeSheetIndex;
      controller.renameSheet(newIdx, `Pivot_${newIdx + 1}`);
      for (let r = 0; r < outRows.length; r++) {
        for (let c = 0; c < outRows[r].length; c++) {
          controller.setCellRaw(r, c, outRows[r][c], true);
        }
      }
      controller.selectAddressOrRange('A1:C1');
      controller.applyStyle({ bold: true, bg: '#107c41', color: '#ffffff' });
      controller.selectAddressOrRange(`A${outRows.length}:C${outRows.length}`);
      controller.applyStyle({ bold: true, bg: '#ecfdf5' });
      controller.selectAddressOrRange('A1');
      closeModal();
      showToast(`Created PivotTable on sheet "${controller.activeSheet.name}"`);
    };
  }

  function openGoalSeekModal() {
    const curRef = controller.getSelectionRefStr().split(':')[0];
    showModal('What-If Analysis: Goal Seek', `
      <div style="display:grid; gap:10px; font-size:13px;">
        <label style="font-weight:600;">Set Formula Cell
          <input type="text" id="gsTargetCell" class="es-search-input" style="padding:7px 10px;width:100%;margin-top:4px;" value="${esc(curRef)}" placeholder="e.g. D6">
        </label>
        <label style="font-weight:600;">To Target Value
          <input type="number" id="gsTargetVal" class="es-search-input" style="padding:7px 10px;width:100%;margin-top:4px;" placeholder="e.g. 50000">
        </label>
        <label style="font-weight:600;">By Changing Input Cell
          <input type="text" id="gsInputCell" class="es-search-input" style="padding:7px 10px;width:100%;margin-top:4px;" placeholder="e.g. B2">
        </label>
        <button type="button" class="es-btn es-btn-green" id="btnRunGoalSeek">Solve Goal Seek</button>
      </div>
    `);
    document.getElementById('btnRunGoalSeek').onclick = () => {
      const tRef = G.parseCellRef(document.getElementById('gsTargetCell').value.trim());
      const iRef = G.parseCellRef(document.getElementById('gsInputCell').value.trim());
      const target = parseFloat(document.getElementById('gsTargetVal').value);
      if (!tRef || !iRef || !Number.isFinite(target)) {
        showToast('Enter valid cell references and a numeric target value.', true);
        return;
      }
      const sIdx = controller.workbook.activeSheetIndex;
      let x0 = Number(controller.getEvaluatedValue(sIdx, iRef.row, iRef.col)) || 0;
      let x1 = x0 === 0 ? 10 : x0 * 1.1;
      const evalAt = (x) => {
        controller.setCellRaw(iRef.row, iRef.col, String(x), true);
        const v = controller.getEvaluatedValue(sIdx, tRef.row, tRef.col);
        return (typeof v === 'number' && Number.isFinite(v)) ? (v - target) : NaN;
      };
      let f0 = evalAt(x0);
      let f1 = evalAt(x1);
      for (let iter = 0; iter < 40; iter++) {
        if (!Number.isFinite(f1) || Math.abs(f1) < 1e-5) break;
        const denom = f1 - f0;
        if (Math.abs(denom) < 1e-12) break;
        const x2 = x1 - f1 * ((x1 - x0) / denom);
        x0 = x1; f0 = f1;
        x1 = x2; f1 = evalAt(x1);
      }
      const rounded = Math.round(x1 * 10000) / 10000;
      controller.setCellRaw(iRef.row, iRef.col, String(rounded), false);
      controller.selectAddressOrRange(document.getElementById('gsInputCell').value.trim());
      closeModal();
      showToast(`Goal Seek solved: ${document.getElementById('gsInputCell').value.trim()} = ${rounded}`);
    };
  }

  function openRemoveDuplicatesModal() {
    const s = controller.activeSheet;
    const cols = s.data[0].length;
    const activeCols = [];
    for (let c = 0; c < cols; c++) {
      const hasAny = s.data.some(r => r[c] !== '');
      if (hasAny) activeCols.push({ c, label: `${G.colToLetter(c)} (${String(s.data[0][c] || 'Column').slice(0, 20)})` });
    }
    showModal('Remove Duplicate Rows', `
      <p style="font-size:13px; margin-top:0;">Select columns to check for duplicate rows:</p>
      <div style="max-height:180px; overflow-y:auto; border:1px solid var(--es-border); padding:8px; border-radius:8px; margin-bottom:10px;">
        ${activeCols.map(item => `<label style="display:flex; gap:8px; font-size:12.5px; padding:3px 0;"><input type="checkbox" name="dupCol" value="${item.c}" checked> ${esc(item.label)}</label>`).join('') || 'Sheet appears empty.'}
      </div>
      <label style="font-size:12.5px; display:flex; align-items:center; gap:6px; margin-bottom:12px;">
        <input type="checkbox" id="dupHasHdr" checked> First row contains column headers
      </label>
      <button class="es-btn es-btn-green" id="btnRunDedup">Remove Duplicates Now</button>
    `);
    document.getElementById('btnRunDedup').onclick = () => {
      const chosen = Array.from(document.querySelectorAll('input[name="dupCol"]:checked')).map(el => parseInt(el.value, 10));
      if (!chosen.length) return showToast('Select at least 1 column.', true);
      const removed = controller.removeDuplicates(chosen, document.getElementById('dupHasHdr').checked);
      closeModal();
      showToast(`Removed ${removed} duplicate row(s).`);
    };
  }

  function openDataValidationModal() {
    showModal(`Data Validation (${controller.getSelectionRefStr()})`, `
      <div style="display:flex; flex-direction:column; gap:10px;">
        <label style="font-size:12.5px; font-weight:600;">Validation Type
          <select id="dvType" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="list">Dropdown List (Comma-separated)</option>
            <option value="number">Whole / Decimal Number Range</option>
            <option value="clear">Remove Validation</option>
          </select>
        </label>
        <div id="dvListBox">
          <label style="font-size:12.5px; font-weight:600;">Allowed Dropdown Options (comma separated)
            <input id="dvItems" class="es-search-input" style="width:100%; padding:8px; margin-top:4px;" value="Pass, Fail, Absent">
          </label>
        </div>
        <div id="dvNumBox" style="display:none; gap:8px;">
          <input id="dvMin" type="number" class="es-search-input" style="padding:8px;" value="0" placeholder="Min">
          <input id="dvMax" type="number" class="es-search-input" style="padding:8px;" value="100" placeholder="Max">
        </div>
        <button class="es-btn es-btn-green" id="btnApplyDv">Apply to Selected Cells</button>
      </div>
    `);
    document.getElementById('dvType').onchange = (e) => {
      document.getElementById('dvListBox').style.display = e.target.value === 'list' ? 'block' : 'none';
      document.getElementById('dvNumBox').style.display = e.target.value === 'number' ? 'flex' : 'none';
    };
    document.getElementById('btnApplyDv').onclick = () => {
      const t = document.getElementById('dvType').value;
      if (t === 'clear') {
        controller.setDataValidation(null);
      } else if (t === 'list') {
        const items = document.getElementById('dvItems').value.split(',').map(x => x.trim()).filter(Boolean);
        controller.setDataValidation({ type: 'list', items });
      } else {
        controller.setDataValidation({ type: 'number', min: Number(document.getElementById('dvMin').value), max: Number(document.getElementById('dvMax').value) });
      }
      closeModal();
      showToast('Data Validation updated.');
    };
  }

  function openConditionalFormatModal() {
    showModal(`Conditional Formatting (${controller.getSelectionRefStr()})`, `
      <div style="display:flex; flex-direction:column; gap:10px;">
        <label style="font-size:12.5px; font-weight:600;">Condition Rule
          <select id="cfType" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="gt">Greater Than (&gt;)</option>
            <option value="lt">Less Than (&lt;)</option>
            <option value="between">Between (Min and Max)</option>
            <option value="contains">Text Contains</option>
            <option value="duplicates">Highlight Duplicate Values</option>
            <option value="databar">Data Bars (Visual Bar Fill)</option>
          </select>
        </label>
        <div style="display:flex; gap:8px;">
          <input id="cfV1" class="es-search-input" style="padding:8px;" value="75" placeholder="Value / Text">
          <input id="cfV2" class="es-search-input" style="padding:8px; display:none;" value="100" placeholder="Max Value">
        </div>
        <label style="font-size:12.5px; font-weight:600;">Highlight Style
          <select id="cfStylePreset" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="green">Green Fill / Bar</option>
            <option value="red">Red Fill / Alert</option>
            <option value="amber">Amber Fill / Warning</option>
            <option value="blue">Blue Data Bar</option>
          </select>
        </label>
        <div style="display:flex; gap:8px;">
          <button class="es-btn es-btn-green" id="btnAddCf">Apply Rule</button>
          <button class="es-btn es-btn-danger" id="btnClearCf">Clear Sheet Rules</button>
        </div>
      </div>
    `);
    document.getElementById('cfType').onchange = (e) => {
      const val = e.target.value;
      document.getElementById('cfV2').style.display = val === 'between' ? 'block' : 'none';
      document.getElementById('cfV1').style.display = (val === 'duplicates' || val === 'databar') ? 'none' : 'block';
    };
    document.getElementById('btnAddCf').onclick = () => {
      const cfType = document.getElementById('cfType').value;
      const preset = document.getElementById('cfStylePreset').value;
      let colors;
      if (cfType === 'databar') {
        colors = preset === 'blue' ? { bg: 'rgba(37,99,235,0.28)', color: '' } : (preset === 'amber' ? { bg: 'rgba(245,158,11,0.32)', color: '' } : { bg: 'rgba(16,185,129,0.28)', color: '' });
      } else {
        colors = preset === 'green' ? { bg: '#dcfce7', color: '#166534' } : (preset === 'amber' ? { bg: '#fef3c7', color: '#92400e' } : (preset === 'blue' ? { bg: '#dbeafe', color: '#1e40af' } : { bg: '#fee2e2', color: '#991b1b' }));
      }
      controller.addConditionalRule({
        type: cfType,
        v1: document.getElementById('cfV1').value,
        v2: document.getElementById('cfV2').value,
        bg: colors.bg,
        color: colors.color
      });
      closeModal();
      showToast('Conditional formatting rule added.');
    };
    document.getElementById('btnClearCf').onclick = () => {
      controller.clearConditionalRules();
      closeModal();
      showToast('Conditional rules cleared.');
    };
  }

  function openFormatCellsModal() {
    const sel = controller.getNormSel();
    const k = `${sel.activeR}:${sel.activeC}`;
    const st = controller.activeSheet.styles[k] || {};
    const fmt = controller.activeSheet.formats[k] || 'general';
    showModal(`Format Cells (${controller.getSelectionRefStr()}) — Ctrl+1`, `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <label style="font-size:12px; font-weight:600;">Number Category
          <select id="fcNumFmt" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="general" ${fmt==='general'?'selected':''}>General</option>
            <option value="number" ${fmt==='number'?'selected':''}>Number (0.00)</option>
            <option value="inr" ${fmt==='inr'?'selected':''}>Currency (₹)</option>
            <option value="accounting" ${fmt==='accounting'?'selected':''}>Accounting (₹)</option>
            <option value="usd" ${fmt==='usd'?'selected':''}>Currency ($)</option>
            <option value="percent" ${fmt==='percent'?'selected':''}>Percentage (%)</option>
            <option value="date" ${fmt==='date'?'selected':''}>Date (DD-MMM-YYYY)</option>
            <option value="time" ${fmt==='time'?'selected':''}>Time (HH:MM)</option>
            <option value="text" ${fmt==='text'?'selected':''}>Text (@)</option>
          </select>
        </label>
        <label style="font-size:12px; font-weight:600;">Decimal Places (0–6)
          <input id="fcDecimals" type="number" min="0" max="6" class="es-search-input" style="padding:7px; margin-top:4px;" value="${typeof st.decimals === 'number' ? st.decimals : 2}">
        </label>
        <label style="font-size:12px; font-weight:600;">Horizontal Alignment
          <select id="fcAlignH" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="">Auto</option>
            <option value="left" ${st.align==='left'?'selected':''}>Left</option>
            <option value="center" ${st.align==='center'?'selected':''}>Center</option>
            <option value="right" ${st.align==='right'?'selected':''}>Right</option>
          </select>
        </label>
        <label style="font-size:12px; font-weight:600;">Vertical Alignment
          <select id="fcAlignV" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="middle" ${st.vAlign==='middle'?'selected':''}>Middle</option>
            <option value="top" ${st.vAlign==='top'?'selected':''}>Top</option>
            <option value="bottom" ${st.vAlign==='bottom'?'selected':''}>Bottom</option>
          </select>
        </label>
        <label style="font-size:12px; font-weight:600;">Borders
          <select id="fcBorder" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
            <option value="">Keep Current</option>
            <option value="all" ${st.border==='all'?'selected':''}>All Borders</option>
            <option value="outer" ${st.border==='outer'?'selected':''}>Outer Border</option>
            <option value="thick-box" ${st.border==='thick-box'?'selected':''}>Thick Box Border</option>
            <option value="top" ${st.border==='top'?'selected':''}>Top Border</option>
            <option value="bottom" ${st.border==='bottom'?'selected':''}>Bottom Border</option>
            <option value="thick-bottom" ${st.border==='thick-bottom'?'selected':''}>Double Bottom</option>
            <option value="none">No Borders</option>
          </select>
        </label>
        <label style="font-size:12px; font-weight:600; display:flex; align-items:center; gap:6px; margin-top:20px;">
          <input type="checkbox" id="fcWrap" ${st.wrap ? 'checked' : ''}> Wrap Text inside Cell
        </label>
      </div>
      <div style="margin-top:14px; display:flex; gap:8px; justify-content:flex-end;">
        <button class="es-btn" onclick="document.getElementById('esModalClose').click()">Cancel</button>
        <button class="es-btn es-btn-green" id="btnApplyFc">Apply Formatting</button>
      </div>
    `);
    document.getElementById('btnApplyFc').onclick = () => {
      const fmtVal = document.getElementById('fcNumFmt').value;
      controller.applyNumberFormat(fmtVal);
      const patch = {
        decimals: Math.max(0, Math.min(6, parseInt(document.getElementById('fcDecimals').value, 10) || 0)),
        vAlign: document.getElementById('fcAlignV').value,
        wrap: document.getElementById('fcWrap').checked
      };
      const ah = document.getElementById('fcAlignH').value;
      if (ah) patch.align = ah;
      const bd = document.getElementById('fcBorder').value;
      if (bd) patch.border = bd === 'none' ? '' : bd;
      controller.applyStyle(patch);
      closeModal();
      showToast('Cell formatting updated.');
    };
  }

  function openPasteSpecialModal() {
    if (!controller.clipboard) {
      showToast('Copy a cell or range first (Ctrl+C), then use Paste Special.', true);
      return;
    }
    showModal('Paste Special', `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button class="es-btn" data-ps="all">Paste All</button>
        <button class="es-btn es-btn-green" data-ps="values">Values Only (123)</button>
        <button class="es-btn" data-ps="formulas">Formulas Only (fx)</button>
        <button class="es-btn" data-ps="formats">Formats Only (Brush)</button>
        <button class="es-btn" data-ps="transpose" style="grid-column:1 / -1;">Transpose (Swap Rows &amp; Columns)</button>
      </div>
    `);
    document.getElementById('esModalBody').querySelectorAll('[data-ps]').forEach((b) => {
      b.onclick = () => {
        controller.pasteSpecial(b.dataset.ps);
        closeModal();
      };
    });
  }

  function openCellCommentModal() {
    const sel = controller.getNormSel();
    const k = `${sel.activeR}:${sel.activeC}`;
    const existing = (controller.activeSheet.comments && controller.activeSheet.comments[k]) || '';
    showModal(`Cell Note (${G.addrToStr(sel.activeR, sel.activeC)}) — Shift+F2`, `
      <div style="display:flex; flex-direction:column; gap:10px;">
        <textarea id="esCommentTxt" class="es-search-input" rows="4" style="padding:10px; font-size:13px;" placeholder="Write a cell note or audit comment...">${esc(existing)}</textarea>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button class="es-btn es-btn-danger" id="btnSaveCommentClear">Delete Note</button>
          <button class="es-btn es-btn-green" id="btnSaveCommentOk">Save Note</button>
        </div>
      </div>
    `);
    document.getElementById('btnSaveCommentOk').onclick = () => {
      controller.setCellComment(sel.activeR, sel.activeC, document.getElementById('esCommentTxt').value);
      closeModal();
      showToast('Cell note saved.');
    };
    document.getElementById('btnSaveCommentClear').onclick = () => {
      controller.setCellComment(sel.activeR, sel.activeC, '');
      closeModal();
      showToast('Cell note deleted.');
    };
  }

  function toggleFloatingSheetChart(forceOpen) {
    const box = document.getElementById('esFloatChartBox');
    const canvas = document.getElementById('esFloatChartCanvas');
    if (!box || !canvas) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !box.classList.contains('open');
    if (!willOpen) {
      box.classList.remove('open');
      return;
    }
    const selRef = controller.getSelectionRefStr();
    const defRange = selRef.includes(':') ? selRef : 'A1:B6';
    const typeSel = document.getElementById('esFloatChartType');
    activeChartConfig = Object.assign({}, activeChartConfig || {}, {
      type: (typeSel && typeSel.value) || 'column',
      range: (activeChartConfig && activeChartConfig.range && !selRef.includes(':')) ? activeChartConfig.range : defRange,
      sheetIndex: controller.workbook.activeSheetIndex,
      title: (activeChartConfig && activeChartConfig.title) || 'Sheet Live Chart',
      showLegend: true
    });
    box.classList.add('open');
    try {
      ChartsMgr.renderChart(canvas, activeChartConfig, (si, r, c) => controller.getEvaluatedValue(si, r, c), document.documentElement.classList.contains('dark'));
      controller.workbook.charts = [activeChartConfig];
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function openTextToColsModal() {
    showModal(`Text to Columns (${controller.getSelectionRefStr()})`, `
      <p style="font-size:13px; margin-top:0;">Splits text in the active column of your selection into adjacent columns to the right.</p>
      <label style="font-size:12.5px; font-weight:600;">Delimiter
        <select id="t2cDelim" class="es-select-mini" style="width:100%; height:34px; margin-top:4px;">
          <option value=",">Comma (,)</option>
          <option value=" ">Space</option>
          <option value=";">Semicolon (;)</option>
          <option value="-">Hyphen (-)</option>
          <option value="|">Pipe (|)</option>
          <option value="\t">Tab</option>
        </select>
      </label>
      <button class="es-btn es-btn-green" style="margin-top:12px;" id="btnRunT2C">Split Selected Column</button>
    `);
    document.getElementById('btnRunT2C').onclick = () => {
      const colsCreated = controller.textToColumns(document.getElementById('t2cDelim').value);
      closeModal();
      showToast(`Split text into ${colsCreated} column(s).`);
    };
  }

  function openColumnFilterModal(colIdx) {
    const s = controller.activeSheet;
    const sIdx = controller.workbook.activeSheetIndex;
    const valsSet = new Set();
    for (let r = 1; r < s.data.length; r++) {
      if (s.data[r].every(v => v === '')) continue;
      const disp = G.formatCellValue(controller.getEvaluatedValue(sIdx, r, colIdx), s.formats[`${r}:${colIdx}`]) || '(Blank)';
      valsSet.add(disp);
    }
    const vals = Array.from(valsSet).sort();
    const curFilter = s.filters[colIdx];
    showModal(`Column ${G.colToLetter(colIdx)} Filter & Sort`, `
      <div style="display:flex; gap:8px; margin-bottom:10px;">
        <button class="es-btn es-btn-sm" id="cfSortAsc">Sort A → Z</button>
        <button class="es-btn es-btn-sm" id="cfSortDesc">Sort Z → A</button>
        <button class="es-btn es-btn-sm" id="cfClearColFilter">Clear Filter</button>
      </div>
      <div style="max-height:220px; overflow-y:auto; border:1px solid var(--es-border); border-radius:8px; padding:8px; margin-bottom:10px;">
        ${vals.map(v => `<label style="display:flex; gap:8px; font-size:12.5px; padding:3px 0;"><input type="checkbox" class="cf-val-cb" value="${esc(v)}" ${(!curFilter || curFilter.includes(v)) ? 'checked' : ''}> ${esc(v)}</label>`).join('') || 'No data rows in this column.'}
      </div>
      <button class="es-btn es-btn-green" id="cfApplyColFilter">Apply Filter</button>
    `);
    document.getElementById('cfSortAsc').onclick = () => { controller.selection.activeC = colIdx; controller.sortActiveColumn(true); closeModal(); };
    document.getElementById('cfSortDesc').onclick = () => { controller.selection.activeC = colIdx; controller.sortActiveColumn(false); closeModal(); };
    document.getElementById('cfClearColFilter').onclick = () => { controller.setColumnFilter(colIdx, null); closeModal(); };
    document.getElementById('cfApplyColFilter').onclick = () => {
      const checked = new Set(Array.from(document.querySelectorAll('.cf-val-cb:checked')).map(el => el.value));
      controller.setColumnFilter(colIdx, checked.size === vals.length ? null : checked);
      closeModal();
    };
  }

  function showWarningsBanner(warnings, title) {
    if (!warnings || !warnings.length) return;
    showModal(title || 'Compatibility Notices', `
      <div class="es-notice-banner" style="margin-bottom:0;">
        <ul style="margin:0; padding-left:18px; line-height:1.55;">
          ${warnings.map(w => `<li>${esc(w)}</li>`).join('')}
        </ul>
      </div>
    `);
  }

  // ========== CHALLENGE BANNER VERIFICATION ==========
  function checkActiveChallenge() {
    if (!activeChallenge || !controller) return;
    const { row, col } = activeChallenge.targetCell;
    const raw = controller.getRawValue(0, row, col);
    const ev = controller.getEvaluatedValue(0, row, col);

    if (activeChallenge.mustUseFormula && !(typeof raw === 'string' && raw.startsWith('='))) {
      return showToast('Write an Excel formula starting with = in the target cell!', true);
    }
    if (activeChallenge.requiredFunc && !String(raw).toUpperCase().includes(activeChallenge.requiredFunc)) {
      return showToast(`Use ${activeChallenge.requiredFunc}() inside your formula.`, true);
    }
    const ok = String(ev).trim().toLowerCase() === String(activeChallenge.expectedValue).trim().toLowerCase();
    if (ok) {
      quizState.challengesDone[activeChallenge.id] = true;
      Storage.saveQuizProgress(quizState).catch(() => {});
      showToast(`Challenge Passed! Result ${ev} matches expected.`);
      activeChallenge = null;
      document.getElementById('esChallengeBanner').style.display = 'none';
    } else {
      showToast(`Got "${ev || '(empty)'}" at ${G.addrToStr(row, col)}, expected "${activeChallenge.expectedValue}". Hint: ${activeChallenge.hint}`, true);
    }
  }

  // ========== GLOBAL HANDLERS & INIT ==========
  window.esApp = {
    switchView,
    setFormulaTab: (t) => { activeFormulaTab = t; renderFormulaCenter(); },
    setTaskCat: (c) => { activeTaskCat = c; renderTaskFinder(); },
    setLibCat: (c) => { activeLibCat = c; renderFormulaLibrary(); },
    openExplainer: (name) => { activeExplainerFormula = name; activeFormulaTab = 'explainer'; switchView('formulas'); },
    tryFormula: (name) => {
      const entry = catalogWithCompat.find(f => f.name === name);
      if (entry && confirm(`Open the "${name}" example sheet? It will replace the current sheet (saved files stay in Recent).`)) loadSampleFormulaInEditor(entry);
    },
    insertFormula: (formula, jump = true) => insertFormulaIntoEditor(formula, jump),
    copyText: async (txt) => {
      try { await navigator.clipboard.writeText(txt); showToast('Copied: ' + txt); }
      catch (_) {
        const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta);
        ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
        ta.remove(); showToast(ok ? 'Copied: ' + txt : 'Copy failed. Select the formula and copy it manually.', !ok);
      }
    },
    copyGen: (gid) => {
      const txt = document.getElementById(`gen-preview-${gid}`)?.textContent || '';
      window.esApp.copyText(txt);
    },
    insertGen: (gid) => {
      const txt = (document.getElementById(`gen-preview-${gid}`)?.textContent || '').trim();
      if (!txt) { showToast('Open a calculator and enter values first.', true); return; }
      insertFormulaIntoEditor(txt, true);
    },
    openTemplate: async (id) => {
      const tpl = TemplatesApi.TEMPLATES.find(t => t.id === id);
      if (!tpl) return;
      controller.loadWorkbook({ name: tpl.name, sheets: JSON.parse(JSON.stringify(tpl.sheets)), charts: tpl.defaultChart ? [Object.assign({}, tpl.defaultChart)] : [] });
      document.getElementById('esWbNameInput').value = tpl.name;
      activeChartConfig = tpl.defaultChart ? Object.assign({}, tpl.defaultChart) : null;
      switchView('editor');
      await saveWorkbookNow(false);
      showToast(`Opened template: ${tpl.name}`);
    },
    downloadTemplate: (id) => {
      const tpl = TemplatesApi.TEMPLATES.find(t => t.id === id);
      if (!tpl) return;
      const tmpCtrl = new G.SpreadsheetController({ hfModule: window, pluginsModule: Plugins });
      tmpCtrl.loadWorkbook({ name: tpl.name, sheets: JSON.parse(JSON.stringify(tpl.sheets)) });
      const res = XlsxBridge.exportToXlsx(tmpCtrl.serializeWorkbook(), (si, r, c) => tmpCtrl.getEvaluatedValue(si, r, c));
      showToast(`Downloaded ${res.fileName}`);
    },
    openSavedWb: async (id) => {
      const wb = await Storage.getWorkbook(id);
      if (!wb) return showToast('Workbook not found.', true);
      controller.loadWorkbook(wb);
      document.getElementById('esWbNameInput').value = wb.name;
      switchView('editor');
      showToast(`Loaded "${wb.name}"`);
    },
    renameSavedWb: async (id, oldName) => {
      const nm = prompt('Rename workbook:', oldName);
      if (!nm || nm.trim() === oldName) return;
      await Storage.renameWorkbook(id, nm);
      if (controller.workbook.id === id) {
        controller.workbook.name = nm.trim();
        document.getElementById('esWbNameInput').value = nm.trim();
      }
      refreshRecentWorkbooks();
      showToast('Workbook renamed.');
    },
    dupSavedWb: async (id) => {
      await Storage.duplicateWorkbook(id);
      refreshRecentWorkbooks();
      showToast('Workbook duplicated.');
    },
    downloadSavedWb: async (id) => {
      const wb = await Storage.getWorkbook(id);
      if (!wb) return;
      const tmp = new G.SpreadsheetController({ hfModule: window, pluginsModule: Plugins });
      tmp.loadWorkbook(wb);
      const res = XlsxBridge.exportToXlsx(tmp.serializeWorkbook(), (si, r, c) => tmp.getEvaluatedValue(si, r, c));
      showToast(`Exported ${res.fileName}`);
    },
    deleteSavedWb: async (id, name) => {
      if (!confirm(`Delete "${name}" from local browser storage? This cannot be undone.`)) return;
      const wasCurrent = !!(controller && controller.workbook && controller.workbook.id === id);
      if (wasCurrent) clearTimeout(autoSaveTimer); // pending autosave must not resurrect it
      await Storage.deleteWorkbook(id);
      if (wasCurrent) {
        // Reset to an unsaved blank workbook (id null). Keeping the deleted
        // workbook loaded let the next autosave/save recreate it in recents.
        // loadWorkbook fires onChange('load'), which no longer autosaves.
        controller.loadWorkbook({ name: 'Untitled Workbook', sheets: [G.createBlankSheet('Sheet1')] });
        document.getElementById('esWbNameInput').value = 'Untitled Workbook';
        const badge = document.getElementById('esSaveStatus');
        if (badge) badge.textContent = 'Ready';
      }
      await refreshRecentWorkbooks();
      showToast('Workbook deleted.');
    },
    answerQuiz: (qid, optionIdx) => {
      quizState.answered[qid] = optionIdx;
      Storage.saveQuizProgress(quizState).catch(() => {});
      renderQuizView();
    },
    launchChallenge: (cid) => {
      const ch = LearnQuiz.PRACTICAL_CHALLENGES.find(x => x.id === cid);
      if (!ch) return;
      activeChallenge = ch;
      controller.loadWorkbook({ name: ch.title, sheets: [JSON.parse(JSON.stringify(ch.sheet))] });
      document.getElementById('esWbNameInput').value = ch.title;
      const banner = document.getElementById('esChallengeBanner');
      document.getElementById('esChallengeText').innerHTML = `<strong>${esc(ch.title)}:</strong> ${esc(ch.prompt)}`;
      banner.style.display = 'flex';
      switchView('editor');
      controller.selectAddressOrRange(G.addrToStr(ch.targetCell.row, ch.targetCell.col));
    },
    checkChallenge: checkActiveChallenge,
    closeModal
  };

  async function init() {
    Plugins.registerSolmatesExcelPlugins(window.HyperFormula || window);
    catalogWithCompat = Catalog.getCatalogWithCompatibility(window.HyperFormula || window, Plugins);

    try {
      const savedQ = await Storage.getQuizProgress();
      if (savedQ) quizState = Object.assign({ answered: {}, challengesDone: {} }, savedQ);
    } catch (_) {}

    controller = new G.SpreadsheetController({
      hfModule: window,
      pluginsModule: Plugins,
      onChange: (reason) => {
        const vpEl = document.getElementById('esGridViewport');
        if (vpEl && controller && controller.activeSheet) vpEl.style.background = controller.activeSheet.sheetBg || '';
        if (reason !== 'load') scheduleAutoSave();
      },
      onSelectionChange: () => updateSelectionBar(),
      onStatus: (msg, isErr) => showToast(msg, isErr)
    });

    const gridViewport = document.getElementById('esGridViewport');
    controller.mount(gridViewport);

    // Column header filter click delegation
    gridViewport.addEventListener('click', (e) => {
      const fBtn = e.target.closest('.col-filter-btn');
      if (fBtn) {
        e.stopPropagation();
        openColumnFilterModal(parseInt(fBtn.dataset.filterCol, 10));
      }
    });

    // Keyboard shortcuts & grid navigation
    document.addEventListener('keydown', (e) => {
      if (activeView !== 'editor') return;
      const tag = document.activeElement?.tagName;
      const tgtTag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tgtTag === 'INPUT' || tgtTag === 'TEXTAREA' || tgtTag === 'SELECT') return;
      if (controller.editingCell) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); controller.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); controller.redo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { e.preventDefault(); controller.copySelection(false); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') { e.preventDefault(); controller.copySelection(true); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') { e.preventDefault(); controller.pasteSelection(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); openFindReplaceModal(); }
      else if ((e.ctrlKey || e.metaKey) && e.key === '1') { e.preventDefault(); openFormatCellsModal(); }
      else if (e.key === 'F2' && e.shiftKey) { e.preventDefault(); openCellCommentModal(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); controller.moveSelection(-1, 0, e.shiftKey); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); controller.moveSelection(1, 0, e.shiftKey); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); controller.moveSelection(0, -1, e.shiftKey); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); controller.moveSelection(0, 1, e.shiftKey); }
      else if (e.key === 'Tab') { e.preventDefault(); controller.moveSelection(0, e.shiftKey ? -1 : 1, false); }
      else if (e.key === 'Enter') { e.preventDefault(); controller.moveSelection(1, 0, false); }
      else if (e.key === 'F2') { e.preventDefault(); controller.startCellEdit(controller.selection.activeR, controller.selection.activeC); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); controller.clearSelection(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); controller.fillDownSelection(); showToast('Filled selection down.'); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        controller.startCellEdit(controller.selection.activeR, controller.selection.activeC, e.key);
      }
    });

    // Formula Bar + Autocomplete
    const fxInput = document.getElementById('esFormulaInput');
    const acBox = document.getElementById('esAutocompleteBox');
    fxInput.addEventListener('input', () => {
      const val = fxInput.value;
      const m = val.match(/^=([A-Z.]{1,15})$/i);
      if (!m) { acBox.style.display = 'none'; return; }
      const q = m[1].toUpperCase();
      const hits = catalogWithCompat.filter(f => f.name.startsWith(q)).slice(0, 8);
      if (!hits.length) { acBox.style.display = 'none'; return; }
      acBox.innerHTML = hits.map(h => `<div class="es-ac-item" data-fn="${esc(h.name)}"><strong>=${esc(h.name)}(</strong> <span style="color:var(--es-muted)">${esc(h.summary.slice(0, 58))}...</span></div>`).join('');
      acBox.style.display = 'block';
    });
    acBox.addEventListener('mousedown', (e) => {
      const item = e.target.closest('.es-ac-item');
      if (!item) return;
      e.preventDefault();
      fxInput.value = `=${item.dataset.fn}(`;
      acBox.style.display = 'none';
      fxInput.focus();
    });
    fxInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        acBox.style.display = 'none';
        controller.setCellRaw(controller.selection.activeR, controller.selection.activeC, fxInput.value);
        controller.moveSelection(1, 0, false);
      } else if (e.key === 'Escape') {
        acBox.style.display = 'none';
      }
    });
    document.getElementById('btnFxApply').onclick = () => {
      acBox.style.display = 'none';
      controller.setCellRaw(controller.selection.activeR, controller.selection.activeC, fxInput.value);
    };

    // Name box jump
    document.getElementById('esNameBox').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!controller.selectAddressOrRange(e.target.value)) showToast('Invalid cell/range reference (use e.g. B5 or A1:D5)', true);
      }
    });

    // Workbook name input
    document.getElementById('esWbNameInput').addEventListener('change', (e) => {
      controller.workbook.name = e.target.value.trim() || 'Untitled Workbook';
      scheduleAutoSave();
    });

    // Ribbon controls wiring
    document.getElementById('btnUndo').onclick = () => controller.undo();
    document.getElementById('btnRedo').onclick = () => controller.redo();
    document.getElementById('btnCut').onclick = () => controller.copySelection(true);
    document.getElementById('btnCopy').onclick = () => controller.copySelection(false);
    document.getElementById('btnPaste').onclick = () => controller.pasteSelection();
    document.getElementById('btnPasteSpecial').onclick = openPasteSpecialModal;
    document.getElementById('btnFormatCellsModal').onclick = openFormatCellsModal;
    document.getElementById('btnPinChartToSheet').onclick = () => toggleFloatingSheetChart();
    document.getElementById('btnFloatChartClose').onclick = () => toggleFloatingSheetChart(false);
    document.getElementById('esFloatChartType').onchange = (e) => {
      if (activeChartConfig) {
        activeChartConfig.type = e.target.value;
        toggleFloatingSheetChart(true);
      }
    };
    const floatBoxEl = document.getElementById('esFloatChartBox');
    const floatHdrEl = document.getElementById('esFloatChartHdr');
    const floatGripEl = document.getElementById('esFloatChartGrip');
    if (floatBoxEl && floatHdrEl) {
      let fcDrag = null;
      floatHdrEl.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('select,button')) return;
        ev.preventDefault();
        const rect = floatBoxEl.getBoundingClientRect();
        const pRect = floatBoxEl.parentElement.getBoundingClientRect();
        fcDrag = { sx: ev.clientX, sy: ev.clientY, left: rect.left - pRect.left, top: rect.top - pRect.top, maxL: Math.max(4, pRect.width - rect.width - 4), maxT: Math.max(4, pRect.height - 44) };
        const onMove = (mv) => {
          if (!fcDrag) return;
          floatBoxEl.style.right = 'auto';
          floatBoxEl.style.bottom = 'auto';
          floatBoxEl.style.left = Math.max(4, Math.min(fcDrag.maxL, fcDrag.left + (mv.clientX - fcDrag.sx))) + 'px';
          floatBoxEl.style.top = Math.max(4, Math.min(fcDrag.maxT, fcDrag.top + (mv.clientY - fcDrag.sy))) + 'px';
        };
        const onUp = () => { fcDrag = null; document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); };
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
      });
    }
    if (floatBoxEl && floatGripEl) {
      floatGripEl.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const rect = floatBoxEl.getBoundingClientRect();
        const pRect = floatBoxEl.parentElement.getBoundingClientRect();
        const sx = ev.clientX, sy = ev.clientY, sw = rect.width, sh = rect.height;
        const onMove = (mv) => {
          const nw = Math.max(220, Math.min(pRect.width - 16, sw + (mv.clientX - sx)));
          const nh = Math.max(165, Math.min(pRect.height - 16, sh + (mv.clientY - sy)));
          floatBoxEl.style.width = Math.round(nw) + 'px';
          floatBoxEl.style.height = Math.round(nh) + 'px';
        };
        const onUp = () => { document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); };
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
      });
    }
    const mobileRangeBtn = document.getElementById('btnMobileRangeMode');
    if (mobileRangeBtn) {
      mobileRangeBtn.onclick = () => {
        const on = controller.toggleRangeSelectMode();
        mobileRangeBtn.classList.toggle('active', on);
      };
    }
    const mobileActBtn = document.getElementById('btnMobileActions');
    if (mobileActBtn) {
      mobileActBtn.onclick = (ev) => {
        ev.stopPropagation();
        const menu = document.getElementById('esCtxMenu');
        if (!menu) return;
        const bRect = mobileActBtn.getBoundingClientRect();
        const willOpen = !menu.classList.contains('open');
        menu.classList.toggle('open');
        if (willOpen) positionCtxMenu(menu, bRect.right - menu.offsetWidth, bRect.bottom + 4);
      };
    }
    document.getElementById('btnCellComment').onclick = openCellCommentModal;
    document.getElementById('btnReviewComment').onclick = openCellCommentModal;
    document.getElementById('btnDelComment').onclick = () => {
      const sel = controller.getNormSel();
      controller.setCellComment(sel.activeR, sel.activeC, '');
      showToast('Deleted note from active cell.');
    };
    document.getElementById('btnProtectSheet').onclick = () => {
      controller.toggleProtectSheet();
      updateSelectionBar();
    };
    document.getElementById('btnShowFormulas').onclick = (e) => {
      const shown = controller.toggleShowFormulas();
      e.currentTarget.classList.toggle('active', shown);
    };
    document.getElementById('btnRecalcNow').onclick = () => {
      controller.rebuildEngine();
      controller.render();
      updateSelectionBar();
      showToast('Workbook formulas recalculated.');
    };
    document.getElementById('btnRibAutoSum').onclick = () => {
      const f = controller.autoSum('SUM');
      updateSelectionBar();
      showToast('Inserted ' + f);
    };
    const applyExcelPrintPageCss = () => {
      const psObj = (controller.activeSheet && controller.activeSheet.pageSetup) || {};
      const orient = psObj.orientation || document.getElementById('esPageOrient')?.value || 'landscape';
      const mgMap = { normal: '10mm', narrow: '5mm', wide: '18mm' };
      const marginCss = mgMap[psObj.margins || document.getElementById('esPageMargin')?.value || 'normal'] || '10mm';
      let ps = document.getElementById('esDynamicPrintPage');
      if (!ps) { ps = document.createElement('style'); ps.id = 'esDynamicPrintPage'; document.head.appendChild(ps); }
      ps.textContent = `@media print { @page { size: A4 ${orient}; margin: ${marginCss}; } }`;
    };
    document.getElementById('esPageOrient').onchange = (e) => {
      controller.activeSheet.pageSetup = Object.assign({}, controller.activeSheet.pageSetup || {}, { orientation: e.target.value });
      applyExcelPrintPageCss();
      scheduleAutoSave();
      showToast(`Print orientation set to ${e.target.value}`);
    };
    document.getElementById('esPageMargin').onchange = (e) => {
      controller.activeSheet.pageSetup = Object.assign({}, controller.activeSheet.pageSetup || {}, { margins: e.target.value });
      applyExcelPrintPageCss();
      scheduleAutoSave();
      showToast(`Print margins set to ${e.target.value}`);
    };
    document.getElementById('btnAutoFitCol').onclick = () => {
      const fitW = controller.autoFitColumn(controller.selection.activeC);
      showToast(`Auto-fitted column to ${fitW}px`);
    };
    document.getElementById('btnPrintSheetLayout')?.addEventListener('click', () => {
      applyExcelPrintPageCss();
      document.getElementById('btnPrintSheet')?.click();
    });
    const openSheetColorThemesModal = () => {
      const tablePalettes = [
        { name: 'Corporate Navy', headerBg: '#0f2b46', headerFg: '#ffffff', zebraBg: '#f1f5f9', altBg: '#ffffff' },
        { name: 'Emerald Finance', headerBg: '#065f46', headerFg: '#ffffff', zebraBg: '#ecfdf5', altBg: '#ffffff' },
        { name: 'Sunset Orange', headerBg: '#c2410c', headerFg: '#ffffff', zebraBg: '#fff7ed', altBg: '#ffffff' },
        { name: 'Royal Indigo', headerBg: '#3730a3', headerFg: '#ffffff', zebraBg: '#eef2ff', altBg: '#ffffff' },
        { name: 'Crimson Executive', headerBg: '#9f1239', headerFg: '#ffffff', zebraBg: '#fff1f2', altBg: '#ffffff' },
        { name: 'Teal Analytics', headerBg: '#0f766e', headerFg: '#ffffff', zebraBg: '#f0fdfa', altBg: '#ffffff' },
        { name: 'Amber Gold', headerBg: '#b45309', headerFg: '#ffffff', zebraBg: '#fffbeb', altBg: '#ffffff' },
        { name: 'Plum Gradient', headerBg: '#7e22ce', headerFg: '#ffffff', zebraBg: '#faf5ff', altBg: '#ffffff' }
      ];
      const cellSwatches = ['#fef08a', '#bbf7d0', '#bae6fd', '#fecdd3', '#ddd6fe', '#fed7aa', '#0f2b46', '#059669', '#ea580c', '#7c3aed', '#e11d48', '#ffffff'];
      showModal('Colorful Table & Cell Themes', `<div style="display:grid;gap:12px;">
        <div style="font-size:12px;font-weight:700;color:var(--es-muted);">Format Selected Range as Colorful Table:</div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;">
          ${tablePalettes.map((t, i) => `<button type="button" class="es-btn" data-esttheme="${i}" style="padding:0;overflow:hidden;border-radius:8px;display:flex;flex-direction:column;border:1.5px solid var(--es-border);">
            <div style="width:100%;height:18px;background:${t.headerBg};color:${t.headerFg};font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;">Header</div>
            <div style="width:100%;height:12px;background:${t.zebraBg};"></div>
            <span style="font-size:10px;font-weight:700;padding:4px;width:100%;text-align:center;">${t.name}</span>
          </button>`).join('')}
        </div>
        <div style="font-size:12px;font-weight:700;color:var(--es-muted);border-top:1px solid var(--es-border);padding-top:8px;">Quick Colorful Cell Fill Swatches:</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${cellSwatches.map((hex) => `<button type="button" data-esswatch="${hex}" title="${hex}" style="width:28px;height:28px;border-radius:6px;background:${hex};border:1.5px solid #94a3b8;cursor:pointer;"></button>`).join('')}
        </div>
      </div>`);
      document.querySelectorAll('[data-esttheme]').forEach((b) => {
        b.onclick = () => {
          const t = tablePalettes[Number(b.dataset.esttheme)];
          controller.formatAsTable(t);
          closeModal();
          showToast(`Applied "${t.name}" table theme.`);
        };
      });
      document.querySelectorAll('[data-esswatch]').forEach((b) => {
        b.onclick = () => {
          controller.applyStyle({ bg: b.dataset.esswatch === '#ffffff' ? '' : b.dataset.esswatch });
          closeModal();
        };
      });
    };
    if (document.getElementById('btnEsColorThemes')) document.getElementById('btnEsColorThemes').onclick = openSheetColorThemesModal;
    if (document.getElementById('btnEsColorThemesHome')) document.getElementById('btnEsColorThemesHome').onclick = openSheetColorThemesModal;
    if (document.getElementById('esSheetBgTint')) {
      document.getElementById('esSheetBgTint').onchange = (e) => {
        const vp = document.getElementById('esGridViewport');
        if (vp) vp.style.background = e.target.value || '';
        if (controller.activeSheet) controller.activeSheet.sheetBg = e.target.value || '';
        scheduleAutoSave();
        showToast(e.target.value ? 'Applied sheet background tint.' : 'Reset sheet background.');
      };
    }
    document.getElementById('btnFormatPainter').onclick = (e) => {
      const sel = controller.getNormSel();
      const s = controller.activeSheet;
      const k = `${sel.activeR}:${sel.activeC}`;
      copiedPaintFormat = { style: Object.assign({}, s.styles[k] || {}), numFmt: s.formats[k] || 'general' };
      e.currentTarget.classList.add('active');
      showToast('Format copied! Click target cell(s) to apply.');
    };
    document.getElementById('btnPivotTable').onclick = openPivotTableModal;
    document.getElementById('btnGoalSeek').onclick = openGoalSeekModal;
    document.getElementById('esZoomSelect').onchange = (e) => {
      const vp = document.getElementById('esGridViewport');
      const tbl = vp && vp.querySelector('table');
      if (tbl) tbl.style.zoom = e.target.value;
    };

    document.getElementById('btnFmtBold').onclick = () => controller.applyStyle({}, 'bold');
    document.getElementById('btnFmtItalic').onclick = () => controller.applyStyle({}, 'italic');
    document.getElementById('btnFmtUnderline').onclick = () => controller.applyStyle({}, 'underline');
    document.getElementById('btnFmtStrike').onclick = () => controller.applyStyle({}, 'strike');
    document.getElementById('btnFmtWrap').onclick = () => controller.applyStyle({}, 'wrap');

    const esFf = document.getElementById('esFontFamily');
    if (globalThis.SolFontGallery && esFf) globalThis.SolFontGallery.populateSelect(esFf);
    esFf.onchange = (e) => controller.applyStyle({ fontFamily: e.target.value });
    document.getElementById('btnEsFontGallery')?.addEventListener('click', () => {
      globalThis.SolFontGallery.open((stack, name) => {
        esFf.value = stack;
        controller.applyStyle({ fontFamily: stack });
        showToast('Applied font: ' + name);
      }, 'SOLMATES Sheets — 59 Visual Fonts');
    });
    document.getElementById('esFontSize').onchange = (e) => controller.applyStyle({ fontSize: parseInt(e.target.value, 10) });
    const esSizeSteps = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36, 48, 72];
    document.getElementById('btnEsFontGrow').onclick = () => {
      const sel = controller.getNormSel();
      const cur = (controller.activeSheet.styles[`${sel.activeR}:${sel.activeC}`] || {}).fontSize || 12;
      const nxt = esSizeSteps.find((s) => s > cur) || 72;
      controller.applyStyle({ fontSize: nxt });
    };
    document.getElementById('btnEsFontShrink').onclick = () => {
      const sel = controller.getNormSel();
      const cur = (controller.activeSheet.styles[`${sel.activeR}:${sel.activeC}`] || {}).fontSize || 12;
      const prev = esSizeSteps.slice().reverse().find((s) => s < cur) || 8;
      controller.applyStyle({ fontSize: prev });
    };
    document.getElementById('btnEsShapes').onclick = () => {
      globalThis.SolShapesGallery.open((shDef, customLabel) => {
        const vp = document.getElementById('esGridViewport');
        if (!vp) return;
        const badge = document.createElement('div');
        badge.className = 'es-floating-shape';
        badge.style.cssText = `position:absolute;top:48px;right:24px;z-index:45;min-width:136px;min-height:56px;padding:10px 28px 10px 14px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;cursor:move;touch-action:none;color:${shDef.color};`;
        const fillLayer = document.createElement('div');
        fillLayer.className = 'es-shape-fill';
        fillLayer.style.cssText = `position:absolute;inset:0;z-index:0;pointer-events:none;box-shadow:0 8px 20px rgba(15,23,42,0.18);background:${shDef.bg};border-radius:${shDef.radius || '8px'};${shDef.clip ? 'clip-path:' + shDef.clip + ';' : ''}${shDef.border ? 'border:' + shDef.border + ';' : ''}`;
        const span = document.createElement('span');
        span.contentEditable = 'true';
        span.style.cssText = 'position:relative;z-index:1;outline:none;text-align:center;';
        span.textContent = customLabel || shDef.name;
        const tools = document.createElement('div');
        tools.style.cssText = 'position:absolute;top:-6px;right:-6px;z-index:3;display:flex;gap:3px;align-items:center;';
        const colIn = document.createElement('input');
        colIn.type = 'color';
        colIn.title = 'Shape Fill Color';
        colIn.value = /^#[0-9a-f]{6}$/i.test(shDef.bg) ? shDef.bg : '#1d4ed8';
        colIn.style.cssText = 'width:18px;height:18px;border:1px solid #fff;border-radius:50%;padding:0;cursor:pointer;background:transparent;';
        colIn.onpointerdown = (ev) => ev.stopPropagation();
        colIn.oninput = (ev) => { fillLayer.style.background = ev.target.value; };
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.title = 'Remove Shape';
        rmBtn.textContent = '✕';
        rmBtn.style.cssText = 'border:1px solid #fff;background:#dc2626;color:#fff;border-radius:50%;width:18px;height:18px;font-size:10px;font-weight:700;cursor:pointer;line-height:1;padding:0;';
        rmBtn.onpointerdown = (ev) => ev.stopPropagation();
        rmBtn.onclick = (ev) => { ev.stopPropagation(); badge.remove(); };
        tools.appendChild(colIn);
        tools.appendChild(rmBtn);
        const shRes = document.createElement('div');
        shRes.className = 'es-shape-resize';
        shRes.title = 'Drag corner to resize shape';
        shRes.onpointerdown = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const sx = ev.clientX, sy = ev.clientY, sw = badge.offsetWidth, sh = badge.offsetHeight;
          const mv = (m) => {
            badge.style.width = Math.max(88, sw + (m.clientX - sx)) + 'px';
            badge.style.height = Math.max(40, sh + (m.clientY - sy)) + 'px';
          };
          const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
          document.addEventListener('pointermove', mv);
          document.addEventListener('pointerup', up);
        };
        badge.appendChild(fillLayer);
        badge.appendChild(span);
        badge.appendChild(tools);
        badge.appendChild(shRes);
        badge.onpointerdown = (ev) => {
          if (ev.target.tagName === 'BUTTON' || ev.target.tagName === 'INPUT' || ev.target.closest('.es-shape-resize')) return;
          const startX = ev.clientX, startY = ev.clientY;
          const origL = badge.offsetLeft, origT = badge.offsetTop;
          let moved = false;
          const mv = (m) => {
            const dx = m.clientX - startX, dy = m.clientY - startY;
            if (!moved && Math.hypot(dx, dy) < 4) return;
            if (!moved) {
              moved = true;
              if (document.activeElement === span) span.blur();
              if (window.getSelection) window.getSelection().removeAllRanges();
            }
            badge.style.left = Math.max(0, origL + dx) + 'px';
            badge.style.top = Math.max(0, origT + dy) + 'px';
            badge.style.right = 'auto';
          };
          const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); };
          document.addEventListener('pointermove', mv);
          document.addEventListener('pointerup', up);
        };
        if (getComputedStyle(vp).position === 'static') vp.style.position = 'relative';
        vp.appendChild(badge);
        showToast('Inserted "' + shDef.name + '" shape over sheet.');
      }, 'SOLMATES Sheets — 18 Shapes Gallery');
    };
    document.getElementById('btnEsSparkline').onclick = () => {
      const sel = controller.getNormSel();
      const sIdx = controller.workbook.activeSheetIndex;
      const vals = [];
      for (let c = Math.max(0, sel.activeC - 4); c < sel.activeC; c++) {
        const v = controller.getEvaluatedValue(sIdx, sel.activeR, c);
        if (typeof v === 'number' && Number.isFinite(v)) vals.push(v);
      }
      if (!vals.length) { showToast('Put numeric values in left cells (e.g. A2:C2), click D2, then click Sparkline.', true); return; }
      const bars = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
      const min = Math.min(...vals), max = Math.max(...vals);
      const span = max === min ? 1 : (max - min);
      const spark = vals.map((v) => bars[Math.min(7, Math.floor(((v - min) / span) * 7.99))]).join(' ');
      controller.setCellRaw(sel.activeR, sel.activeC, spark);
      controller.applyStyle({ color: '#059669', bold: true });
      showToast('Inserted Unicode bar sparkline.');
    };
    ['oninput','onchange'].forEach(ev => { document.getElementById('esTextColor')[ev] = (e) => controller.applyStyle({ color: e.target.value }); });
    ['oninput','onchange'].forEach(ev => { document.getElementById('esBgColor')[ev] = (e) => controller.applyStyle({ bg: e.target.value }); });
    document.getElementById('btnClearBgColor').onclick = () => controller.applyStyle({ bg: '' });
    document.getElementById('esBorderSelect').onchange = (e) => { controller.applyStyle({ border: e.target.value }); e.target.value = ''; };
    document.getElementById('esNumFormat').onchange = (e) => controller.applyNumberFormat(e.target.value);
    document.getElementById('btnQuickPct').onclick = () => controller.applyNumberFormat('percent');
    document.getElementById('btnQuickComma').onclick = () => controller.applyNumberFormat('number');
    document.getElementById('btnDecInc').onclick = () => controller.adjustDecimals(1);
    document.getElementById('btnDecDec').onclick = () => controller.adjustDecimals(-1);
    document.getElementById('btnInsRow').onclick = () => controller.insertRowAt(false);
    document.getElementById('btnDelRow').onclick = () => { if (!controller.deleteActiveRow()) showToast('Cannot delete last remaining rows.', true); };
    document.getElementById('btnInsCol').onclick = () => controller.insertColAt(false);
    document.getElementById('btnDelCol').onclick = () => { if (!controller.deleteActiveCol()) showToast('Cannot delete last remaining columns.', true); };
    document.getElementById('esAutoSumSelect').onchange = (e) => {
      if (!e.target.value) return;
      const f = controller.autoSum(e.target.value);
      e.target.value = '';
      updateSelectionBar();
      showToast('Inserted ' + f);
    };
    document.getElementById('esClearSelect').onchange = (e) => {
      if (!e.target.value) return;
      controller.clearSelection(e.target.value);
      e.target.value = '';
      showToast('Cleared selection.');
    };
    document.getElementById('btnToggleGridlines').onclick = (e) => {
      const shown = controller.toggleGridlines();
      e.currentTarget.classList.toggle('active', shown);
    };

    document.getElementById('btnAlignLeft').onclick = () => controller.applyStyle({ align: 'left' });
    document.getElementById('btnAlignCenter').onclick = () => controller.applyStyle({ align: 'center' });
    document.getElementById('btnAlignRight').onclick = () => controller.applyStyle({ align: 'right' });
    document.getElementById('btnVAlignTop').onclick = () => controller.applyStyle({ vAlign: 'top' });
    document.getElementById('btnVAlignMid').onclick = () => controller.applyStyle({ vAlign: 'middle' });
    document.getElementById('btnVAlignBot').onclick = () => controller.applyStyle({ vAlign: 'bottom' });

    document.getElementById('btnMerge').onclick = () => controller.mergeSelection();
    document.getElementById('btnUnmerge').onclick = () => controller.unmergeSelection();
    document.getElementById('esFreezeSelect').onchange = (e) => controller.setFreezePanes(e.target.value);

    document.getElementById('btnSortAsc').onclick = () => controller.sortActiveColumn(true);
    document.getElementById('btnSortDesc').onclick = () => controller.sortActiveColumn(false);
    document.getElementById('btnClearFilters').onclick = () => { controller.clearAllFilters(); showToast('All filters cleared.'); };
    document.getElementById('btnFindReplace').onclick = openFindReplaceModal;
    document.getElementById('btnRemoveDups').onclick = openRemoveDuplicatesModal;
    document.getElementById('btnCondFormat').onclick = openConditionalFormatModal;
    document.getElementById('btnFormatAsTable').onclick = () => {
      if (controller.formatAsTable()) showToast('Formatted range as Navy Table style.');
    };
    document.getElementById('btnFillDown').onclick = () => {
      if (controller.fillDownSelection()) showToast('Auto-filled series/formulas down.');
      else showToast('Select 2+ rows vertically to Fill Down.', true);
    };
    const markPrintUsedBounds = () => {
      const sh = controller && controller.activeSheet;
      const tbl = document.querySelector('#esGridViewport table.excel-grid-table');
      if (!sh || !tbl) return;
      let maxR = 2, maxC = 1;
      (sh.data || []).forEach((row, r) => {
        (row || []).forEach((v, c) => {
          const st = sh.styles && sh.styles[`${r}:${c}`];
          if ((v !== '' && v !== null && v !== undefined) || (st && Object.keys(st).length)) {
            if (r > maxR) maxR = r;
            if (c > maxC) maxC = c;
          }
        });
      });
      maxR = Math.min((sh.data || []).length - 1, maxR + 1);
      maxC = Math.min(((sh.data && sh.data[0]) || []).length - 1, maxC + 1);
      tbl.querySelectorAll('.es-print-hide-empty').forEach((n) => n.classList.remove('es-print-hide-empty'));
      tbl.querySelectorAll('colgroup col').forEach((colEl, idx) => {
        if (idx > 0 && (idx - 1) > maxC) colEl.classList.add('es-print-hide-empty');
      });
      tbl.querySelectorAll('thead th[data-col]').forEach((th) => {
        if (Number(th.dataset.col) > maxC) th.classList.add('es-print-hide-empty');
      });
      tbl.querySelectorAll('tbody tr').forEach((tr, rIdx) => {
        if (rIdx > maxR) tr.classList.add('es-print-hide-empty');
        else tr.querySelectorAll('td[data-c]').forEach((td) => {
          if (Number(td.dataset.c) > maxC) td.classList.add('es-print-hide-empty');
        });
      });
    };
    window.addEventListener('beforeprint', markPrintUsedBounds);
    window.addEventListener('afterprint', () => {
      document.querySelectorAll('.es-print-hide-empty').forEach((n) => n.classList.remove('es-print-hide-empty'));
    });
    document.getElementById('btnPrintSheet')?.addEventListener('click', () => { markPrintUsedBounds(); window.print(); });
    document.getElementById('btnDataValid').onclick = openDataValidationModal;
    document.getElementById('btnTextToCols').onclick = openTextToColsModal;
    document.getElementById('esCleanSelect').onchange = (e) => {
      if (!e.target.value) return;
      controller.cleanSelection(e.target.value);
      e.target.value = '';
      showToast('Data cleaning applied to selection.');
    };

    document.getElementById('btnOpenQuickFinder').onclick = () => openDrawer('finder', 'Find Formula by Work');
    document.getElementById('btnOpenCharts').onclick = () => openDrawer('charts', 'Live Charts & Visualization');
    document.getElementById('btnCloseDrawer').onclick = () => document.getElementById('esSideDrawer').classList.remove('open');

    // Sheet tab buttons
    document.getElementById('btnAddSheet').onclick = () => controller.addSheet();
    document.getElementById('btnRenameSheet').onclick = () => {
      const s = controller.activeSheet;
      const nm = prompt('Rename sheet:', s.name);
      if (nm) controller.renameSheet(controller.workbook.activeSheetIndex, nm);
    };
    document.getElementById('btnDupSheet').onclick = () => controller.duplicateSheet(controller.workbook.activeSheetIndex);
    document.getElementById('btnDelSheet').onclick = () => {
      if (confirm(`Delete worksheet "${controller.activeSheet.name}"?`)) controller.deleteSheet(controller.workbook.activeSheetIndex);
    };
    document.getElementById('btnAddRows').onclick = () => { controller.addMoreRows(20); showToast('Added 20 rows below.'); };
    document.getElementById('btnAddCols').onclick = () => { controller.addMoreCols(5); showToast('Added 5 columns on the right.'); };

    // Import / Export / Save / New
    const handleFileUpload = async (file) => {
      if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        const imported = await (XlsxBridge.importFileBufferAsync ? XlsxBridge.importFileBufferAsync(buf, file.name) : XlsxBridge.importFileBuffer(buf, file.name));
        controller.loadWorkbook({ name: imported.workbookName, sheets: imported.sheets });
        document.getElementById('esWbNameInput').value = imported.workbookName;
        switchView('editor');
        await saveWorkbookNow(false);
        if (imported.warnings.length) showWarningsBanner(imported.warnings, `Imported "${file.name}" — Compatibility Notes`);
        else showToast(`Imported "${file.name}"`);
      } catch (err) {
        showToast('Import failed: ' + err.message, true);
      }
    };
    document.getElementById('esFileInput').onchange = (e) => { handleFileUpload(e.target.files[0]); e.target.value = ''; };
    document.getElementById('btnUploadFile').onclick = () => document.getElementById('esFileInput').click();
    document.getElementById('btnDashUpload').onclick = () => document.getElementById('esFileInput').click();

    const createNewWb = () => {
      activeChallenge = null;
      document.getElementById('esChallengeBanner').style.display = 'none';
      const name = 'Workbook ' + new Date().toLocaleDateString('en-IN');
      controller.loadWorkbook({ name, sheets: [G.createBlankSheet('Sheet1')] });
      document.getElementById('esWbNameInput').value = name;
      switchView('editor');
      saveWorkbookNow(false);
      showToast('New sheet opened. Tap a cell to start typing.');
    };
    document.getElementById('btnDashNew').onclick = createNewWb;
    document.getElementById('btnNewWb').onclick = createNewWb;
    document.getElementById('btnSaveWb').onclick = () => saveWorkbookNow(true);

    document.getElementById('btnExportXlsx').onclick = () => {
      try {
        const res = XlsxBridge.exportToXlsx(controller.serializeWorkbook(), (si, r, c) => controller.getEvaluatedValue(si, r, c));
        showToast(`Downloaded ${res.fileName}`);
        if (res.warnings.length) showWarningsBanner(res.warnings, 'XLSX Export Compatibility Info');
      } catch (e) { showToast(e.message, true); }
    };
    document.getElementById('btnExportCsv').onclick = () => {
      try {
        const res = XlsxBridge.exportSheetToCsv(controller.serializeWorkbook(), controller.workbook.activeSheetIndex, (si, r, c) => controller.getEvaluatedValue(si, r, c));
        showToast(`Downloaded ${res.fileName}`);
        if (res.warnings.length) showWarningsBanner(res.warnings, 'CSV Export Notice');
      } catch (e) { showToast(e.message, true); }
    };

    // Nav & search bindings
    document.querySelectorAll('.es-nav-tab').forEach(b => b.onclick = () => switchView(b.dataset.view, b.dataset.ribtab));
    document.querySelectorAll('.es-fc-tab').forEach(b => b.onclick = () => window.esApp.setFormulaTab(b.dataset.fctab));
    document.getElementById('esTaskSearchInput').oninput = () => { activeTaskCat = 'ALL'; renderTaskFinder(); };
    document.getElementById('esLibSearchInput').oninput = renderFormulaLibrary;
    document.getElementById('esLearnSearch').oninput = renderLearnView;
    document.getElementById('esLearnDiff').onchange = renderLearnView;
    document.getElementById('esQuizLevel').onchange = renderQuizView;
    document.getElementById('esModalClose').onclick = closeModal;
    document.getElementById('esModalBackdrop').onclick = (e) => { if (e.target.id === 'esModalBackdrop') closeModal(); };
    document.getElementById('esStorageNotice').textContent = Storage.LOCAL_STORAGE_NOTICE;

    // Auto-load most recent workbook silently into Editor state if one exists
    try {
      const existing = await Storage.listWorkbooks();
      if (existing && existing.length) {
        controller.loadWorkbook(existing[0]);
        document.getElementById('esWbNameInput').value = existing[0].name;
      }
    } catch (_) {}

    const startDirect = new URLSearchParams(window.location.search).get('open') === 'editor';
    const hashView = (location.hash || '').replace('#', '');
    const validViews = ['dashboard', 'editor', 'formulas', 'templates', 'learn', 'quiz'];
    switchView(startDirect ? 'editor' : (validViews.includes(hashView) ? hashView : 'dashboard'), 'home', true);
    try { history.replaceState({ view: activeView, rib: 'home' }, '', '#' + activeView); } catch (_) {}
    _histInit = true;
    window.addEventListener('popstate', (e) => {
      const v = (e.state && e.state.view) || 'dashboard';
      switchView(validViews.includes(v) ? v : 'dashboard', (e.state && e.state.rib) || 'home', true);
    });
    renderHomeTemplates('');
    await refreshRecentWorkbooks();
    const esHomeSearch = document.getElementById('esHomeSearch');
    if (esHomeSearch && !esHomeSearch.dataset.bound) {
      esHomeSearch.dataset.bound = '1';
      esHomeSearch.addEventListener('input', () => {
        renderHomeTemplates(esHomeSearch.value);
        refreshRecentWorkbooks(esHomeSearch.value);
      });
      esHomeSearch.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        const ts = document.getElementById('esTplSearch');
        if (ts) ts.value = esHomeSearch.value;
        switchView('templates');
      });
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();

    // Keep the cell menu fully inside the viewport (scrolls if tall)
    function positionCtxMenu(menu, x, y) {
      const margin = 8;
      const bottomReserve = window.innerWidth <= 768 ? 124 : margin;
      menu.style.maxHeight = Math.max(180, window.innerHeight - bottomReserve - margin) + 'px';
      const w = menu.offsetWidth, h = menu.offsetHeight;
      menu.style.left = Math.max(margin, Math.min(window.innerWidth - w - margin, x)) + 'px';
      menu.style.top = Math.max(margin, Math.min(window.innerHeight - bottomReserve - h, y)) + 'px';
    }
    // Excel Right-Click Context Menu on Grid
    let ctxMenu = document.getElementById('esCtxMenu');
    if (!ctxMenu) {
      ctxMenu = document.createElement('div');
      ctxMenu.id = 'esCtxMenu';
      ctxMenu.className = 'es-ctx-menu';
      ctxMenu.innerHTML = [
        ['cut', 'Cut', 'Ctrl+X'],
        ['copy', 'Copy', 'Ctrl+C'],
        ['paste', 'Paste', 'Ctrl+V'],
        ['pasteVal', 'Paste Values Only', ''],
        ['pasteSpecial', 'Paste Special...', ''],
        ['fillDown', 'Fill Down Series', 'Ctrl+D'],
        'sep',
        ['fmtCells', 'Format Cells...', 'Ctrl+1'],
        ['cellComment', 'Insert / Edit Note', 'Shift+F2'],
        ['autoFit', 'Auto-Fit Column Width', ''],
        'sep',
        ['insRow', 'Insert Row Above', ''],
        ['delRow', 'Delete Row', ''],
        ['insCol', 'Insert Column Left', ''],
        ['delCol', 'Delete Column', ''],
        'sep',
        ['sortAsc', 'Sort Column A -> Z', ''],
        ['sortDesc', 'Sort Column Z -> A', ''],
        ['clear', 'Clear Contents', 'Del']
      ].map((it) => it === 'sep'
        ? '<div class="es-ctx-sep"></div>'
        : `<button type="button" class="es-ctx-item" data-ctx="${it[0]}"><span>${it[1]}</span><span class="es-ctx-shortcut">${it[2]}</span></button>`
      ).join('');
      document.body.appendChild(ctxMenu);

      ctxMenu.onclick = (ev) => {
        const btn = ev.target.closest('[data-ctx]');
        if (!btn) return;
        const a = btn.dataset.ctx;
        ctxMenu.classList.remove('open');
        if (a === 'cut') controller.copySelection(true);
        else if (a === 'copy') controller.copySelection(false);
        else if (a === 'paste') controller.pasteSelection();
        else if (a === 'pasteVal') controller.pasteValuesOnly();
        else if (a === 'pasteSpecial') openPasteSpecialModal();
        else if (a === 'fillDown') controller.fillDownSelection();
        else if (a === 'fmtCells') openFormatCellsModal();
        else if (a === 'cellComment') openCellCommentModal();
        else if (a === 'autoFit') { const w = controller.autoFitColumn(controller.selection.activeC); showToast(`Auto-fitted column to ${w}px`); }
        else if (a === 'insRow') controller.insertRowAt(false);
        else if (a === 'delRow') controller.deleteActiveRow();
        else if (a === 'insCol') controller.insertColAt(false);
        else if (a === 'delCol') controller.deleteActiveCol();
        else if (a === 'sortAsc') controller.sortActiveColumn(true);
        else if (a === 'sortDesc') controller.sortActiveColumn(false);
        else if (a === 'clear') controller.clearSelection('values');
      };
      document.addEventListener('click', () => ctxMenu.classList.remove('open'));
    }
    gridViewport.addEventListener('contextmenu', (e) => {
      const td = e.target.closest('td.grid-cell');
      const rTh = !td ? e.target.closest('th.grid-row-th') : null;
      const cTh = (!td && !rTh) ? e.target.closest('th.grid-col-th') : null;
      if (!td && !rTh && !cTh) return;
      e.preventDefault();
      const s = controller.activeSheet;
      const rowsLen = s.data.length;
      const colsLen = s.data[0]?.length || 1;
      if (td) {
        const r = parseInt(td.dataset.r, 10);
        const c = parseInt(td.dataset.c, 10);
        const sel = controller.getNormSel();
        if (r < sel.r1 || r > sel.r2 || c < sel.c1 || c > sel.c2) {
          controller.selection = { r1: r, c1: c, r2: r, c2: c, activeR: r, activeC: c };
        }
      } else if (rTh) {
        const resizer = rTh.querySelector('[data-resize-row]');
        const r = resizer ? parseInt(resizer.dataset.resizeRow, 10) : Math.max(0, (parseInt(rTh.textContent, 10) || 1) - 1);
        controller.selection = { r1: r, c1: 0, r2: r, c2: colsLen - 1, activeR: r, activeC: 0 };
      } else if (cTh) {
        const c = parseInt(cTh.dataset.col, 10) || 0;
        controller.selection = { r1: 0, c1: c, r2: rowsLen - 1, c2: c, activeR: 0, activeC: c };
      }
      controller.render();
      updateSelectionBar();
      ctxMenu.classList.add('open');
      positionCtxMenu(ctxMenu, e.clientX, e.clientY);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
