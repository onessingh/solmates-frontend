/**
 * SOLMATES Word Studio - Client-Side DOCX Rich OOXML Import & Export Bridge
 * Uses JSZip OOXML rich parser (preserving colors, fonts, sizes, shading, tables, alignment & images)
 * with mammoth.js automatic fallback, plus docx.js (HTML -> DOCX) export.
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

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function localName(el) {
    return el && (el.localName || (el.nodeName ? el.nodeName.split(':').pop() : '')) || '';
  }

  function findChild(parent, name) {
    if (!parent || !parent.childNodes) return null;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const ch = parent.childNodes[i];
      if (ch.nodeType === 1 && localName(ch) === name) return ch;
    }
    return null;
  }

  function findFirstDesc(parent, name) {
    if (!parent) return null;
    const list = parent.getElementsByTagNameNS('*', name);
    return list && list.length ? list[0] : null;
  }

  function wAttr(el, attr) {
    if (!el) return null;
    return el.getAttribute('w:' + attr) ?? el.getAttribute(attr);
  }

  function resolveZipPath(baseFile, relTarget) {
    if (!relTarget) return '';
    if (relTarget.startsWith('/')) return relTarget.replace(/^\/+/, '');
    const parts = baseFile.split('/').slice(0, -1);
    relTarget.split('/').forEach((seg) => {
      if (!seg || seg === '.') return;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    });
    return parts.join('/');
  }

  function applyTintShade(hex, tintHex, shadeHex) {
    const clean = hex.replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return hex;
    let r = parseInt(clean.slice(0, 2), 16);
    let g = parseInt(clean.slice(2, 4), 16);
    let b = parseInt(clean.slice(4, 6), 16);
    if (tintHex && /^[0-9a-f]{2}$/i.test(tintHex)) {
      const f = parseInt(tintHex, 16) / 255;
      r = Math.round(r * f + 255 * (1 - f));
      g = Math.round(g * f + 255 * (1 - f));
      b = Math.round(b * f + 255 * (1 - f));
    }
    if (shadeHex && /^[0-9a-f]{2}$/i.test(shadeHex)) {
      const f = parseInt(shadeHex, 16) / 255;
      r = Math.round(r * f);
      g = Math.round(g * f);
      b = Math.round(b * f);
    }
    return '#' + [r, g, b].map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0')).join('');
  }

  const WORD_HIGHLIGHTS = {
    yellow: '#fef08a', green: '#bbf7d0', cyan: '#a5f3fc', magenta: '#f5d0fe',
    blue: '#bfdbfe', red: '#fecaca', darkBlue: '#1e3a8a', darkCyan: '#155e75',
    darkGreen: '#166534', darkMagenta: '#86198f', darkRed: '#991b1b', darkYellow: '#854d0e',
    darkGray: '#475569', lightGray: '#e2e8f0', black: '#0f172a'
  };

  function resolveWordColor(el, attrVal, themeMap) {
    if (!el) return null;
    const val = wAttr(el, attrVal || 'val');
    const themeCol = wAttr(el, 'themeColor');
    let hex = null;
    if (val && /^[0-9a-f]{6}$/i.test(val)) {
      hex = '#' + val.toLowerCase();
    } else if (themeCol && themeMap) {
      const key = themeCol === 'text1' ? 'dk1' : (themeCol === 'background1' ? 'lt1' : (themeCol === 'text2' ? 'dk2' : (themeCol === 'background2' ? 'lt2' : themeCol)));
      hex = themeMap[key] || themeMap[themeCol] || null;
    }
    if (!hex) return null;
    const tint = wAttr(el, 'themeTint');
    const shade = wAttr(el, 'themeShade');
    return applyTintShade(hex, tint, shade);
  }

  function parseThemeXmlColors(themeXml) {
    const map = {
      dk1: '#000000', lt1: '#ffffff', dk2: '#1f497d', lt2: '#eeece1',
      accent1: '#4472c4', accent2: '#ed7d31', accent3: '#a5a5a5', accent4: '#ffc000',
      accent5: '#5b9bd5', accent6: '#70ad47', hyperlink: '#0563c1'
    };
    if (!themeXml) return map;
    const clrScheme = findFirstDesc(themeXml, 'clrScheme');
    if (!clrScheme) return map;
    for (let i = 0; i < clrScheme.childNodes.length; i++) {
      const ch = clrScheme.childNodes[i];
      if (ch.nodeType !== 1) continue;
      const srgb = findFirstDesc(ch, 'srgbClr');
      const sys = findFirstDesc(ch, 'sysClr');
      const hex = (srgb && srgb.getAttribute('val')) || (sys && sys.getAttribute('lastClr'));
      if (hex && /^[0-9a-f]{6}$/i.test(hex)) map[localName(ch)] = '#' + hex.toLowerCase();
    }
    return map;
  }

  function extractRPrProps(rPr, themeMap) {
    const out = {};
    if (!rPr) return out;
    const rFonts = findChild(rPr, 'rFonts');
    if (rFonts) {
      const ff = wAttr(rFonts, 'ascii') || wAttr(rFonts, 'hAnsi') || wAttr(rFonts, 'cs');
      if (ff && !ff.startsWith('+')) out.font = ff;
    }
    const sz = findChild(rPr, 'sz');
    if (sz && wAttr(sz, 'val')) out.fontSizePt = Math.round((parseInt(wAttr(sz, 'val'), 10) / 2) * 10) / 10;
    const b = findChild(rPr, 'b');
    if (b) out.bold = wAttr(b, 'val') !== '0' && wAttr(b, 'val') !== 'false';
    const it = findChild(rPr, 'i');
    if (it) out.italic = wAttr(it, 'val') !== '0' && wAttr(it, 'val') !== 'false';
    const u = findChild(rPr, 'u');
    if (u) out.underline = wAttr(u, 'val') !== 'none';
    const st = findChild(rPr, 'strike') || findChild(rPr, 'dstrike');
    if (st) out.strike = wAttr(st, 'val') !== '0' && wAttr(st, 'val') !== 'false';
    const va = findChild(rPr, 'vertAlign');
    if (va) out.vertAlign = wAttr(va, 'val');
    const col = findChild(rPr, 'color');
    const resolvedCol = resolveWordColor(col, 'val', themeMap);
    if (resolvedCol) out.color = resolvedCol;
    const hi = findChild(rPr, 'highlight');
    if (hi && WORD_HIGHLIGHTS[wAttr(hi, 'val')]) out.bg = WORD_HIGHLIGHTS[wAttr(hi, 'val')];
    const shd = findChild(rPr, 'shd');
    if (shd && !out.bg) {
      const fillCol = resolveWordColor(shd, 'fill', themeMap);
      if (fillCol) out.bg = fillCol;
    }
    return out;
  }

  async function importDocxRichXml(arrayBuffer) {
    const zip = await global.JSZip.loadAsync(arrayBuffer);
    const docEntry = zip.file('word/document.xml');
    if (!docEntry) return null;

    const parser = new DOMParser();
    const docXml = parser.parseFromString(await docEntry.async('string'), 'application/xml');
    const themeEntry = zip.file('word/theme/theme1.xml');
    const themeMap = themeEntry ? parseThemeXmlColors(parser.parseFromString(await themeEntry.async('string'), 'application/xml')) : parseThemeXmlColors(null);

    // Relationships + Media cache
    const rels = {};
    const relEntry = zip.file('word/_rels/document.xml.rels');
    if (relEntry) {
      const relXml = parser.parseFromString(await relEntry.async('string'), 'application/xml');
      Array.from(relXml.getElementsByTagNameNS('*', 'Relationship')).forEach((r) => {
        const id = r.getAttribute('Id');
        const target = r.getAttribute('Target') || '';
        const mode = r.getAttribute('TargetMode') || '';
        if (id) rels[id] = { target: mode === 'External' ? target : resolveZipPath('word/document.xml', target), external: mode === 'External' };
      });
    }

    const mediaCache = {};
    const loadImg = async (rId) => {
      if (!rId || !rels[rId] || rels[rId].external) return null;
      const p = rels[rId].target;
      if (mediaCache[p] !== undefined) return mediaCache[p];
      const ext = (p.split('.').pop() || '').toLowerCase();
      if (!['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) { mediaCache[p] = null; return null; }
      const f = zip.file(p);
      if (!f) { mediaCache[p] = null; return null; }
      const mime = ext === 'svg' ? 'image/svg+xml' : (ext === 'jpg' ? 'image/jpeg' : `image/${ext}`);
      mediaCache[p] = `data:${mime};base64,${await f.async('base64')}`;
      return mediaCache[p];
    };

    // Parse Styles (word/styles.xml)
    const stylesMap = {};
    let docDefRPr = {};
    const stylesEntry = zip.file('word/styles.xml');
    if (stylesEntry) {
      const stXml = parser.parseFromString(await stylesEntry.async('string'), 'application/xml');
      const rPrDef = findFirstDesc(findFirstDesc(stXml, 'docDefaults'), 'rPr');
      docDefRPr = extractRPrProps(rPrDef, themeMap);
      Array.from(stXml.getElementsByTagNameNS('*', 'style')).forEach((st) => {
        const id = wAttr(st, 'styleId');
        if (!id) return;
        const nameEl = findChild(st, 'name');
        const basedEl = findChild(st, 'basedOn');
        const pPr = findChild(st, 'pPr');
        const rPr = findChild(st, 'rPr');
        stylesMap[id] = {
          id,
          name: (nameEl && wAttr(nameEl, 'val')) || id,
          basedOn: basedEl ? wAttr(basedEl, 'val') : null,
          pPr,
          rPr: extractRPrProps(rPr, themeMap)
        };
      });
    }

    function resolveStyleChain(styleId) {
      const mergedRPr = Object.assign({}, docDefRPr);
      let align = null, bg = null, borderLeft = null, borderBottom = null;
      const chain = [];
      let cur = styleId;
      const seen = new Set();
      while (cur && stylesMap[cur] && !seen.has(cur)) {
        seen.add(cur);
        chain.unshift(stylesMap[cur]);
        cur = stylesMap[cur].basedOn;
      }
      chain.forEach((s) => {
        Object.assign(mergedRPr, s.rPr);
        if (s.pPr) {
          const jc = findChild(s.pPr, 'jc');
          if (jc) align = wAttr(jc, 'val');
          const shd = findChild(s.pPr, 'shd');
          const fc = shd ? resolveWordColor(shd, 'fill', themeMap) : null;
          if (fc) bg = fc;
        }
      });
      return { rPr: mergedRPr, align, bg, borderLeft, borderBottom, name: (stylesMap[styleId] && stylesMap[styleId].name) || '' };
    }

    // Parse numbering (ordered vs bullet)
    const numMap = {};
    const numEntry = zip.file('word/numbering.xml');
    if (numEntry) {
      const nXml = parser.parseFromString(await numEntry.async('string'), 'application/xml');
      const absMap = {};
      Array.from(nXml.getElementsByTagNameNS('*', 'abstractNum')).forEach((an) => {
        const aid = wAttr(an, 'abstractNumId');
        const lvl0 = findFirstDesc(an, 'lvl');
        const fmt = lvl0 ? findChild(lvl0, 'numFmt') : null;
        const val = fmt ? wAttr(fmt, 'val') : 'bullet';
        absMap[aid] = val !== 'bullet';
      });
      Array.from(nXml.getElementsByTagNameNS('*', 'num')).forEach((num) => {
        const nid = wAttr(num, 'numId');
        const absRef = findChild(num, 'abstractNumId');
        const aid = absRef ? wAttr(absRef, 'val') : null;
        if (nid && aid !== null) numMap[nid] = !!absMap[aid];
      });
    }

    const body = findFirstDesc(docXml, 'body');
    if (!body) return null;

    async function renderRunNode(rNode, baseProps) {
      const rPrNode = findChild(rNode, 'rPr');
      const rStyleEl = rPrNode ? findChild(rPrNode, 'rStyle') : null;
      const rChain = rStyleEl ? resolveStyleChain(wAttr(rStyleEl, 'val')).rPr : {};
      const props = Object.assign({}, baseProps, rChain, extractRPrProps(rPrNode, themeMap));

      let html = '';
      for (let i = 0; i < rNode.childNodes.length; i++) {
        const ch = rNode.childNodes[i];
        if (ch.nodeType !== 1) continue;
        const nm = localName(ch);
        if (nm === 't') {
          html += escapeHtml(ch.textContent || '');
        } else if (nm === 'tab') {
          html += '&emsp;';
        } else if (nm === 'br') {
          if (wAttr(ch, 'type') === 'page') html += '<hr class="wd-page-break">';
          else html += '<br>';
        } else if (nm === 'drawing' || nm === 'pict') {
          const blip = findFirstDesc(ch, 'blip');
          const imagedata = findFirstDesc(ch, 'imagedata');
          const rId = (blip && (blip.getAttribute('r:embed') || blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed'))) ||
                      (imagedata && (imagedata.getAttribute('r:id') || imagedata.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')));
          if (rId) {
            const uri = await loadImg(rId);
            if (uri) {
              const ext = findFirstDesc(ch, 'extent');
              let wPx = ext && ext.getAttribute('cx') ? Math.round(parseInt(ext.getAttribute('cx'), 10) / 9525) : 0;
              const styleAttr = wPx > 20 ? `max-width:100%;width:${Math.min(680, wPx)}px;height:auto;` : 'max-width:100%;height:auto;';
              html += `<img src="${uri}" style="${styleAttr}" alt="Embedded image">`;
            }
          }
        }
      }

      if (!html) return '';
      if (html === '<hr class="wd-page-break">') return html;

      const css = [];
      if (props.font) css.push(`font-family:${props.font.replace(/["']/g, '')},sans-serif`);
      if (props.fontSizePt && props.fontSizePt !== 11) css.push(`font-size:${props.fontSizePt}pt`);
      if (props.color) css.push(`color:${props.color}`);
      if (props.bg) css.push(`background-color:${props.bg}`);
      let wrap = html;
      if (props.bold) wrap = `<strong>${wrap}</strong>`;
      if (props.italic) wrap = `<em>${wrap}</em>`;
      if (props.underline) wrap = `<u>${wrap}</u>`;
      if (props.strike) wrap = `<s>${wrap}</s>`;
      if (props.vertAlign === 'superscript') wrap = `<sup>${wrap}</sup>`;
      else if (props.vertAlign === 'subscript') wrap = `<sub>${wrap}</sub>`;
      if (css.length) wrap = `<span style="${css.join(';')}">${wrap}</span>`;
      return wrap;
    }

    async function renderParagraph(pNode) {
      const pPr = findChild(pNode, 'pPr');
      const pStyleEl = pPr ? findChild(pPr, 'pStyle') : null;
      const pStyleId = pStyleEl ? wAttr(pStyleEl, 'val') : null;
      const stInfo = resolveStyleChain(pStyleId);
      const pDefRPr = Object.assign({}, stInfo.rPr, extractRPrProps(pPr ? findChild(pPr, 'rPr') : null, themeMap));

      const jc = pPr ? findChild(pPr, 'jc') : null;
      const rawJc = jc ? wAttr(jc, 'val') : stInfo.align;
      const align = rawJc === 'center' ? 'center' : (rawJc === 'right' ? 'right' : (rawJc === 'both' ? 'justify' : (rawJc === 'left' ? 'left' : null)));
      const shd = pPr ? findChild(pPr, 'shd') : null;
      const pBg = (shd && resolveWordColor(shd, 'fill', themeMap)) || stInfo.bg;
      const pBdr = pPr ? findChild(pPr, 'pBdr') : null;
      const bLeft = pBdr ? findChild(pBdr, 'left') : null;
      const bBottom = pBdr ? findChild(pBdr, 'bottom') : null;

      let inner = '';
      for (let i = 0; i < pNode.childNodes.length; i++) {
        const ch = pNode.childNodes[i];
        if (ch.nodeType !== 1) continue;
        const nm = localName(ch);
        if (nm === 'r') {
          inner += await renderRunNode(ch, pDefRPr);
        } else if (nm === 'hyperlink') {
          const rid = ch.getAttribute('r:id') || ch.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
          const href = rid && rels[rid] && rels[rid].external ? rels[rid].target : '#';
          let linkInner = '';
          for (let j = 0; j < ch.childNodes.length; j++) {
            if (ch.childNodes[j].nodeType === 1 && localName(ch.childNodes[j]) === 'r') {
              linkInner += await renderRunNode(ch.childNodes[j], Object.assign({ color: '#2563eb', underline: true }, pDefRPr));
            }
          }
          if (linkInner) inner += `<a href="${escapeHtml(href)}" target="_blank">${linkInner}</a>`;
        }
      }

      if (inner === '<hr class="wd-page-break">' || (pPr && findChild(pPr, 'pageBreakBefore'))) {
        return { kind: 'raw', html: '<hr class="wd-page-break">' + (inner && inner !== '<hr class="wd-page-break">' ? `<p>${inner}</p>` : '') };
      }

      const numPr = pPr ? findChild(pPr, 'numPr') : null;
      const numIdEl = numPr ? findChild(numPr, 'numId') : null;
      const numId = numIdEl ? wAttr(numIdEl, 'val') : null;

      const sName = (stInfo.name || pStyleId || '').toLowerCase();
      let tag = 'p';
      if (/heading\s*1|heading1|^title$/i.test(sName)) tag = 'h1';
      else if (/heading\s*2|heading2|^subtitle$/i.test(sName)) tag = 'h2';
      else if (/heading\s*[3-6]|heading[3-6]/i.test(sName)) tag = 'h3';

      const css = [];
      if (align) css.push(`text-align:${align}`);
      if (pBg) css.push(`background-color:${pBg};padding:8px 12px;border-radius:6px`);
      if (bLeft && wAttr(bLeft, 'val') !== 'none') {
        const bc = resolveWordColor(bLeft, 'color', themeMap) || '#2563eb';
        css.push(`border-left:4px solid ${bc};padding-left:12px`);
      }
      if (bBottom && wAttr(bBottom, 'val') !== 'none') {
        const bc = resolveWordColor(bBottom, 'color', themeMap) || '#cbd5e1';
        css.push(`border-bottom:1.5px solid ${bc};padding-bottom:4px`);
      }
      const styleAttr = css.length ? ` style="${css.join(';')}"` : '';

      if (numId && numId !== '0') {
        const isOrdered = !!numMap[numId];
        return { kind: 'li', listTag: isOrdered ? 'ol' : 'ul', numId, html: `<li${styleAttr}>${inner || '<br>'}</li>` };
      }
      return { kind: 'block', html: `<${tag}${styleAttr}>${inner || '<br>'}</${tag}>` };
    }

    async function renderTable(tblNode) {
      const trNodes = Array.from(tblNode.childNodes).filter((n) => n.nodeType === 1 && localName(n) === 'tr');
      let rowsHtml = '';
      for (let rIdx = 0; rIdx < trNodes.length; rIdx++) {
        const tcNodes = Array.from(trNodes[rIdx].childNodes).filter((n) => n.nodeType === 1 && localName(n) === 'tc');
        let cellsHtml = '';
        for (const tc of tcNodes) {
          const tcPr = findChild(tc, 'tcPr');
          const shd = tcPr ? findChild(tcPr, 'shd') : null;
          const bg = shd ? resolveWordColor(shd, 'fill', themeMap) : null;
          const gSpanEl = tcPr ? findChild(tcPr, 'gridSpan') : null;
          const span = gSpanEl ? parseInt(wAttr(gSpanEl, 'val') || '1', 10) : 1;
          const isHeaderRow = rIdx === 0 && (bg || findFirstDesc(trNodes[rIdx], 'tblHeader'));
          const cellTag = isHeaderRow ? 'th' : 'td';
          let cellInner = '';
          for (const ch of Array.from(tc.childNodes)) {
            if (ch.nodeType === 1 && localName(ch) === 'p') {
              const pr = await renderParagraph(ch);
              cellInner += pr.html;
            }
          }
          const spanAttr = span > 1 ? ` colspan="${span}"` : '';
          const bgAttr = bg ? ` style="background-color:${bg};"` : '';
          cellsHtml += `<${cellTag}${spanAttr}${bgAttr}>${cellInner || '<br>'}</${cellTag}>`;
        }
        rowsHtml += `<tr>${cellsHtml}</tr>`;
      }
      return `<table><tbody>${rowsHtml}</tbody></table>`;
    }

    const out = [];
    let openList = null;
    const flushList = () => {
      if (openList) {
        out.push(`<${openList.tag}>${openList.items.join('')}</${openList.tag}>`);
        openList = null;
      }
    };

    for (let i = 0; i < body.childNodes.length; i++) {
      const ch = body.childNodes[i];
      if (ch.nodeType !== 1) continue;
      const nm = localName(ch);
      if (nm === 'p') {
        const pr = await renderParagraph(ch);
        if (pr.kind === 'li') {
          if (openList && (openList.tag !== pr.listTag || openList.numId !== pr.numId)) flushList();
          if (!openList) openList = { tag: pr.listTag, numId: pr.numId, items: [] };
          openList.items.push(pr.html);
        } else {
          flushList();
          out.push(pr.html);
        }
      } else if (nm === 'tbl') {
        flushList();
        out.push(await renderTable(ch));
      }
    }
    flushList();
    return sanitizeHtml(out.join(''));
  }

  async function importFile(file) {
    if (!file) throw new Error('No file selected.');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'Imported Document';
    const warnings = [];

    if (ext === 'docx') {
      const arrayBuffer = await file.arrayBuffer();
      if (global.JSZip) {
        try {
          const richHtml = await importDocxRichXml(arrayBuffer);
          if (richHtml) return { name: baseName, html: richHtml, warnings };
        } catch (_) {
          // fall back to mammoth
        }
      }
      if (!global.mammoth) throw new Error('DOCX reader library (mammoth.js) failed to load. Check internet connection.');
      const result = await global.mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
      const html = sanitizeHtml(result.value);
      if (Array.isArray(result.messages)) {
        result.messages.forEach((m) => {
          if (m && m.message) warnings.push(m.message);
        });
      }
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
      const isPt = /pt/i.test(node.style.fontSize);
      if (px > 0) style.size = isPt ? Math.round(px * 2) : Math.round(px * 1.5);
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
            const cellFill = (cell.style && cell.style.backgroundColor && rgbToHex(cell.style.backgroundColor)) || (isHeader && cell.tagName.toUpperCase() === 'TH' ? 'EFF6FF' : null);
            return new docxLib.TableCell({
              children: [new docxLib.Paragraph({
                children: runs.length ? runs : [new docxLib.TextRun(cell.innerText || '')],
                spacing: { after: 40 }
              })],
              shading: cellFill ? { fill: cellFill } : undefined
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
