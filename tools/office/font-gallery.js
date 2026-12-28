/**
 * SOLMATES Office Shared Visual Font Gallery (55+ Live-Rendered Web & Office Fonts)
 */
(function (global) {
  const FONTS = [
    // Classic Office
    { name: 'Calibri', cat: 'Classic', stack: 'Calibri, Carlito, Arial, sans-serif' },
    { name: 'Cambria', cat: 'Classic', stack: 'Cambria, Caladea, Georgia, serif' },
    { name: 'Arial', cat: 'Classic', stack: 'Arial, Helvetica, sans-serif' },
    { name: 'Times New Roman', cat: 'Classic', stack: "'Times New Roman', Times, serif" },
    { name: 'Georgia', cat: 'Classic', stack: 'Georgia, serif' },
    { name: 'Verdana', cat: 'Classic', stack: 'Verdana, sans-serif' },
    { name: 'Garamond', cat: 'Classic', stack: "Garamond, 'EB Garamond', Georgia, serif" },
    { name: 'Tahoma', cat: 'Classic', stack: 'Tahoma, sans-serif' },
    { name: 'Trebuchet MS', cat: 'Classic', stack: "'Trebuchet MS', sans-serif" },
    { name: 'Segoe UI', cat: 'Classic', stack: "'Segoe UI', sans-serif" },
    { name: 'Palatino Linotype', cat: 'Classic', stack: "'Palatino Linotype', 'Book Antiqua', serif" },
    { name: 'Comic Sans MS', cat: 'Classic', stack: "'Comic Sans MS', cursive, sans-serif" },

    // Modern Sans
    { name: 'Inter', cat: 'Sans', stack: 'Inter, sans-serif' },
    { name: 'Roboto', cat: 'Sans', stack: 'Roboto, sans-serif' },
    { name: 'Open Sans', cat: 'Sans', stack: "'Open Sans', sans-serif" },
    { name: 'Lato', cat: 'Sans', stack: 'Lato, sans-serif' },
    { name: 'Montserrat', cat: 'Sans', stack: 'Montserrat, sans-serif' },
    { name: 'Poppins', cat: 'Sans', stack: 'Poppins, sans-serif' },
    { name: 'Nunito', cat: 'Sans', stack: 'Nunito, sans-serif' },
    { name: 'Raleway', cat: 'Sans', stack: 'Raleway, sans-serif' },
    { name: 'Plus Jakarta Sans', cat: 'Sans', stack: "'Plus Jakarta Sans', sans-serif" },
    { name: 'Outfit', cat: 'Sans', stack: 'Outfit, sans-serif' },
    { name: 'Work Sans', cat: 'Sans', stack: "'Work Sans', sans-serif" },
    { name: 'DM Sans', cat: 'Sans', stack: "'DM Sans', sans-serif" },
    { name: 'Space Grotesk', cat: 'Sans', stack: "'Space Grotesk', sans-serif" },
    { name: 'Josefin Sans', cat: 'Sans', stack: "'Josefin Sans', sans-serif" },
    { name: 'Quicksand', cat: 'Sans', stack: 'Quicksand, sans-serif' },
    { name: 'Rubik', cat: 'Sans', stack: 'Rubik, sans-serif' },
    { name: 'Source Sans 3', cat: 'Sans', stack: "'Source Sans 3', sans-serif" },

    // Editorial Serif
    { name: 'Merriweather', cat: 'Serif', stack: 'Merriweather, serif' },
    { name: 'Playfair Display', cat: 'Serif', stack: "'Playfair Display', serif" },
    { name: 'Lora', cat: 'Serif', stack: 'Lora, serif' },
    { name: 'PT Serif', cat: 'Serif', stack: "'PT Serif', serif" },
    { name: 'Libre Baskerville', cat: 'Serif', stack: "'Libre Baskerville', serif" },
    { name: 'Crimson Pro', cat: 'Serif', stack: "'Crimson Pro', serif" },
    { name: 'EB Garamond', cat: 'Serif', stack: "'EB Garamond', serif" },
    { name: 'Cormorant Garamond', cat: 'Serif', stack: "'Cormorant Garamond', serif" },
    { name: 'Bitter', cat: 'Serif', stack: 'Bitter, serif' },
    { name: 'Arvo', cat: 'Serif', stack: 'Arvo, serif' },
    { name: 'Cinzel', cat: 'Serif', stack: 'Cinzel, serif' },

    // Display & Poster
    { name: 'Oswald', cat: 'Display', stack: 'Oswald, sans-serif' },
    { name: 'Bebas Neue', cat: 'Display', stack: "'Bebas Neue', sans-serif" },
    { name: 'Anton', cat: 'Display', stack: 'Anton, sans-serif' },
    { name: 'Abril Fatface', cat: 'Display', stack: "'Abril Fatface', serif" },
    { name: 'Righteous', cat: 'Display', stack: 'Righteous, sans-serif' },
    { name: 'Lobster', cat: 'Display', stack: 'Lobster, cursive' },
    { name: 'Impact', cat: 'Display', stack: 'Impact, sans-serif' },

    // Handwriting & Script
    { name: 'Dancing Script', cat: 'Script', stack: "'Dancing Script', cursive" },
    { name: 'Great Vibes', cat: 'Script', stack: "'Great Vibes', cursive" },
    { name: 'Pacifico', cat: 'Script', stack: 'Pacifico, cursive' },
    { name: 'Caveat', cat: 'Script', stack: 'Caveat, cursive' },
    { name: 'Satisfy', cat: 'Script', stack: 'Satisfy, cursive' },
    { name: 'Sacramento', cat: 'Script', stack: 'Sacramento, cursive' },
    { name: 'Shadows Into Light', cat: 'Script', stack: "'Shadows Into Light', cursive" },
    { name: 'Permanent Marker', cat: 'Script', stack: "'Permanent Marker', cursive" },

    // Monospace
    { name: 'JetBrains Mono', cat: 'Mono', stack: "'JetBrains Mono', monospace" },
    { name: 'Fira Code', cat: 'Mono', stack: "'Fira Code', monospace" },
    { name: 'Space Mono', cat: 'Mono', stack: "'Space Mono', monospace" },
    { name: 'Courier New', cat: 'Mono', stack: "'Courier New', monospace" }
  ];

  const GOOGLE_FAMILIES_URL = 'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Anton&family=Arvo:wght@400;700&family=Bebas+Neue&family=Bitter:wght@400;700&family=Caveat:wght@600&family=Cinzel:wght@600;700&family=Cormorant+Garamond:wght@500;700&family=Crimson+Pro:wght@400;600;700&family=DM+Sans:wght@400;700&family=Dancing+Script:wght@600;700&family=EB+Garamond:wght@400;700&family=Fira+Code:wght@400;600&family=Great+Vibes&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Josefin+Sans:wght@400;700&family=Lato:wght@400;700&family=Libre+Baskerville:wght@400;700&family=Lobster&family=Lora:wght@400;600;700&family=Merriweather:wght@400;700&family=Montserrat:wght@400;600;700&family=Nunito:wght@400;700&family=Open+Sans:wght@400;600;700&family=Oswald:wght@500;700&family=Outfit:wght@600;700&family=PT+Serif:wght@400;700&family=Pacifico&family=Permanent+Marker&family=Playfair+Display:wght@500;700&family=Plus+Jakarta+Sans:wght@500;700&family=Poppins:wght@400;600;700&family=Quicksand:wght@500;700&family=Raleway:wght@500;700&family=Righteous&family=Roboto:wght@400;500;700&family=Rubik:wght@400;600&family=Sacramento&family=Satisfy&family=Shadows+Into+Light&family=Source+Sans+3:wght@400;600&family=Space+Grotesk:wght@500;700&family=Space+Mono&family=Work+Sans:wght@400;600&display=swap';

  function ensureLoaded() {
    if (document.getElementById('solGoogleFontsFull')) return;
    const link = document.createElement('link');
    link.id = 'solGoogleFontsFull';
    link.rel = 'stylesheet';
    link.href = GOOGLE_FAMILIES_URL;
    document.head.appendChild(link);
  }

  function populateSelect(selEl) {
    if (!selEl) return;
    const prev = selEl.value;
    const cats = ['Classic', 'Sans', 'Serif', 'Display', 'Script', 'Mono'];
    const labels = { Classic: 'Classic Office Fonts', Sans: 'Modern Sans-Serif', Serif: 'Editorial Serif', Display: 'Display & Posters', Script: 'Handwriting & Cursive', Mono: 'Code & Monospace' };
    selEl.innerHTML = cats.map((c) => `<optgroup label="${labels[c]}">` +
      FONTS.filter((f) => f.cat === c).map((f) => `<option value="${f.stack.replace(/"/g, "'")}" style="font-family:${f.stack.replace(/"/g, "'")}">${f.name}</option>`).join('') +
      '</optgroup>'
    ).join('');
    if (prev && Array.from(selEl.options).some((o) => o.value === prev)) selEl.value = prev;
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function open(onPick, title) {
    ensureLoaded();
    let backdrop = document.getElementById('solFontModal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'solFontModal';
      backdrop.className = 'es-modal-backdrop';
      backdrop.innerHTML = `<div class="es-modal" style="max-width:740px;">
        <div class="es-modal-head">
          <h3 id="solFontTitle">Font Gallery (59 Typefaces)</h3>
          <button type="button" id="solFontClose" class="es-btn es-btn-sm">Close</button>
        </div>
        <div class="es-modal-body" style="display:grid;gap:10px;">
          <input type="text" id="solFontSearch" class="es-search-input" placeholder="Search 59 fonts (e.g. Playfair, Dancing, Garamond, Roboto, Bebas)...">
          <div id="solFontCats" class="es-pill-tabs"></div>
          <div id="solFontList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;max-height:380px;overflow-y:auto;padding:2px;"></div>
        </div>
      </div>`;
      document.body.appendChild(backdrop);
      backdrop.querySelector('#solFontClose').onclick = () => backdrop.classList.remove('open');
      backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.classList.remove('open'); };
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.classList.contains('open')) backdrop.classList.remove('open');
      });
    }
    document.getElementById('solFontTitle').textContent = title || `Visual Font Gallery (${FONTS.length} Fonts)`;
    backdrop.classList.add('open');

    let activeCat = 'ALL';
    const cats = ['ALL', 'Classic', 'Sans', 'Serif', 'Display', 'Script', 'Mono'];
    const searchEl = document.getElementById('solFontSearch');
    searchEl.value = '';

    function draw() {
      const q = searchEl.value.trim().toLowerCase();
      document.getElementById('solFontCats').innerHTML = cats.map((c) =>
        `<button type="button" class="es-pill-tab ${activeCat === c ? 'active' : ''}" data-fcat="${c}">${c === 'ALL' ? 'All (' + FONTS.length + ')' : c}</button>`
      ).join('');
      document.getElementById('solFontCats').querySelectorAll('[data-fcat]').forEach((b) => {
        b.onclick = () => { activeCat = b.dataset.fcat; draw(); };
      });

      const items = FONTS.filter((f) => (activeCat === 'ALL' || f.cat === activeCat) && (!q || f.name.toLowerCase().includes(q) || f.cat.toLowerCase().includes(q)));
      const host = document.getElementById('solFontList');
      host.innerHTML = items.map((f) => `<button type="button" class="es-btn" style="flex-direction:column;align-items:flex-start;padding:9px 11px;height:auto;text-align:left;gap:3px;" data-fstack="${esc(f.stack.replace(/"/g, "'"))}" data-fname="${esc(f.name)}">
        <div style="width:100%;display:flex;justify-content:space-between;font-size:10.5px;color:var(--es-muted);"><span>${esc(f.name)}</span><span>${esc(f.cat)}</span></div>
        <div style="font-family:${esc(f.stack.replace(/"/g, "'"))};font-size:17px;color:var(--es-text);line-height:1.25;">AaBbCc Sample 123</div>
      </button>`).join('') || '<p style="font-size:12.5px;color:var(--es-muted);">No matching fonts.</p>';

      host.querySelectorAll('[data-fstack]').forEach((btn) => {
        btn.onclick = () => {
          backdrop.classList.remove('open');
          if (onPick) onPick(btn.dataset.fstack, btn.dataset.fname);
        };
      });
    }

    searchEl.oninput = draw;
    draw();
  }

  document.addEventListener('DOMContentLoaded', ensureLoaded);

  global.SolFontGallery = {
    FONTS,
    populateSelect,
    open,
    ensureLoaded
  };
})(window);
