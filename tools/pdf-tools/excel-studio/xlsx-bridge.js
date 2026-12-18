/**
 * SOLMATES Excel Studio - SheetJS Import/Export Bridge (.xlsx, .xls, .csv)
 * Preserves values, formulas, merges, column widths, and basic formats while
 * explicitly warning users about unsupported Excel features (macros, charts, rich styles).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesXlsxBridge = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function getXLSX() {
    if (typeof XLSX === 'undefined') {
      throw new Error('SheetJS (XLSX) library failed to load. Check internet connection and reload.');
    }
    return XLSX;
  }

  function importFileBuffer(arrayBuffer, fileName) {
    const X = getXLSX();
    const ext = String(fileName || '').split('.').pop().toLowerCase();
    const warnings = [];

    if (ext === 'xlsm' || ext === 'xlsb') {
      warnings.push('VBA macros (.xlsm) or binary workbook extensions are not executed in the browser; only cell values and formulas are imported.');
    }

    let wb;
    if (ext === 'csv') {
      const text = new TextDecoder('utf-8').decode(new Uint8Array(arrayBuffer));
      wb = X.read(text, { type: 'string', cellFormula: true, cellNF: true });
      warnings.push('CSV files store values as plain text without Excel formatting or multiple tabs.');
    } else {
      wb = X.read(arrayBuffer, { type: 'array', cellFormula: true, cellStyles: true, cellNF: true, cellDates: false });
    }

    if (wb.vbaraw) {
      warnings.push('Workbook contains VBA Macros which are disabled for browser security and will not be preserved on export.');
    }

    const sheets = [];
    let chartWarningAdded = false;
    let richStyleWarningAdded = false;

    for (const sName of wb.SheetNames) {
      const ws = wb.Sheets[sName];
      const ref = ws['!ref'] || 'A1';
      const range = X.utils.decode_range(ref);
      const maxR = Math.max(range.e.r + 1, 20);
      const maxC = Math.max(range.e.c + 1, 10);

      if (ws['!charts'] || ws['!drawings']) {
        if (!chartWarningAdded) {
          warnings.push('Embedded Excel charts/shapes/images inside the file cannot be imported directly; recreate charts using the Studio Charts panel.');
          chartWarningAdded = true;
        }
      }

      const data = Array.from({ length: maxR }, () => Array(maxC).fill(''));
      const formats = {};
      const styles = {};

      for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
          const addr = X.utils.encode_cell({ r, c });
          const cell = ws[addr];
          if (!cell) continue;
          if (cell.f) {
            data[r][c] = cell.f.startsWith('=') ? cell.f : '=' + cell.f;
          } else if (cell.v !== undefined && cell.v !== null) {
            data[r][c] = cell.v;
          }
          if (cell.z && cell.z !== 'General') {
            if (String(cell.z).includes('%')) formats[`${r}:${c}`] = 'percent';
            else if (String(cell.z).includes('₹')) formats[`${r}:${c}`] = 'inr';
            else if (String(cell.z).includes('$')) formats[`${r}:${c}`] = 'usd';
            else if (/yy|mm|dd/i.test(String(cell.z))) formats[`${r}:${c}`] = 'date';
            else if (/0\.00/.test(String(cell.z))) formats[`${r}:${c}`] = 'number';
          }
          if (cell.s && typeof cell.s === 'object') {
            const st = {};
            if (cell.s.font) {
              if (cell.s.font.bold) st.bold = true;
              if (cell.s.font.italic) st.italic = true;
              if (cell.s.font.underline) st.underline = true;
              if (cell.s.font.color && cell.s.font.color.rgb) st.color = '#' + cell.s.font.color.rgb.slice(-6);
            }
            if (cell.s.fill && cell.s.fill.fgColor && cell.s.fill.fgColor.rgb) {
              st.bg = '#' + cell.s.fill.fgColor.rgb.slice(-6);
            }
            if (cell.s.alignment) {
              if (cell.s.alignment.horizontal) st.align = cell.s.alignment.horizontal;
              if (cell.s.alignment.wrapText) st.wrap = true;
            }
            if (Object.keys(st).length) styles[`${r}:${c}`] = st;
            else if (!richStyleWarningAdded) {
              richStyleWarningAdded = true;
            }
          }
        }
      }

      const merges = (ws['!merges'] || []).map(m => ({ s: { r: m.s.r, c: m.s.c }, e: { r: m.e.r, c: m.e.c } }));
      const colWidths = {};
      if (Array.isArray(ws['!cols'])) {
        ws['!cols'].forEach((colObj, idx) => {
          if (colObj && colObj.wpx) colWidths[idx] = Math.max(55, Math.min(350, Math.round(colObj.wpx)));
          else if (colObj && colObj.wch) colWidths[idx] = Math.max(55, Math.min(350, Math.round(colObj.wch * 8.5)));
        });
      }

      sheets.push({
        name: sName,
        data,
        styles,
        formats,
        merges,
        colWidths,
        rowHeights: {},
        freeze: { row: 0, col: 0 },
        conditionalFormats: [],
        dataValidations: {}
      });
    }

    if (ext === 'xlsx' || ext === 'xls') {
      warnings.push('SheetJS Community Edition preserves values, formulas, column widths, and merged cells cleanly; advanced Excel formatting (gradients, PivotTables, conditional rules) may not export identically to desktop Microsoft Excel.');
    }

    const baseName = String(fileName || 'Imported Workbook').replace(/\.(xlsx|xls|csv|xlsm|xlsb)$/i, '') || 'Imported Workbook';
    return { workbookName: baseName, sheets, warnings };
  }

  function exportToXlsx(workbookState, getEvaluatedCellFn) {
    const X = getXLSX();
    const warnings = [];
    const outWb = X.utils.book_new();
    let hasCharts = (workbookState.charts && workbookState.charts.length > 0);
    let hasStyledCells = false;

    workbookState.sheets.forEach((sheet, sIdx) => {
      const ws = {};
      const rows = sheet.data || [];
      let maxR = 0, maxC = 0;

      for (let r = 0; r < rows.length; r++) {
        const row = rows[r] || [];
        for (let c = 0; c < row.length; c++) {
          const raw = row[c];
          const stKey = `${r}:${c}`;
          const st = sheet.styles && sheet.styles[stKey];
          if (st && Object.keys(st).length) hasStyledCells = true;

          const evalVal = getEvaluatedCellFn ? getEvaluatedCellFn(sIdx, r, c) : raw;
          if ((raw === '' || raw === null || raw === undefined) && !st) continue;

          maxR = Math.max(maxR, r);
          maxC = Math.max(maxC, c);
          const addr = X.utils.encode_cell({ r, c });
          const cellObj = {};

          if (typeof raw === 'string' && raw.startsWith('=')) {
            cellObj.f = raw.slice(1);
            if (typeof evalVal === 'number') { cellObj.t = 'n'; cellObj.v = evalVal; }
            else if (typeof evalVal === 'boolean') { cellObj.t = 'b'; cellObj.v = evalVal; }
            else { cellObj.t = 's'; cellObj.v = String(evalVal ?? ''); }
          } else if (typeof evalVal === 'number' && Number.isFinite(evalVal)) {
            cellObj.t = 'n';
            cellObj.v = evalVal;
          } else if (typeof raw === 'number' && Number.isFinite(raw)) {
            cellObj.t = 'n';
            cellObj.v = raw;
          } else if (typeof raw === 'boolean') {
            cellObj.t = 'b';
            cellObj.v = raw;
          } else {
            cellObj.t = 's';
            cellObj.v = String(raw ?? '');
          }

          const fmt = sheet.formats && sheet.formats[stKey];
          if (fmt === 'percent') cellObj.z = '0.0%';
          else if (fmt === 'inr' || fmt === 'accounting') cellObj.z = '₹#,##0.00';
          else if (fmt === 'usd') cellObj.z = '$#,##0.00';
          else if (fmt === 'number') cellObj.z = '#,##0.00';
          else if (fmt === 'date') cellObj.z = 'dd-mmm-yyyy';
          else if (fmt === 'time') cellObj.z = 'hh:mm AM/PM';
          else if (fmt === 'text') cellObj.z = '@';

          ws[addr] = cellObj;
        }
      }

      ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
      if (sheet.merges && sheet.merges.length) {
        ws['!merges'] = sheet.merges.map(m => ({ s: { r: m.s.r, c: m.s.c }, e: { r: m.e.r, c: m.e.c } }));
      }
      if (sheet.colWidths) {
        const cols = [];
        for (let c = 0; c <= maxC; c++) {
          const px = sheet.colWidths[c];
          cols.push(px ? { wpx: px } : { wpx: 100 });
        }
        ws['!cols'] = cols;
      }

      const safeSheetName = String(sheet.name || `Sheet${sIdx + 1}`).replace(/[\\/*?:\[\]]/g, '_').slice(0, 31) || `Sheet${sIdx + 1}`;
      X.utils.book_append_sheet(outWb, ws, safeSheetName);
    });

    if (hasCharts) {
      warnings.push('Charts created in SOLMATES Excel Studio are saved in local IndexedDB workbooks and can be exported as PNGs, but SheetJS CE (.xlsx) export does not embed Excel native chart objects.');
    }
    if (hasStyledCells) {
      warnings.push('SheetJS Community Edition exports cell values, formulas, column widths, merges, and number formats cleanly; cell colors/borders are stored in local Studio workbooks.');
    }

    const safeFile = String(workbookState.name || 'solmates_workbook').replace(/[^a-zA-Z0-9 _-]/g, '_').trim() || 'solmates_workbook';
    X.writeFile(outWb, `${safeFile}.xlsx`);
    return { fileName: `${safeFile}.xlsx`, warnings };
  }

  function exportSheetToCsv(workbookState, sheetIdx, getEvaluatedCellFn) {
    const X = getXLSX();
    const warnings = [];
    if (workbookState.sheets.length > 1) {
      warnings.push(`CSV only exports the active sheet ("${workbookState.sheets[sheetIdx].name}"). Use Download .XLSX to keep all ${workbookState.sheets.length} worksheets.`);
    }
    warnings.push('CSV format stores evaluated cell values only (formulas, styles, and charts are not saved inside CSV files).');

    const sheet = workbookState.sheets[sheetIdx];
    const aoa = (sheet.data || []).map((row, r) =>
      row.map((raw, c) => {
        const val = getEvaluatedCellFn ? getEvaluatedCellFn(sheetIdx, r, c) : raw;
        return val === null || val === undefined ? '' : val;
      })
    );
    // Trim trailing empty rows
    while (aoa.length > 1 && aoa[aoa.length - 1].every(v => v === '')) aoa.pop();
    const ws = X.utils.aoa_to_sheet(aoa);
    const csv = X.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const safeFile = `${String(workbookState.name || 'sheet').replace(/[^a-zA-Z0-9 _-]/g, '_')}_${String(sheet.name || 'data').replace(/[^a-zA-Z0-9 _-]/g, '_')}.csv`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFile;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { fileName: safeFile, warnings };
  }

  // OOXML rich style, row-height, and freeze-pane overlay for .xlsx/.xlsm imports
  const EXCEL_INDEXED_COLORS = [
    '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff',
    '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff',
    '#800000', '#008000', '#000080', '#808000', '#800080', '#008080', '#c0c0c0', '#808080',
    '#9999ff', '#993366', '#ffffcc', '#ccffff', '#660066', '#ff8080', '#0066cc', '#ccccff',
    '#000080', '#ff00ff', '#ffff00', '#00ffff', '#800080', '#800000', '#008080', '#0000ff',
    '#00ccff', '#ccffff', '#ccffcc', '#ffff99', '#99ccff', '#ff99cc', '#cc99ff', '#ffcc99',
    '#3366ff', '#33cccc', '#99cc00', '#ffcc00', '#ff9900', '#ff6600', '#666699', '#969696',
    '#003366', '#339966', '#003300', '#333300', '#993300', '#993366', '#333399', '#333333'
  ];

  function xmlLocal(el) {
    return (el && (el.localName || (el.nodeName ? el.nodeName.split(':').pop() : ''))) || '';
  }

  function xmlChild(parent, name) {
    if (!parent || !parent.childNodes) return null;
    for (let i = 0; i < parent.childNodes.length; i++) {
      if (parent.childNodes[i].nodeType === 1 && xmlLocal(parent.childNodes[i]) === name) return parent.childNodes[i];
    }
    return null;
  }

  function xmlChildren(parent, name) {
    const out = [];
    if (!parent || !parent.childNodes) return out;
    for (let i = 0; i < parent.childNodes.length; i++) {
      if (parent.childNodes[i].nodeType === 1 && xmlLocal(parent.childNodes[i]) === name) out.push(parent.childNodes[i]);
    }
    return out;
  }

  function applyExcelTint(hex, tint) {
    const c = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(c) || !tint) return hex;
    const t = parseFloat(tint);
    if (!Number.isFinite(t) || t === 0) return hex;
    const apply = (v) => {
      const n = v / 255;
      const out = t > 0 ? (n * (1 - t) + t) : (n * (1 + t));
      return Math.max(0, Math.min(255, Math.round(out * 255))).toString(16).padStart(2, '0');
    };
    return '#' + apply(parseInt(c.slice(0, 2), 16)) + apply(parseInt(c.slice(2, 4), 16)) + apply(parseInt(c.slice(4, 6), 16));
  }

  function resolveExcelColor(el, themeList) {
    if (!el) return null;
    const rgb = el.getAttribute('rgb');
    if (rgb && rgb.length >= 6) return '#' + rgb.slice(-6).toLowerCase();
    const themeIdx = el.getAttribute('theme');
    if (themeIdx !== null && themeList && themeList[parseInt(themeIdx, 10)]) {
      return applyExcelTint(themeList[parseInt(themeIdx, 10)], el.getAttribute('tint'));
    }
    const idx = el.getAttribute('indexed');
    if (idx !== null) {
      const n = parseInt(idx, 10);
      if (n >= 0 && n < EXCEL_INDEXED_COLORS.length) return EXCEL_INDEXED_COLORS[n];
    }
    return null;
  }

  function decodeA1Ref(ref) {
    const m = String(ref || '').match(/^([A-Z]+)(\d+)$/i);
    if (!m) return null;
    let col = 0;
    const letters = m[1].toUpperCase();
    for (let i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64);
    return { r: parseInt(m[2], 10) - 1, c: col - 1 };
  }

  async function enrichXlsxStylesFromZip(result, arrayBuffer) {
    if (typeof JSZip === 'undefined' || !result || !Array.isArray(result.sheets)) return result;
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parser = new DOMParser();

    // Excel theme color index mapping: 0=lt1, 1=dk1, 2=lt2, 3=dk2, 4..9=accent1..accent6
    let themeList = ['#ffffff', '#000000', '#eeece1', '#1f497d', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
    const themeFile = zip.file('xl/theme/theme1.xml');
    if (themeFile) {
      const tx = parser.parseFromString(await themeFile.async('string'), 'application/xml');
      const scheme = tx.getElementsByTagNameNS('*', 'clrScheme')[0];
      if (scheme) {
        const order = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
        order.forEach((key, idx) => {
          const kEl = xmlChild(scheme, key);
          if (!kEl) return;
          const srgb = kEl.getElementsByTagNameNS('*', 'srgbClr')[0];
          const sys = kEl.getElementsByTagNameNS('*', 'sysClr')[0];
          const v = (srgb && srgb.getAttribute('val')) || (sys && sys.getAttribute('lastClr'));
          if (v && /^[0-9a-f]{6}$/i.test(v)) themeList[idx] = '#' + v.toLowerCase();
        });
      }
    }

    const stylesFile = zip.file('xl/styles.xml');
    if (!stylesFile) return result;
    const sx = parser.parseFromString(await stylesFile.async('string'), 'application/xml');

    const fonts = xmlChildren(xmlChild(sx.documentElement, 'fonts'), 'font').map((f) => {
      const obj = {};
      if (xmlChild(f, 'b') && xmlChild(f, 'b').getAttribute('val') !== '0') obj.bold = true;
      if (xmlChild(f, 'i') && xmlChild(f, 'i').getAttribute('val') !== '0') obj.italic = true;
      const u = xmlChild(f, 'u');
      if (u && u.getAttribute('val') !== 'none') obj.underline = true;
      if (xmlChild(f, 'strike') && xmlChild(f, 'strike').getAttribute('val') !== '0') obj.strike = true;
      const sz = xmlChild(f, 'sz');
      if (sz && sz.getAttribute('val')) {
        const pt = parseFloat(sz.getAttribute('val'));
        if (pt > 0 && Math.round(pt) !== 11) obj.fontSize = Math.max(9, Math.min(36, Math.round(pt * 1.2)));
      }
      const nm = xmlChild(f, 'name');
      if (nm && nm.getAttribute('val')) obj.fontFamily = nm.getAttribute('val');
      const col = resolveExcelColor(xmlChild(f, 'color'), themeList);
      if (col && col !== '#000000') obj.color = col;
      return obj;
    });

    const fills = xmlChildren(xmlChild(sx.documentElement, 'fills'), 'fill').map((fi) => {
      const pf = xmlChild(fi, 'patternFill');
      if (!pf) return null;
      const pt = pf.getAttribute('patternType');
      if (!pt || pt === 'none' || pt === 'gray125') return null;
      const fg = resolveExcelColor(xmlChild(pf, 'fgColor'), themeList);
      return fg || null;
    });

    const borders = xmlChildren(xmlChild(sx.documentElement, 'borders'), 'border').map((bd) => {
      const hasEdge = (nm) => {
        const e = xmlChild(bd, nm);
        return !!(e && e.getAttribute('style') && e.getAttribute('style') !== 'none');
      };
      const l = hasEdge('left'), r = hasEdge('right'), t = hasEdge('top'), b = hasEdge('bottom');
      if (l && r && t && b) return 'all';
      if (b) return 'bottom';
      if (t) return 'top';
      return null;
    });

    const xfs = xmlChildren(xmlChild(sx.documentElement, 'cellXfs'), 'xf').map((xf) => {
      const st = {};
      const fIdx = parseInt(xf.getAttribute('fontId') || '0', 10);
      if (fonts[fIdx]) Object.assign(st, fonts[fIdx]);
      const fillIdx = parseInt(xf.getAttribute('fillId') || '0', 10);
      if (fills[fillIdx]) st.bg = fills[fillIdx];
      const bdIdx = parseInt(xf.getAttribute('borderId') || '0', 10);
      if (borders[bdIdx]) st.border = borders[bdIdx];
      const al = xmlChild(xf, 'alignment');
      if (al) {
        const h = al.getAttribute('horizontal');
        if (h === 'center' || h === 'right' || h === 'left') st.align = h;
        const v = al.getAttribute('vertical');
        if (v === 'top' || v === 'middle' || v === 'bottom') st.vAlign = v;
        else if (v === 'center') st.vAlign = 'middle';
        if (al.getAttribute('wrapText') === '1' || al.getAttribute('wrapText') === 'true') st.wrap = true;
      }
      return st;
    });

    // Resolve sheet names -> worksheet XML paths via workbook.xml + workbook.xml.rels
    const wbFile = zip.file('xl/workbook.xml');
    const relsFile = zip.file('xl/_rels/workbook.xml.rels');
    const sheetPathsByName = {};
    if (wbFile && relsFile) {
      const wbXml = parser.parseFromString(await wbFile.async('string'), 'application/xml');
      const relXml = parser.parseFromString(await relsFile.async('string'), 'application/xml');
      const relMap = {};
      Array.from(relXml.getElementsByTagNameNS('*', 'Relationship')).forEach((r) => {
        const id = r.getAttribute('Id');
        let tgt = r.getAttribute('Target') || '';
        tgt = tgt.startsWith('/') ? tgt.slice(1) : ('xl/' + tgt.replace(/^\.\//, ''));
        if (id) relMap[id] = tgt;
      });
      Array.from(wbXml.getElementsByTagNameNS('*', 'sheet')).forEach((s) => {
        const nm = s.getAttribute('name');
        const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        if (nm && rid && relMap[rid]) sheetPathsByName[nm] = relMap[rid];
      });
    }

    let styledCellsCount = 0;
    for (let sIdx = 0; sIdx < result.sheets.length; sIdx++) {
      const sh = result.sheets[sIdx];
      const shPath = sheetPathsByName[sh.name] || `xl/worksheets/sheet${sIdx + 1}.xml`;
      const shFile = zip.file(shPath);
      if (!shFile) continue;
      const wsXml = parser.parseFromString(await shFile.async('string'), 'application/xml');

      const pane = wsXml.getElementsByTagNameNS('*', 'pane')[0];
      if (pane) {
        const yS = parseInt(pane.getAttribute('ySplit') || '0', 10) || 0;
        const xS = parseInt(pane.getAttribute('xSplit') || '0', 10) || 0;
        if (yS > 0 || xS > 0) sh.freeze = { row: yS, col: xS };
      }

      const sd = xmlChild(wsXml.documentElement, 'sheetData');
      if (!sd) continue;
      xmlChildren(sd, 'row').forEach((rowEl) => {
        const rNum = parseInt(rowEl.getAttribute('r') || '0', 10);
        const ht = parseFloat(rowEl.getAttribute('ht') || '0');
        if (rNum > 0 && ht > 0 && rowEl.getAttribute('customHeight') === '1') {
          sh.rowHeights[rNum - 1] = Math.max(20, Math.min(240, Math.round(ht * 1.333)));
        }
        xmlChildren(rowEl, 'c').forEach((cEl) => {
          const sAttr = cEl.getAttribute('s');
          if (!sAttr) return;
          const xfStyle = xfs[parseInt(sAttr, 10)];
          if (!xfStyle || !Object.keys(xfStyle).length) return;
          const rc = decodeA1Ref(cEl.getAttribute('r'));
          if (!rc) return;
          const key = `${rc.r}:${rc.c}`;
          sh.styles[key] = Object.assign({}, xfStyle, sh.styles[key] || {});
          styledCellsCount++;
        });
      });
    }

    if (styledCellsCount > 0 && Array.isArray(result.warnings)) {
      result.warnings = result.warnings.filter((w) => !w.includes('SheetJS Community Edition'));
    }
    return result;
  }

  async function importFileBufferAsync(arrayBuffer, fileName) {
    const res = importFileBuffer(arrayBuffer, fileName);
    const ext = String(fileName || '').split('.').pop().toLowerCase();
    if (ext === 'xlsx' || ext === 'xlsm') {
      try {
        return await enrichXlsxStylesFromZip(res, arrayBuffer);
      } catch (_) {
        return res;
      }
    }
    return res;
  }

  return {
    importFileBuffer,
    importFileBufferAsync,
    exportToXlsx,
    exportSheetToCsv
  };
}));
