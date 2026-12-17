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

  return {
    importFileBuffer,
    exportToXlsx,
    exportSheetToCsv
  };
}));
