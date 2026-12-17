/**
 * SOLMATES PowerPoint Studio - Client-Side PPTX Import (JSZip) & Export (PptxGenJS) Bridge
 */
(function (global) {
  function sortSlideEntries(names) {
    return names.sort((a, b) => {
      const na = parseInt((a.match(/slide(\d+)\.xml$/i) || [])[1] || '0', 10);
      const nb = parseInt((b.match(/slide(\d+)\.xml$/i) || [])[1] || '0', 10);
      return na - nb;
    });
  }

  function collectParagraphText(el) {
    const paras = Array.from(el.getElementsByTagNameNS('*', 'p'));
    if (!paras.length) return (el.textContent || '').trim();
    return paras.map((p) => {
      const runs = Array.from(p.getElementsByTagNameNS('*', 't'));
      return runs.map((t) => t.textContent || '').join('');
    }).filter((line) => line.trim().length > 0).join('\n');
  }

  async function importPptx(file) {
    if (!file) throw new Error('No file selected.');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext === 'ppt') throw new Error('Legacy binary .PPT files are not supported in browser-only mode. Please save as .PPTX first.');
    if (ext !== 'pptx') throw new Error('Please upload a .PPTX PowerPoint presentation.');
    if (!global.JSZip) throw new Error('JSZip library failed to load.');

    const zip = await global.JSZip.loadAsync(await file.arrayBuffer());
    const slideFiles = sortSlideEntries(Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k)));
    if (!slideFiles.length) throw new Error('No readable slides found inside this .PPTX archive.');

    const parser = new DOMParser();
    const warnings = ['Imported slide text and tables cleanly via client-side XML parser. Complex Office SmartArt, animations, master themes, and vector charts simplify into editable text/table elements.'];
    const slides = [];

    for (let i = 0; i < slideFiles.length; i++) {
      const xmlStr = await zip.files[slideFiles[i]].async('string');
      const xml = parser.parseFromString(xmlStr, 'application/xml');
      const elements = [];
      let yCursor = 8;

      const spNodes = Array.from(xml.getElementsByTagNameNS('*', 'sp'));
      spNodes.forEach((sp, spIdx) => {
        const text = collectParagraphText(sp);
        if (!text) return;
        const isTitle = spIdx === 0;
        elements.push({
          id: 'el_' + i + '_' + spIdx + '_' + Date.now(),
          type: 'text',
          x: 6,
          y: Math.min(82, yCursor),
          w: 88,
          h: isTitle ? 16 : Math.min(48, Math.max(14, (text.split('\n').length * 8) + 6)),
          text: text,
          fontSize: isTitle ? 26 : 15,
          bold: isTitle,
          italic: false,
          underline: false,
          color: isTitle ? '#0f172a' : '#334155',
          bg: 'transparent',
          align: 'left'
        });
        yCursor += isTitle ? 20 : 22;
      });

      const tblNodes = Array.from(xml.getElementsByTagNameNS('*', 'tbl'));
      tblNodes.forEach((tbl, tIdx) => {
        const rows = Array.from(tbl.getElementsByTagNameNS('*', 'tr')).map((tr) => {
          return Array.from(tr.getElementsByTagNameNS('*', 'tc')).map((tc) => collectParagraphText(tc) || '');
        }).filter((r) => r.length > 0);
        if (rows.length) {
          elements.push({
            id: 'tbl_' + i + '_' + tIdx + '_' + Date.now(),
            type: 'table',
            x: 6,
            y: Math.min(68, Math.max(24, yCursor)),
            w: 88,
            h: 34,
            rows: rows
          });
          yCursor += 36;
        }
      });

      if (!elements.length) {
        elements.push({
          id: 'el_empty_' + i,
          type: 'text',
          x: 8, y: 12, w: 84, h: 18,
          text: 'Imported Slide ' + (i + 1),
          fontSize: 24, bold: true, color: '#0f172a', bg: 'transparent', align: 'left'
        });
      }

      slides.push({
        id: 'sl_' + i + '_' + Date.now(),
        bg: '#ffffff',
        notes: '',
        elements: elements
      });
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'Imported Deck';
    return { name: baseName, slides: slides, warnings: warnings };
  }

  function hexClean(col, fallback) {
    if (!col || col === 'transparent') return fallback || 'FFFFFF';
    if (/^#[0-9a-f]{6}$/i.test(col.trim())) return col.trim().slice(1).toUpperCase();
    return fallback || 'FFFFFF';
  }

  async function buildPptxInstance(deck) {
    if (!global.PptxGenJS) throw new Error('PptxGenJS library failed to load.');
    const pptx = new global.PptxGenJS();
    pptx.layout = (deck && deck.slideSize === '4:3') ? 'LAYOUT_4x3' : 'LAYOUT_16x9';
    pptx.title = deck.name || 'SOLMATES PowerPoint Deck';
    pptx.author = 'SOLMATES PowerPoint Studio';

    const W = 10;
    const H = (deck && deck.slideSize === '4:3') ? 7.5 : 5.625;
    const warnings = [];

    (deck.slides || []).forEach((slide) => {
      const s = pptx.addSlide();
      s.background = { color: hexClean(slide.bg, 'FFFFFF') };

      if (slide.notes && slide.notes.trim()) {
        s.addNotes(slide.notes.trim());
      }

      (slide.elements || []).forEach((el) => {
        const x = (Number(el.x || 0) / 100) * W;
        const y = (Number(el.y || 0) / 100) * H;
        const w = (Number(el.w || 30) / 100) * W;
        const h = (Number(el.h || 15) / 100) * H;

        if (el.type === 'text') {
          const opts = {
            x, y, w, h,
            fontFace: el.fontFamily ? el.fontFamily.split(',')[0].replace(/['"]/g, '').trim() : 'Calibri',
            fontSize: Number(el.fontSize || 16),
            bold: !!el.bold,
            italic: !!el.italic,
            underline: el.underline ? { style: 'sng' } : undefined,
            strike: !!el.strike,
            shadow: el.shadow ? { type: 'outer', blur: 4, offset: 2, angle: 45, color: '000000', opacity: 0.3 } : undefined,
            line: el.border ? { color: '0F2B46', width: 1.5 } : undefined,
            rotate: el.rotate ? Number(el.rotate) : undefined,
            color: hexClean(el.color, '0F172A'),
            align: el.align || 'left',
            valign: 'top',
            margin: 4
          };
          if (el.bg && el.bg !== 'transparent') opts.fill = { color: hexClean(el.bg, 'EFF6FF') };
          s.addText(String(el.text || ''), opts);
        } else if (el.type === 'shape') {
          const shapeMap = {
            ellipse: pptx.ShapeType.ellipse,
            rect: pptx.ShapeType.rect,
            triangle: pptx.ShapeType.triangle,
            diamond: pptx.ShapeType.diamond,
            pentagon: pptx.ShapeType.pentagon,
            hexagon: pptx.ShapeType.hexagon,
            rightArrow: pptx.ShapeType.rightArrow,
            leftArrow: pptx.ShapeType.leftArrow,
            doubleArrow: pptx.ShapeType.leftRightArrow,
            chevron: pptx.ShapeType.chevron,
            star5: pptx.ShapeType.star5,
            badgeSeal: pptx.ShapeType.star16,
            ribbon: pptx.ShapeType.ribbon2,
            shield: pptx.ShapeType.homePlate
          };
          const shapeType = shapeMap[el.shape] || pptx.ShapeType.roundRect;
          s.addText(String(el.text || ''), {
            shape: shapeType,
            x, y, w, h,
            rotate: el.rotate ? Number(el.rotate) : undefined,
            fill: { color: hexClean(el.bg, 'EA580C') },
            color: hexClean(el.color, 'FFFFFF'),
            fontFace: el.fontFamily ? el.fontFamily.split(',')[0].replace(/['"]/g, '').trim() : 'Calibri',
            fontSize: Number(el.fontSize || 15),
            bold: !!el.bold,
            italic: !!el.italic,
            strike: !!el.strike,
            line: el.border ? { color: '0F2B46', width: 1.5 } : undefined,
            align: el.align || 'center',
            valign: 'middle'
          });
        } else if (el.type === 'chart') {
          const labels = el.labels || ['Q1', 'Q2', 'Q3', 'Q4'];
          const values = (el.values || [24, 38, 31, 49]).map(Number);
          const cTypeKey = String(el.chartType || 'column').toLowerCase();
          const cType = cTypeKey === 'line' ? pptx.ChartType.line
            : (cTypeKey === 'pie' ? pptx.ChartType.pie
              : (cTypeKey === 'doughnut' ? pptx.ChartType.doughnut : pptx.ChartType.bar));
          try {
            s.addChart(cType, [{ name: el.title || 'Series 1', labels, values }], {
              x, y, w, h, showTitle: true, title: el.title || 'Chart', showValue: true,
              barDir: cTypeKey === 'bar' ? 'bar' : 'col',
              chartColors: ['0F2B46', '1D4ED8', '059669', 'EA580C', '7C3AED']
            });
          } catch (_) {
            s.addTable([[el.title || 'Category', 'Value']].concat(labels.map((l, i) => [l, String(values[i] || 0)])), { x, y, w });
          }
        } else if (el.type === 'table') {
          const rows = Array.isArray(el.rows) && el.rows.length ? el.rows : [['Header 1', 'Header 2'], ['Row 1', 'Row 2']];
          const tblRows = rows.map((r, rIdx) => r.map((cellVal) => ({
            text: String(cellVal || ''),
            options: {
              bold: rIdx === 0,
              fill: { color: rIdx === 0 ? 'FFF7ED' : 'FFFFFF' },
              color: '0F172A',
              fontSize: 12
            }
          })));
          s.addTable(tblRows, {
            x, y, w,
            border: { pt: 1, color: 'CBD5E1' }
          });
        } else if (el.type === 'image' && el.src) {
          try {
            s.addImage({ data: el.src, x, y, w, h });
          } catch (err) {
            warnings.push('One image element could not be embedded cleanly into PPTX.');
          }
        }
      });
    });

    return { pptx, warnings };
  }

  async function exportPptx(deck) {
    const { pptx, warnings } = await buildPptxInstance(deck);
    const safeName = String((deck && deck.name) || 'SOLMATES_Presentation').replace(/[^a-z0-9_\- ]/gi, '_').trim() || 'SOLMATES_Presentation';
    await pptx.writeFile({ fileName: safeName + '.pptx' });
    return { ok: true, fileName: safeName + '.pptx', warnings };
  }

  async function exportPptxBlob(deck) {
    const { pptx, warnings } = await buildPptxInstance(deck);
    const blob = await pptx.write({ outputType: 'blob' });
    return { blob, warnings };
  }

  global.PptBridge = {
    importPptx,
    exportPptx,
    exportPptxBlob
  };
})(window);
