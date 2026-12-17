/**
 * SOLMATES Word Studio - Client-Side DOCX Import & Export Bridge
 * Uses mammoth.js (DOCX -> HTML) and docx.js (HTML -> DOCX).
 */
(function (global) {
  function sanitizeHtml(rawHtml) {
    const doc = new DOMParser().parseFromString(rawHtml || '', 'text/html');
    doc.querySelectorAll('script, iframe, object, embed').forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
      });
    });
    return doc.body.innerHTML || '<p></p>';
  }

  async function importFile(file) {
    if (!file) throw new Error('No file selected.');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'Imported Document';
    const warnings = [];

    if (ext === 'docx') {
      if (!global.mammoth) throw new Error('DOCX reader library (mammoth.js) failed to load. Check internet connection.');
      const arrayBuffer = await file.arrayBuffer();
      const result = await global.mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
      const html = sanitizeHtml(result.value);
      if (Array.isArray(result.messages)) {
        result.messages.forEach((m) => {
          if (m && m.message) warnings.push(m.message);
        });
      }
      warnings.push('Note: Complex floating shapes, headers/footers, SmartArt, and custom XML themes from Microsoft Word may simplify into standard blocks.');
      return { name: baseName, html: html || '<p></p>', warnings: warnings };
    }

    if (ext === 'html' || ext === 'htm') {
      const text = await file.text();
      return { name: baseName, html: sanitizeHtml(text), warnings: warnings };
    }

    if (ext === 'txt' || ext === 'md') {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return '<p><br></p>';
        if (ext === 'md' && /^###\s+/.test(trimmed)) return '<h3>' + escapeHtml(trimmed.replace(/^###\s+/, '')) + '</h3>';
        if (ext === 'md' && /^##\s+/.test(trimmed)) return '<h2>' + escapeHtml(trimmed.replace(/^##\s+/, '')) + '</h2>';
        if (ext === 'md' && /^#\s+/.test(trimmed)) return '<h1>' + escapeHtml(trimmed.replace(/^#\s+/, '')) + '</h1>';
        return '<p>' + escapeHtml(line) + '</p>';
      });
      return { name: baseName, html: lines.join(''), warnings: warnings };
    }

    if (ext === 'doc') {
      throw new Error('Legacy binary .DOC files are not supported in browser-only mode. Please save the file as .DOCX in Word first.');
    }

    throw new Error('Unsupported file extension ".' + ext + '". Please upload .DOCX, .TXT, .MD, or .HTML.');
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function extractRuns(node, inheritStyle, warnings) {
    const docxLib = global.docx;
    const runs = [];
    const style = Object.assign({}, inheritStyle || {});

    if (node.nodeType === 3) {
      const txt = node.nodeValue;
      if (txt) {
        runs.push(new docxLib.TextRun({
          text: txt,
          font: style.font || undefined,
          size: style.size || undefined,
          bold: !!style.bold,
          italics: !!style.italics,
          underline: style.underline ? {} : undefined,
          strike: !!style.strike,
          subScript: !!style.subScript,
          superScript: !!style.superScript,
          color: style.color || undefined,
          highlight: style.highlight || undefined
        }));
      }
      return runs;
    }

    if (node.nodeType !== 1) return runs;
    const tag = node.tagName.toUpperCase();
    if (tag === 'BR') {
      runs.push(new docxLib.TextRun({ text: '', break: 1 }));
      return runs;
    }
    if (tag === 'STRONG' || tag === 'B') style.bold = true;
    if (tag === 'EM' || tag === 'I') style.italics = true;
    if (tag === 'U') style.underline = true;
    if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') style.strike = true;
    if (tag === 'SUB') style.subScript = true;
    if (tag === 'SUP') style.superScript = true;
    if (tag === 'FONT') {
      const fc = node.getAttribute('color');
      const ff = node.getAttribute('face');
      const fs = node.getAttribute('size');
      if (fc) { const hx = rgbToHex(fc); if (hx) style.color = hx; }
      if (ff) style.font = ff.split(',')[0].replace(/['"]/g, '').trim();
      const sizeMap = { '1': 16, '2': 20, '3': 22, '4': 28, '5': 36, '6': 48, '7': 72 };
      if (fs && sizeMap[fs]) style.size = sizeMap[fs];
    }

    if (node.style && node.style.fontFamily) style.font = node.style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
    if (node.style && node.style.fontSize && /^\d+/.test(node.style.fontSize)) {
      const px = parseFloat(node.style.fontSize);
      if (px > 0) style.size = Math.round(px * 1.5);
    }
    if (node.style && node.style.fontWeight && (node.style.fontWeight === 'bold' || Number(node.style.fontWeight) >= 600)) style.bold = true;
    if (node.style && node.style.fontStyle === 'italic') style.italics = true;
    if (node.style && node.style.textDecoration && node.style.textDecoration.indexOf('underline') !== -1) style.underline = true;
    if (node.style && node.style.textDecoration && node.style.textDecoration.indexOf('line-through') !== -1) style.strike = true;
    if (node.style && node.style.color) {
      const hex = rgbToHex(node.style.color);
      if (hex) style.color = hex;
    }
    if (node.style && node.style.backgroundColor && node.style.backgroundColor !== 'transparent') {
      style.highlight = 'yellow';
    }

    if (tag === 'IMG') {
      warnings.push('Embedded images in rich HTML were skipped during client-side .DOCX generation (use Print / PDF export to include inline images cleanly).');
      return runs;
    }

    Array.from(node.childNodes).forEach((child) => {
      runs.push(...extractRuns(child, style, warnings));
    });
    return runs;
  }

  function rgbToHex(col) {
    if (!col) return null;
    if (/^#[0-9a-f]{6}$/i.test(col.trim())) return col.trim().slice(1).toUpperCase();
    const m = col.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return null;
    return [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function mapAlign(node, docxLib) {
    const align = (node.style && node.style.textAlign) || node.getAttribute('align') || '';
    if (align === 'center') return docxLib.AlignmentType.CENTER;
    if (align === 'right') return docxLib.AlignmentType.RIGHT;
    if (align === 'justify') return docxLib.AlignmentType.JUSTIFIED;
    return docxLib.AlignmentType.LEFT;
  }

  function buildDocxChildren(rootEl, warnings) {
    const docxLib = global.docx;
    const out = [];

    function pushParagraph(el, opts) {
      const runs = extractRuns(el, opts && opts.style, warnings);
      out.push(new docxLib.Paragraph(Object.assign({
        children: runs.length ? runs : [new docxLib.TextRun('')],
        alignment: mapAlign(el, docxLib),
        spacing: { after: 140 }
      }, opts && opts.paraOpts ? opts.paraOpts : {})));
    }

    function walkBlock(el) {
      if (el.nodeType === 3) {
        const text = (el.nodeValue || '').trim();
        if (text) out.push(new docxLib.Paragraph({ children: [new docxLib.TextRun(text)] }));
        return;
      }
      if (el.nodeType !== 1) return;
      const tag = el.tagName.toUpperCase();

      if (tag === 'H1') return pushParagraph(el, { paraOpts: { heading: docxLib.HeadingLevel.HEADING_1 } });
      if (tag === 'H2') return pushParagraph(el, { paraOpts: { heading: docxLib.HeadingLevel.HEADING_2 } });
      if (tag === 'H3') return pushParagraph(el, { paraOpts: { heading: docxLib.HeadingLevel.HEADING_3 } });
      if (tag === 'HR') {
        out.push(new docxLib.Paragraph({
          text: '',
          pageBreakBefore: el.classList.contains('wd-page-break'),
          border: el.classList.contains('wd-page-break') ? undefined : {
            bottom: { color: 'CBD5E1', space: 1, style: docxLib.BorderStyle.SINGLE, size: 6 }
          }
        }));
        return;
      }
      if (tag === 'UL' || tag === 'OL') {
        Array.from(el.children).forEach((li, idx) => {
          const runs = extractRuns(li, {}, warnings);
          const prefix = tag === 'OL' ? (idx + 1) + '. ' : '• ';
          out.push(new docxLib.Paragraph({
            children: [new docxLib.TextRun({ text: prefix, bold: true }), ...runs],
            indent: { left: 420 },
            spacing: { after: 80 }
          }));
        });
        return;
      }
      if (tag === 'TABLE') {
        const trs = Array.from(el.querySelectorAll('tr'));
        if (!trs.length) return;
        const rows = trs.map((tr, rIdx) => {
          const cells = Array.from(tr.children).map((cell) => {
            const isHeader = cell.tagName.toUpperCase() === 'TH' || rIdx === 0;
            const runs = extractRuns(cell, { bold: cell.tagName.toUpperCase() === 'TH' }, warnings);
            return new docxLib.TableCell({
              children: [new docxLib.Paragraph({
                children: runs.length ? runs : [new docxLib.TextRun(cell.innerText || '')],
                spacing: { after: 40 }
              })],
              shading: isHeader && cell.tagName.toUpperCase() === 'TH' ? { fill: 'EFF6FF' } : undefined
            });
          });
          return new docxLib.TableRow({ children: cells });
        });
        out.push(new docxLib.Table({
          width: { size: 100, type: docxLib.WidthType.PERCENTAGE },
          rows: rows
        }));
        out.push(new docxLib.Paragraph({ text: '', spacing: { after: 120 } }));
        return;
      }
      if (tag === 'BLOCKQUOTE' || el.classList.contains('wd-callout')) {
        const runs = extractRuns(el, { italics: true }, warnings);
        out.push(new docxLib.Paragraph({
          children: runs,
          indent: { left: 360 },
          border: { left: { color: '2563EB', space: 8, style: docxLib.BorderStyle.SINGLE, size: 18 } },
          spacing: { after: 140 }
        }));
        return;
      }
      if (tag === 'DIV' && Array.from(el.children).some((c) => /^(H1|H2|H3|P|UL|OL|TABLE|BLOCKQUOTE|DIV|HR)$/i.test(c.tagName))) {
        Array.from(el.childNodes).forEach(walkBlock);
        return;
      }
      pushParagraph(el, {});
    }

    Array.from(rootEl.childNodes).forEach(walkBlock);
    if (!out.length) out.push(new docxLib.Paragraph({ text: '' }));
    return out;
  }

  async function buildDocxBlob(docTitle, htmlString) {
    if (!global.docx) throw new Error('DOCX exporter library (docx.js) failed to load.');
    const docxLib = global.docx;
    const container = document.createElement('div');
    container.innerHTML = sanitizeHtml(htmlString);
    const warnings = [];
    const children = buildDocxChildren(container, warnings);

    const doc = new docxLib.Document({
      title: docTitle || 'SOLMATES Word Document',
      creator: 'SOLMATES Word Studio',
      sections: [{
        properties: {},
        children: children
      }]
    });

    const blob = await docxLib.Packer.toBlob(doc);
    return { blob: blob, warnings: warnings };
  }

  async function exportDocx(docTitle, htmlString) {
    const res = await buildDocxBlob(docTitle, htmlString);
    const safeName = String(docTitle || 'SOLMATES_Document').replace(/[^a-z0-9_\- ]/gi, '_').trim() || 'SOLMATES_Document';
    triggerDownload(res.blob, safeName + '.docx');
    return { ok: true, fileName: safeName + '.docx', warnings: res.warnings };
  }

  function exportHtml(docTitle, htmlString) {
    const safeName = String(docTitle || 'SOLMATES_Document').replace(/[^a-z0-9_\- ]/gi, '_').trim() || 'SOLMATES_Document';
    const full = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeHtml(safeName) + '</title><style>body{font-family:Inter,Arial,sans-serif;max-width:794px;margin:40px auto;padding:0 20px;line-height:1.65;color:#0f172a}table{border-collapse:collapse;width:100%;margin:14px 0}th,td{border:1px solid #cbd5e1;padding:8px}th{background:#eff6ff;color:#1e3a8a}blockquote,.wd-callout{border-left:4px solid #2563eb;background:#eff6ff;padding:12px 16px}</style></head><body>' + sanitizeHtml(htmlString) + '</body></html>';
    const blob = new Blob([full], { type: 'text/html;charset=utf-8' });
    triggerDownload(blob, safeName + '.html');
    return { ok: true, fileName: safeName + '.html' };
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  }

  global.WordBridge = {
    importFile: importFile,
    buildDocxBlob: buildDocxBlob,
    exportDocx: exportDocx,
    exportHtml: exportHtml,
    sanitizeHtml: sanitizeHtml
  };
})(window);
