/**
 * SOLMATES Office Shared Visual Shapes Gallery (18 Vector Shapes across Docs, Sheets & Slides)
 */
(function (global) {
  const SHAPES = [
    { id: 'roundRect', name: 'Rounded Box', cat: 'Basic', bg: '#1d4ed8', color: '#ffffff', radius: '12px', clip: '' },
    { id: 'rect', name: 'Rectangle', cat: 'Basic', bg: '#0f2b46', color: '#ffffff', radius: '0px', clip: '' },
    { id: 'ellipse', name: 'Circle / Oval', cat: 'Basic', bg: '#059669', color: '#ffffff', radius: '50%', clip: '' },
    { id: 'pill', name: 'Pill Badge', cat: 'Basic', bg: '#7c3aed', color: '#ffffff', radius: '999px', clip: '' },
    { id: 'triangle', name: 'Triangle', cat: 'Basic', bg: '#ea580c', color: '#ffffff', radius: '0px', clip: 'polygon(50% 4%, 4% 96%, 96% 96%)' },
    { id: 'diamond', name: 'Diamond', cat: 'Basic', bg: '#0891b2', color: '#ffffff', radius: '0px', clip: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' },
    { id: 'pentagon', name: 'Pentagon', cat: 'Basic', bg: '#4f46e5', color: '#ffffff', radius: '0px', clip: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)' },
    { id: 'hexagon', name: 'Hexagon', cat: 'Basic', bg: '#0d9488', color: '#ffffff', radius: '0px', clip: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)' },

    { id: 'rightArrow', name: 'Right Arrow', cat: 'Arrows', bg: '#2563eb', color: '#ffffff', radius: '0px', clip: 'polygon(0% 22%, 68% 22%, 68% 0%, 100% 50%, 68% 100%, 68% 78%, 0% 78%)' },
    { id: 'leftArrow', name: 'Left Arrow', cat: 'Arrows', bg: '#0f766e', color: '#ffffff', radius: '0px', clip: 'polygon(32% 0%, 32% 22%, 100% 22%, 100% 78%, 32% 78%, 32% 100%, 0% 50%)' },
    { id: 'doubleArrow', name: 'Two-Way Arrow', cat: 'Arrows', bg: '#d97706', color: '#ffffff', radius: '0px', clip: 'polygon(24% 0%, 24% 25%, 76% 25%, 76% 0%, 100% 50%, 76% 100%, 76% 75%, 24% 75%, 24% 100%, 0% 50%)' },
    { id: 'chevron', name: 'Process Step', cat: 'Arrows', bg: '#1e3a8a', color: '#ffffff', radius: '0px', clip: 'polygon(0% 0%, 80% 0%, 100% 50%, 80% 100%, 0% 100%, 18% 50%)' },

    { id: 'star5', name: '5-Point Star', cat: 'Stars', bg: '#eab308', color: '#0f172a', radius: '0px', clip: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' },
    { id: 'badgeSeal', name: 'Award Burst', cat: 'Stars', bg: '#dc2626', color: '#ffffff', radius: '0px', clip: 'polygon(50% 0%, 63% 15%, 82% 8%, 85% 28%, 100% 40%, 88% 57%, 95% 76%, 75% 82%, 68% 100%, 50% 90%, 32% 100%, 25% 82%, 5% 76%, 12% 57%, 0% 40%, 15% 28%, 18% 8%, 37% 15%)' },
    { id: 'ribbon', name: 'Banner Tag', cat: 'Stars', bg: '#0f2b46', color: '#f8fafc', radius: '4px', clip: 'polygon(0% 0%, 100% 0%, 94% 50%, 100% 100%, 0% 100%, 6% 50%)' },
    { id: 'shield', name: 'Shield Badge', cat: 'Stars', bg: '#15803d', color: '#ffffff', radius: '0px', clip: 'polygon(50% 0%, 96% 18%, 86% 68%, 50% 100%, 14% 68%, 4% 18%)' },

    { id: 'callout', name: 'Note Callout', cat: 'Callouts', bg: '#eff6ff', color: '#1e3a8a', radius: '10px', clip: '', border: '2px solid #2563eb' },
    { id: 'frameBox', name: 'Outline Frame', cat: 'Callouts', bg: 'transparent', color: '#0f2b46', radius: '8px', clip: '', border: '2.5px dashed #0f2b46' }
  ];

  const PALETTES = [
    { id: 'auto', name: 'Auto Colorful', bg: '', color: '' },
    { id: 'navy', name: 'Executive Navy', bg: '#0f2b46', color: '#ffffff' },
    { id: 'blue', name: 'Royal Blue', bg: '#2563eb', color: '#ffffff' },
    { id: 'emerald', name: 'Emerald Green', bg: '#059669', color: '#ffffff' },
    { id: 'orange', name: 'Vibrant Orange', bg: '#ea580c', color: '#ffffff' },
    { id: 'purple', name: 'Royal Purple', bg: '#7c3aed', color: '#ffffff' },
    { id: 'rose', name: 'Ruby Rose', bg: '#e11d48', color: '#ffffff' },
    { id: 'amber', name: 'Warm Amber', bg: '#f59e0b', color: '#0f172a' },
    { id: 'teal', name: 'Modern Teal', bg: '#0d9488', color: '#ffffff' },
    { id: 'dark', name: 'Charcoal Dark', bg: '#1e293b', color: '#f8fafc' }
  ];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function applyPalette(sh, pal) {
    if (!pal || pal.id === 'auto' || !pal.bg) return sh;
    return Object.assign({}, sh, {
      bg: sh.id === 'frameBox' ? 'transparent' : pal.bg,
      color: sh.id === 'frameBox' ? pal.bg : pal.color,
      border: sh.border ? ('2.5px solid ' + pal.bg) : ''
    });
  }

  function renderShapeThumb(sh) {
    const isTri = sh.id === 'triangle';
    const style = [
      'width:72px;height:44px;display:flex;justify-content:center;font-size:10px;font-weight:700;text-align:center;line-height:1.15;',
      isTri ? 'align-items:flex-end;padding:0 4px 5px;' : 'align-items:center;padding:4px;',
      `background:${sh.bg};color:${sh.color};border-radius:${sh.radius || '0px'};`,
      sh.clip ? `clip-path:${sh.clip};` : '',
      sh.border ? `border:${sh.border};` : ''
    ].join('');
    return `<div style="${style}">${esc(isTri ? 'Tri' : sh.name.split(' ')[0])}</div>`;
  }

  function buildDocShapeHtml(sh, customText) {
    const label = customText || sh.name;
    const style = [
      'display:inline-flex;align-items:center;justify-content:center;min-width:150px;min-height:74px;padding:12px 18px;margin:8px 10px 8px 0;font-weight:700;font-size:14px;text-align:center;vertical-align:middle;',
      `background:${sh.bg};color:${sh.color};border-radius:${sh.radius || '0px'};`,
      sh.clip ? `clip-path:${sh.clip};padding:18px 26px;` : '',
      sh.border ? `border:${sh.border};` : ''
    ].join('');
    return `<div class="wd-shape-block" style="${style}" data-wd-shape="${esc(sh.id)}">${esc(label)}</div>`;
  }

  function open(onPick, title) {
    let backdrop = document.getElementById('solShapeModal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'solShapeModal';
      backdrop.className = 'es-modal-backdrop';
      backdrop.innerHTML = `<div class="es-modal" style="max-width:720px;">
        <div class="es-modal-head">
          <h3 id="solShapeTitle">Shapes Gallery (18 Vector Shapes)</h3>
          <button type="button" id="solShapeClose" class="es-btn es-btn-sm">Close</button>
        </div>
        <div class="es-modal-body" style="display:grid;gap:10px;">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label style="font-size:12px;font-weight:600;">Shape Text Label:</label>
            <input type="text" id="solShapeLabelInp" class="es-search-input" style="flex:1;min-width:160px;padding:6px 10px;" placeholder="Optional custom label inside shape...">
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span style="font-size:11.5px;font-weight:700;color:var(--es-muted);">Color Theme:</span>
            <div id="solShapePalettes" style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;"></div>
          </div>
          <div id="solShapeCats" class="es-pill-tabs"></div>
          <div id="solShapeGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(125px,1fr));gap:8px;max-height:340px;overflow-y:auto;"></div>
        </div>
      </div>`;
      document.body.appendChild(backdrop);
      backdrop.querySelector('#solShapeClose').onclick = () => backdrop.classList.remove('open');
      backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.classList.remove('open'); };
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.classList.contains('open')) backdrop.classList.remove('open');
      });
    }
    document.getElementById('solShapeTitle').textContent = title || 'Insert Visual Shape (18 Shapes)';
    backdrop.classList.add('open');

    let activeCat = 'ALL';
    let activePalId = 'auto';
    const cats = ['ALL', 'Basic', 'Arrows', 'Stars', 'Callouts'];
    function draw() {
      const palHost = document.getElementById('solShapePalettes');
      if (palHost) {
        palHost.innerHTML = PALETTES.map((p) => {
          const dot = p.id === 'auto'
            ? 'background:linear-gradient(135deg,#2563eb,#059669,#ea580c);'
            : `background:${p.bg};`;
          const act = activePalId === p.id ? 'border:2px solid #0f2b46;box-shadow:0 0 0 2px rgba(37,99,235,0.28);' : 'border:1px solid var(--es-border-strong);';
          return `<button type="button" data-shpal="${p.id}" title="${esc(p.name)}" style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:99px;background:var(--es-surface);color:var(--es-text);font-size:11px;font-weight:600;cursor:pointer;${act}"><span style="width:12px;height:12px;border-radius:50%;${dot}display:inline-block;"></span>${p.id === 'auto' ? 'Auto' : ''}</button>`;
        }).join('');
        palHost.querySelectorAll('[data-shpal]').forEach((b) => {
          b.onclick = () => { activePalId = b.dataset.shpal; draw(); };
        });
      }
      document.getElementById('solShapeCats').innerHTML = cats.map((c) =>
        `<button type="button" class="es-pill-tab ${activeCat === c ? 'active' : ''}" data-shcat="${c}">${c === 'ALL' ? 'All (' + SHAPES.length + ')' : c}</button>`
      ).join('');
      document.getElementById('solShapeCats').querySelectorAll('[data-shcat]').forEach((b) => {
        b.onclick = () => { activeCat = b.dataset.shcat; draw(); };
      });
      const pal = PALETTES.find((x) => x.id === activePalId) || PALETTES[0];
      const items = SHAPES.filter((s) => activeCat === 'ALL' || s.cat === activeCat).map((s) => applyPalette(s, pal));
      const grid = document.getElementById('solShapeGrid');
      grid.innerHTML = items.map((s) => `<button type="button" class="es-btn" style="flex-direction:column;align-items:center;justify-content:center;padding:10px 6px;height:auto;gap:6px;" data-shpick="${esc(s.id)}">
        ${renderShapeThumb(s)}
        <span style="font-size:11px;font-weight:600;">${esc(s.name)}</span>
      </button>`).join('');
      grid.querySelectorAll('[data-shpick]').forEach((b) => {
        b.onclick = () => {
          const baseSh = SHAPES.find((x) => x.id === b.dataset.shpick);
          const sh = baseSh ? applyPalette(baseSh, pal) : null;
          const customLabel = (document.getElementById('solShapeLabelInp')?.value || '').trim();
          backdrop.classList.remove('open');
          if (sh && onPick) onPick(sh, customLabel);
        };
      });
    }
    draw();
  }

  global.SolShapesGallery = {
    SHAPES,
    buildDocShapeHtml,
    open
  };
})(window);
