/**
 * SOLMATES PowerPoint Studio - Application & Slide Canvas Engine
 */
(function (global) {
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultSlides() {
    return clone(global.PptData.TEMPLATES[0].slides);
  }

  const state = {
    activeView: 'editor',
    activeRibTab: 'home',
    activeAssistantTab: 'finder',
    deck: {
      id: null, // null = unsaved blank deck; not in recents until user edits/saves
      name: 'Untitled Presentation',
      themeId: 'navy',
      slides: [],
      createdAt: null
    },
    activeSlideIdx: 0,
    selectedElId: null,
    autoSaveTimer: null,
    quizProgress: {},
    activeChallenge: null,
    presenterIdx: 0,
    zoom: 1,
    _fromPopstate: false,
    _histInit: false,
    undoStack: [],
    redoStack: [],
    _lastSnap: ''
  };

  function toast(msg, type) {
    let el = document.getElementById('ppToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ppToast';
      el.className = 'es-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.borderLeft = type === 'error' ? '4px solid #ef4444' : '4px solid #ea580c';
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function showModal(title, bodyHtml) {
    let backdrop = document.getElementById('ppModalBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'ppModalBackdrop';
      backdrop.className = 'es-modal-backdrop';
      backdrop.innerHTML = `<div class="es-modal">
        <div class="es-modal-header"><h3 id="ppModalTitle"></h3><button type="button" class="es-btn es-btn-sm" id="ppModalClose">Close</button></div>
        <div class="es-modal-body" id="ppModalBody"></div>
      </div>`;
      document.body.appendChild(backdrop);
      backdrop.querySelector('#ppModalClose').onclick = closeModal;
      backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };
    }
    const _closeBtn = document.getElementById('ppModalClose');
    if (_closeBtn) _closeBtn.style.display = '';
    document.getElementById('ppModalTitle').textContent = title;
    document.getElementById('ppModalBody').innerHTML = bodyHtml;
    backdrop.classList.add('open');
  }

  function closeModal() {
    const b = document.getElementById('ppModalBackdrop');
    if (b) b.classList.remove('open');
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function slideCountLabel(n) {
    const c = Number(n) || 0;
    return c + (c === 1 ? ' slide' : ' slides');
  }

  function closeMobileSheet() {
    document.body.classList.remove('sol-mob-sheet-open');
  }

  function afterInsert(msg) {
    closeMobileSheet();
    renderEditor();
    markDirty();
    if (msg) toast(msg);
  }

  async function downloadDeckObject(deckObj) {
    const res = await global.PptBridge.exportPptx(deckObj);
    toast('Downloaded ' + (res && res.fileName ? res.fileName : (deckObj.name || 'Presentation') + '.pptx'));
    return res;
  }

  async function downloadTemplate(tpl) {
    try {
      await downloadDeckObject({
        name: tpl.name,
        themeId: state.deck.themeId || 'clean',
        slideSize: '16:9',
        slides: clone(tpl.slides || [])
      });
    } catch (err) {
      toast('Download failed: ' + err.message, 'error');
    }
  }

  function openTemplatePreview(tpl) {
    showModal(tpl.name, `<div style="display:grid;gap:12px;">
      <div id="ppTplPreviewSlot"></div>
      <div style="font-size:12.5px;color:var(--es-muted);">${esc(tpl.category)} \u00b7 ${slideCountLabel((tpl.slides || []).length)}</div>
      <p class="es-card-desc" style="margin:0;">${esc(tpl.desc || '')}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="es-btn es-btn-ppt" id="ppTplPreviewOpen" style="flex:1;">Open &amp; Edit</button>
        <button type="button" class="es-btn" id="ppTplPreviewDownload" style="flex:1;">Download</button>
      </div>
    </div>`);
    const slot = document.getElementById('ppTplPreviewSlot');
    if (slot && tpl.slides && tpl.slides[0]) {
      const big = renderSlidePreviewNode(tpl.slides[0], tpl.slides.length, null);
      big.style.width = '100%';
      big.style.aspectRatio = '16 / 9';
      slot.appendChild(big);
    }
    document.getElementById('ppTplPreviewOpen').onclick = () => { closeModal(); global.ppApp.openTemplate(tpl.id); };
    document.getElementById('ppTplPreviewDownload').onclick = () => downloadTemplate(tpl);
  }

  function applyThemeToSlide(th, slide) {
    if (!th || !slide) return;
    slide.bg = th.bg;
    delete slide.bgImage;
    (slide.elements || []).forEach((el, idx) => {
      if (el.type === 'text') el.color = idx === 0 ? th.titleColor : th.textColor;
      if (el.type === 'shape') { el.bg = th.accentBg; el.color = th.accentText; }
    });
  }

  function renderThemeSwatches() {
    const host = document.getElementById('ppThemeSwatches');
    if (!host || !global.PptData || !global.PptData.THEMES) return;
    const sel = document.getElementById('ppThemeSelect');
    const currentId = (sel && sel.value) || state.deck.themeId;
    host.innerHTML = '';
    global.PptData.THEMES.forEach((th) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pp-theme-swatch' + (th.id === currentId ? ' active' : '');
      card.title = th.name;
      card.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:10px;cursor:pointer;text-align:left;background:var(--es-bg,#fff);border:2px solid ' + (th.id === currentId ? '#ea580c' : 'var(--es-border,#e2e8f0)') + ';';
      card.innerHTML = `<span style="display:block;width:100%;aspect-ratio:16/9;border-radius:6px;background:${esc(th.bg)};position:relative;overflow:hidden;">
          <span style="position:absolute;left:8%;top:16%;font-weight:800;font-size:14px;color:${esc(th.titleColor || '#0f172a')};">Aa</span>
          <span style="position:absolute;left:8%;bottom:14%;width:42%;height:16%;border-radius:999px;background:${esc(th.accentBg || '#ea580c')};"></span>
        </span>
        <span class="pp-theme-name">${esc(th.name)}</span>`;
      card.onclick = () => {
        applyThemeToSlide(th, getActiveSlide());
        state.deck.themeId = th.id;
        if (sel) sel.value = th.id;
        renderEditor();
        renderThemeSwatches();
        markDirty();
        toast('Theme "' + th.name + '" applied to this slide.');
      };
      host.appendChild(card);
    });
  }

  function setZoom(z) {
    // Zoom 1 = Fit: slide exactly fills the stage width, shown as 100%.
    state.zoom = Math.max(0.5, Math.min(3, Math.round(z * 100) / 100));
    const canvas = document.getElementById('ppCanvas');
    if (canvas) {
      canvas.style.setProperty('--pp-zoom', String(state.zoom));
      if (state.zoom === 1) {
        canvas.style.width = '';
        canvas.style.maxWidth = '';
        canvas.style.flexShrink = '';
        const stage = canvas.parentElement;
        if (stage) { stage.scrollLeft = 0; stage.scrollTop = 0; }
      } else {
        canvas.style.width = (state.zoom * 100) + '%';
        canvas.style.maxWidth = 'none';
        canvas.style.flexShrink = '0';
      }
    }
    const lbl = document.getElementById('ppZoomLbl');
    if (lbl) lbl.textContent = Math.round(state.zoom * 100) + '%';
    const fitBtn = document.getElementById('ppZoomFit');
    if (fitBtn) fitBtn.classList.toggle('active', state.zoom === 1);
  }

  function getActiveSlide() {
    if (!state.deck.slides.length) {
      state.deck.slides.push({ id: 'sl_' + Date.now(), bg: '#ffffff', notes: '', elements: [] });
    }
    if (state.activeSlideIdx >= state.deck.slides.length) state.activeSlideIdx = state.deck.slides.length - 1;
    if (state.activeSlideIdx < 0) state.activeSlideIdx = 0;
    return state.deck.slides[state.activeSlideIdx];
  }

  function getSelectedEl() {
    const slide = getActiveSlide();
    return slide.elements.find((e) => e.id === state.selectedElId) || null;
  }

  function mutateSlideTable(el, action) {
    if (!el || el.type !== 'table') return;
    if (!Array.isArray(el.rows) || !el.rows.length) el.rows = [['Col 1', 'Col 2'], ['A', 'B']];
    const rc = state.selectedTableCell && state.selectedTableCell.elId === el.id
      ? state.selectedTableCell
      : { rIdx: el.rows.length - 1, cIdx: (el.rows[0]?.length || 1) - 1 };
    const rIdx = Math.max(0, Math.min(el.rows.length - 1, Number(rc.rIdx) || 0));
    const colLen = el.rows[0]?.length || 1;
    const cIdx = Math.max(0, Math.min(colLen - 1, Number(rc.cIdx) || 0));

    if (action === 'addRow') {
      const blank = new Array(colLen).fill('Value');
      el.rows.splice(rIdx + 1, 0, blank);
    } else if (action === 'delRow') {
      if (el.rows.length <= 1) {
        getActiveSlide().elements = getActiveSlide().elements.filter((x) => x.id !== el.id);
        state.selectedElId = null;
      } else {
        el.rows.splice(rIdx, 1);
      }
    } else if (action === 'addCol') {
      el.rows.forEach((row, i) => {
        row.splice(cIdx + 1, 0, i === 0 ? 'Column' : 'Value');
      });
    } else if (action === 'delCol') {
      if (colLen <= 1) {
        getActiveSlide().elements = getActiveSlide().elements.filter((x) => x.id !== el.id);
        state.selectedElId = null;
      } else {
        el.rows.forEach((row) => row.splice(cIdx, 1));
      }
    }
    renderEditor();
    markDirty();
  }

  function setSaveStatus(text, isDirty) {
    const badge = document.getElementById('ppSaveStatus');
    if (!badge) return;
    badge.textContent = text;
    badge.classList.toggle('unsaved', !!isDirty);
  }

  function markDirty(skipHistory) {
    const snap = JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx });
    if (!skipHistory && state._lastSnap && state._lastSnap !== snap) {
      state.undoStack.push(state._lastSnap);
      if (state.undoStack.length > 30) state.undoStack.shift();
      state.redoStack = [];
    }
    state._lastSnap = snap;
    setSaveStatus('Unsaved', true);
    clearTimeout(state.autoSaveTimer);
    state.autoSaveTimer = setTimeout(() => saveCurrentDeck(true), 1200);
  }

  function undoDeck() {
    if (!state.undoStack.length) { toast('Nothing to undo.'); return; }
    state.redoStack.push(JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx }));
    const prev = JSON.parse(state.undoStack.pop());
    state.deck.slides = prev.slides;
    state.activeSlideIdx = Math.min(prev.activeSlideIdx || 0, Math.max(0, state.deck.slides.length - 1));
    state.selectedElId = null;
    state._lastSnap = JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx });
    renderEditor();
    markDirty(true);
    toast('Undid last change.');
  }

  function redoDeck() {
    if (!state.redoStack.length) { toast('Nothing to redo.'); return; }
    state.undoStack.push(JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx }));
    const next = JSON.parse(state.redoStack.pop());
    state.deck.slides = next.slides;
    state.activeSlideIdx = Math.min(next.activeSlideIdx || 0, Math.max(0, state.deck.slides.length - 1));
    state.selectedElId = null;
    state._lastSnap = JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx });
    renderEditor();
    markDirty(true);
    toast('Redid change.');
  }

  async function saveCurrentDeck(silent) {
    const deckRef = state.deck;
    if (!deckRef.id) {
      deckRef.id = 'pp_' + Date.now() + '_' + Math.floor(Math.random() * 999);
      if (!deckRef.createdAt) deckRef.createdAt = new Date().toISOString();
    }
    setSaveStatus('Saving...', true);
    const nameInput = document.getElementById('ppDeckNameInput');
    if (nameInput) deckRef.name = nameInput.value.trim() || 'Untitled Presentation';
    try {
      const saved = await global.PptStorage.saveDeck(deckRef);
      if (state.deck !== deckRef) return; // deleted/switched while saving; do not resurrect via meta/render
      state.deck.id = saved.id;
      state.deck.createdAt = saved.createdAt;
      await global.PptStorage.saveMeta('lastActiveDeckId', saved.id);
      setSaveStatus('Saved', false);
      renderRecentDecks();
      if (!silent) toast('Presentation saved on this device.');
    } catch (e) {
      setSaveStatus('Save error', true);
      if (!silent) toast('Save error: ' + e.message, 'error');
    }
  }

  function isDarkBgStr(bg) {
    if (!bg) return false;
    const hexes = String(bg).match(/#[0-9a-f]{6}/gi);
    if (!hexes || !hexes.length) return false;
    let sum = 0;
    hexes.forEach((hx) => {
      const r = parseInt(hx.slice(1, 3), 16);
      const g = parseInt(hx.slice(3, 5), 16);
      const b = parseInt(hx.slice(5, 7), 16);
      sum += (0.299 * r + 0.587 * g + 0.114 * b);
    });
    return (sum / hexes.length) < 138;
  }

  function adjustSlideContrast(s, newBg) {
    if (!s) return;
    const dark = isDarkBgStr(newBg);
    (s.elements || []).forEach((el, idx) => {
      if (el.type === 'text' && (!el.bg || el.bg === 'transparent')) {
        el.color = dark ? (idx === 0 ? '#ffffff' : '#e2e8f0') : (idx === 0 ? '#0f172a' : '#334155');
        delete el.richHtml;
      }
    });
  }

  function openSlideBgGallery() {
    const presets = [
      { name: 'Pure White', bg: '#ffffff' },
      { name: 'Midnight Navy', bg: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)' },
      { name: 'Emerald Executive', bg: 'linear-gradient(135deg, #064e3b 0%, #0f766e 100%)' },
      { name: 'Sunset Coral', bg: 'linear-gradient(135deg, #be123c 0%, #f97316 100%)' },
      { name: 'Royal Purple', bg: 'linear-gradient(135deg, #4c1d95 0%, #db2777 100%)' },
      { name: 'Ocean Blue', bg: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 100%)' },
      { name: 'Deep Charcoal', bg: 'linear-gradient(135deg, #111827 0%, #374151 100%)' },
      { name: 'Indigo Glow', bg: 'linear-gradient(135deg, #1e1b4b 0%, #4f46e5 100%)' },
      { name: 'Soft Sky Light', bg: 'linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%)' },
      { name: 'Warm Sunrise', bg: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)' },
      { name: 'Mint Fresh', bg: 'linear-gradient(135deg, #ecfdf5 0%, #a7f3d0 100%)' },
      { name: 'Blush Rose', bg: 'linear-gradient(135deg, #fff1f2 0%, #fecdd3 100%)' },
      { name: 'Lavender Mist', bg: 'linear-gradient(135deg, #f5f3ff 0%, #ddd6fe 100%)' },
      { name: 'Amber Gold', bg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' },
      { name: 'Teal Slate', bg: 'linear-gradient(135deg, #042f2e 0%, #115e59 100%)' },
      { name: 'Pitch Black', bg: '#09090b' }
    ];
    const cur = getActiveSlide();
    const curHex = /^#[0-9a-f]{6}$/i.test(cur.bg || '') ? cur.bg : '#1e3a8a';
    showModal('Slide Background & Color Studio', `<div style="display:grid;gap:12px;">
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--es-text);">
        <input type="checkbox" id="ppBgAutoContrast" checked> Auto-adjust text color (white text on dark slides, dark text on light slides)
      </label>
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;">
        ${presets.map((p, i) => `<button type="button" class="es-btn" data-pbgidx="${i}" style="padding:0;overflow:hidden;border-radius:8px;display:flex;flex-direction:column;border:1.5px solid var(--es-border);">
          <div style="width:100%;height:38px;background:${esc(p.bg)};"></div>
          <span style="font-size:10.5px;font-weight:700;padding:4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;text-align:center;">${esc(p.name)}</span>
        </button>`).join('')}
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--es-border);padding-top:10px;">
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;">Custom Solid: <input type="color" id="ppBgCustomSolid" value="${esc(curHex)}"></label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;">Grad Start: <input type="color" id="ppBgGrad1" value="#0f2b46"></label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;">Grad End: <input type="color" id="ppBgGrad2" value="#ea580c"></label>
        <button type="button" class="es-btn es-btn-sm" id="ppBgApplyGrad">Preview Gradient</button>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
        <button type="button" class="es-btn" id="ppBgApplyOne">Apply to This Slide</button>
        <button type="button" class="es-btn es-btn-ppt" id="ppBgApplyAll">Apply to All Slides</button>
      </div>
    </div>`);

    let chosenBg = cur.bg || '#ffffff';
    const applyChoice = (toAll) => {
      const autoC = document.getElementById('ppBgAutoContrast')?.checked;
      const targets = toAll ? state.deck.slides : [getActiveSlide()];
      targets.forEach((sl) => {
        sl.bg = chosenBg;
        delete sl.bgImage;
        if (autoC) adjustSlideContrast(sl, chosenBg);
      });
      renderEditor();
      markDirty();
      closeModal();
      toast(toAll ? `Applied background to all ${slideCountLabel(targets.length)}.` : 'Updated slide background.');
    };

    document.querySelectorAll('[data-pbgidx]').forEach((b) => {
      b.onclick = () => {
        chosenBg = presets[Number(b.dataset.pbgidx)].bg;
        applyChoice(false);
      };
    });
    document.getElementById('ppBgCustomSolid').oninput = (e) => {
      chosenBg = e.target.value;
      const sl = getActiveSlide();
      sl.bg = chosenBg;
      delete sl.bgImage;
      if (document.getElementById('ppBgAutoContrast')?.checked) adjustSlideContrast(sl, chosenBg);
      renderEditor();
      markDirty();
    };
    document.getElementById('ppBgApplyGrad').onclick = () => {
      const c1 = document.getElementById('ppBgGrad1').value;
      const c2 = document.getElementById('ppBgGrad2').value;
      chosenBg = `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
      const sl = getActiveSlide();
      sl.bg = chosenBg;
      delete sl.bgImage;
      if (document.getElementById('ppBgAutoContrast')?.checked) adjustSlideContrast(sl, chosenBg);
      renderEditor();
      markDirty();
    };
    document.getElementById('ppBgApplyOne').onclick = () => applyChoice(false);
    document.getElementById('ppBgApplyAll').onclick = () => applyChoice(true);
  }

  function renderFilmstrip() {
    const wrap = document.getElementById('ppFilmstrip');
    if (!wrap) return;
    wrap.innerHTML = '';
    state.deck.slides.forEach((s, idx) => {
      const card = document.createElement('div');
      const isActive = idx === state.activeSlideIdx;
      card.className = 'pp-thumb-card' + (isActive ? ' active' : '');
      card.dataset.sidx = String(idx);
      card.title = 'Slide ' + (idx + 1);
      if (isActive) card.style.outline = '2px solid #ea580c';
      card.style.outlineOffset = '2px';
      card.style.cursor = 'pointer';

      const preview = document.createElement('div');
      preview.className = 'pp-thumb-preview pp-thumb-mini';
      preview.style.cssText = 'position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:6px;container-type:inline-size;display:block;padding:0;';
      applySlideBgStyles(preview, s);
      // Dark-mode shell CSS forces every div to a dark surface with
      // !important, which flattened slide bg/shapes/text into an empty
      // black box. Inline !important keeps the real slide colours.
      preview.style.setProperty('background', preview.style.background || (s.bg || '#ffffff'), 'important');

      (s.elements || []).forEach((el) => {
        const node = document.createElement('div');
        node.style.cssText = 'position:absolute;overflow:hidden;box-sizing:border-box;pointer-events:none;'
          + 'left:' + (Number(el.x) || 0) + '%;top:' + (Number(el.y) || 0) + '%;'
          + 'width:' + (Number(el.w) || 10) + '%;height:' + (Number(el.h) || 10) + '%;';
        if (el.rotate) node.style.transform = 'rotate(' + Number(el.rotate) + 'deg)';
        if (el.type === 'image' && el.src) {
          node.style.background = 'url("' + el.src + '") center/cover no-repeat';
        } else if (el.type === 'chart') {
          node.style.background = '#ffffff';
          node.style.border = '1px solid #cbd5e1';
          node.style.borderRadius = '3px';
          node.textContent = el.title || 'Chart';
          node.style.fontSize = 'max(6px, 2.2cqw)';
          node.style.color = '#0f2b46';
          node.style.fontWeight = '700';
          node.style.textAlign = 'center';
        } else if (el.type === 'table') {
          node.style.background = '#ffffff';
          node.style.border = '1px solid #cbd5e1';
          node.style.fontSize = 'max(6px, 2cqw)';
          node.style.color = '#334155';
          node.textContent = (el.rows || []).map((r) => (r || []).join('  ')).join('\n');
          node.style.whiteSpace = 'pre-line';
        } else {
          if (el.bgImage) node.style.background = 'url("' + el.bgImage + '") center/cover no-repeat';
          else if (el.bg && el.bg !== 'transparent') node.style.background = el.bg;
          if (el.shape === 'ellipse') node.style.borderRadius = '50%';
          else if (el.shape === 'pill') node.style.borderRadius = '999px';
          else if (el.type === 'shape') node.style.borderRadius = '4px';
          if (el.radius !== undefined) node.style.borderRadius = el.radius;
          node.style.color = el.color || '#0f172a';
          node.style.fontWeight = el.bold ? '700' : '400';
          node.style.fontStyle = el.italic ? 'italic' : 'normal';
          node.style.textAlign = el.align || (el.type === 'shape' ? 'center' : 'left');
          node.style.fontSize = 'max(6px, calc(' + (Number(el.fontSize) || 16) + ' * 0.104cqw))';
          node.style.lineHeight = '1.2';
          node.style.whiteSpace = 'pre-line';
          node.style.display = 'flex';
          node.style.flexDirection = 'column';
          node.style.justifyContent = el.valign === 'bottom' ? 'flex-end' : (el.valign === 'top' ? 'flex-start' : 'center');
          node.textContent = el.text || '';
        }
        if (node.style.background) node.style.setProperty('background', node.style.background, 'important');
        if (node.style.color) node.style.setProperty('color', node.style.color, 'important');
        preview.appendChild(node);
      });
      if (!(s.elements || []).some((el) => (el.text || '').trim() || el.src || el.type === 'chart' || el.type === 'table')) {
        const empty = document.createElement('div');
        empty.textContent = 'Slide ' + (idx + 1);
        empty.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;pointer-events:none;';
        empty.style.setProperty('color', '#64748b', 'important');
        preview.appendChild(empty);
      }

      const badge = document.createElement('span');
      badge.className = 'pp-thumb-badge';
      badge.textContent = String(idx + 1);
      badge.style.cssText = 'position:absolute;top:4px;left:4px;z-index:2;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:rgba(15,23,42,0.78);color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;pointer-events:none;';
      badge.style.setProperty('background', 'rgba(15,23,42,0.82)', 'important');
      badge.style.setProperty('color', '#ffffff', 'important');
      preview.appendChild(badge);

      card.appendChild(preview);
      card.onclick = () => {
        state.activeSlideIdx = idx;
        state.selectedElId = null;
        renderEditor();
      };
      wrap.appendChild(card);
    });
  }

  function renderSlideChartMarkup(el) {
    const labels = Array.isArray(el.labels) && el.labels.length ? el.labels : ['Q1', 'Q2', 'Q3', 'Q4'];
    const values = (Array.isArray(el.values) && el.values.length ? el.values : [24, 38, 31, 49]).map((v) => Number(v) || 0);
    const maxVal = Math.max(1, ...values);
    const cols = ['#0f2b46', '#1d4ed8', '#059669', '#ea580c', '#7c3aed', '#0891b2'];
    const cType = String(el.chartType || 'column').toLowerCase();
    const hdr = `<div style="font-size:12px;font-weight:700;color:#0f2b46;margin-bottom:4px;text-align:center;">${esc(el.title || 'Performance Chart')}</div>`;

    if (cType === 'bar') {
      return `${hdr}<div style="flex:1;display:flex;flex-direction:column;justify-content:space-around;width:100%;height:78%;padding:4px 8px;border-left:1.5px solid #94a3b8;">
        ${labels.map((lb, idx) => {
          const v = values[idx] || 0;
          const pct = Math.max(8, Math.round((v / maxVal) * 100));
          return `<div style="display:flex;align-items:center;gap:6px;">
            <span style="width:46px;font-size:10px;color:#475569;font-weight:600;text-align:right;overflow:hidden;text-overflow:ellipsis;">${esc(lb)}</span>
            <div style="flex:1;background:#f1f5f9;border-radius:4px;height:14px;overflow:hidden;">
              <div style="width:${pct}%;height:100%;background:${cols[idx % cols.length]};border-radius:4px;"></div>
            </div>
            <span style="font-size:10px;font-weight:700;color:#334155;min-width:26px;">${esc(v)}</span>
          </div>`;
        }).join('')}
      </div>`;
    }
    if (cType === 'line') {
      const n = Math.max(2, values.length);
      const pts = values.map((v, i) => {
        const x = 18 + (i / (n - 1)) * 224;
        const y = 92 - (v / maxVal) * 74;
        return { x: Math.round(x), y: Math.round(y), v, lb: labels[i] || '' };
      });
      const poly = pts.map((p) => `${p.x},${p.y}`).join(' ');
      return `${hdr}<div style="flex:1;width:100%;height:78%;display:flex;flex-direction:column;justify-content:space-between;">
        <svg viewBox="0 0 260 112" style="width:100%;height:82%;overflow:visible;">
          <line x1="14" y1="94" x2="246" y2="94" stroke="#94a3b8" stroke-width="1.5"/>
          <polyline fill="none" stroke="#1d4ed8" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/>
          ${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#ea580c" stroke="#fff" stroke-width="1.5"/><text x="${p.x}" y="${Math.max(11, p.y - 7)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f2b46">${esc(p.v)}</text>`).join('')}
        </svg>
        <div style="display:flex;justify-content:space-between;padding:0 10px;font-size:10px;color:#475569;font-weight:600;">
          ${labels.map((lb) => `<span>${esc(lb)}</span>`).join('')}
        </div>
      </div>`;
    }
    if (cType === 'pie' || cType === 'doughnut') {
      const total = Math.max(1, values.reduce((a, b) => a + Math.max(0, b), 0));
      let acc = 0;
      const stops = values.map((v, idx) => {
        const start = (acc / total) * 360;
        acc += Math.max(0, v);
        const end = (acc / total) * 360;
        return `${cols[idx % cols.length]} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
      }).join(', ');
      return `${hdr}<div style="flex:1;width:100%;height:78%;display:flex;align-items:center;justify-content:center;gap:14px;padding:4px;">
        <div style="width:108px;height:108px;border-radius:50%;background:conic-gradient(${stops});position:relative;flex-shrink:0;box-shadow:0 2px 8px rgba(15,23,42,0.12);">
          ${cType === 'doughnut' ? '<div style="position:absolute;inset:28%;border-radius:50%;background:#ffffff;"></div>' : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:10.5px;">
          ${labels.map((lb, idx) => `<div style="display:flex;align-items:center;gap:5px;"><span style="width:9px;height:9px;border-radius:2px;background:${cols[idx % cols.length]};display:inline-block;"></span><strong style="color:#0f172a;">${esc(lb)}:</strong> <span>${esc(values[idx] || 0)}</span></div>`).join('')}
        </div>
      </div>`;
    }
    return `${hdr}<div style="flex:1;display:flex;align-items:flex-end;gap:8px;width:100%;height:78%;padding:4px 6px;border-bottom:1.5px solid #94a3b8;">
      ${labels.map((lb, idx) => {
        const v = values[idx] || 0;
        const pct = Math.max(8, Math.round((v / maxVal) * 100));
        return `<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:2px;">
          <span style="font-size:10px;font-weight:700;color:#334155;">${esc(v)}</span>
          <div style="width:72%;height:${pct}%;background:${cols[idx % cols.length]};border-radius:4px 4px 0 0;"></div>
          <span style="font-size:10px;color:#475569;font-weight:600;">${esc(lb)}</span>
        </div>`;
      }).join('')}
    </div>`;
  }

  function applySlideBgStyles(targetEl, slide) {
    if (!targetEl || !slide) return;
    if (slide.bgImage) {
      const base = slide.bg || '#ffffff';
      targetEl.style.background = base.includes('gradient')
        ? `url("${slide.bgImage}") center/cover no-repeat, ${base}`
        : `${base} url("${slide.bgImage}") center/cover no-repeat`;
    } else {
      targetEl.style.background = slide.bg || '#ffffff';
    }
  }

  function buildElementNode(el, interactive, animOrderMap) {
    const div = document.createElement('div');
    const isLineDivider = (el.type === 'shape' || el.type === 'text') && (el.pad === 0 || Number(el.h) < 1.8 || Number(el.w) < 1.5);
    div.className = 'pp-el' + (isLineDivider ? ' pp-el-line-divider' : '') + (interactive && el.id === state.selectedElId ? ' selected' : '');
    div.style.left = el.x + '%';
    div.style.top = el.y + '%';
    div.style.width = el.w + '%';
    div.style.height = el.h + '%';
    if (el.rotate) div.style.transform = `rotate(${Number(el.rotate)}deg)`;
    if (el.pad !== undefined) div.style.padding = el.pad;
    if (el.valign === 'middle') div.style.justifyContent = 'center';
    else if (el.valign === 'bottom') div.style.justifyContent = 'flex-end';
    else if (el.valign === 'top') div.style.justifyContent = 'flex-start';

    if (el.type === 'shape') {
      const shDef = global.SolShapesGallery && global.SolShapesGallery.SHAPES.find((s) => s.id === el.shape);
      const shapeBg = document.createElement('div');
      shapeBg.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;';
      if (el.bgImage) {
        shapeBg.style.background = `url("${el.bgImage}") center/cover no-repeat`;
      } else {
        shapeBg.style.background = el.bg || (shDef ? shDef.bg : '#ea580c');
      }
      if (el.radius !== undefined) {
        shapeBg.style.borderRadius = el.radius;
      } else {
        shapeBg.style.borderRadius = el.shape === 'ellipse' ? '50%' : (el.shape === 'pill' ? '999px' : (el.shape === 'rect' ? '0px' : (shDef && shDef.radius ? shDef.radius : '10px')));
      }
      if (shDef && shDef.clip) shapeBg.style.clipPath = shDef.clip;
      else if (el.shape === 'rightArrow') shapeBg.style.clipPath = 'polygon(0% 22%, 68% 22%, 68% 0%, 100% 50%, 68% 100%, 68% 78%, 0% 78%)';
      else if (el.shape === 'triangle') shapeBg.style.clipPath = 'polygon(50% 4%, 4% 96%, 96% 96%)';
      else if (el.shape === 'diamond') shapeBg.style.clipPath = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
      else if (el.shape === 'star5') shapeBg.style.clipPath = 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)';
      if (el.borderColor) {
        shapeBg.style.border = `${Number(el.borderWidth || 1.5)}px solid ${el.borderColor}`;
      } else if (shDef && shDef.border && !el.border) {
        shapeBg.style.border = shDef.border;
      }
      div.appendChild(shapeBg);
      div.style.background = 'transparent';
      if (!el.valign) div.style.justifyContent = 'center';
    } else if (el.type === 'text') {
      div.style.background = el.bgImage ? `url("${el.bgImage}") center/cover no-repeat` : (el.bg || 'transparent');
      if (el.radius !== undefined) div.style.borderRadius = el.radius;
      if (el.borderColor) div.style.border = `${Number(el.borderWidth || 1.5)}px solid ${el.borderColor}`;
    }

    if (el.border && !el.borderColor) div.style.border = '2px solid #0f2b46';
    if (el.type === 'text' || el.type === 'shape') {
      const content = document.createElement('div');
      content.className = 'pp-el-content';
      content.style.position = 'relative';
      content.style.zIndex = '1';
      const isMob = global.innerWidth <= 768;
      content.contentEditable = (interactive && !isMob) ? 'true' : 'false';
      if (isMob) content.style.cursor = 'pointer';
      if (el.fontFamily) content.style.fontFamily = el.fontFamily;
      content.style.fontSize = `calc(${Number(el.fontSize || 16)} * 0.104cqw)`;
      content.style.fontWeight = el.bold ? '700' : '400';
      content.style.fontStyle = el.italic ? 'italic' : 'normal';
      const ppDecos = [];
      if (el.underline) ppDecos.push('underline');
      if (el.strike) ppDecos.push('line-through');
      content.style.textDecoration = ppDecos.length ? ppDecos.join(' ') : 'none';
      if (el.shadow) content.style.textShadow = '0 2px 6px rgba(15, 23, 42, 0.45)';
      content.style.color = el.color || '#0f172a';
      content.style.textAlign = el.align || (el.type === 'shape' ? 'center' : 'left');
      if (el.richHtml) {
        content.classList.add('pp-rich-content');
        content.innerHTML = el.richHtml;
      } else {
        content.textContent = el.text || '';
      }
      if (interactive) {
        content.onfocus = () => {
          state.selectedElId = el.id;
          syncRibbonWithSelection();
        };
        content.oninput = () => {
          el.text = content.innerText;
          if (el.richHtml) el.richHtml = content.innerHTML;
          renderFilmstrip();
          markDirty();
        };
        content.ondblclick = (ev) => {
          if (global.innerWidth <= 768) {
            ev.preventDefault();
            openMobileBoxTextEditor(el);
          }
        };
      }
      div.appendChild(content);
    } else if (el.type === 'table') {
      div.classList.add('pp-el-table');
      const tbl = document.createElement('table');
      tbl.className = 'pp-slide-tbl';
      (el.rows || [['Col 1', 'Col 2'], ['A', 'B']]).forEach((row, rIdx) => {
        const tr = document.createElement('tr');
        row.forEach((cellText, cIdx) => {
          const cell = document.createElement(rIdx === 0 ? 'th' : 'td');
          cell.contentEditable = interactive ? 'true' : 'false';
          cell.textContent = cellText;
          const cellMeta = el.cellStyles && el.cellStyles[rIdx + ':' + cIdx];
          if (cellMeta) {
            if (cellMeta.bg) cell.style.background = cellMeta.bg;
            if (cellMeta.color) cell.style.color = cellMeta.color;
            if (cellMeta.bold) cell.style.fontWeight = '700';
            if (cellMeta.align) cell.style.textAlign = cellMeta.align;
          }
            if (interactive) {
              cell.onfocus = () => {
                state.selectedElId = el.id;
                state.selectedTableCell = { elId: el.id, rIdx, cIdx };
                document.querySelectorAll('#ppCanvas .pp-el').forEach((n) => n.classList.toggle('selected', n === div));
                syncRibbonWithSelection();
              };
              cell.oninput = () => {
                el.rows[rIdx][cIdx] = cell.innerText;
                markDirty();
              };
            }
          tr.appendChild(cell);
        });
        tbl.appendChild(tr);
      });
      div.appendChild(tbl);
    } else if (el.type === 'image') {
      const img = document.createElement('img');
      img.className = 'pp-slide-img';
      img.src = el.src;
      img.alt = 'Slide image';
      div.appendChild(img);
    } else if (el.type === 'chart') {
      div.style.background = '#ffffff';
      div.style.border = '1px solid #cbd5e1';
      div.style.borderRadius = '8px';
      div.style.padding = '8px 10px';
      div.innerHTML = renderSlideChartMarkup(el);
    }

    if (interactive) {
      if (el.anim && animOrderMap && animOrderMap.has(el.id)) {
        const badge = document.createElement('div');
        badge.className = 'pp-anim-badge';
        badge.title = 'Animation order: ' + el.anim;
        badge.textContent = String(animOrderMap.get(el.id));
        div.appendChild(badge);
      }

      const actions = document.createElement('div');
      actions.className = 'pp-el-actions';
      const dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.className = 'pp-el-mini-btn dup';
      dupBtn.title = 'Duplicate box';
      dupBtn.textContent = '⧉';
      dupBtn.onpointerdown = (ev) => ev.stopPropagation();
      dupBtn.onclick = (ev) => {
        ev.stopPropagation();
        const copy = clone(el);
        copy.id = 'el_' + Date.now();
        copy.x = Math.min(82, Number(copy.x || 10) + 4);
        copy.y = Math.min(82, Number(copy.y || 10) + 4);
        getActiveSlide().elements.push(copy);
        state.selectedElId = copy.id;
        renderEditor();
        markDirty();
      };
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'pp-el-mini-btn del';
      delBtn.title = 'Delete this box';
      delBtn.textContent = '✕';
      delBtn.onpointerdown = (ev) => ev.stopPropagation();
      delBtn.onclick = (ev) => {
        ev.stopPropagation();
        const s = getActiveSlide();
        s.elements = s.elements.filter((item) => item.id !== el.id);
        state.selectedElId = null;
        renderEditor();
        markDirty();
        toast('Box removed.');
      };
      actions.appendChild(dupBtn);
      actions.appendChild(delBtn);
      div.appendChild(actions);

      const rotateKnob = document.createElement('div');
      rotateKnob.className = 'pp-el-rotate-knob';
      rotateKnob.title = 'Drag to rotate element';
      div.appendChild(rotateKnob);

      const dirs = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      const handles = dirs.map((dir) => {
        const h = document.createElement('div');
        h.className = `pp-resize-h ${dir}` + (dir === 'se' ? ' pp-el-resize' : '');
        h.dataset.dir = dir;
        div.appendChild(h);
        return h;
      });
      attachDragAndResize(div, handles, rotateKnob, el);
    }

    return div;
  }

  function showSnapLines(canvas, snapX, snapY) {
    canvas.querySelectorAll('.pp-snap-line-v,.pp-snap-line-h').forEach((n) => n.remove());
    if (snapX !== null) {
      const v = document.createElement('div');
      v.className = 'pp-snap-line-v';
      v.style.left = snapX + '%';
      canvas.appendChild(v);
    }
    if (snapY !== null) {
      const h = document.createElement('div');
      h.className = 'pp-snap-line-h';
      h.style.top = snapY + '%';
      canvas.appendChild(h);
    }
  }

  function attachDragAndResize(elDiv, handles, rotateKnob, el) {
    elDiv.addEventListener('pointerdown', (e) => {
      if (e.target.closest && (e.target.closest('.pp-resize-h') || e.target.closest('.pp-el-rotate-knob') || e.target.closest('.pp-el-actions'))) return;
      const wasSelected = (state.selectedElId === el.id);
      state.selectedElId = el.id;
      document.querySelectorAll('#ppCanvas .pp-el').forEach((n) => n.classList.toggle('selected', n === elDiv));
      syncRibbonWithSelection();

      const canvas = document.getElementById('ppCanvas');
      const rect = canvas.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = el.x;
      const origY = el.y;
      let moved = false;

      function onMove(ev) {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        if (!moved) {
          moved = true;
          if (document.activeElement && elDiv.contains(document.activeElement)) document.activeElement.blur();
          if (window.getSelection) window.getSelection().removeAllRanges();
        }
        let nx = Math.max(0, Math.min(98 - el.w, origX + (dx / rect.width) * 100));
        let ny = Math.max(0, Math.min(98 - el.h, origY + (dy / rect.height) * 100));
        let snapX = null, snapY = null;
        if (Math.abs((nx + el.w / 2) - 50) < 1.5) { nx = 50 - el.w / 2; snapX = 50; }
        else if (Math.abs(nx - 6) < 1.2) { nx = 6; snapX = 6; }
        if (Math.abs((ny + el.h / 2) - 50) < 1.5) { ny = 50 - el.h / 2; snapY = 50; }
        else if (Math.abs(ny - 6) < 1.2) { ny = 6; snapY = 6; }
        el.x = Math.round(nx * 10) / 10;
        el.y = Math.round(ny * 10) / 10;
        elDiv.style.left = el.x + '%';
        elDiv.style.top = el.y + '%';
        showSnapLines(canvas, snapX, snapY);
      }
      function onUp() {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        showSnapLines(canvas, null, null);
        if (moved) {
          markDirty();
        } else if (wasSelected && global.innerWidth <= 768 && (el.type === 'text' || el.type === 'shape')) {
          openMobileBoxTextEditor(el);
        }
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    handles.forEach((hEl) => {
      hEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const dir = hEl.dataset.dir;
        const canvas = document.getElementById('ppCanvas');
        const rect = canvas.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = el.x, origY = el.y, origW = el.w, origH = el.h;
        function onMove(ev) {
          const dx = ((ev.clientX - startX) / rect.width) * 100;
          const dy = ((ev.clientY - startY) / rect.height) * 100;
          let nx = origX, ny = origY, nw = origW, nh = origH;
          if (dir.includes('e')) nw = Math.max(8, Math.min(98 - origX, origW + dx));
          if (dir.includes('s')) nh = Math.max(6, Math.min(98 - origY, origH + dy));
          if (dir.includes('w')) {
            const clampedDx = Math.min(origW - 8, Math.max(-origX, dx));
            nx = origX + clampedDx;
            nw = origW - clampedDx;
          }
          if (dir.includes('n')) {
            const clampedDy = Math.min(origH - 6, Math.max(-origY, dy));
            ny = origY + clampedDy;
            nh = origH - clampedDy;
          }
          el.x = Math.round(nx * 10) / 10;
          el.y = Math.round(ny * 10) / 10;
          el.w = Math.round(nw * 10) / 10;
          el.h = Math.round(nh * 10) / 10;
          elDiv.style.left = el.x + '%';
          elDiv.style.top = el.y + '%';
          elDiv.style.width = el.w + '%';
          elDiv.style.height = el.h + '%';
        }
        function onUp() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          markDirty();
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    rotateKnob.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const boxRect = elDiv.getBoundingClientRect();
      const cx = boxRect.left + boxRect.width / 2;
      const cy = boxRect.top + boxRect.height / 2;
      function onMove(ev) {
        let deg = Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);
        if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
        el.rotate = deg;
        elDiv.style.transform = `rotate(${deg}deg)`;
        const rotSel = document.getElementById('ppElRotate');
        if (rotSel) rotSel.value = String(deg);
      }
      function onUp() {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        markDirty();
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  function syncRibbonWithSelection() {
    const el = getSelectedEl();
    const slide = getActiveSlide();
    document.getElementById('ppSlideBgColor').value = /^#[0-9a-f]{6}$/i.test(slide.bg || '') ? slide.bg : '#ffffff';
    if (document.getElementById('ppTransitionSelect')) {
      document.getElementById('ppTransitionSelect').value = slide.transition || state.deck.transition || 'fade';
    }
    if (document.getElementById('ppTransDuration')) {
      document.getElementById('ppTransDuration').value = String(slide.transDuration || state.deck.transDuration || '0.45');
    }
    if (!el) return;
    if (el.fontFamily && document.getElementById('ppFontFamily')) document.getElementById('ppFontFamily').value = el.fontFamily;
    if (el.fontSize) document.getElementById('ppFontSize').value = String(el.fontSize);
    if (document.getElementById('ppElRotate')) document.getElementById('ppElRotate').value = String(el.rotate || 0);
    if (document.getElementById('ppElAnimSelect')) document.getElementById('ppElAnimSelect').value = el.anim || '';
    if (el.color && /^#[0-9a-f]{6}$/i.test(el.color)) document.getElementById('ppElTextColor').value = el.color;
    if (el.bg && /^#[0-9a-f]{6}$/i.test(el.bg)) document.getElementById('ppElBgColor').value = el.bg;
    document.getElementById('btnElBold')?.classList.toggle('active', !!el.bold);
    document.getElementById('btnElItalic')?.classList.toggle('active', !!el.italic);
    document.getElementById('btnElUnderline')?.classList.toggle('active', !!el.underline);
    document.getElementById('btnElStrike')?.classList.toggle('active', !!el.strike);
    document.getElementById('btnElShadow')?.classList.toggle('active', !!el.shadow);
    document.getElementById('btnElBorder')?.classList.toggle('active', !!el.border);
    document.getElementById('btnElAlignL')?.classList.toggle('active', el.align === 'left');
    document.getElementById('btnElAlignC')?.classList.toggle('active', el.align === 'center');
    document.getElementById('btnElAlignR')?.classList.toggle('active', el.align === 'right');
    renderQuickActionBar(el);
  }

  let openChartModalFn = null;

  function openMobileBoxTextEditor(el) {
    if (!el || (el.type !== 'text' && el.type !== 'shape')) return;
    const swatchColors = ['#0f172a', '#ffffff', '#ea580c', '#1d4ed8', '#059669', '#dc2626', '#7c3aed', '#475569'];
    showModal('Edit Text', `<div style="display:grid;gap:10px;">
      <textarea id="ppMobBoxTxt" class="es-input" rows="5" style="font-size:16px;line-height:1.45;padding:10px;" placeholder="Type text for this slide box...">${esc(el.text || '')}</textarea>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="es-btn es-btn-sm ${el.bold ? 'es-btn-ppt' : ''}" id="ppMobB"><strong>B</strong></button>
        <button type="button" class="es-btn es-btn-sm ${el.italic ? 'es-btn-ppt' : ''}" id="ppMobI"><em>I</em></button>
        <button type="button" class="es-btn es-btn-sm" id="ppMobBullets">\u2022 Bullets</button>
        <button type="button" class="es-btn es-btn-sm" id="ppMobSizeDown">A-</button>
        <button type="button" class="es-btn es-btn-sm" id="ppMobSizeUp">A+</button>
        <span id="ppMobSizeLbl" style="font-size:12px;font-weight:700;color:var(--es-muted);">${Number(el.fontSize || 16)}pt</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <span style="font-size:12px;font-weight:700;">Text color</span>
        ${swatchColors.map((c) => `<button type="button" data-ppmobcolor="${c}" title="${c}" aria-label="Text color ${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:2px solid ${String(el.color || '').toLowerCase() === c ? '#ea580c' : '#cbd5e1'};cursor:pointer;padding:0;"></button>`).join('')}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <span style="font-size:12px;font-weight:700;">Align</span>
        <button type="button" class="es-btn es-btn-sm ${(el.align || 'left') === 'left' ? 'es-btn-ppt' : ''}" data-ppmobalign="left">Left</button>
        <button type="button" class="es-btn es-btn-sm ${el.align === 'center' ? 'es-btn-ppt' : ''}" data-ppmobalign="center">Center</button>
        <button type="button" class="es-btn es-btn-sm ${el.align === 'right' ? 'es-btn-ppt' : ''}" data-ppmobalign="right">Right</button>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" class="es-btn" id="ppMobCancelTxt">Cancel</button>
        <button type="button" class="es-btn es-btn-ppt" id="ppMobSaveTxt">Apply Text</button>
      </div>
    </div>`);
    const modalClose = document.getElementById('ppModalClose');
    if (modalClose) modalClose.style.display = 'none';
    const ta = document.getElementById('ppMobBoxTxt');
    setTimeout(() => ta && ta.focus(), 40);
    document.getElementById('ppMobCancelTxt').onclick = closeModal;
    document.getElementById('ppMobB').onclick = (ev) => { el.bold = !el.bold; ev.currentTarget.classList.toggle('es-btn-ppt', !!el.bold); };
    document.getElementById('ppMobI').onclick = (ev) => { el.italic = !el.italic; ev.currentTarget.classList.toggle('es-btn-ppt', !!el.italic); };
    document.getElementById('ppMobSizeDown').onclick = () => {
      el.fontSize = Math.max(8, (Number(el.fontSize || 16) - 2));
      document.getElementById('ppMobSizeLbl').textContent = el.fontSize + 'pt';
    };
    document.getElementById('ppMobSizeUp').onclick = () => {
      el.fontSize = Math.min(96, (Number(el.fontSize || 16) + 2));
      document.getElementById('ppMobSizeLbl').textContent = el.fontSize + 'pt';
    };
    document.getElementById('ppMobBullets').onclick = () => {
      const lines = ta.value.split('\n');
      const allBul = lines.every((l) => !l.trim() || l.trim().startsWith('\u2022'));
      ta.value = lines.map((l) => {
        const t = l.trim();
        if (!t) return l;
        return allBul ? t.replace(/^\u2022\s*/, '') : (t.startsWith('\u2022') ? t : '\u2022 ' + t);
      }).join('\n');
    };
    document.querySelectorAll('[data-ppmobcolor]').forEach((b) => {
      b.onclick = () => {
        el.color = b.dataset.ppmobcolor;
        delete el.richHtml;
        document.querySelectorAll('[data-ppmobcolor]').forEach((x) => { x.style.borderColor = x === b ? '#ea580c' : '#cbd5e1'; });
        renderSlideCanvas();
        markDirty();
      };
    });
    document.querySelectorAll('[data-ppmobalign]').forEach((b) => {
      b.onclick = () => {
        el.align = b.dataset.ppmobalign;
        document.querySelectorAll('[data-ppmobalign]').forEach((x) => x.classList.toggle('es-btn-ppt', x === b));
        renderSlideCanvas();
        markDirty();
      };
    });
    document.getElementById('ppMobSaveTxt').onclick = () => {
      el.text = ta.value;
      delete el.richHtml;
      closeModal();
      renderEditor();
      markDirty();
      toast('Updated box text.');
    };
  }

  function renderQuickActionBar(optEl) {
    const bar = document.getElementById('ppQuickActionBar');
    if (!bar) return;
    const el = optEl !== undefined ? optEl : getSelectedEl();
    if (!el || state.activeView !== 'editor') {
      bar.classList.remove('show');
      bar.innerHTML = '';
      return;
    }
    const label = el.type === 'table' ? 'Table' : (el.type === 'shape' ? 'Shape' : (el.type === 'chart' ? 'Chart' : (el.type === 'image' ? 'Image' : 'Text Box')));
    let html = `<span>${label}</span>`;
    if (el.type === 'table') {
      html += `<button type="button" class="pp-qbar-btn" data-pq="addRow">+Row</button>`;
      html += `<button type="button" class="pp-qbar-btn" data-pq="delRow">-Row</button>`;
      html += `<button type="button" class="pp-qbar-btn" data-pq="addCol">+Col</button>`;
      html += `<button type="button" class="pp-qbar-btn" data-pq="delCol">-Col</button>`;
    } else if (el.type === 'chart') {
      html += `<button type="button" class="pp-qbar-btn" data-pq="editChart">Edit Chart / Type</button>`;
    } else if (el.type === 'shape' || el.type === 'text') {
      const bgHex = (el.bg && /^#[0-9a-f]{6}$/i.test(el.bg)) ? el.bg : '#ea580c';
      const fgHex = (el.color && /^#[0-9a-f]{6}$/i.test(el.color)) ? el.color : '#0f172a';
      html += `<button type="button" class="pp-qbar-btn" data-pq="editText">✎ Edit Text</button>`;
      html += `<label class="pp-qbar-color" title="Fill Color">Fill <input type="color" id="ppQbarBg" value="${bgHex}"></label>`;
      html += `<label class="pp-qbar-color" title="Text Color">Text <input type="color" id="ppQbarFg" value="${fgHex}"></label>`;
      html += `<button type="button" class="pp-qbar-btn" data-pq="border">Border</button>`;
    }
    html += `<button type="button" class="pp-qbar-btn" data-pq="rot15" title="Rotate +15°">↻15°</button>`;
    html += `<button type="button" class="pp-qbar-btn" data-pq="front">Front</button>`;
    html += `<button type="button" class="pp-qbar-btn" data-pq="back">Back</button>`;
    html += `<button type="button" class="pp-qbar-btn" data-pq="dup">⧉</button>`;
    html += `<button type="button" class="pp-qbar-btn del" data-pq="del">✕</button>`;
    bar.innerHTML = html;
    bar.classList.add('show');

    const bgIn = bar.querySelector('#ppQbarBg');
    if (bgIn) bgIn.oninput = (e) => { el.bg = e.target.value; renderSlideCanvas(); markDirty(); };
    const fgIn = bar.querySelector('#ppQbarFg');
    if (fgIn) fgIn.oninput = (e) => { el.color = e.target.value; renderSlideCanvas(); markDirty(); };

    bar.querySelectorAll('[data-pq]').forEach((btn) => {
      btn.onpointerdown = (e) => e.stopPropagation();
      btn.onclick = () => {
        const a = btn.dataset.pq;
        if (['addRow', 'delRow', 'addCol', 'delCol'].includes(a)) mutateSlideTable(el, a);
        else if (a === 'editText') openMobileBoxTextEditor(el);
        else if (a === 'editChart' && openChartModalFn) openChartModalFn(el);
        else if (a === 'rot15') { el.rotate = ((Number(el.rotate) || 0) + 15) % 360; renderSlideCanvas(); markDirty(); }
        else if (a === 'border') document.getElementById('btnElBorder')?.click();
        else if (a === 'front') document.getElementById('btnBringFront')?.click();
        else if (a === 'back') document.getElementById('btnSendBack')?.click();
        else if (a === 'dup') document.getElementById('btnDupEl')?.click();
        else if (a === 'del') document.getElementById('btnDelEl')?.click();
      };
    });
  }

  function renderSlideCanvas() {
    const canvas = document.getElementById('ppCanvas');
    if (!canvas) return;
    const slide = getActiveSlide();
    canvas.style.aspectRatio = state.deck.slideSize === '4:3' ? '4 / 3' : '16 / 9';
    canvas.dataset.ratio = state.deck.slideSize === '4:3' ? '4:3' : '16:9';
    applySlideBgStyles(canvas, slide);
    canvas.innerHTML = '';
    const animOrderMap = new Map();
    let animSeq = 1;
    (slide.elements || []).forEach((el) => {
      if (el.anim && el.anim !== 'none') animOrderMap.set(el.id, animSeq++);
    });
    (slide.elements || []).forEach((el) => {
      canvas.appendChild(buildElementNode(el, true, animOrderMap));
    });
    const notesEl = document.getElementById('ppNotesInput');
    if (notesEl) notesEl.value = slide.notes || '';
    const countText = `Slide ${state.activeSlideIdx + 1} / ${state.deck.slides.length}`;
    const countBadge = document.getElementById('ppSlideCounterBadge');
    if (countBadge) countBadge.textContent = countText;
    const statusCount = document.getElementById('ppStatusSlideCount');
    if (statusCount) statusCount.textContent = `${countText} • ${state.deck.slideSize || '16:9'}`;
    syncRibbonWithSelection();
    renderQuickActionBar();
  }

  function renderEditor() {
    renderFilmstrip();
    renderSlideCanvas();
  }

  function renderHomeTemplates(filterQ) {
    const wrap = document.getElementById('ppHomeTemplatesGrid');
    if (!wrap || !global.PptData) return;
    const q = (filterQ || '').trim().toLowerCase();
    const all = global.PptData.TEMPLATES || [];
    const list = (q ? all.filter((t) => (t.name + ' ' + t.category + ' ' + t.desc).toLowerCase().includes(q)) : all).slice(0, 6);
    wrap.innerHTML = '';
    if (!list.length) {
      wrap.innerHTML = '<div class="es-card"><p class="es-card-desc">No matching slide templates.</p></div>';
      return;
    }
    list.forEach((tpl) => {
      const card = document.createElement('div');
      card.className = 'es-card';
      card.appendChild(renderSlidePreviewNode(tpl.slides[0], tpl.slides.length, () => openTemplatePreview(tpl)));
      const meta = document.createElement('div');
      meta.innerHTML = `<div class="es-card-top" style="margin-top:6px;">
        <div><div class="es-card-title pp-tpl-title-clamp" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(tpl.name)}</div><span class="es-pill es-pill-amber">${esc(tpl.category)} \u00b7 ${slideCountLabel(tpl.slides.length)}</span></div>
      </div>
      <div class="es-card-actions" style="margin-top:8px;display:grid;gap:6px;">
        <button type="button" class="es-btn es-btn-sm es-btn-ppt" data-pphome-open style="width:100%;">Open &amp; Edit</button>
        <button type="button" class="es-btn es-btn-sm" data-pphome-download style="width:100%;">Download</button>
      </div>`;
      meta.querySelector('[data-pphome-open]').onclick = () => global.ppApp.openTemplate(tpl.id);
      meta.querySelector('[data-pphome-download]').onclick = () => downloadTemplate(tpl);
      card.appendChild(meta);
      wrap.appendChild(card);
    });
  }

  async function renderRecentDecks(filterQ) {
    const wrap = document.getElementById('ppRecentDecksList');
    if (!wrap) return;
    const notice = document.getElementById('ppStorageNotice');
    try {
      const q = (filterQ || document.getElementById('ppHomeSearch')?.value || '').trim().toLowerCase();
      const raw = await global.PptStorage.listDecks();
      // Live count: always reflects the saved decks right now (incl. after delete).
      if (notice) {
        notice.textContent = raw.length
          ? raw.length + (raw.length === 1 ? ' deck' : ' decks') + ' saved on this device'
          : 'No decks saved on this device yet';
      }
      if (!raw.length) {
        wrap.innerHTML = '<div class="pp-recent-empty"><p>No saved presentations yet.</p><span>Create a presentation or open a template to get started.</span></div>';
        return;
      }
      const list = q ? raw.filter((d) => (d.name || '').toLowerCase().includes(q)) : raw;
      if (!list.length) {
        wrap.innerHTML = '<div class="pp-recent-empty"><p>No file named \u201c' + esc(q) + '\u201d was found.</p></div>';
        return;
      }
      const dlSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>';
      const trashSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
      wrap.innerHTML = '';
      list.forEach((d) => {
        const dt = d.updatedAt ? new Date(d.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        const row = document.createElement('div');
        row.className = 'pp-recent-row';
        row.innerHTML = `
          <span class="pp-recent-icon" aria-hidden="true">P</span>
          <div class="pp-recent-main">
            <div class="pp-recent-name" title="${esc(d.name)}">${esc(d.name)}</div>
            <div class="pp-recent-meta">${dt ? 'Updated ' + esc(dt) + ' \u00b7 ' : ''}On this device</div>
          </div>
          <div class="pp-recent-actions">
            <button type="button" class="pp-recent-open" data-ppdeck-open>Open</button>
            <button type="button" class="pp-recent-iconbtn" data-ppdeck-download title="Download" aria-label="Download ${esc(d.name)}">${dlSvg}</button>
            <button type="button" class="pp-recent-iconbtn" data-ppdeck-delete title="Delete" aria-label="Delete ${esc(d.name)}">${trashSvg}</button>
            <div style="position:relative;flex:0 0 auto;">
              <button type="button" class="pp-recent-iconbtn" data-ppdeck-menu title="More actions" aria-label="More actions for ${esc(d.name)}" aria-haspopup="menu">\u22ee</button>
              <div class="pp-recent-menu" data-ppdeck-menuitems role="menu">
                <button type="button" data-ppdeck-rename>Rename</button>
                <button type="button" data-ppdeck-duplicate>Duplicate</button>
                <button type="button" data-ppdeck-present>Present</button>
                <button type="button" data-ppdeck-menudelete>Delete</button>
              </div>
            </div>
          </div>`;
        const menuItems = row.querySelector('[data-ppdeck-menuitems]');
        const closeMenu = () => menuItems.classList.remove('open');
        row.querySelector('[data-ppdeck-open]').onclick = () => global.ppApp.loadDeck(d.id);
        row.querySelector('[data-ppdeck-download]').onclick = async () => {
          try {
            const full = (await global.PptStorage.getDeck(d.id)) || d;
            await downloadDeckObject(clone(full));
          } catch (err) {
            toast('Download failed: ' + err.message, 'error');
          }
        };
        row.querySelector('[data-ppdeck-delete]').onclick = () => global.ppApp.deleteDeck(d.id, d.name);
        row.querySelector('[data-ppdeck-menu]').onclick = (ev) => {
          ev.stopPropagation();
          const willOpen = !menuItems.classList.contains('open');
          wrap.querySelectorAll('[data-ppdeck-menuitems]').forEach((m) => m.classList.remove('open'));
          menuItems.classList.toggle('open', willOpen);
        };
        row.querySelector('[data-ppdeck-rename]').onclick = () => { closeMenu(); global.ppApp.renameDeck(d.id); };
        row.querySelector('[data-ppdeck-duplicate]').onclick = () => { closeMenu(); global.ppApp.duplicateDeck(d.id); };
        row.querySelector('[data-ppdeck-menudelete]').onclick = () => { closeMenu(); global.ppApp.deleteDeck(d.id, d.name); };
        row.querySelector('[data-ppdeck-present]').onclick = async () => {
          closeMenu();
          await global.ppApp.loadDeck(d.id);
          openPresenter(0);
        };
        wrap.appendChild(row);
      });
      if (!wrap.dataset.menuBound) {
        wrap.dataset.menuBound = '1';
        document.addEventListener('click', () => {
          wrap.querySelectorAll('[data-ppdeck-menuitems]').forEach((m) => m.classList.remove('open'));
        });
      }
    } catch (e) {
      if (notice) notice.textContent = 'Saved on this device';
      wrap.innerHTML = '<div class="pp-recent-empty"><p>Saved presentations could not be loaded on this device.</p></div>';
    }
  }

  function switchView(viewName, ribTab) {
    const prevView = state.activeView;
    state.activeView = viewName;
    if (viewName === 'editor' && ribTab) state.activeRibTab = ribTab;
    document.querySelectorAll('.es-view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + viewName));
    document.querySelectorAll('.es-nav-tab').forEach((t) => {
      const sameView = t.dataset.view === viewName;
      const sameRib = !t.dataset.ribtab || t.dataset.ribtab === state.activeRibTab;
      t.classList.toggle('active', sameView && sameRib);
    });
    if (viewName === 'editor') {
      document.querySelectorAll('.ms-rib-panel').forEach((p) => p.classList.toggle('active', p.id === 'ppRib-' + state.activeRibTab));
      renderEditor();
      renderThemeSwatches();
    }
    if (viewName === 'dashboard') renderRecentDecks();
    if (viewName === 'templates') renderTemplates();
    if (viewName === 'templates' || viewName === 'dashboard') {
      try { global.scrollTo(0, 0); } catch (e) {}
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    }
    try {
      const hash = '#' + viewName;
      if (!state._histInit) {
        state._histInit = true;
        global.history.replaceState({ view: viewName, ribTab: state.activeRibTab }, '', hash);
      } else if (state._fromPopstate) {
        // URL already reflects the popped entry; do not push again.
      } else if (prevView !== viewName) {
        global.history.pushState({ view: viewName, ribTab: state.activeRibTab }, '', hash);
      } else {
        global.history.replaceState({ view: viewName, ribTab: state.activeRibTab }, '', hash);
      }
    } catch (e) {}
  }

  global.addEventListener('popstate', (e) => {
    const view = (e.state && e.state.view) || String(global.location.hash || '').replace(/^#/, '');
    if (!view || !document.getElementById('view-' + view)) return;
    state._fromPopstate = true;
    try {
      switchView(view, e.state && e.state.ribTab);
    } finally {
      state._fromPopstate = false;
    }
  });

  function renderSidePane() {
    const body = document.getElementById('ppSidePaneBody');
    if (!body) return;
    body.innerHTML = global.PptData.ASSISTANT_TASKS.map((t) => `<div style="border:1px solid var(--es-border);border-radius:8px;padding:8px 10px;background:var(--es-bg);">
      <div style="font-weight:700;font-size:12.5px;margin-bottom:3px;">${esc(t.title)}</div>
      <div style="font-size:11.5px;color:var(--es-muted);margin-bottom:6px;">${esc(t.why)}</div>
      <button type="button" class="es-btn es-btn-sm es-btn-ppt" onclick="window.ppApp.insertAssistantSlide('${esc(t.id)}')">Insert Slide</button>
    </div>`).join('');
  }

  function setAssistantTab(tab) {
    state.activeAssistantTab = tab;
    document.querySelectorAll('[data-atab]').forEach((b) => b.classList.toggle('active', b.dataset.atab === tab));
    document.querySelectorAll('.pp-asub').forEach((p) => { p.style.display = p.id === 'ppSub-' + tab ? 'block' : 'none'; });
  }

  function renderSlidePreviewNode(slide, totalSlides, onClickFn) {
    const box = document.createElement('div');
    box.className = 'pp-tpl-preview-box';
    applySlideBgStyles(box, slide);
    (slide.elements || []).forEach((el) => box.appendChild(buildElementNode(el, false)));
    if (totalSlides >= 1) {
      const badge = document.createElement('span');
      badge.className = 'pp-tpl-slide-badge';
      badge.textContent = slideCountLabel(totalSlides);
      box.appendChild(badge);
    }
    if (onClickFn) box.onclick = onClickFn;
    return box;
  }

  function renderAssistantFinder(q) {
    const grid = document.getElementById('ppAssistantGrid');
    if (!grid) return;
    const s = (q || '').trim().toLowerCase();
    const items = global.PptData.ASSISTANT_TASKS.filter((t) => !s || (t.title + ' ' + t.category + ' ' + t.keywords + ' ' + t.why).toLowerCase().includes(s));
    grid.innerHTML = '';
    items.forEach((t) => {
      const card = document.createElement('div');
      card.className = 'es-card';
      card.appendChild(renderSlidePreviewNode(t.slide, 1, () => window.ppApp.insertAssistantSlide(t.id)));
      const meta = document.createElement('div');
      meta.innerHTML = `<div class="es-card-top"><div><div class="es-card-title">${esc(t.title)}</div><span class="es-pill es-pill-amber">${esc(t.category)}</span></div></div>
        <p class="es-card-desc">${esc(t.why)}</p>
        <div class="es-card-actions"><button type="button" class="es-btn es-btn-sm es-btn-ppt" onclick="window.ppApp.insertAssistantSlide('${esc(t.id)}')">Insert Slide into Deck</button></div>`;
      card.appendChild(meta);
      grid.appendChild(card);
    });
  }

  function renderGenerators() {
    const wrap = document.getElementById('ppGeneratorsList');
    if (!wrap) return;
    wrap.innerHTML = '';
    global.PptData.GENERATORS.forEach((g) => {
      const card = document.createElement('div');
      card.className = 'es-card';
      card.dataset.pgenId = g.id;
      const sampleVals = {};
      g.fields.forEach((f) => { sampleVals[f.key] = f.placeholder || f.label; });
      card.appendChild(renderSlidePreviewNode(g.buildSlide(sampleVals), 1, () => window.ppApp.runGenerator(g.id)));
      const body = document.createElement('div');
      body.innerHTML = `<div class="es-card-title">${esc(g.name)}</div>
        <div style="display:grid; gap:8px; margin-top:4px;">
          ${g.fields.map((f) => `<div>
            <label style="display:block;font-size:11.5px;font-weight:600;margin-bottom:3px;">${esc(f.label)}</label>
            <input type="text" class="es-input" data-pgfield="${esc(f.key)}" placeholder="${esc(f.placeholder)}">
          </div>`).join('')}
        </div>
        <div class="es-card-actions" style="margin-top:8px;">
          <button type="button" class="es-btn es-btn-sm es-btn-ppt" onclick="window.ppApp.runGenerator('${esc(g.id)}')">Generate &amp; Add Slide</button>
        </div>`;
      card.appendChild(body);
      wrap.appendChild(card);
    });
  }

  let activeTplCat = 'ALL';
  function renderTemplates() {
    const wrap = document.getElementById('ppTemplatesGrid');
    const catsHost = document.getElementById('ppTplCats');
    const searchEl = document.getElementById('ppTplSearch');
    const countEl = document.getElementById('ppTplTotalCount');
    if (!wrap) return;

    const all = global.PptData.TEMPLATES;
    if (countEl) countEl.textContent = String(all.length);
    const tabBtn = document.getElementById('ppTabTemplatesBtn');
    if (tabBtn) tabBtn.textContent = `Templates (${all.length})`;

    if (catsHost) {
      const cats = ['ALL', ...Array.from(new Set(all.map((t) => t.category)))];
      catsHost.innerHTML = cats.map((c) => {
        const n = c === 'ALL' ? all.length : all.filter((t) => t.category === c).length;
        const label = (c === 'ALL' ? 'All' : c) + ' (' + n + ')';
        return `<button type="button" class="es-pill-tab ${activeTplCat === c ? 'active' : ''}" data-ptcat="${esc(c)}">${esc(label)}</button>`;
      }).join('');
      catsHost.querySelectorAll('[data-ptcat]').forEach((btn) => {
        btn.onclick = () => { activeTplCat = btn.dataset.ptcat; renderTemplates(); };
      });
    }
    if (searchEl && !searchEl.dataset.bound) {
      searchEl.dataset.bound = '1';
      searchEl.addEventListener('input', renderTemplates);
    }

    const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const list = all.filter((tpl) => {
      if (activeTplCat !== 'ALL' && tpl.category !== activeTplCat) return false;
      if (!q) return true;
      return (tpl.name + ' ' + tpl.category + ' ' + tpl.desc).toLowerCase().includes(q);
    });

    let resultEl = document.getElementById('ppTplResultCount');
    if (!resultEl && wrap.parentElement) {
      resultEl = document.createElement('div');
      resultEl.id = 'ppTplResultCount';
      resultEl.className = 'pp-tpl-result-count';
      resultEl.style.cssText = 'font-size:12.5px;color:var(--es-muted,#64748b);margin:6px 0;';
      wrap.parentElement.insertBefore(resultEl, wrap);
    }
    if (resultEl) {
      resultEl.textContent = 'Showing ' + list.length + ' of ' + all.length + (all.length === 1 ? ' template' : ' templates');
    }

    wrap.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'es-card';
      empty.innerHTML = '<p class="es-card-desc">No templates match your search.</p>'
        + '<div class="es-card-actions" style="margin-top:8px;"><button type="button" class="es-btn es-btn-sm es-btn-ppt" id="ppTplClearSearch">Clear search</button></div>';
      wrap.appendChild(empty);
      const clearBtn = empty.querySelector('#ppTplClearSearch');
      if (clearBtn) clearBtn.onclick = () => {
        if (searchEl) searchEl.value = '';
        activeTplCat = 'ALL';
        renderTemplates();
      };
      return;
    }

    list.forEach((tpl) => {
      const card = document.createElement('div');
      card.className = 'es-card';
      card.dataset.tplId = tpl.id;
      let activePreviewIdx = 0;

      const previewSlot = document.createElement('div');
      const updatePreview = () => {
        previewSlot.innerHTML = '';
        previewSlot.appendChild(renderSlidePreviewNode(tpl.slides[activePreviewIdx], tpl.slides.length, () => openTemplatePreview(tpl)));
      };
      updatePreview();
      card.appendChild(previewSlot);

      const dots = document.createElement('div');
      dots.className = 'pp-tpl-dots';
      const useCompactNums = tpl.slides.length > 4;
      tpl.slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'pp-tpl-dot' + (idx === 0 ? ' active' : '');
        dot.title = 'Preview Slide ' + (idx + 1);
        dot.textContent = useCompactNums ? ('S' + (idx + 1)) : ('Slide ' + (idx + 1));
        dot.onclick = (ev) => {
          ev.stopPropagation();
          activePreviewIdx = idx;
          dots.querySelectorAll('.pp-tpl-dot').forEach((d, di) => d.classList.toggle('active', di === idx));
          updatePreview();
        };
        dots.appendChild(dot);
      });
      card.appendChild(dots);

      const details = document.createElement('div');
      details.innerHTML = `<div class="es-card-top"><div><div class="es-card-title pp-tpl-title-clamp" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(tpl.name)}</div><span class="es-pill es-pill-amber">${esc(tpl.category)}</span></div></div>
        <p class="es-card-desc">${esc(tpl.desc)}</p>
        <div class="es-card-actions" style="display:grid;gap:6px;">
          <button type="button" class="es-btn es-btn-sm es-btn-ppt" data-pptpl-open style="width:100%;">Open &amp; Edit</button>
          <button type="button" class="es-btn es-btn-sm" data-pptpl-download style="width:100%;">Download</button>
        </div>`;
      details.querySelector('[data-pptpl-open]').onclick = () => global.ppApp.openTemplate(tpl.id);
      details.querySelector('[data-pptpl-download]').onclick = () => downloadTemplate(tpl);
      card.appendChild(details);
      wrap.appendChild(card);
    });
  }

  function renderLearn() {
    const wrap = document.getElementById('ppLearnGrid');
    if (!wrap) return;
    const slideMocks = [
      `<div class="sol-lq-slidemini" style="background:linear-gradient(135deg,#0f2b46,#1e3a8a);color:#ffffff;">
        <div style="font-size:11px;font-weight:700;">16:9 Widescreen Aspect Ratio</div>
        <div style="display:flex;gap:6px;align-items:center;">
          <div style="flex:1;border:1.5px dashed rgba(255,255,255,0.55);border-radius:4px;padding:6px;font-size:9.5px;text-align:center;">Clean 8% Safe Margin Frame</div>
        </div>
      </div>`,
      `<div class="sol-lq-slidemini" style="background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;">
        <div style="font-weight:700;color:#c43e1c;font-size:11px;">6×6 Rule: Keep It Scannable</div>
        <div style="font-size:9.5px;line-height:1.45;color:#334155;">• Concise 6-word bullets<br>• Supporting details in Speaker Notes</div>
      </div>`,
      `<div class="sol-lq-slidemini" style="background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;">
        <div style="font-weight:700;font-size:11px;color:#0f2b46;">Visual KPI Hierarchy</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">
          <div style="background:#1d4ed8;color:#fff;padding:5px 3px;border-radius:4px;text-align:center;font-size:9px;font-weight:700;">+28%<br>Growth</div>
          <div style="background:#059669;color:#fff;padding:5px 3px;border-radius:4px;text-align:center;font-size:9px;font-weight:700;">₹42L<br>Profit</div>
          <div style="background:#d97706;color:#fff;padding:5px 3px;border-radius:4px;text-align:center;font-size:9px;font-weight:700;">96%<br>SLA</div>
        </div>
      </div>`,
      `<div class="sol-lq-slidemini" style="background:linear-gradient(135deg,#064e3b,#047857);color:#ffffff;">
        <div style="font-size:10.5px;font-weight:700;">"Q4 Margin Grew 180 bps via Cost Cuts"</div>
        <div style="background:rgba(255,255,255,0.16);border-radius:4px;padding:4px 6px;font-size:9px;">Pyramid Logic: Context → Proof → Action</div>
      </div>`
    ];
    wrap.innerHTML = global.PptData.LEARN_TOPICS.map((l, idx) => `<div class="es-card">
      <div class="sol-lq-preview" onclick="window.ppApp.switchView('editor')" title="Click preview to practice inside Slides Editor">
        <div class="sol-lq-winbar">
          <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> 16:9 Slide Concept</span>
          <span>${esc(l.level)}</span>
        </div>
        <div class="sol-lq-stage">${slideMocks[idx % slideMocks.length]}</div>
      </div>
      <div class="es-card-top"><div class="es-card-title">${esc(l.title)}</div><span class="es-pill es-pill-amber">${esc(l.level)} • ${esc(l.time)}</span></div>
      <p class="es-card-desc">${esc(l.summary)}</p>
      <ul style="margin:4px 0 0;padding-left:18px;font-size:12.5px;line-height:1.5;">${l.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    </div>`).join('');
  }

  function renderQuiz() {
    const mcqWrap = document.getElementById('ppQuizMcqs');
    const chalWrap = document.getElementById('ppQuizChallenges');
    const letters = ['A', 'B', 'C', 'D'];
    if (mcqWrap) {
      let score = 0;
      const total = global.PptData.QUIZ_MCQS.length;
      global.PptData.QUIZ_MCQS.forEach((q, idx) => { if (state.quizProgress['q_' + idx] === q.answer) score++; });
      const pct = total ? Math.round((score / total) * 100) : 0;
      const sEl = document.getElementById('ppQuizScore');
      if (sEl) {
        sEl.innerHTML = `${score} / ${total} (${pct}%)<div class="sol-quiz-bar-track" style="min-width:140px;"><div class="sol-quiz-bar-fill" style="width:${pct}%"></div></div>`;
      }
      mcqWrap.innerHTML = global.PptData.QUIZ_MCQS.map((q, idx) => {
        const chosen = state.quizProgress['q_' + idx];
        const statusPill = chosen !== undefined
          ? `<span class="es-pill ${chosen === q.answer ? 'es-pill-green' : 'es-pill-amber'}">${chosen === q.answer ? 'Correct ✓' : 'Review'}</span>`
          : `<span class="es-pill es-pill-amber">${esc(q.level)}</span>`;
        return `<div class="es-card">
          <div class="es-card-top"><div class="es-card-title">Q${idx + 1}. ${esc(q.q)}</div>${statusPill}</div>
          <div style="display:grid;gap:6px;margin-top:6px;">
            ${q.options.map((opt, oIdx) => {
              let cls = 'es-btn es-btn-sm sol-mcq-btn';
              if (chosen !== undefined) {
                if (oIdx === q.answer) cls += ' es-btn-green';
                else if (oIdx === chosen) cls += ' es-btn-danger';
              }
              return `<button type="button" class="${cls}" onclick="window.ppApp.answerQuiz(${idx},${oIdx})"><span class="sol-mcq-letter">${letters[oIdx] || oIdx + 1}</span><span>${esc(opt)}</span></button>`;
            }).join('')}
          </div>
          ${chosen !== undefined ? `<p class="es-card-desc" style="margin-top:6px;border-top:1px solid var(--es-border);padding-top:6px;"><strong>Explanation:</strong> ${esc(q.exp)}</p>` : ''}
        </div>`;
      }).join('');
    }
    if (chalWrap) {
      chalWrap.innerHTML = global.PptData.QUIZ_CHALLENGES.map((c) => `<div class="es-card">
        <div class="sol-lq-preview" onclick="window.ppApp.startChallenge('${esc(c.id)}')" title="Click preview to open live Slide Challenge">
          <div class="sol-lq-winbar">
            <span class="sol-lq-dots"><i style="background:#ef4444"></i><i style="background:#f59e0b"></i><i style="background:#10b981"></i> Deck Challenge Preview</span>
            <span>3+ Slides</span>
          </div>
          <div class="sol-lq-stage">
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px;">
              <div style="background:#0f2b46;color:#fff;border-radius:4px;padding:8px 4px;text-align:center;font-size:9.5px;font-weight:700;">Slide 1<br>Cover</div>
              <div style="background:#1d4ed8;color:#fff;border-radius:4px;padding:8px 4px;text-align:center;font-size:9.5px;font-weight:700;">Slide 2<br>Data</div>
              <div style="background:#dcfce7;color:#166534;border:1.5px solid #16a34a;border-radius:4px;padding:8px 4px;text-align:center;font-size:9.5px;font-weight:700;">Slide 3 ✓<br>+ Notes</div>
            </div>
          </div>
        </div>
        <div class="es-card-title">${esc(c.title)}</div>
        <p class="es-card-desc">${esc(c.instruction)}</p>
        <div class="es-card-actions"><button type="button" class="es-btn es-btn-sm es-btn-ppt" onclick="window.ppApp.startChallenge('${esc(c.id)}')">Try in Slide Editor</button></div>
      </div>`).join('');
    }
  }

  function openPresenter(idx) {
    state.presenterIdx = typeof idx === 'number' ? idx : state.activeSlideIdx;
    const overlay = document.getElementById('ppPresenterOverlay');
    overlay.classList.add('open');
    const exitBtn = document.getElementById('btnPresExit');
    if (exitBtn) {
      exitBtn.style.display = '';
      exitBtn.style.visibility = 'visible';
      exitBtn.style.opacity = '1';
      exitBtn.style.position = 'relative';
      exitBtn.style.zIndex = '5';
    }
    try {
      if (overlay.requestFullscreen && !document.fullscreenElement) {
        const fp = overlay.requestFullscreen();
        if (fp && fp.catch) fp.catch(() => {});
      }
    } catch (e) {}
    state.presStartTs = Date.now();
    clearInterval(state.presTimerId);
    const tEl = document.getElementById('ppPresTimer');
    if (tEl) tEl.textContent = '00:00';
    state.presTimerId = setInterval(() => {
      const sec = Math.floor((Date.now() - state.presStartTs) / 1000);
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      if (tEl) tEl.textContent = m + ':' + s;
    }, 500);
    renderPresenterSlide();
  }

  function renderPresenterSlide() {
    const total = state.deck.slides.length;
    if (state.presenterIdx < 0) state.presenterIdx = 0;
    if (state.presenterIdx >= total) state.presenterIdx = total - 1;
    const s = state.deck.slides[state.presenterIdx];
    const stage = document.getElementById('ppPresenterSlide');
    const trans = state.deck.transition || 'fade';
    stage.className = 'pp-presenter-slide' + (trans !== 'none' ? ' pp-trans-' + trans : '');
    applySlideBgStyles(stage, s);
    stage.innerHTML = '';
    (s.elements || []).forEach((el, idx) => {
      const node = buildElementNode(el, false);
      if (el.anim && el.anim !== 'none') {
        node.classList.add('pp-anim-' + el.anim);
        node.style.animationDelay = (idx * 0.14) + 's';
      }
      stage.appendChild(node);
    });
    document.getElementById('ppPresCounter').textContent = `Slide ${state.presenterIdx + 1} / ${total}`;
    document.getElementById('ppPresNotes').textContent = s.notes ? ('Notes: ' + s.notes) : '';
    const overlay = document.getElementById('ppPresenterOverlay');
    if (overlay) {
      let hint = document.getElementById('ppPresLandscapeHint');
      if (!hint) {
        hint = document.createElement('div');
        hint.id = 'ppPresLandscapeHint';
        hint.textContent = 'Rotate your device for a larger view.';
        hint.style.cssText = 'position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:6;background:rgba(15,23,42,0.82);color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;pointer-events:none;';
        overlay.appendChild(hint);
      }
      hint.style.display = global.innerHeight > global.innerWidth ? 'block' : 'none';
    }
  }

  function closePresenter() {
    clearInterval(state.presTimerId);
    const dot = document.getElementById('ppLaserDot');
    if (dot) dot.style.display = 'none';
    document.getElementById('ppPresenterOverlay').classList.remove('open');
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        const ep = document.exitFullscreen();
        if (ep && ep.catch) ep.catch(() => {});
      }
    } catch (e) {}
  }

  function populatePrintAllSlides() {
    let pageStyle = document.getElementById('ppDynamicPrintPage');
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'ppDynamicPrintPage';
      document.head.appendChild(pageStyle);
    }
    const is43 = state.deck && state.deck.slideSize === '4:3';
    pageStyle.textContent = `@media print { @page { size: ${is43 ? '10in 7.5in' : '13.333in 7.5in'}; margin: 0; } }`;

    const printWrap = document.getElementById('ppPrintAll');
    if (!printWrap) return;
    printWrap.innerHTML = '';
    (state.deck.slides || []).forEach((s) => {
      const page = document.createElement('div');
      page.className = 'pp-print-page';
      applySlideBgStyles(page, s);
      page.style.containerType = 'inline-size';
      (s.elements || []).forEach((el) => page.appendChild(buildElementNode(el, false)));
      printWrap.appendChild(page);
    });
  }

  function printAllSlides() {
    populatePrintAllSlides();
    switchView('editor');
    setTimeout(() => global.print(), 140);
  }
  global.addEventListener('beforeprint', populatePrintAllSlides);

  function blankDeck() {
    return {
      id: null,
      name: 'Untitled Presentation',
      slideSize: '16:9',
      themeId: 'clean',
      slides: [{
        id: 'sl_' + Date.now(), bg: '#ffffff', notes: '',
        elements: [
          { id: 't1', type: 'text', x: 8, y: 24, w: 84, h: 18, text: 'Presentation Title', fontSize: 32, bold: true, color: '#0f172a', bg: 'transparent', align: 'left' },
          { id: 't2', type: 'text', x: 8, y: 46, w: 84, h: 14, text: 'Click to edit subtitle or add slides from the toolbar above.', fontSize: 16, color: '#475569', bg: 'transparent', align: 'left' }
        ]
      }],
      createdAt: null
    };
  }

  function resetToBlankDeck() {
    clearTimeout(state.autoSaveTimer);
    state.deck = blankDeck();
    state.activeSlideIdx = 0;
    state.selectedElId = null;
    state.undoStack = [];
    state.redoStack = [];
    const nameInput = document.getElementById('ppDeckNameInput');
    if (nameInput) nameInput.value = state.deck.name;
    state._lastSnap = JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx });
    renderEditor();
    setSaveStatus('Ready', false);
  }

  function createNewDeck(name, slides, opts) {
    state.deck = {
      id: 'pp_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      name: name || 'Untitled Presentation',
      slideSize: (opts && opts.slideSize) || '16:9',
      themeId: 'clean',
      slides: slides || [{
        id: 'sl_' + Date.now(), bg: '#ffffff', notes: '',
        elements: [
          { id: 't1', type: 'text', x: 8, y: 24, w: 84, h: 18, text: name || 'Presentation Title', fontSize: 32, bold: true, color: '#0f172a', bg: 'transparent', align: 'left' },
          { id: 't2', type: 'text', x: 8, y: 46, w: 84, h: 14, text: 'Click to edit subtitle or add slides from the toolbar above.', fontSize: 16, color: '#475569', bg: 'transparent', align: 'left' }
        ]
      }],
      createdAt: new Date().toISOString()
    };
    state.activeSlideIdx = 0;
    state.selectedElId = null;
    document.getElementById('ppDeckNameInput').value = state.deck.name;
    renderEditor();
    saveCurrentDeck(true);
  }

  function bindUi() {
    document.querySelectorAll('.es-nav-tab').forEach((b) => { b.onclick = () => switchView(b.dataset.view, b.dataset.ribtab); });
    document.querySelectorAll('[data-atab]').forEach((b) => { b.onclick = () => setAssistantTab(b.dataset.atab); });
    document.getElementById('ppDeckNameInput').addEventListener('input', () => {
      state.deck.name = document.getElementById('ppDeckNameInput').value;
      markDirty();
    });

    document.getElementById('btnPpNew').onclick = () => {
      createNewDeck('Untitled Presentation');
      switchView('editor');
      toast('New presentation created.');
    };
    document.getElementById('btnDashNew').onclick = () => document.getElementById('btnPpNew').click();

    const fileInput = document.getElementById('ppFileInput');
    document.getElementById('btnPpUpload').onclick = () => fileInput.click();
    document.getElementById('btnDashUpload').onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const res = await global.PptBridge.importPptx(f);
        createNewDeck(res.name, res.slides, { slideSize: res.slideSize });
        switchView('editor');
        toast('Imported "' + f.name + '" (' + slideCountLabel(res.slides.length) + ').');
        if (res.warnings && res.warnings.length) {
          showModal('PPTX Import Compatibility Notes', '<ul style="padding-left:18px;font-size:13px;">' + res.warnings.map((w) => '<li>' + esc(w) + '</li>').join('') + '</ul>');
        }
      } catch (err) {
        toast(err.message || 'PPTX upload failed', 'error');
      }
    };

    document.getElementById('btnPpSave').onclick = () => saveCurrentDeck(false);
    document.getElementById('btnPpUndo').onclick = undoDeck;
    document.getElementById('btnPpRedo').onclick = redoDeck;
    document.getElementById('btnPpPresentCur').onclick = () => openPresenter(state.activeSlideIdx);
    document.getElementById('btnPpExportPptx').onclick = async () => {
      try {
        await downloadDeckObject(state.deck);
      } catch (err) {
        toast('PPTX export error: ' + err.message, 'error');
      }
    };
    /* Print/PDF option removed: download only. */
    document.getElementById('btnPpPresent').onclick = () => openPresenter(state.activeSlideIdx);

    // Slide management (+ New Slide inherits active deck/slide background & adapts contrast)
    document.getElementById('btnAddSlide').onclick = () => {
      const cur = getActiveSlide();
      const inheritBg = (cur && cur.bg) ? cur.bg : '#ffffff';
      const dark = isDarkBgStr(inheritBg);
      const tCol = dark ? '#ffffff' : '#0f172a';
      const bCol = dark ? '#e2e8f0' : '#334155';
      state.deck.slides.splice(state.activeSlideIdx + 1, 0, {
        id: 'sl_' + Date.now(), bg: inheritBg, bgImage: cur && cur.bgImage ? cur.bgImage : undefined, notes: '',
        elements: [
          { id: 't_' + Date.now(), type: 'text', x: 6, y: 8, w: 88, h: 14, text: 'New Slide Title', fontSize: 26, bold: true, color: tCol, bg: 'transparent', align: 'left' },
          { id: 'b_' + Date.now(), type: 'text', x: 6, y: 26, w: 88, h: 48, text: '• Key point 1\n• Key point 2\n• Key point 3', fontSize: 16, color: bCol, bg: 'transparent', align: 'left' }
        ]
      });
      state.activeSlideIdx++;
      state.selectedElId = null;
      renderEditor();
      markDirty();
    };
    document.getElementById('btnDupSlide').onclick = () => {
      const copy = clone(getActiveSlide());
      copy.id = 'sl_' + Date.now();
      state.deck.slides.splice(state.activeSlideIdx + 1, 0, copy);
      state.activeSlideIdx++;
      renderEditor();
      markDirty();
    };
    document.getElementById('btnDelSlide').onclick = () => {
      if (state.deck.slides.length <= 1) { toast('You cannot delete the last slide.'); return; }
      const delIdx = state.activeSlideIdx;
      showModal('Delete Slide?', `<p style="font-size:13px;margin:0 0 12px;">Delete slide ${delIdx + 1} of ${state.deck.slides.length}? This can be undone with Undo.</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="es-btn es-btn-sm" id="ppCancelDelSlide">Cancel</button>
          <button type="button" class="es-btn es-btn-sm es-btn-danger" id="ppConfirmDelSlide">Delete</button>
        </div>`);
      document.getElementById('ppCancelDelSlide').onclick = closeModal;
      document.getElementById('ppConfirmDelSlide').onclick = () => {
        closeModal();
        state.deck.slides.splice(delIdx, 1);
        if (state.activeSlideIdx >= state.deck.slides.length) state.activeSlideIdx = state.deck.slides.length - 1;
        state.selectedElId = null;
        renderEditor();
        markDirty();
        toast('Slide deleted.');
      };
    };
    document.getElementById('btnMoveUp').onclick = () => {
      if (state.activeSlideIdx <= 0) return;
      const tmp = state.deck.slides[state.activeSlideIdx - 1];
      state.deck.slides[state.activeSlideIdx - 1] = state.deck.slides[state.activeSlideIdx];
      state.deck.slides[state.activeSlideIdx] = tmp;
      state.activeSlideIdx--;
      renderEditor();
      markDirty();
    };
    document.getElementById('btnMoveDown').onclick = () => {
      if (state.activeSlideIdx >= state.deck.slides.length - 1) return;
      const tmp = state.deck.slides[state.activeSlideIdx + 1];
      state.deck.slides[state.activeSlideIdx + 1] = state.deck.slides[state.activeSlideIdx];
      state.deck.slides[state.activeSlideIdx] = tmp;
      state.activeSlideIdx++;
      renderEditor();
      markDirty();
    };
    document.getElementById('ppSlideLayoutSelect').onchange = (e) => {
      const lay = e.target.value;
      e.target.value = '';
      if (!lay) return;
      const s = getActiveSlide();
      const t = Date.now();
      if (lay === 'title') {
        s.elements = [
          { id: 'lt_' + t, type: 'text', x: 8, y: 26, w: 84, h: 18, text: 'Presentation Title', fontSize: 34, bold: true, color: '#0f172a', bg: 'transparent', align: 'center' },
          { id: 'ls_' + t, type: 'text', x: 10, y: 48, w: 80, h: 12, text: 'Subtitle • Author Name • Date', fontSize: 16, color: '#475569', bg: 'transparent', align: 'center' }
        ];
      } else if (lay === 'content') {
        s.elements = [
          { id: 'lc1_' + t, type: 'text', x: 6, y: 8, w: 88, h: 12, text: 'Slide Section Heading', fontSize: 26, bold: true, color: '#0f172a', bg: 'transparent', align: 'left' },
          { id: 'lc2_' + t, type: 'text', x: 6, y: 24, w: 88, h: 58, text: '• Key insight 1\n• Key insight 2\n• Key insight 3', fontSize: 16, color: '#334155', bg: 'transparent', align: 'left' }
        ];
      } else if (lay === 'twocol') {
        s.elements = [
          { id: 'ltw1_' + t, type: 'text', x: 6, y: 8, w: 88, h: 12, text: 'Two-Column Comparison', fontSize: 26, bold: true, color: '#0f172a', bg: 'transparent', align: 'left' },
          { id: 'ltw2_' + t, type: 'text', x: 6, y: 25, w: 42, h: 56, text: 'Left Column\n• Point A\n• Point B', fontSize: 15, color: '#1e3a8a', bg: '#eff6ff', align: 'left' },
          { id: 'ltw3_' + t, type: 'text', x: 52, y: 25, w: 42, h: 56, text: 'Right Column\n• Point C\n• Point D', fontSize: 15, color: '#9a3412', bg: '#fff7ed', align: 'left' }
        ];
      } else if (lay === 'kpi') {
        s.elements = [
          { id: 'lk1_' + t, type: 'text', x: 6, y: 8, w: 88, h: 12, text: 'Executive KPIs', fontSize: 26, bold: true, color: '#0f172a', bg: 'transparent', align: 'left' },
          { id: 'lk2_' + t, type: 'shape', shape: 'roundRect', x: 6, y: 28, w: 27, h: 36, text: 'Metric 1\nValue', fontSize: 16, bold: true, color: '#ffffff', bg: '#1d4ed8', align: 'center' },
          { id: 'lk3_' + t, type: 'shape', shape: 'roundRect', x: 36, y: 28, w: 27, h: 36, text: 'Metric 2\nValue', fontSize: 16, bold: true, color: '#ffffff', bg: '#059669', align: 'center' },
          { id: 'lk4_' + t, type: 'shape', shape: 'roundRect', x: 66, y: 28, w: 28, h: 36, text: 'Metric 3\nValue', fontSize: 16, bold: true, color: '#ffffff', bg: '#ea580c', align: 'center' }
        ];
      } else if (lay === 'blank') {
        s.elements = [];
      }
      state.selectedElId = null;
      renderEditor();
      markDirty();
      toast('Applied "' + lay + '" layout.');
    };

    // Add elements
    document.getElementById('btnAddText').onclick = () => {
      const id = 'el_' + Date.now();
      getActiveSlide().elements.push({ id, type: 'text', x: 10, y: 68, w: 72, h: 16, text: 'Double click or tap to edit text', fontSize: 18, color: '#0f172a', bg: 'transparent', align: 'left' });
      state.selectedElId = id;
      afterInsert('Text box added');
    };
    document.getElementById('btnAddShape').onclick = () => {
      const id = 'sh_' + Date.now();
      getActiveSlide().elements.push({ id, type: 'shape', shape: 'roundRect', x: 18, y: 34, w: 32, h: 24, text: 'Highlight Card', fontSize: 16, bold: true, color: '#ffffff', bg: '#ea580c', align: 'center' });
      state.selectedElId = id;
      afterInsert('Shape added');
    };
    document.getElementById('btnAddCircle').onclick = () => {
      const id = 'ci_' + Date.now();
      getActiveSlide().elements.push({ id, type: 'shape', shape: 'ellipse', x: 38, y: 30, w: 22, h: 36, text: 'Focus', fontSize: 16, bold: true, color: '#ffffff', bg: '#2563eb', align: 'center' });
      state.selectedElId = id;
      afterInsert('Shape added');
    };
    document.getElementById('btnDupEl').onclick = () => {
      const el = getSelectedEl();
      if (!el) { toast('Select a box first.'); return; }
      const copy = clone(el);
      copy.id = 'el_' + Date.now();
      copy.x = Math.min(82, Number(copy.x || 10) + 4);
      copy.y = Math.min(82, Number(copy.y || 10) + 4);
      getActiveSlide().elements.push(copy);
      state.selectedElId = copy.id;
      renderEditor();
      markDirty();
    };
    document.getElementById('btnBringFront').onclick = () => {
      const s = getActiveSlide();
      const idx = s.elements.findIndex((e) => e.id === state.selectedElId);
      if (idx === -1 || idx === s.elements.length - 1) return;
      const [item] = s.elements.splice(idx, 1);
      s.elements.push(item);
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('btnSendBack').onclick = () => {
      const s = getActiveSlide();
      const idx = s.elements.findIndex((e) => e.id === state.selectedElId);
      if (idx <= 0) return;
      const [item] = s.elements.splice(idx, 1);
      s.elements.unshift(item);
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('btnElCenterH').onclick = () => {
      const el = getSelectedEl();
      if (!el) { toast('Select an element on the slide first.'); return; }
      el.x = Math.round(((100 - Number(el.w || 20)) / 2) * 10) / 10;
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('btnElMiddleV').onclick = () => {
      const el = getSelectedEl();
      if (!el) { toast('Select an element on the slide first.'); return; }
      el.y = Math.round(((100 - Number(el.h || 15)) / 2) * 10) / 10;
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('ppMoreShapes').onchange = (e) => {
      const shId = e.target.value;
      e.target.value = '';
      if (!shId) return;
      const shDef = global.SolShapesGallery && global.SolShapesGallery.SHAPES.find((s) => s.id === shId);
      const id = 'sh_' + Date.now();
      getActiveSlide().elements.push({
        id, type: 'shape', shape: shId, x: 32, y: 34,
        w: shId === 'pill' ? 22 : 28, h: shId === 'pill' ? 12 : 26,
        text: (shDef && shDef.name) || 'Shape', fontSize: 15, bold: true,
        color: (shDef && shDef.color) || '#ffffff', bg: (shDef && shDef.bg) || '#0f2b46', align: 'center'
      });
      state.selectedElId = id;
      afterInsert('Shape added');
    };
    document.getElementById('btnPpShapes').onclick = () => {
      global.SolShapesGallery.open((shDef, customLabel) => {
        const id = 'sh_' + Date.now();
        getActiveSlide().elements.push({
          id, type: 'shape', shape: shDef.id, x: 32, y: 34,
          w: shDef.id === 'pill' ? 22 : 28, h: shDef.id === 'pill' ? 12 : 26,
          text: customLabel || shDef.name, fontSize: 15, bold: true,
          color: shDef.color, bg: shDef.bg, align: 'center'
        });
        state.selectedElId = id;
        afterInsert('Shape added');
      }, 'SOLMATES Slides — 18 Shapes Gallery');
    };
    document.getElementById('ppElRotate').onchange = (e) => {
      const el = getSelectedEl();
      if (!el) { toast('Select a box on the slide first.'); return; }
      el.rotate = Number(e.target.value) || 0;
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('ppSlideSizeSelect').onchange = (e) => {
      state.deck.slideSize = e.target.value;
      renderSlideCanvas();
      markDirty();
      toast('Slide size: ' + e.target.value);
    };
    const openChartModal = (editEl = null) => {
      const curType = (editEl && editEl.chartType) || 'column';
      const curTitle = (editEl && editEl.title) || 'Quarterly Revenue (₹ Lakhs)';
      const curLabels = (editEl && Array.isArray(editEl.labels)) ? editEl.labels.join(', ') : 'Q1, Q2, Q3, Q4';
      const curValues = (editEl && Array.isArray(editEl.values)) ? editEl.values.join(', ') : '24, 38, 31, 49';
      showModal(editEl ? 'Edit Slide Chart' : 'Insert Editable Slide Chart', `<div style="display:grid;gap:10px;">
        <div><label style="font-size:12px;font-weight:600;">Chart Type</label>
          <select id="ppChType" class="es-select-mini" style="width:100%;height:34px;margin-top:4px;">
            <option value="column" ${curType==='column'?'selected':''}>Column Chart (Vertical Bars)</option>
            <option value="bar" ${curType==='bar'?'selected':''}>Bar Chart (Horizontal)</option>
            <option value="line" ${curType==='line'?'selected':''}>Line Trend Chart</option>
            <option value="pie" ${curType==='pie'?'selected':''}>Pie Share Chart</option>
            <option value="doughnut" ${curType==='doughnut'?'selected':''}>Doughnut Chart</option>
          </select>
        </div>
        <div><label style="font-size:12px;font-weight:600;">Chart Title</label><input type="text" id="ppChTitle" class="es-input" value="${esc(curTitle)}"></div>
        <div><label style="font-size:12px;font-weight:600;">Labels (comma separated)</label><input type="text" id="ppChLabels" class="es-input" value="${esc(curLabels)}"></div>
        <div><label style="font-size:12px;font-weight:600;">Values (comma separated numbers)</label><input type="text" id="ppChValues" class="es-input" value="${esc(curValues)}"></div>
        <button type="button" class="es-btn es-btn-ppt" id="ppBtnInsChartNow">${editEl ? 'Update Chart' : 'Insert Chart on Slide'}</button>
      </div>`);
      document.getElementById('ppBtnInsChartNow').onclick = () => {
        const chartType = document.getElementById('ppChType').value;
        const title = document.getElementById('ppChTitle').value.trim() || 'Performance Chart';
        const labels = document.getElementById('ppChLabels').value.split(',').map((s) => s.trim()).filter(Boolean);
        const values = document.getElementById('ppChValues').value.split(',').map((s) => parseFloat(s.trim()) || 0);
        if (editEl) {
          editEl.chartType = chartType;
          editEl.title = title;
          editEl.labels = labels;
          editEl.values = values;
        } else {
          const id = 'ch_' + Date.now();
          getActiveSlide().elements.push({ id, type: 'chart', chartType, x: 14, y: 24, w: 72, h: 60, title, labels, values });
          state.selectedElId = id;
        }
        closeModal();
        renderEditor();
        markDirty();
        toast(editEl ? 'Updated chart.' : `Inserted ${chartType} chart onto slide.`);
      };
    };
    openChartModalFn = openChartModal;
    document.getElementById('btnAddSlideChart').onclick = () => openChartModal(null);
    document.getElementById('btnAddSlideTable').onclick = () => {
      const id = 'tb_' + Date.now();
      getActiveSlide().elements.push({ id, type: 'table', x: 8, y: 30, w: 84, h: 36, rows: [['Metric', 'Q1', 'Q2'], ['Revenue', '₹24L', '₹31L'], ['Growth', '+12%', '+29%']] });
      state.selectedElId = id;
      renderEditor();
      markDirty();
    };
    const imgInput = document.getElementById('ppImgInput');
    document.getElementById('btnAddImg').onclick = () => imgInput.click();
    imgInput.onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const id = 'im_' + Date.now();
        getActiveSlide().elements.push({ id, type: 'image', x: 20, y: 22, w: 45, h: 48, src: r.result });
        state.selectedElId = id;
        afterInsert('Picture added');
      };
      r.readAsDataURL(f);
    };

    // Element styling & delete
    document.getElementById('btnDelEl').onclick = () => {
      const s = getActiveSlide();
      if (!state.selectedElId) { toast('Click an element on the slide first.'); return; }
      s.elements = s.elements.filter((e) => e.id !== state.selectedElId);
      state.selectedElId = null;
      renderEditor();
      markDirty();
    };
    document.getElementById('ppSlideBgColor').oninput = (e) => {
      const sl = getActiveSlide();
      sl.bg = e.target.value;
      delete sl.bgImage;
      adjustSlideContrast(sl, sl.bg);
      renderEditor();
      markDirty();
    };
    if (document.getElementById('btnPpBgGallery')) document.getElementById('btnPpBgGallery').onclick = openSlideBgGallery;
    if (document.getElementById('btnPpBgGalleryHome')) document.getElementById('btnPpBgGalleryHome').onclick = openSlideBgGallery;
    document.getElementById('ppThemeSelect').onchange = (e) => {
      const th = global.PptData.THEMES.find((t) => t.id === e.target.value);
      if (!th) return;
      applyThemeToSlide(th, getActiveSlide());
      state.deck.themeId = th.id;
      renderEditor();
      renderThemeSwatches();
      markDirty();
      toast('Theme "' + th.name + '" applied to this slide.');
    };
    const ppFf = document.getElementById('ppFontFamily');
    if (global.SolFontGallery && ppFf) global.SolFontGallery.populateSelect(ppFf);
    ppFf.onchange = (e) => {
      const el = getSelectedEl();
      if (!el) return;
      el.fontFamily = e.target.value;
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('btnPpFontGallery').onclick = () => {
      global.SolFontGallery.open((stack, name) => {
        ppFf.value = stack;
        const el = getSelectedEl();
        if (el) { el.fontFamily = stack; renderSlideCanvas(); markDirty(); toast('Applied font: ' + name); }
        else toast('Select a box on the slide first.');
      }, 'SOLMATES Slides — 59 Visual Fonts');
    };
    document.getElementById('ppFontSize').onchange = (e) => {
      const el = getSelectedEl();
      if (!el) return;
      el.fontSize = Number(e.target.value) || 16;
      renderSlideCanvas();
      markDirty();
    };
    const ppSizeSteps = [8, 10, 12, 14, 16, 18, 20, 24, 26, 28, 32, 38, 44, 54, 72, 96];
    document.getElementById('btnPpFontGrow').onclick = () => {
      const el = getSelectedEl();
      if (!el) return;
      const cur = Number(el.fontSize || 16);
      el.fontSize = ppSizeSteps.find((s) => s > cur) || 96;
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('btnPpFontShrink').onclick = () => {
      const el = getSelectedEl();
      if (!el) return;
      const cur = Number(el.fontSize || 16);
      el.fontSize = ppSizeSteps.slice().reverse().find((s) => s < cur) || 8;
      renderSlideCanvas();
      markDirty();
    };
    document.getElementById('btnElBold').onclick = () => { const el = getSelectedEl(); if (el) { el.bold = !el.bold; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElItalic').onclick = () => { const el = getSelectedEl(); if (el) { el.italic = !el.italic; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElUnderline').onclick = () => { const el = getSelectedEl(); if (el) { el.underline = !el.underline; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElStrike').onclick = () => { const el = getSelectedEl(); if (el) { el.strike = !el.strike; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElShadow').onclick = () => { const el = getSelectedEl(); if (el) { el.shadow = !el.shadow; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElBorder').onclick = () => { const el = getSelectedEl(); if (el) { el.border = !el.border; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElBullets').onclick = () => {
      const el = getSelectedEl();
      if (!el || typeof el.text !== 'string') { toast('Select a text or card box first.'); return; }
      const lines = el.text.split('\n');
      const allBulleted = lines.every((l) => !l.trim() || l.trim().startsWith('•'));
      el.text = lines.map((l) => {
        const t = l.trim();
        if (!t) return l;
        return allBulleted ? t.replace(/^•\s*/, '') : (t.startsWith('•') ? t : '• ' + t);
      }).join('\n');
      renderEditor();
      markDirty();
    };
    document.getElementById('btnElAlignL').onclick = () => { const el = getSelectedEl(); if (el) { el.align = 'left'; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElAlignC').onclick = () => { const el = getSelectedEl(); if (el) { el.align = 'center'; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElAlignR').onclick = () => { const el = getSelectedEl(); if (el) { el.align = 'right'; renderSlideCanvas(); markDirty(); } };
    document.getElementById('ppElTextColor').oninput = (e) => { const el = getSelectedEl(); if (el) { el.color = e.target.value; renderSlideCanvas(); markDirty(); } };
    document.getElementById('ppElBgColor').oninput = (e) => { const el = getSelectedEl(); if (el) { el.bg = e.target.value; renderSlideCanvas(); markDirty(); } };
    document.getElementById('btnElClearBg').onclick = () => { const el = getSelectedEl(); if (el) { el.bg = 'transparent'; renderSlideCanvas(); markDirty(); } };

    const applyThemeAllBtn = document.getElementById('btnApplyThemeAll');
    if (applyThemeAllBtn) applyThemeAllBtn.textContent = 'Apply theme to all slides';
    document.getElementById('btnApplyThemeAll').onclick = () => {
      const selEl = document.getElementById('ppThemeSelect');
      const th = global.PptData.THEMES.find((t) => t.id === state.deck.themeId)
        || global.PptData.THEMES.find((t) => selEl && t.id === selEl.value);
      if (!th) return;
      state.deck.slides.forEach((s) => applyThemeToSlide(th, s));
      state.deck.themeId = th.id;
      renderEditor();
      renderThemeSwatches();
      markDirty();
      toast('Applied theme "' + th.name + '" to all ' + slideCountLabel(state.deck.slides.length) + '.');
    };
    document.getElementById('ppSlideGradSelect').onchange = (e) => {
      if (!e.target.value) return;
      const sl = getActiveSlide();
      sl.bg = e.target.value;
      delete sl.bgImage;
      adjustSlideContrast(sl, sl.bg);
      renderEditor();
      markDirty();
      toast('Applied gradient slide background.');
      e.target.value = '';
    };
    document.getElementById('ppTransitionSelect').onchange = (e) => {
      state.deck.transition = e.target.value;
      getActiveSlide().transition = e.target.value;
      markDirty();
      toast('Slide transition: ' + e.target.value);
    };
    document.getElementById('ppTransDuration').onchange = (e) => {
      state.deck.transDuration = e.target.value;
      getActiveSlide().transDuration = e.target.value;
      markDirty();
      toast(`Transition duration: ${e.target.value}s`);
    };
    document.getElementById('btnApplyTransAll').onclick = () => {
      const tr = document.getElementById('ppTransitionSelect').value;
      const dur = document.getElementById('ppTransDuration').value;
      state.deck.transition = tr;
      state.deck.transDuration = dur;
      state.deck.slides.forEach((s) => { s.transition = tr; s.transDuration = dur; });
      markDirty();
      toast(`Applied "${tr}" transition (${dur}s) to all ${slideCountLabel(state.deck.slides.length)}.`);
    };
    document.getElementById('btnPreviewTransition').onclick = () => {
      const canvas = document.getElementById('ppCanvas');
      const tr = document.getElementById('ppTransitionSelect').value;
      const dur = document.getElementById('ppTransDuration').value;
      if (!canvas || tr === 'none') { toast('Select Fade, Slide, or Zoom transition to preview.'); return; }
      canvas.classList.remove('pp-trans-fade', 'pp-trans-slide', 'pp-trans-zoom');
      void canvas.offsetWidth;
      canvas.style.animationDuration = dur + 's';
      canvas.classList.add('pp-trans-' + tr);
    };
    document.getElementById('ppElAnimSelect').onchange = (e) => {
      const el = getSelectedEl();
      if (!el) { toast('Select a box on the slide first.'); e.target.value = ''; return; }
      el.anim = e.target.value;
      renderSlideCanvas();
      markDirty();
      toast('Box animation: ' + (e.target.value || 'None'));
    };
    document.getElementById('btnPreviewAnim').onclick = () => {
      const slide = getActiveSlide();
      const canvas = document.getElementById('ppCanvas');
      if (!canvas) return;
      const nodes = Array.from(canvas.querySelectorAll('.pp-el'));
      let count = 0;
      (slide.elements || []).forEach((el, idx) => {
        if (!el.anim || el.anim === 'none' || !nodes[idx]) return;
        const n = nodes[idx];
        n.classList.remove('pp-anim-fade', 'pp-anim-fly', 'pp-anim-zoom');
        void n.offsetWidth;
        n.style.animationDelay = (count * 0.25) + 's';
        n.classList.add('pp-anim-' + el.anim);
        count++;
      });
      if (!count) toast('Add an animation (Fade In / Fly / Zoom) to a box first.');
    };
    document.getElementById('btnClearSlideAnims').onclick = () => {
      const slide = getActiveSlide();
      (slide.elements || []).forEach((el) => delete el.anim);
      renderSlideCanvas();
      markDirty();
      toast('Cleared box animations on active slide.');
    };
    const toggleNotesPane = () => {
      const bar = document.getElementById('ppNotesBar');
      if (!bar) return;
      if (global.innerWidth <= 768) {
        const on = bar.classList.toggle('mobile-open');
        bar.style.display = on ? 'flex' : 'none';
        document.getElementById('btnViewNotesToggle')?.classList.toggle('active', on);
        document.getElementById('btnStatusNotes')?.classList.toggle('active', on);
        return;
      }
      const hidden = bar.style.display === 'none';
      bar.style.display = hidden ? 'flex' : 'none';
      document.getElementById('btnViewNotesToggle')?.classList.toggle('active', hidden);
      document.getElementById('btnStatusNotes')?.classList.toggle('active', hidden);
    };
    document.getElementById('btnViewNotesToggle').onclick = toggleNotesPane;
    document.getElementById('btnStatusNotes').onclick = toggleNotesPane;
    document.getElementById('btnStatusSorter').onclick = () => document.getElementById('btnSlideSorter').click();
    document.getElementById('btnStatusPresent').onclick = () => openPresenter(state.activeSlideIdx);
    document.getElementById('btnReviewNotes').onclick = () => {
      const bar = document.getElementById('ppNotesBar');
      if (bar) { bar.classList.add('mobile-open'); bar.style.display = 'flex'; }
      document.getElementById('ppNotesInput')?.focus();
    };
    document.getElementById('btnDeckReviewCheck').onclick = () => {
      const slides = state.deck.slides || [];
      const totalEls = slides.reduce((acc, s) => acc + (s.elements ? s.elements.length : 0), 0);
      const withNotes = slides.filter((s) => s.notes && s.notes.trim()).length;
      const emptySlides = slides.filter((s) => !s.elements || !s.elements.length).length;
      showModal('Deck Audit & Review Summary', `<div style="display:grid;gap:8px;font-size:13px;">
        <div><strong>Deck Title:</strong> ${esc(state.deck.name)}</div>
        <div><strong>Total Slides:</strong> ${slides.length} (${state.deck.slideSize || '16:9'})</div>
        <div><strong>Total Slide Objects:</strong> ${totalEls}</div>
        <div><strong>Slides with Speaker Notes:</strong> ${withNotes} / ${slides.length}</div>
        <div><strong>Blank Slides:</strong> ${emptySlides}</div>
      </div>`);
    };
    document.getElementById('btnDeckTidy').onclick = () => {
      let removed = 0;
      state.deck.slides.forEach((s) => {
        const before = (s.elements || []).length;
        s.elements = (s.elements || []).filter((e) => e.type !== 'text' || (e.text && e.text.trim()));
        removed += before - s.elements.length;
      });
      renderEditor();
      markDirty();
      toast(removed ? `Removed ${removed} empty text box(es).` : 'Deck is already clean (no empty boxes).');
    };
    document.getElementById('btnPpToggleGuides').onclick = (e) => {
      const canvas = document.getElementById('ppCanvas');
      if (!canvas) return;
      const on = canvas.classList.toggle('pp-show-guides');
      e.currentTarget.classList.toggle('active', on);
      toast(on ? 'Slide alignment gridlines ON' : 'Slide alignment gridlines OFF');
    };
    document.getElementById('ppCanvasZoom').onchange = (e) => {
      setZoom(parseFloat(e.target.value) || 1);
    };
    document.getElementById('btnSmartArt').onclick = () => {
      showModal('Insert SmartArt Graphic', `<div style="display:grid;gap:8px;">
        <button type="button" class="es-btn" data-sa="process">3-Step Process Flow (Step 1 → Step 2 → Step 3)</button>
        <button type="button" class="es-btn" data-sa="funnel">4-Stage Sales / Growth Funnel</button>
        <button type="button" class="es-btn" data-sa="pyramid">3-Level Hierarchy Pyramid</button>
        <button type="button" class="es-btn" data-sa="quadrant">2×2 Strategic Matrix Quadrants</button>
      </div>`);
      document.querySelectorAll('[data-sa]').forEach((btn) => {
        btn.onclick = () => {
          const kind = btn.dataset.sa;
          const s = getActiveSlide();
          const t = Date.now();
          if (kind === 'process') {
            s.elements.push(
              { id: 'sa1_' + t, type: 'shape', shape: 'roundRect', x: 6, y: 34, w: 26, h: 28, text: '1. Discover\nAnalyze Goals', fontSize: 15, bold: true, color: '#ffffff', bg: '#2563eb', align: 'center' },
              { id: 'sa2_' + t, type: 'shape', shape: 'roundRect', x: 37, y: 34, w: 26, h: 28, text: '2. Build\nExecute Plan', fontSize: 15, bold: true, color: '#ffffff', bg: '#059669', align: 'center' },
              { id: 'sa3_' + t, type: 'shape', shape: 'roundRect', x: 68, y: 34, w: 26, h: 28, text: '3. Scale\nMeasure ROI', fontSize: 15, bold: true, color: '#ffffff', bg: '#ea580c', align: 'center' }
            );
          } else if (kind === 'funnel') {
            s.elements.push(
              { id: 'sa1_' + t, type: 'shape', shape: 'roundRect', x: 12, y: 24, w: 76, h: 14, text: 'Awareness — 10,000 Leads', fontSize: 14, bold: true, color: '#ffffff', bg: '#1d4ed8', align: 'center' },
              { id: 'sa2_' + t, type: 'shape', shape: 'roundRect', x: 20, y: 41, w: 60, h: 14, text: 'Consideration — 3,200 Demos', fontSize: 14, bold: true, color: '#ffffff', bg: '#059669', align: 'center' },
              { id: 'sa3_' + t, type: 'shape', shape: 'roundRect', x: 28, y: 58, w: 44, h: 14, text: 'Conversion — 960 Closed', fontSize: 14, bold: true, color: '#ffffff', bg: '#ea580c', align: 'center' }
            );
          } else if (kind === 'pyramid') {
            s.elements.push(
              { id: 'sa1_' + t, type: 'shape', shape: 'roundRect', x: 34, y: 24, w: 32, h: 15, text: 'Vision & Strategy', fontSize: 14, bold: true, color: '#ffffff', bg: '#7c3aed', align: 'center' },
              { id: 'sa2_' + t, type: 'shape', shape: 'roundRect', x: 22, y: 42, w: 56, h: 15, text: 'Core Capabilities & Teams', fontSize: 14, bold: true, color: '#ffffff', bg: '#2563eb', align: 'center' },
              { id: 'sa3_' + t, type: 'shape', shape: 'roundRect', x: 10, y: 60, w: 80, h: 15, text: 'Daily Execution Foundation', fontSize: 14, bold: true, color: '#ffffff', bg: '#0f172a', align: 'center' }
            );
          } else {
            s.elements.push(
              { id: 'sa1_' + t, type: 'shape', shape: 'roundRect', x: 8, y: 26, w: 40, h: 24, text: 'Q1: High Impact / Low Effort', fontSize: 14, bold: true, color: '#ffffff', bg: '#059669', align: 'center' },
              { id: 'sa2_' + t, type: 'shape', shape: 'roundRect', x: 52, y: 26, w: 40, h: 24, text: 'Q2: Strategic Bets', fontSize: 14, bold: true, color: '#ffffff', bg: '#2563eb', align: 'center' },
              { id: 'sa3_' + t, type: 'shape', shape: 'roundRect', x: 8, y: 54, w: 40, h: 24, text: 'Q3: Quick Tasks', fontSize: 14, bold: true, color: '#ffffff', bg: '#d97706', align: 'center' },
              { id: 'sa4_' + t, type: 'shape', shape: 'roundRect', x: 52, y: 54, w: 40, h: 24, text: 'Q4: Deprioritize', fontSize: 14, bold: true, color: '#ffffff', bg: '#64748b', align: 'center' }
            );
          }
          closeModal();
          renderEditor();
          markDirty();
          toast('Inserted SmartArt diagram.');
        };
      });
    };
    document.getElementById('btnPpIcons').onclick = () => {
      const icons = ['✓ Verified', '★ Priority', '🚀 Growth', '📈 Trend Up', '🎯 Target', '💡 Key Idea', '⚠️ Watch Out', '₹ Revenue'];
      showModal('Insert Icon Badge', `<div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${icons.map((ic) => `<button type="button" class="es-btn es-btn-sm" data-ppic="${esc(ic)}">${esc(ic)}</button>`).join('')}
      </div>`);
      document.querySelectorAll('[data-ppic]').forEach((b) => {
        b.onclick = () => {
          const id = 'ic_' + Date.now();
          getActiveSlide().elements.push({ id, type: 'shape', shape: 'roundRect', x: 10, y: 68, w: 22, h: 11, text: b.dataset.ppic, fontSize: 14, bold: true, color: '#ffffff', bg: '#0f172a', align: 'center' });
          state.selectedElId = id;
          closeModal();
          renderEditor();
          markDirty();
        };
      });
    };
    document.getElementById('btnSlideFooter').onclick = () => {
      showModal('Slide Footer & Page Numbers', `<div style="display:grid;gap:10px;">
        <div><label style="font-size:12px;font-weight:600;">Footer Text (applied to all slides)</label>
        <input type="text" id="ppFooterTextVal" class="es-input" value="Confidential • SOLMATES Deck"></div>
        <button type="button" class="es-btn es-btn-ppt" id="btnApplyFooterAll">Apply Footer &amp; Slide Numbers</button>
      </div>`);
      document.getElementById('btnApplyFooterAll').onclick = () => {
        const fTxt = document.getElementById('ppFooterTextVal').value.trim();
        state.deck.slides.forEach((s, idx) => {
          s.elements = (s.elements || []).filter((e) => !String(e.id).startsWith('ftr_master_'));
          s.elements.push({
            id: 'ftr_master_' + idx, type: 'text', x: 4, y: 90, w: 92, h: 8,
            text: `${fTxt}    |    Slide ${idx + 1} of ${state.deck.slides.length}`,
            fontSize: 11, bold: false, color: '#94a3b8', bg: 'transparent', align: 'right'
          });
        });
        closeModal();
        renderEditor();
        markDirty();
        toast('Applied Footer & Slide Numbers to all slides.');
      };
    };

    let laserOn = false;
    document.getElementById('btnPresLaser').onclick = (e) => {
      laserOn = !laserOn;
      e.currentTarget.classList.toggle('active', laserOn);
      const ov = document.getElementById('ppPresenterOverlay');
      const dot = document.getElementById('ppLaserDot');
      if (ov) ov.classList.toggle('pp-laser-active', laserOn);
      if (dot) dot.style.display = laserOn ? 'block' : 'none';
    };
    document.getElementById('ppPresenterOverlay').addEventListener('pointermove', (e) => {
      if (!laserOn) return;
      const dot = document.getElementById('ppLaserDot');
      if (dot) { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px'; }
    });
    let presTouchX = null;
    document.getElementById('ppPresenterOverlay').addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) presTouchX = e.touches[0].clientX;
    }, { passive: true });
    document.getElementById('ppPresenterOverlay').addEventListener('touchend', (e) => {
      if (presTouchX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - presTouchX;
      presTouchX = null;
      if (Math.abs(dx) > 48) {
        state._presSwipeTs = Date.now();
        if (dx < 0) state.presenterIdx++;
        else state.presenterIdx--;
        renderPresenterSlide();
      }
    }, { passive: true });
    const ppFrBtn = document.getElementById('btnPpFindReplace');
    if (ppFrBtn) {
      ppFrBtn.onclick = () => {
        showModal('Find &amp; Replace Across Deck', `<div style="display:grid;gap:10px;">
          <input type="text" id="ppFrFind" class="es-input" placeholder="Find text...">
          <input type="text" id="ppFrReplace" class="es-input" placeholder="Replace with...">
          <button type="button" class="es-btn es-btn-ppt" id="ppBtnDoFr">Replace All Across All Slides</button>
        </div>`);
        document.getElementById('ppBtnDoFr').onclick = () => {
          const f = document.getElementById('ppFrFind').value;
          const r = document.getElementById('ppFrReplace').value;
          if (!f) { toast('Enter text to find.'); return; }
          const rx = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          let count = 0;
          state.deck.slides.forEach((s) => {
            (s.elements || []).forEach((el) => {
              if (typeof el.text === 'string' && rx.test(el.text)) {
                rx.lastIndex = 0;
                el.text = el.text.replace(rx, () => { count++; return r; });
              }
              if (el.type === 'table' && Array.isArray(el.rows)) {
                el.rows.forEach((row, ri) => row.forEach((cell, ci) => {
                  const str = String(cell || '');
                  if (rx.test(str)) { rx.lastIndex = 0; row[ci] = str.replace(rx, () => { count++; return r; }); }
                }));
              }
            });
          });
          closeModal();
          renderEditor();
          if (count) markDirty();
          toast(count ? `Replaced ${count} occurrence(s) across deck.` : 'No matches found.');
        };
      };
    }
    document.getElementById('btnSlideSorter').onclick = () => {
      showModal('Slide Sorter View (Click slide to edit)', '<div id="ppSorterGrid" class="pp-sorter-grid"></div>');
      const grid = document.getElementById('ppSorterGrid');
      state.deck.slides.forEach((s, idx) => {
        const card = document.createElement('div');
        card.style.display = 'grid';
        card.style.gap = '4px';
        card.appendChild(renderSlidePreviewNode(s, 1, () => {
          state.activeSlideIdx = idx;
          state.selectedElId = null;
          closeModal();
          renderEditor();
        }));
        const lbl = document.createElement('div');
        lbl.style.fontSize = '11.5px';
        lbl.style.fontWeight = '700';
        lbl.textContent = 'Slide ' + (idx + 1);
        card.appendChild(lbl);
        grid.appendChild(card);
      });
    };

    document.getElementById('ppNotesInput').addEventListener('input', (e) => {
      getActiveSlide().notes = e.target.value;
      markDirty();
    });

    // Presenter controls
    document.getElementById('btnPresPrev').onclick = () => { state.presenterIdx--; renderPresenterSlide(); };
    document.getElementById('btnPresNext').onclick = () => { state.presenterIdx++; renderPresenterSlide(); };
    document.getElementById('btnPresExit').onclick = closePresenter;
    const presOverlayEl = document.getElementById('ppPresenterOverlay');
    if (presOverlayEl && !presOverlayEl.dataset.tapBound) {
      presOverlayEl.dataset.tapBound = '1';
      presOverlayEl.addEventListener('click', (e) => {
        if (!presOverlayEl.classList.contains('open')) return;
        if (state._presSwipeTs && Date.now() - state._presSwipeTs < 450) return;
        if (e.target.closest && e.target.closest('button, a, input, select, textarea, #ppPresNotes, #ppPresCounter, #ppPresTimer')) return;
        if (e.clientX >= global.innerWidth / 2) state.presenterIdx++;
        else state.presenterIdx--;
        renderPresenterSlide();
      });
      global.addEventListener('resize', () => {
        if (presOverlayEl.classList.contains('open')) renderPresenterSlide();
      });
    }
    global.addEventListener('keydown', (e) => {
      const overlay = document.getElementById('ppPresenterOverlay');
      if (overlay && overlay.classList.contains('open')) {
        if (e.key === 'ArrowRight' || e.key === ' ') { state.presenterIdx++; renderPresenterSlide(); }
        else if (e.key === 'ArrowLeft') { state.presenterIdx--; renderPresenterSlide(); }
        else if (e.key === 'Escape') closePresenter();
        return;
      }
      if (state.activeView === 'editor') {
        const ae = document.activeElement;
        const isTyping = ae && (ae.isContentEditable || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT');
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveCurrentDeck(false); return; }
        if (e.key === 'F5') { e.preventDefault(); openPresenter(0); return; }
        if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoDeck(); return; }
        if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redoDeck(); return; }
        if (state.selectedElId && (e.key === 'Delete' || e.key === 'Backspace') && !isTyping) {
          e.preventDefault();
          const s = getActiveSlide();
          s.elements = s.elements.filter((item) => item.id !== state.selectedElId);
          state.selectedElId = null;
          renderEditor();
          markDirty();
          toast('Box removed.');
        }
      }
    });

    const canvasEl = document.getElementById('ppCanvas');
    if (canvasEl) {
      canvasEl.addEventListener('pointerdown', (e) => {
        if (e.target === canvasEl) {
          state.selectedElId = null;
          canvasEl.querySelectorAll('.pp-el.selected').forEach((n) => n.classList.remove('selected'));
          renderQuickActionBar(null);
        }
      });
      let ppLongPress = null;
      canvasEl.addEventListener('touchstart', (ev) => {
        if (ev.touches.length !== 1) return;
        const t = ev.touches[0];
        const target = ev.target;
        clearTimeout(ppLongPress);
        ppLongPress = setTimeout(() => {
          target.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY
          }));
        }, 540);
      }, { passive: true });
      canvasEl.addEventListener('touchmove', () => clearTimeout(ppLongPress), { passive: true });
      canvasEl.addEventListener('touchend', () => clearTimeout(ppLongPress), { passive: true });
      let ppMenu = document.getElementById('ppCtxMenu');
      if (!ppMenu) {
        ppMenu = document.createElement('div');
        ppMenu.id = 'ppCtxMenu';
        ppMenu.className = 'es-ctx-menu';
        document.body.appendChild(ppMenu);
        document.addEventListener('click', () => ppMenu.classList.remove('open'));
      }
      canvasEl.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const elNode = e.target.closest ? e.target.closest('.pp-el') : null;
        if (elNode) {
          const allNodes = Array.from(canvasEl.querySelectorAll('.pp-el'));
          const idx = allNodes.indexOf(elNode);
          const slide = getActiveSlide();
          if (idx >= 0 && slide.elements[idx]) {
            state.selectedElId = slide.elements[idx].id;
            allNodes.forEach((n) => n.classList.toggle('selected', n === elNode));
            syncRibbonWithSelection();
          }
        }
        const el = getSelectedEl();
        const items = [];
        if (el && el.type === 'table') {
          items.push(['addRow', '+ Insert Table Row', ''], ['delRow', '- Delete Table Row', ''], ['addCol', '+ Insert Table Col', ''], ['delCol', '- Delete Table Col', ''], 'sep');
        }
        if (el) {
          items.push(['dup', '⧉ Duplicate Box / Shape', ''], ['front', 'Bring to Front', ''], ['back', 'Send to Back', ''], ['centerH', 'Center Horizontally', ''], ['middleV', 'Middle Vertically', ''], ['border', 'Toggle Border', ''], ['del', '✕ Delete Box', 'Del'], 'sep');
        }
        items.push(['addText', '+ Add Text Box', ''], ['addShape', '+ Add Shape (18)', ''], ['addTable', '+ Add Table', ''], ['newSlide', '+ New Slide', ''], ['dupSlide', 'Duplicate Active Slide', '']);
        ppMenu.innerHTML = items.map((it) => it === 'sep'
          ? '<div class="es-ctx-sep"></div>'
          : `<button type="button" class="es-ctx-item" data-pctx="${it[0]}"><span>${it[1]}</span><span style="opacity:0.55;font-size:11px;">${it[2]}</span></button>`
        ).join('');
        ppMenu.querySelectorAll('[data-pctx]').forEach((b) => {
          b.onclick = () => {
            const a = b.dataset.pctx;
            ppMenu.classList.remove('open');
            if (['addRow', 'delRow', 'addCol', 'delCol'].includes(a) && el) mutateSlideTable(el, a);
            else if (a === 'dup') document.getElementById('btnDupEl')?.click();
            else if (a === 'front') document.getElementById('btnBringFront')?.click();
            else if (a === 'back') document.getElementById('btnSendBack')?.click();
            else if (a === 'centerH') document.getElementById('btnElCenterH')?.click();
            else if (a === 'middleV') document.getElementById('btnElMiddleV')?.click();
            else if (a === 'border') document.getElementById('btnElBorder')?.click();
            else if (a === 'del') document.getElementById('btnDelEl')?.click();
            else if (a === 'addText') document.getElementById('btnAddText')?.click();
            else if (a === 'addShape') document.getElementById('btnPpShapes')?.click();
            else if (a === 'addTable') document.getElementById('btnAddSlideTable')?.click();
            else if (a === 'newSlide') document.getElementById('btnNewSlide')?.click();
            else if (a === 'dupSlide') document.getElementById('btnDupSlide')?.click();
          };
        });
        ppMenu.style.left = Math.min(window.innerWidth - 215, e.clientX) + 'px';
        ppMenu.style.top = Math.min(window.innerHeight - 360, e.clientY) + 'px';
        ppMenu.classList.add('open');
      });
    }

    const searchInput = document.getElementById('ppAssistantSearch');
    if (searchInput) searchInput.addEventListener('input', () => renderAssistantFinder(searchInput.value));

    const paneBtn = document.getElementById('btnPpQuickAssist');
    const closePaneBtn = document.getElementById('btnClosePpPane');
    const sidePane = document.getElementById('ppSidePane');
    if (paneBtn && sidePane) {
      paneBtn.onclick = () => {
        renderSidePane();
        sidePane.classList.toggle('open');
      };
    }
    if (closePaneBtn && sidePane) closePaneBtn.onclick = () => sidePane.classList.remove('open');

    // Zoom controls (added in slides.html; guarded if absent)
    const zoomInBtn = document.getElementById('ppZoomIn');
    const zoomOutBtn = document.getElementById('ppZoomOut');
    const zoomFitBtn = document.getElementById('ppZoomFit');
    if (zoomInBtn) zoomInBtn.onclick = () => setZoom(state.zoom + 0.1);
    if (zoomOutBtn) zoomOutBtn.onclick = () => setZoom(state.zoom - 0.1);
    if (zoomFitBtn) zoomFitBtn.onclick = () => setZoom(1);
    setZoom(state.zoom || 1);

    // Pinch-to-zoom on the stage (two fingers only)
    const stageEl = document.getElementById('ppStage')
      || document.querySelector('.pp-stage')
      || (document.getElementById('ppCanvas') && document.getElementById('ppCanvas').parentElement);
    if (stageEl && !stageEl.dataset.pinchBound) {
      stageEl.dataset.pinchBound = '1';
      let pinchDist = null;
      let pinchZoom = 1;
      const distOf = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      stageEl.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
          pinchDist = distOf(e.touches);
          pinchZoom = state.zoom || 1;
        }
      }, { passive: true });
      stageEl.addEventListener('touchmove', (e) => {
        if (e.touches.length === 2 && pinchDist) {
          e.preventDefault();
          setZoom(pinchZoom * (distOf(e.touches) / pinchDist));
        }
      }, { passive: false });
      const endPinch = (e) => { if (!e.touches || e.touches.length < 2) pinchDist = null; };
      stageEl.addEventListener('touchend', endPinch, { passive: true });
      stageEl.addEventListener('touchcancel', endPinch, { passive: true });
    }

    // Search clear buttons (guarded; target via data-target / data-clear-target or sibling input)
    document.querySelectorAll('[data-pp-clear-search], [data-clear-target], .pp-search-clear, #ppTplSearchClear, #ppHomeSearchClear, #ppAssistantSearchClear').forEach((btn) => {
      if (btn.dataset.clearBound) return;
      btn.dataset.clearBound = '1';
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.ppClearSearch || btn.dataset.clearTarget || btn.dataset.target;
        let input = targetId ? document.getElementById(targetId) : null;
        if (!input && btn.parentElement) input = btn.parentElement.querySelector('input[type="search"], input[type="text"], input');
        if (!input) {
          if (btn.id === 'ppTplSearchClear') input = document.getElementById('ppTplSearch');
          else if (btn.id === 'ppHomeSearchClear') input = document.getElementById('ppHomeSearch');
          else if (btn.id === 'ppAssistantSearchClear') input = document.getElementById('ppAssistantSearch');
        }
        if (input) {
          input.value = '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.focus();
        }
      });
    });

    // Download buttons in the More menu (guarded)
    document.querySelectorAll('[data-pp-download], #ppMoreDownload, #btnPpDownloadMore, #btnPpMoreDownload').forEach((btn) => {
      if (btn.dataset.downloadBound) return;
      btn.dataset.downloadBound = '1';
      btn.addEventListener('click', async () => {
        closeMobileSheet();
        try {
          await downloadDeckObject(state.deck);
        } catch (err) {
          toast('Download failed: ' + err.message, 'error');
        }
      });
    });

    // Navbar back button (guarded)
    document.querySelectorAll('[data-pp-back], #ppNavBack, #ppBackBtn, #btnPpBack').forEach((btn) => {
      if (btn.dataset.backBound) return;
      btn.dataset.backBound = '1';
      btn.addEventListener('click', () => {
        if (state.activeView !== 'dashboard') switchView('dashboard');
      });
    });

    renderThemeSwatches();
  }

  async function init() {
    if (global.lucide && global.lucide.createIcons) global.lucide.createIcons();
    const noticeEl = document.getElementById('ppStorageNotice');
    if (noticeEl && global.PptStorage) {
      const notice = String(global.PptStorage.getStorageNotice() || '');
      noticeEl.textContent = /indexeddb/i.test(notice) ? 'Presentations are saved on this device.' : notice;
    }

    const themeSel = document.getElementById('ppThemeSelect');
    if (themeSel) {
      themeSel.innerHTML = global.PptData.THEMES.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
    }
    renderThemeSwatches();

    bindUi();
    renderAssistantFinder('');
    renderGenerators();
    renderTemplates();
    renderLearn();

    let restored = false;
    try {
      const savedQuiz = await global.PptStorage.getMeta('quizProgress');
      if (savedQuiz) state.quizProgress = savedQuiz;
      const lastId = await global.PptStorage.getMeta('lastActiveDeckId');
      if (lastId) {
        const deck = await global.PptStorage.getDeck(lastId);
        if (deck && Array.isArray(deck.slides) && deck.slides.length) {
          state.deck = deck;
          document.getElementById('ppDeckNameInput').value = deck.name;
          restored = true;
        }
      }
    } catch (e) {}

    if (!restored) {
      // Blank scratch deck only in memory. Persisting a seed here made the
      // last recent item undeletable: it came back on every reload.
      resetToBlankDeck();
    }

    const startDirect = new URLSearchParams(global.location.search).get('open') === 'editor';
    const hashView = String(global.location.hash || '').replace(/^#/, '');
    const initialView = (hashView && document.getElementById('view-' + hashView))
      ? hashView
      : (startDirect ? 'editor' : 'dashboard');
    switchView(initialView, 'home');
    state._lastSnap = JSON.stringify({ slides: state.deck.slides, activeSlideIdx: state.activeSlideIdx });
    setSaveStatus(state.deck.id ? 'Saved' : 'Ready', false);
    renderQuiz();
    renderHomeTemplates('');
    renderRecentDecks();
    const homeSearch = document.getElementById('ppHomeSearch');
    if (homeSearch && !homeSearch.dataset.bound) {
      homeSearch.dataset.bound = '1';
      homeSearch.addEventListener('input', () => {
        renderHomeTemplates(homeSearch.value);
        renderRecentDecks(homeSearch.value);
      });
    }
  }

  // Home starters (School/College/Seminar/Viva): open the templates view
  // pre-filtered, resetting any previously selected category chip so the
  // search is not silently narrowed by an old category.
  function openTemplateSearch(query) {
    activeTplCat = 'ALL';
    const searchEl = document.getElementById('ppTplSearch');
    if (searchEl) {
      searchEl.value = query || '';
      const clearBtn = searchEl.parentElement && searchEl.parentElement.querySelector('.pp-search-clear');
      if (clearBtn) clearBtn.hidden = !searchEl.value;
    }
    switchView('templates');
    renderTemplates();
  }

  global.ppApp = {
    switchView,
    openTemplateSearch,
    setAssistantTab,
    openChartEditor: (el) => openChartModalFn && openChartModalFn(el),
    openPresenterFromStart: () => openPresenter(0),
    downloadTemplate: (tplId) => {
      const tpl = global.PptData.TEMPLATES.find((t) => t.id === tplId);
      if (tpl) downloadTemplate(tpl);
    },
    previewTemplate: (tplId) => {
      const tpl = global.PptData.TEMPLATES.find((t) => t.id === tplId);
      if (tpl) openTemplatePreview(tpl);
    },
    loadDeck: async (id) => {
      const deck = await global.PptStorage.getDeck(id);
      if (!deck) { toast('Deck not found.', 'error'); return; }
      state.deck = deck;
      state.activeSlideIdx = 0;
      state.selectedElId = null;
      document.getElementById('ppDeckNameInput').value = deck.name;
      await global.PptStorage.saveMeta('lastActiveDeckId', deck.id);
      setSaveStatus('Saved', false);
      switchView('editor');
      toast('Opened "' + deck.name + '"');
    },
    renameDeck: async (id) => {
      const d = await global.PptStorage.getDeck(id);
      if (!d) return;
      showModal('Rename Presentation', `<div style="display:grid;gap:10px;">
        <input type="text" id="ppRenameVal" class="es-input" value="${esc(d.name)}">
        <button type="button" class="es-btn es-btn-ppt" id="ppBtnDoRename">Save Name</button>
      </div>`);
      document.getElementById('ppBtnDoRename').onclick = async () => {
        const nv = document.getElementById('ppRenameVal').value.trim();
        if (!nv) return;
        d.name = nv;
        await global.PptStorage.saveDeck(d);
        if (state.deck.id === id) {
          state.deck.name = nv;
          document.getElementById('ppDeckNameInput').value = nv;
        }
        closeModal();
        renderRecentDecks();
        toast('Presentation renamed.');
      };
    },
    duplicateDeck: async (id) => {
      await global.PptStorage.duplicateDeck(id);
      renderRecentDecks();
      toast('Presentation duplicated.');
    },
    deleteDeck: async (id, deckName) => {
      let name = deckName;
      if (!name) { try { const found = await global.PptStorage.getDeck(id); name = found && found.name; } catch (e) {} }
      showModal('Delete Presentation?', `<p style="font-size:13px;margin:0 0 12px;">Delete \u201c${esc(name || 'Untitled Presentation')}\u201d permanently from this device?</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="es-btn es-btn-sm" onclick="document.getElementById('ppModalBackdrop').classList.remove('open')">Cancel</button>
          <button type="button" class="es-btn es-btn-sm es-btn-danger" id="ppConfirmDel">Delete</button>
        </div>`);
      document.getElementById('ppConfirmDel').onclick = async () => {
        const wasCurrent = state.deck.id === id;
        if (wasCurrent) clearTimeout(state.autoSaveTimer); // pending autosave must not resurrect it
        await global.PptStorage.deleteDeck(id);
        closeModal();
        if (wasCurrent) resetToBlankDeck();
        try {
          const lastId = await global.PptStorage.getMeta('lastActiveDeckId');
          if (lastId === id) await global.PptStorage.saveMeta('lastActiveDeckId', null);
        } catch (e) {}
        await renderRecentDecks();
        toast('Presentation deleted.');
      };
    },
    openTemplate: (tplId) => {
      const tpl = global.PptData.TEMPLATES.find((t) => t.id === tplId);
      if (!tpl) return;
      createNewDeck(tpl.name, clone(tpl.slides));
      switchView('editor');
      toast('Loaded template: ' + tpl.name);
    },
    insertAssistantSlide: (taskId) => {
      const task = global.PptData.ASSISTANT_TASKS.find((t) => t.id === taskId);
      if (!task) return;
      const newSlide = clone(task.slide);
      newSlide.id = 'sl_' + Date.now();
      state.deck.slides.splice(state.activeSlideIdx + 1, 0, newSlide);
      state.activeSlideIdx++;
      state.selectedElId = null;
      switchView('editor');
      markDirty();
      toast('Inserted "' + task.title + '" into deck.');
    },
    runGenerator: (genId) => {
      const gen = global.PptData.GENERATORS.find((g) => g.id === genId);
      const card = document.querySelector(`[data-pgen-id="${genId}"]`);
      if (!gen || !card) return;
      const vals = {};
      card.querySelectorAll('[data-pgfield]').forEach((i) => { vals[i.dataset.pgfield] = i.value; });
      const newSlide = gen.buildSlide(vals);
      newSlide.id = 'sl_' + Date.now();
      state.deck.slides.splice(state.activeSlideIdx + 1, 0, newSlide);
      state.activeSlideIdx++;
      state.selectedElId = null;
      switchView('editor');
      markDirty();
      toast('Generated custom slide.');
    },
    answerQuiz: async (qIdx, oIdx) => {
      state.quizProgress['q_' + qIdx] = oIdx;
      try { await global.PptStorage.saveMeta('quizProgress', state.quizProgress); } catch (e) {}
      renderQuiz();
    },
    startChallenge: (cid) => {
      const ch = global.PptData.QUIZ_CHALLENGES.find((c) => c.id === cid);
      if (!ch) return;
      state.activeChallenge = ch;
      const b = document.getElementById('ppChallengeBanner');
      const t = document.getElementById('ppChallengeText');
      if (b && t) {
        t.innerHTML = '<strong>' + esc(ch.title) + ':</strong> ' + esc(ch.instruction);
        b.style.display = 'flex';
      }
      switchView('editor');
    },
    checkChallenge: () => {
      if (!state.activeChallenge) return;
      const res = state.activeChallenge.check(state.deck, getActiveSlide());
      toast(res.msg, res.passed ? 'ok' : 'error');
    }
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
