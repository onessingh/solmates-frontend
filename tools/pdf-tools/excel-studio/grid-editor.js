/**
 * SOLMATES Excel Studio - Spreadsheet Grid Engine & Data Management Controller
 * Wired directly to HyperFormula 2.7 + Custom Plugins with full formatting, formulas,
 * copy/cut/paste relative shifting, undo/redo, sort, filter, validation, conditional formatting,
 * merge/unmerge, freeze panes, text-to-columns, and drag-resize columns/rows.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesGridEditor = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_ROWS = 50;
  const DEFAULT_COLS = 26;

  function colToLetter(col) {
    let n = col + 1, s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function letterToCol(str) {
    let col = 0;
    const s = String(str || '').toUpperCase();
    for (let i = 0; i < s.length; i++) col = col * 26 + (s.charCodeAt(i) - 64);
    return col - 1;
  }

  function addrToStr(r, c) {
    return `${colToLetter(c)}${r + 1}`;
  }

  function parseCellRef(str) {
    const m = String(str || '').trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
    if (!m) return null;
    const col = letterToCol(m[1]);
    const row = parseInt(m[2], 10) - 1;
    if (col < 0 || row < 0) return null;
    return { row, col };
  }

  function parseRangeRef(str) {
    const clean = String(str || '').trim().toUpperCase();
    const parts = clean.split(':');
    const a = parseCellRef(parts[0]);
    const b = parseCellRef(parts[1] || parts[0]);
    if (!a || !b) return null;
    return {
      r1: Math.min(a.row, b.row),
      c1: Math.min(a.col, b.col),
      r2: Math.max(a.row, b.row),
      c2: Math.max(a.col, b.col)
    };
  }

  function createBlankSheet(name = 'Sheet1', rows = DEFAULT_ROWS, cols = DEFAULT_COLS) {
    return {
      name,
      data: Array.from({ length: rows }, () => Array(cols).fill('')),
      styles: {},
      formats: {},
      merges: [],
      colWidths: {},
      rowHeights: {},
      freeze: { row: 0, col: 0 },
      conditionalFormats: [],
      dataValidations: {},
      comments: {},
      protected: false,
      pageSetup: { orientation: 'landscape', margins: 'normal', printGridlines: true },
      filters: {} // colIdx -> Set/Array of allowed display values
    };
  }

  function normalizeSheet(rawSheet, idx = 0) {
    const s = Object.assign(createBlankSheet(rawSheet?.name || `Sheet${idx + 1}`, DEFAULT_ROWS, DEFAULT_COLS), rawSheet || {});
    const targetRows = Math.max(DEFAULT_ROWS, (s.data && s.data.length) || 0);
    const maxColInData = (s.data || []).reduce((m, r) => Math.max(m, (r && r.length) || 0), 0);
    const targetCols = Math.max(DEFAULT_COLS, maxColInData);
    const normData = Array.from({ length: targetRows }, (_, r) => {
      const srcRow = (s.data && s.data[r]) || [];
      return Array.from({ length: targetCols }, (_, c) => (srcRow[c] !== undefined && srcRow[c] !== null) ? srcRow[c] : '');
    });
    s.data = normData;
    s.styles = s.styles || {};
    s.formats = s.formats || {};
    s.merges = Array.isArray(s.merges) ? s.merges : [];
    s.colWidths = s.colWidths || {};
    s.rowHeights = s.rowHeights || {};
    s.freeze = s.freeze || { row: 0, col: 0 };
    s.conditionalFormats = Array.isArray(s.conditionalFormats) ? s.conditionalFormats : [];
    s.dataValidations = s.dataValidations || {};
    s.comments = s.comments || {};
    s.protected = Boolean(s.protected);
    s.pageSetup = s.pageSetup || { orientation: 'landscape', margins: 'normal', printGridlines: true };
    s.filters = s.filters || {};
    return s;
  }

  function shiftFormulaRefs(formula, dRow, dCol) {
    if (typeof formula !== 'string' || !formula.startsWith('=')) return formula;
    return formula.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)/g, (full, lockC, colStr, lockR, rowStr) => {
      const c = lockC ? letterToCol(colStr) : Math.max(0, letterToCol(colStr) + dCol);
      const r = lockR ? (parseInt(rowStr, 10) - 1) : Math.max(0, parseInt(rowStr, 10) - 1 + dRow);
      return `${lockC}${colToLetter(c)}${lockR}${r + 1}`;
    });
  }

  function excelSerialToDateStr(serial) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const dt = new Date(epoch.getTime() + Math.round(serial) * 86400000);
    if (Number.isNaN(dt.getTime())) return String(serial);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(dt.getUTCDate()).padStart(2, '0')}-${months[dt.getUTCMonth()]}-${dt.getUTCFullYear()}`;
  }

  function formatCellValue(val, fmt, decimals) {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'object' && val.value) return val.value; // CellError e.g. #DIV/0!
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    if (typeof val !== 'number' || !Number.isFinite(val)) return String(val);

    const hasDec = typeof decimals === 'number' && decimals >= 0 && decimals <= 6;
    const dec = hasDec ? decimals : 2;
    switch (fmt) {
      case 'number':
        return val.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      case 'inr':
        return '₹' + val.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      case 'accounting':
        return val < 0
          ? '(₹' + Math.abs(val).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + ')'
          : '₹ ' + val.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      case 'usd':
        return '$' + val.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      case 'percent': {
        const pct = Math.abs(val) <= 1 ? val * 100 : val;
        return pct.toFixed(hasDec ? dec : 1) + '%';
      }
      case 'date':
        return excelSerialToDateStr(val);
      case 'time': {
        const frac = ((val % 1) + 1) % 1;
        const totMins = Math.round(frac * 24 * 60);
        const h24 = Math.floor(totMins / 60) % 24;
        const mins = totMins % 60;
        const ampm = h24 >= 12 ? 'PM' : 'AM';
        const h12 = h24 % 12 || 12;
        return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
      }
      case 'text':
        return String(val);
      default:
        if (hasDec) return val.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
        return Number.isInteger(val) ? String(val) : String(Math.round(val * 1e6) / 1e6);
    }
  }

  function parseUserInput(str) {
    if (str === null || str === undefined) return '';
    const raw = String(str);
    if (raw === '') return '';
    if (raw.startsWith('=')) return raw;
    if (/^(true|false)$/i.test(raw.trim())) return raw.trim().toUpperCase() === 'TRUE';
    if (/^-?\d+(\.\d+)?$/.test(raw.trim())) return Number(raw.trim());
    // Support percentage entry like 15%
    if (/^-?\d+(\.\d+)?%$/.test(raw.trim())) return Number(raw.trim().slice(0, -1)) / 100;
    return raw;
  }

  class SpreadsheetController {
    constructor(options = {}) {
      this.hfModule = options.hfModule || (typeof window !== 'undefined' ? window : null);
      this.pluginsModule = options.pluginsModule || (typeof window !== 'undefined' ? window.SolmatesExcelPlugins : null);
      if (this.pluginsModule && this.hfModule) {
        this.pluginsModule.registerSolmatesExcelPlugins(this.hfModule);
      }

      this.onChange = options.onChange || (() => {});
      this.onSelectionChange = options.onSelectionChange || (() => {});
      this.onStatus = options.onStatus || (() => {});

      this.workbook = {
        id: null,
        name: 'Untitled Workbook',
        activeSheetIndex: 0,
        sheets: [createBlankSheet('Sheet1')],
        charts: []
      };

      this.hf = null;
      this.undoStack = [];
      this.redoStack = [];
      this.clipboard = null;
      this.showFormulas = false;
      this.rangeSelectMode = false;
      this._selKind = 'cell';
      this.selection = { r1: 0, c1: 0, r2: 0, c2: 0, activeR: 0, activeC: 0 };
      this.activeContainer = null;
      this.editingCell = null;
      this.findMatches = [];
      this.findCursor = -1;

      this.rebuildEngine();
    }

    get activeSheet() {
      return this.workbook.sheets[this.workbook.activeSheetIndex] || this.workbook.sheets[0];
    }

    _isProtectedBlock() {
      if (this.activeSheet && this.activeSheet.protected) {
        this.onStatus('Sheet is protected. Turn off Protect Sheet in Review tab to edit.', true);
        return true;
      }
      return false;
    }

    toggleShowFormulas() {
      this.showFormulas = !this.showFormulas;
      this.render();
      this.onStatus(this.showFormulas ? 'Showing raw formulas on grid.' : 'Showing calculated values.');
      return this.showFormulas;
    }

    toggleRangeSelectMode(force) {
      this.rangeSelectMode = typeof force === 'boolean' ? force : !this.rangeSelectMode;
      this.onStatus(this.rangeSelectMode
        ? 'Range Select ON: tap another cell, row, or column header to select multiple.'
        : 'Range Select OFF.');
      return this.rangeSelectMode;
    }

    toggleProtectSheet() {
      const s = this.activeSheet;
      s.protected = !s.protected;
      this.render();
      this.onChange('protect');
      this.onStatus(s.protected ? `Sheet "${s.name}" is now Protected (Read-Only).` : `Sheet "${s.name}" unprotected.`);
      return s.protected;
    }

    setCellComment(r, c, text) {
      if (this._isProtectedBlock()) return false;
      const s = this.activeSheet;
      this.pushUndo();
      if (!s.comments) s.comments = {};
      const clean = String(text || '').trim();
      if (!clean) delete s.comments[`${r}:${c}`];
      else s.comments[`${r}:${c}`] = clean;
      this.render();
      this.onChange('comment');
      return true;
    }

    autoFitColumn(c) {
      const s = this.activeSheet;
      const sIdx = this.workbook.activeSheetIndex;
      if (c < 0 || c >= (s.data[0]?.length || 0)) return 105;
      let maxChars = 6;
      for (let r = 0; r < s.data.length; r++) {
        const val = this.getEvaluatedValue(sIdx, r, c);
        const disp = formatCellValue(val, s.formats[`${r}:${c}`], (s.styles[`${r}:${c}`] || {}).decimals);
        const len = String(disp || '').length;
        if (len > maxChars) maxChars = len;
      }
      const fitW = Math.max(76, Math.min(340, Math.round(maxChars * 7.8 + 26)));
      s.colWidths[c] = fitW;
      this.render();
      this.onChange('resize');
      return fitW;
    }

    loadWorkbook(wb) {
      const sheets = (wb && Array.isArray(wb.sheets) && wb.sheets.length)
        ? wb.sheets.map((s, i) => normalizeSheet(s, i))
        : [createBlankSheet('Sheet1')];
      this.workbook = {
        id: wb?.id || null,
        name: wb?.name || 'Untitled Workbook',
        activeSheetIndex: Math.min(wb?.activeSheetIndex || 0, sheets.length - 1),
        sheets,
        charts: Array.isArray(wb?.charts) ? JSON.parse(JSON.stringify(wb.charts)) : []
      };
      this.undoStack = [];
      this.redoStack = [];
      this.selection = { r1: 0, c1: 0, r2: 0, c2: 0, activeR: 0, activeC: 0 };
      this.rebuildEngine();
      this.render();
      this.onSelectionChange(this.selection);
      this.onChange('load');
    }

    serializeWorkbook() {
      return {
        id: this.workbook.id,
        name: this.workbook.name,
        activeSheetIndex: this.workbook.activeSheetIndex,
        charts: this.workbook.charts || [],
        sheets: this.workbook.sheets.map(s => ({
          name: s.name,
          data: s.data.map(r => r.slice()),
          styles: Object.assign({}, s.styles),
          formats: Object.assign({}, s.formats),
          merges: s.merges.slice(),
          colWidths: Object.assign({}, s.colWidths),
          rowHeights: Object.assign({}, s.rowHeights),
          freeze: Object.assign({}, s.freeze),
          conditionalFormats: (s.conditionalFormats || []).slice(),
          dataValidations: Object.assign({}, s.dataValidations),
          comments: Object.assign({}, s.comments || {}),
          protected: Boolean(s.protected),
          pageSetup: Object.assign({}, s.pageSetup || { orientation: 'landscape', margins: 'normal', printGridlines: true }),
          filters: Object.assign({}, s.filters)
        }))
      };
    }

    pushUndo() {
      this.undoStack.push(JSON.stringify(this.serializeWorkbook()));
      if (this.undoStack.length > 50) this.undoStack.shift();
      this.redoStack = [];
    }

    undo() {
      if (!this.undoStack.length) return false;
      this.redoStack.push(JSON.stringify(this.serializeWorkbook()));
      const prev = JSON.parse(this.undoStack.pop());
      this.workbook = prev;
      this.workbook.sheets = this.workbook.sheets.map((s, i) => normalizeSheet(s, i));
      this.rebuildEngine();
      this.render();
      this.onChange('undo');
      return true;
    }

    redo() {
      if (!this.redoStack.length) return false;
      this.undoStack.push(JSON.stringify(this.serializeWorkbook()));
      const next = JSON.parse(this.redoStack.pop());
      this.workbook = next;
      this.workbook.sheets = this.workbook.sheets.map((s, i) => normalizeSheet(s, i));
      this.rebuildEngine();
      this.render();
      this.onChange('redo');
      return true;
    }

    rebuildEngine() {
      if (this.hf && typeof this.hf.destroy === 'function') {
        try { this.hf.destroy(); } catch (_) {}
      }
      let HF = null;
      if (this.hfModule && this.hfModule.HyperFormula) {
        HF = typeof this.hfModule.HyperFormula.buildFromSheets === 'function'
          ? this.hfModule.HyperFormula
          : (this.hfModule.HyperFormula.HyperFormula || null);
      }
      if (!HF && typeof HyperFormula !== 'undefined') {
        HF = typeof HyperFormula.buildFromSheets === 'function' ? HyperFormula : (HyperFormula.HyperFormula || null);
      }
      if (!HF) return;

      const sheetsMap = {};
      this.workbook.sheets.forEach((s) => {
        sheetsMap[s.name] = s.data.map(r => r.map(v => (v === '' ? null : v)));
      });

      this.hf = HF.buildFromSheets(
        sheetsMap,
        { licenseKey: 'gpl-v3', useArrayArithmetic: true, smartRounding: true },
        [{ name: 'TRUE', expression: '=TRUE()' }, { name: 'FALSE', expression: '=FALSE()' }]
      );
    }

    getEvaluatedValue(sheetIdx, r, c) {
      if (!this.hf) return this.workbook.sheets[sheetIdx]?.data?.[r]?.[c] ?? '';
      try {
        const val = this.hf.getCellValue({ sheet: sheetIdx, row: r, col: c });
        if (val === null || val === undefined) return '';
        if (typeof val === 'object' && val.value) return val; // DetailedCellError
        return val;
      } catch (_) {
        return '';
      }
    }

    getRawValue(sheetIdx, r, c) {
      return this.workbook.sheets[sheetIdx]?.data?.[r]?.[c] ?? '';
    }

    setCellRaw(r, c, inputStr, skipUndo = false) {
      if (this._isProtectedBlock()) return false;
      const sheet = this.activeSheet;
      if (r < 0 || c < 0) return false;
      this.ensureSize(r + 1, c + 1);

      const parsed = parseUserInput(inputStr);
      // Enforce Data Validation if configured
      const dv = sheet.dataValidations[`${r}:${c}`];
      if (dv && parsed !== '' && !(typeof parsed === 'string' && parsed.startsWith('='))) {
        if (dv.type === 'number') {
          if (typeof parsed !== 'number' || parsed < dv.min || parsed > dv.max) {
            this.onStatus(`Validation failed at ${addrToStr(r, c)}: must be number between ${dv.min} and ${dv.max}.`, true);
            return false;
          }
        } else if (dv.type === 'list' && Array.isArray(dv.items) && dv.items.length) {
          if (!dv.items.some(it => String(it).toLowerCase() === String(parsed).toLowerCase())) {
            this.onStatus(`Validation failed at ${addrToStr(r, c)}: pick from [${dv.items.join(', ')}].`, true);
            return false;
          }
        }
      }

      if (!skipUndo) this.pushUndo();
      sheet.data[r][c] = parsed;
      this.rebuildEngine();
      this.render();
      this.onSelectionChange(this.selection);
      this.onChange('cell');
      return true;
    }

    ensureSize(rowsNeeded, colsNeeded) {
      const sheet = this.activeSheet;
      const curCols = sheet.data[0] ? sheet.data[0].length : DEFAULT_COLS;
      const newCols = Math.max(curCols, colsNeeded);
      if (newCols > curCols) {
        sheet.data.forEach(row => { while (row.length < newCols) row.push(''); });
      }
      while (sheet.data.length < rowsNeeded) {
        sheet.data.push(Array(newCols).fill(''));
      }
    }

    addMoreRows(count = 20) {
      this.pushUndo();
      this.ensureSize(this.activeSheet.data.length + count, this.activeSheet.data[0].length);
      this.render();
      this.onChange('resize');
    }

    addMoreCols(count = 5) {
      this.pushUndo();
      this.ensureSize(this.activeSheet.data.length, this.activeSheet.data[0].length + count);
      this.render();
      this.onChange('resize');
    }

    _remapCellDict(dict, isRow, pivot, delta) {
      const next = {};
      Object.keys(dict || {}).forEach((k) => {
        const parts = k.split(':');
        if (parts.length !== 2) return;
        let r = parseInt(parts[0], 10);
        let c = parseInt(parts[1], 10);
        if (isRow) {
          if (delta < 0 && r === pivot) return;
          if (r >= pivot) r += delta;
        } else {
          if (delta < 0 && c === pivot) return;
          if (c >= pivot) c += delta;
        }
        if (r >= 0 && c >= 0) next[`${r}:${c}`] = dict[k];
      });
      return next;
    }

    insertRowAt(below = false) {
      if (this._isProtectedBlock()) return;
      const s = this.activeSheet;
      const idx = this.selection.activeR + (below ? 1 : 0);
      this.pushUndo();
      const cols = s.data[0] ? s.data[0].length : 26;
      s.data.splice(idx, 0, Array(cols).fill(''));
      s.styles = this._remapCellDict(s.styles, true, idx, 1);
      s.formats = this._remapCellDict(s.formats, true, idx, 1);
      s.dataValidations = this._remapCellDict(s.dataValidations, true, idx, 1);
      s.comments = this._remapCellDict(s.comments || {}, true, idx, 1);
      this.rebuildEngine();
      this.render();
      this.onChange('row_insert');
    }

    deleteActiveRow() {
      if (this._isProtectedBlock()) return false;
      const s = this.activeSheet;
      if (s.data.length <= 2) return false;
      const idx = this.selection.activeR;
      this.pushUndo();
      s.data.splice(idx, 1);
      s.styles = this._remapCellDict(s.styles, true, idx, -1);
      s.formats = this._remapCellDict(s.formats, true, idx, -1);
      s.dataValidations = this._remapCellDict(s.dataValidations, true, idx, -1);
      s.comments = this._remapCellDict(s.comments || {}, true, idx, -1);
      if (this.selection.activeR >= s.data.length) this.selection.activeR = s.data.length - 1;
      this.selection.r1 = this.selection.r2 = this.selection.activeR;
      this.rebuildEngine();
      this.render();
      this.onChange('row_del');
      return true;
    }

    insertColAt(right = false) {
      if (this._isProtectedBlock()) return;
      const s = this.activeSheet;
      const idx = this.selection.activeC + (right ? 1 : 0);
      this.pushUndo();
      s.data.forEach(row => row.splice(idx, 0, ''));
      s.styles = this._remapCellDict(s.styles, false, idx, 1);
      s.formats = this._remapCellDict(s.formats, false, idx, 1);
      s.dataValidations = this._remapCellDict(s.dataValidations, false, idx, 1);
      s.comments = this._remapCellDict(s.comments || {}, false, idx, 1);
      this.rebuildEngine();
      this.render();
      this.onChange('col_insert');
    }

    deleteActiveCol() {
      if (this._isProtectedBlock()) return false;
      const s = this.activeSheet;
      if (!s.data[0] || s.data[0].length <= 2) return false;
      const idx = this.selection.activeC;
      this.pushUndo();
      s.data.forEach(row => row.splice(idx, 1));
      s.styles = this._remapCellDict(s.styles, false, idx, -1);
      s.formats = this._remapCellDict(s.formats, false, idx, -1);
      s.dataValidations = this._remapCellDict(s.dataValidations, false, idx, -1);
      s.comments = this._remapCellDict(s.comments || {}, false, idx, -1);
      if (this.selection.activeC >= s.data[0].length) this.selection.activeC = s.data[0].length - 1;
      this.selection.c1 = this.selection.c2 = this.selection.activeC;
      this.rebuildEngine();
      this.render();
      this.onChange('col_del');
      return true;
    }

    adjustDecimals(delta) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          const k = `${r}:${c}`;
          const prev = Object.assign({}, s.styles[k] || {});
          const curDec = typeof prev.decimals === 'number' ? prev.decimals : 2;
          prev.decimals = Math.max(0, Math.min(6, curDec + delta));
          s.styles[k] = prev;
        }
      }
      this.render();
      this.onChange('format');
    }

    clearSelection(mode = 'all') {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          const k = `${r}:${c}`;
          if (mode === 'values' || mode === 'all') this.setCellRaw(r, c, '', true);
          if (mode === 'formats' || mode === 'all') {
            delete s.styles[k];
            delete s.formats[k];
          }
        }
      }
      this.rebuildEngine();
      this.render();
      this.onChange('clear');
    }

    autoSum(fnName = 'SUM') {
      const fn = String(fnName || 'SUM').toUpperCase();
      const sel = this.getNormSel();
      const isNum = (r, c) => {
        const v = this.getEvaluatedValue(this.workbook.activeSheetIndex, r, c);
        return typeof v === 'number' && Number.isFinite(v);
      };
      // Case 1: Single cell selected -> scan contiguous numeric block above, else left
      if (sel.r1 === sel.r2 && sel.c1 === sel.c2) {
        let rStart = sel.activeR - 1;
        while (rStart >= 0 && isNum(rStart, sel.activeC)) rStart--;
        if (rStart < sel.activeR - 1) {
          const formula = `=${fn}(${addrToStr(rStart + 1, sel.activeC)}:${addrToStr(sel.activeR - 1, sel.activeC)})`;
          this.setCellRaw(sel.activeR, sel.activeC, formula);
          return formula;
        }
        let cStart = sel.activeC - 1;
        while (cStart >= 0 && isNum(sel.activeR, cStart)) cStart--;
        if (cStart < sel.activeC - 1) {
          const formula = `=${fn}(${addrToStr(sel.activeR, cStart + 1)}:${addrToStr(sel.activeR, sel.activeC - 1)})`;
          this.setCellRaw(sel.activeR, sel.activeC, formula);
          return formula;
        }
        const fallback = `=${fn}(A1:A5)`;
        this.setCellRaw(sel.activeR, sel.activeC, fallback);
        return fallback;
      }
      // Case 2: Multi-row vertical range -> place total in cell directly below selection
      const targetR = sel.r2 + 1;
      this.ensureSize(targetR + 1, sel.c2 + 1);
      const formula = `=${fn}(${addrToStr(sel.r1, sel.c1)}:${addrToStr(sel.r2, sel.c1)})`;
      this.setCellRaw(targetR, sel.c1, formula);
      this.selectAddressOrRange(addrToStr(targetR, sel.c1));
      return formula;
    }

    toggleGridlines() {
      const vp = this.activeContainer;
      if (!vp) return true;
      const hidden = vp.classList.toggle('es-no-gridlines');
      return !hidden;
    }

    // ---- Sheet Management ----
    switchSheet(index) {
      if (index < 0 || index >= this.workbook.sheets.length) return;
      this.workbook.activeSheetIndex = index;
      this.selection = { r1: 0, c1: 0, r2: 0, c2: 0, activeR: 0, activeC: 0 };
      this.render();
      this.onSelectionChange(this.selection);
      this.onChange('sheet_switch');
    }

    addSheet() {
      this.pushUndo();
      let n = this.workbook.sheets.length + 1;
      const names = new Set(this.workbook.sheets.map(s => s.name.toLowerCase()));
      while (names.has(`sheet${n}`)) n++;
      this.workbook.sheets.push(createBlankSheet(`Sheet${n}`));
      this.workbook.activeSheetIndex = this.workbook.sheets.length - 1;
      this.rebuildEngine();
      this.render();
      this.onSelectionChange(this.selection);
      this.onChange('sheet_add');
    }

    renameSheet(idx, newName) {
      const trimmed = String(newName || '').trim().slice(0, 31);
      if (!trimmed) return false;
      if (this.workbook.sheets.some((s, i) => i !== idx && s.name.toLowerCase() === trimmed.toLowerCase())) {
        this.onStatus('A worksheet with that name already exists.', true);
        return false;
      }
      this.pushUndo();
      this.workbook.sheets[idx].name = trimmed;
      this.rebuildEngine();
      this.render();
      this.onChange('sheet_rename');
      return true;
    }

    duplicateSheet(idx) {
      this.pushUndo();
      const src = this.workbook.sheets[idx];
      const copy = normalizeSheet(JSON.parse(JSON.stringify(src)), this.workbook.sheets.length);
      let name = `${src.name} Copy`;
      const names = new Set(this.workbook.sheets.map(s => s.name.toLowerCase()));
      let c = 2;
      while (names.has(name.toLowerCase())) name = `${src.name} (${c++})`;
      copy.name = name.slice(0, 31);
      this.workbook.sheets.splice(idx + 1, 0, copy);
      this.workbook.activeSheetIndex = idx + 1;
      this.rebuildEngine();
      this.render();
      this.onChange('sheet_dup');
    }

    deleteSheet(idx) {
      if (this.workbook.sheets.length <= 1) {
        this.onStatus('Cannot delete the only worksheet.', true);
        return false;
      }
      this.pushUndo();
      this.workbook.sheets.splice(idx, 1);
      if (this.workbook.activeSheetIndex >= this.workbook.sheets.length) {
        this.workbook.activeSheetIndex = this.workbook.sheets.length - 1;
      }
      this.rebuildEngine();
      this.render();
      this.onChange('sheet_del');
      return true;
    }

    // ---- Selection & Formatting ----
    getNormSel() {
      return {
        r1: Math.min(this.selection.r1, this.selection.r2),
        c1: Math.min(this.selection.c1, this.selection.c2),
        r2: Math.max(this.selection.r1, this.selection.r2),
        c2: Math.max(this.selection.c1, this.selection.c2),
        activeR: this.selection.activeR,
        activeC: this.selection.activeC
      };
    }

    getSelectionRefStr() {
      const s = this.getNormSel();
      if (s.r1 === s.r2 && s.c1 === s.c2) return addrToStr(s.r1, s.c1);
      return `${addrToStr(s.r1, s.c1)}:${addrToStr(s.r2, s.c2)}`;
    }

    selectAddressOrRange(refStr) {
      const rng = parseRangeRef(refStr);
      if (!rng) return false;
      this.ensureSize(rng.r2 + 1, rng.c2 + 1);
      this.selection = { r1: rng.r1, c1: rng.c1, r2: rng.r2, c2: rng.c2, activeR: rng.r1, activeC: rng.c1 };
      this.render();
      this.onSelectionChange(this.selection);
      const cellEl = this.activeContainer?.querySelector(`td[data-r="${rng.r1}"][data-c="${rng.c1}"]`);
      if (cellEl && cellEl.scrollIntoView) cellEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return true;
    }

    applyStyle(stylePatch, toggleKey = null) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      let toggleTarget = true;
      if (toggleKey) {
        const cur = s.styles[`${sel.activeR}:${sel.activeC}`] || {};
        toggleTarget = !cur[toggleKey];
      }
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          const k = `${r}:${c}`;
          const prev = Object.assign({}, s.styles[k] || {});
          if (toggleKey) prev[toggleKey] = toggleTarget;
          else Object.assign(prev, stylePatch);
          s.styles[k] = prev;
        }
      }
      this.render();
      this.onChange('format');
    }

    applyNumberFormat(fmtKey) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          if (!fmtKey || fmtKey === 'general') delete s.formats[`${r}:${c}`];
          else s.formats[`${r}:${c}`] = fmtKey;
        }
      }
      this.render();
      this.onChange('format');
    }

    mergeSelection() {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      if (sel.r1 === sel.r2 && sel.c1 === sel.c2) {
        this.onStatus('Select 2 or more cells to merge.', true);
        return;
      }
      this.pushUndo();
      s.merges = s.merges.filter(m => m.e.r < sel.r1 || m.s.r > sel.r2 || m.e.c < sel.c1 || m.s.c > sel.c2);
      s.merges.push({ s: { r: sel.r1, c: sel.c1 }, e: { r: sel.r2, c: sel.c2 } });
      this.render();
      this.onChange('merge');
    }

    unmergeSelection() {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      s.merges = s.merges.filter(m => m.e.r < sel.r1 || m.s.r > sel.r2 || m.e.c < sel.c1 || m.s.c > sel.c2);
      this.render();
      this.onChange('unmerge');
    }

    setFreezePanes(mode) {
      const s = this.activeSheet;
      this.pushUndo();
      if (mode === 'topRow') s.freeze = { row: 1, col: s.freeze.col || 0 };
      else if (mode === 'firstCol') s.freeze = { row: s.freeze.row || 0, col: 1 };
      else if (mode === 'selection') s.freeze = { row: this.selection.activeR, col: this.selection.activeC };
      else s.freeze = { row: 0, col: 0 };
      this.render();
      this.onChange('freeze');
    }

    addConditionalRule(rule) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      s.conditionalFormats.push(Object.assign({
        id: 'cf_' + Date.now(),
        r1: sel.r1, c1: sel.c1, r2: sel.r2, c2: sel.c2
      }, rule));
      this.render();
      this.onChange('cf');
    }

    clearConditionalRules() {
      this.pushUndo();
      this.activeSheet.conditionalFormats = [];
      this.render();
      this.onChange('cf');
    }

    setDataValidation(rule) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          if (!rule) delete s.dataValidations[`${r}:${c}`];
          else s.dataValidations[`${r}:${c}`] = rule;
        }
      }
      this.render();
      this.onChange('validation');
    }

    // ---- Clipboard: Copy, Cut, Paste with Relative Formula Shift ----
    copySelection(isCut = false) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      const matrix = [];
      for (let r = sel.r1; r <= sel.r2; r++) {
        const row = [];
        for (let c = sel.c1; c <= sel.c2; c++) {
          row.push({
            raw: s.data[r][c],
            style: s.styles[`${r}:${c}`] ? Object.assign({}, s.styles[`${r}:${c}`]) : null,
            fmt: s.formats[`${r}:${c}`] || null
          });
        }
        matrix.push(row);
      }
      this.clipboard = { originR: sel.r1, originC: sel.c1, isCut, matrix };
      const idx = this.workbook.activeSheetIndex;
      const tsv = matrix.map((row, rOff) => row.map((cell, cOff) => {
        const val = this.getEvaluatedValue(idx, sel.r1 + rOff, sel.c1 + cOff);
        return (val && typeof val === 'object' && val.value) ? val.value : (val ?? '');
      }).join('\t')).join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tsv).catch(() => {});
      }
      this.onStatus(`${isCut ? 'Cut' : 'Copied'} ${this.getSelectionRefStr()}`);
    }

    pasteSelection() {
      if (!this.clipboard) return;
      const s = this.activeSheet;
      const targetR = this.selection.activeR;
      const targetC = this.selection.activeC;
      const { originR, originC, isCut, matrix } = this.clipboard;

      this.pushUndo();
      this.ensureSize(targetR + matrix.length, targetC + (matrix[0] ? matrix[0].length : 1));
      const dRow = targetR - originR;
      const dCol = targetC - originC;

      if (isCut) {
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            s.data[originR + r][originC + c] = '';
            delete s.styles[`${originR + r}:${originC + c}`];
            delete s.formats[`${originR + r}:${originC + c}`];
          }
        }
      }

      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          const item = matrix[r][c];
          const tr = targetR + r, tc = targetC + c;
          s.data[tr][tc] = (typeof item.raw === 'string' && item.raw.startsWith('=') && !isCut)
            ? shiftFormulaRefs(item.raw, dRow, dCol)
            : item.raw;
          if (item.style) s.styles[`${tr}:${tc}`] = Object.assign({}, item.style);
          if (item.fmt) s.formats[`${tr}:${tc}`] = item.fmt;
        }
      }
      if (isCut) this.clipboard = null;
      this.rebuildEngine();
      this.render();
      this.onChange('paste');
    }

    pasteValuesOnly() {
      return this.pasteSpecial('values');
    }

    pasteSpecial(mode = 'values') {
      if (!this.clipboard || this._isProtectedBlock()) return false;
      const s = this.activeSheet;
      const targetR = this.selection.activeR;
      const targetC = this.selection.activeC;
      const sIdx = this.workbook.activeSheetIndex;
      const { originR, originC, matrix } = this.clipboard;
      const srcRows = matrix.length;
      const srcCols = matrix[0] ? matrix[0].length : 1;
      this.pushUndo();

      if (mode === 'transpose') {
        this.ensureSize(targetR + srcCols, targetC + srcRows);
        for (let r = 0; r < srcRows; r++) {
          for (let c = 0; c < srcCols; c++) {
            const item = matrix[r][c];
            const tr = targetR + c, tc = targetC + r;
            s.data[tr][tc] = (typeof item.raw === 'string' && item.raw.startsWith('='))
              ? shiftFormulaRefs(item.raw, tr - (originR + r), tc - (originC + c))
              : item.raw;
            if (item.style) s.styles[`${tr}:${tc}`] = Object.assign({}, item.style);
            if (item.fmt) s.formats[`${tr}:${tc}`] = item.fmt;
          }
        }
      } else {
        this.ensureSize(targetR + srcRows, targetC + srcCols);
        const dRow = targetR - originR;
        const dCol = targetC - originC;
        for (let r = 0; r < srcRows; r++) {
          for (let c = 0; c < srcCols; c++) {
            const item = matrix[r][c];
            const tr = targetR + r, tc = targetC + c;
            if (mode === 'values') {
              let val = item.raw;
              if (typeof val === 'string' && val.startsWith('=')) {
                const ev = this.getEvaluatedValue(sIdx, originR + r, originC + c);
                val = (ev && typeof ev === 'object' && ev.value) ? ev.value : (ev ?? '');
              }
              s.data[tr][tc] = val;
            } else if (mode === 'formulas') {
              s.data[tr][tc] = (typeof item.raw === 'string' && item.raw.startsWith('='))
                ? shiftFormulaRefs(item.raw, dRow, dCol)
                : item.raw;
            } else if (mode === 'formats') {
              if (item.style) s.styles[`${tr}:${tc}`] = Object.assign({}, item.style);
              if (item.fmt) s.formats[`${tr}:${tc}`] = item.fmt;
            } else {
              s.data[tr][tc] = (typeof item.raw === 'string' && item.raw.startsWith('='))
                ? shiftFormulaRefs(item.raw, dRow, dCol)
                : item.raw;
              if (item.style) s.styles[`${tr}:${tc}`] = Object.assign({}, item.style);
              if (item.fmt) s.formats[`${tr}:${tc}`] = item.fmt;
            }
          }
        }
      }
      this.rebuildEngine();
      this.render();
      this.onChange('paste_special');
      this.onStatus(`Paste Special (${mode}) applied`);
      return true;
    }

    _smartFillValue(seed0, seed1, offset) {
      // offset >= 1 relative to srcR1
      if (typeof seed0 === 'number' && typeof seed1 === 'number') {
        const step = seed1 - seed0;
        return Math.round((seed0 + step * offset) * 1e9) / 1e9;
      }
      if (typeof seed0 === 'string' && seed0.startsWith('=')) {
        return shiftFormulaRefs(seed0, offset, 0);
      }
      const str0 = typeof seed0 === 'string' ? seed0.trim() : '';
      const str1 = typeof seed1 === 'string' ? seed1.trim() : '';
      const lists = [
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
        ['Q1', 'Q2', 'Q3', 'Q4']
      ];
      for (const list of lists) {
        const idx0 = list.findIndex((it) => it.toLowerCase() === str0.toLowerCase());
        if (idx0 !== -1) {
          const idx1 = str1 ? list.findIndex((it) => it.toLowerCase() === str1.toLowerCase()) : -1;
          const step = idx1 !== -1 ? ((idx1 - idx0 + list.length) % list.length || 1) : 1;
          const res = list[(idx0 + step * offset) % list.length];
          return str0 === str0.toUpperCase() ? res.toUpperCase() : res;
        }
      }
      const m0 = str0.match(/^(.*?)(\d+)$/);
      if (m0) {
        const prefix = m0[1];
        const baseNum = parseInt(m0[2], 10);
        const m1 = str1 ? str1.match(/^(.*?)(\d+)$/) : null;
        const step = (m1 && m1[1] === prefix) ? (parseInt(m1[2], 10) - baseNum) : 1;
        return `${prefix}${baseNum + step * offset}`;
      }
      if (typeof seed0 === 'number') {
        return seed0;
      }
      return seed0;
    }

    fillSeriesRange(srcR1, srcC1, destR2, destC2) {
      if (this._isProtectedBlock()) return false;
      const s = this.activeSheet;
      const rEnd = Math.max(srcR1, destR2);
      const cEnd = Math.max(srcC1, destC2);
      if (rEnd === srcR1 && cEnd === srcC1) return false;
      this.pushUndo();
      this.ensureSize(rEnd + 1, cEnd + 1);
      for (let c = srcC1; c <= cEnd; c++) {
        const seed0 = s.data[srcR1][c];
        const seed1 = (srcR1 + 1 <= rEnd) ? s.data[srcR1 + 1][c] : '';
        const hasExplicitSecondSeed = (seed1 !== '' && seed1 !== undefined && seed1 !== null) && (
          (typeof seed0 === 'number' && typeof seed1 === 'number') ||
          (typeof seed0 === 'string' && typeof seed1 === 'string' && seed1 !== '')
        );
        const startLoop = hasExplicitSecondSeed ? srcR1 + 2 : srcR1 + 1;
        for (let r = startLoop; r <= rEnd; r++) {
          s.data[r][c] = this._smartFillValue(seed0, hasExplicitSecondSeed ? seed1 : '', r - srcR1);
          if (s.styles[`${srcR1}:${c}`]) s.styles[`${r}:${c}`] = Object.assign({}, s.styles[`${srcR1}:${c}`]);
          if (s.formats[`${srcR1}:${c}`]) s.formats[`${r}:${c}`] = s.formats[`${srcR1}:${c}`];
        }
      }
      this.rebuildEngine();
      this.render();
      this.onChange('fill');
      return true;
    }

    fillDownSelection() {
      const sel = this.getNormSel();
      if (sel.r2 === sel.r1) {
        if (sel.r1 === 0) return false;
        return this.fillSeriesRange(sel.r1 - 1, sel.c1, sel.r1, sel.c2);
      }
      return this.fillSeriesRange(sel.r1, sel.c1, sel.r2, sel.c2);
    }

    formatAsTable(theme) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      const th = Object.assign({ headerBg: '#0f2b46', headerFg: '#ffffff', zebraBg: '#f8fafc', altBg: '#ffffff' }, theme || {});
      if (sel.r2 === sel.r1 && sel.c2 === sel.c1) {
        let rMax = sel.r1, cMax = sel.c1;
        while (rMax + 1 < s.data.length && s.data[rMax + 1].some((v, idx) => idx >= sel.c1 && v !== '')) rMax++;
        while (cMax + 1 < s.data[0].length && s.data[sel.r1][cMax + 1] !== '') cMax++;
        sel.r2 = Math.max(sel.r1 + 1, rMax);
        sel.c2 = Math.max(sel.c1 + 1, cMax);
      }
      this.pushUndo();
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          const k = `${r}:${c}`;
          const prev = Object.assign({}, s.styles[k] || {});
          prev.border = 'all';
          if (r === sel.r1) {
            prev.bold = true;
            prev.bg = th.headerBg;
            prev.color = th.headerFg;
          } else {
            prev.bg = ((r - sel.r1) % 2 === 1) ? th.zebraBg : th.altBg;
          }
          s.styles[k] = prev;
        }
      }
      this.render();
      this.onChange('format_table');
      return true;
    }

    clearSelection() {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      for (let r = sel.r1; r <= sel.r2; r++) {
        for (let c = sel.c1; c <= sel.c2; c++) {
          s.data[r][c] = '';
        }
      }
      this.rebuildEngine();
      this.render();
      this.onChange('clear');
    }

    // ---- Data Management Tools ----
    sortActiveColumn(ascending = true) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      const sIdx = this.workbook.activeSheetIndex;
      const col = sel.activeC;

      // Determine non-empty data block bounds
      let startRow = sel.r1 === sel.r2 ? 1 : sel.r1; // assume row 0 is header if single cell selected
      let endRow = sel.r1 === sel.r2 ? s.data.length - 1 : sel.r2;
      while (endRow > startRow && s.data[endRow].every(v => v === '')) endRow--;
      if (endRow <= startRow) {
        this.onStatus('Not enough rows to sort.', true);
        return;
      }

      this.pushUndo();
      const maxC = sel.r1 === sel.r2 ? s.data[0].length - 1 : sel.c2;
      const minC = sel.r1 === sel.r2 ? 0 : sel.c1;

      const sliceRows = [];
      for (let r = startRow; r <= endRow; r++) {
        sliceRows.push({
          key: this.getEvaluatedValue(sIdx, r, col),
          cells: s.data[r].slice(minC, maxC + 1)
        });
      }
      sliceRows.sort((a, b) => {
        const va = a.key, vb = b.key;
        if (va === '' && vb === '') return 0;
        if (va === '') return 1;
        if (vb === '') return -1;
        if (typeof va === 'number' && typeof vb === 'number') return ascending ? va - vb : vb - va;
        return ascending ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
      });
      sliceRows.forEach((item, offset) => {
        for (let c = minC; c <= maxC; c++) {
          s.data[startRow + offset][c] = item.cells[c - minC];
        }
      });
      this.rebuildEngine();
      this.render();
      this.onChange('sort');
      this.onStatus(`Sorted column ${colToLetter(col)} (${ascending ? 'A→Z' : 'Z→A'})`);
    }

    removeDuplicates(colIndices, hasHeader = true) {
      const s = this.activeSheet;
      const sIdx = this.workbook.activeSheetIndex;
      const startRow = hasHeader ? 1 : 0;
      const seen = new Set();
      const keptRows = hasHeader ? [s.data[0].slice()] : [];
      let removed = 0;

      for (let r = startRow; r < s.data.length; r++) {
        const row = s.data[r];
        if (row.every(v => v === '')) continue;
        const key = colIndices.map(c => String(this.getEvaluatedValue(sIdx, r, c) ?? '').trim().toLowerCase()).join('\u0001');
        if (seen.has(key)) {
          removed++;
        } else {
          seen.add(key);
          keptRows.push(row.slice());
        }
      }
      this.pushUndo();
      const colsCount = s.data[0].length;
      while (keptRows.length < DEFAULT_ROWS) keptRows.push(Array(colsCount).fill(''));
      s.data = keptRows;
      this.rebuildEngine();
      this.render();
      this.onChange('dedup');
      return removed;
    }

    findAndReplace(findText, replaceText, { matchCase = false, mode = 'findNext' } = {}) {
      const s = this.activeSheet;
      const sIdx = this.workbook.activeSheetIndex;
      if (!findText) return { count: 0 };
      const needle = matchCase ? findText : findText.toLowerCase();

      if (mode === 'replaceAll') {
        this.pushUndo();
        let count = 0;
        for (let r = 0; r < s.data.length; r++) {
          for (let c = 0; c < s.data[r].length; c++) {
            const raw = String(s.data[r][c] ?? '');
            if (!raw) continue;
            const hay = matchCase ? raw : raw.toLowerCase();
            if (hay.includes(needle)) {
              const rx = new RegExp(findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
              s.data[r][c] = parseUserInput(raw.replace(rx, replaceText));
              count++;
            }
          }
        }
        this.rebuildEngine();
        this.render();
        this.onChange('replace');
        return { count };
      }

      const matches = [];
      for (let r = 0; r < s.data.length; r++) {
        for (let c = 0; c < s.data[r].length; c++) {
          const raw = String(s.data[r][c] ?? '');
          const ev = String(this.getEvaluatedValue(sIdx, r, c) ?? '');
          const hay1 = matchCase ? raw : raw.toLowerCase();
          const hay2 = matchCase ? ev : ev.toLowerCase();
          if (hay1.includes(needle) || hay2.includes(needle)) matches.push({ r, c });
        }
      }
      if (!matches.length) return { count: 0 };

      if (mode === 'replaceOne') {
        const curR = this.selection.activeR, curC = this.selection.activeC;
        const curRaw = String(s.data[curR][curC] ?? '');
        const rx = new RegExp(findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
        if (rx.test(curRaw)) {
          this.pushUndo();
          s.data[curR][curC] = parseUserInput(curRaw.replace(rx, replaceText));
          this.rebuildEngine();
          this.render();
          this.onChange('replace');
        }
      }

      this.findMatches = matches;
      this.findCursor = (this.findCursor + 1) % matches.length;
      const m = matches[this.findCursor];
      this.selectAddressOrRange(addrToStr(m.r, m.c));
      return { count: matches.length, current: this.findCursor + 1, address: addrToStr(m.r, m.c) };
    }

    textToColumns(delimiter) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      const col = sel.activeC;
      this.pushUndo();
      let maxParts = 1;
      const splitRows = [];
      for (let r = sel.r1; r <= sel.r2; r++) {
        const txt = String(s.data[r][col] ?? '');
        const parts = txt ? txt.split(delimiter) : [''];
        maxParts = Math.max(maxParts, parts.length);
        splitRows.push({ r, parts });
      }
      this.ensureSize(sel.r2 + 1, col + maxParts);
      splitRows.forEach(({ r, parts }) => {
        parts.forEach((p, offset) => {
          s.data[r][col + offset] = parseUserInput(p.trim());
        });
      });
      this.rebuildEngine();
      this.render();
      this.onChange('textToCols');
      return maxParts;
    }

    cleanSelection(action) {
      const s = this.activeSheet;
      const sel = this.getNormSel();
      this.pushUndo();
      if (action === 'removeBlanks') {
        const kept = [];
        for (let r = 0; r < s.data.length; r++) {
          if (r >= sel.r1 && r <= sel.r2 && s.data[r].every(v => v === '')) continue;
          kept.push(s.data[r]);
        }
        while (kept.length < DEFAULT_ROWS) kept.push(Array(s.data[0].length).fill(''));
        s.data = kept;
      } else {
        for (let r = sel.r1; r <= sel.r2; r++) {
          for (let c = sel.c1; c <= sel.c2; c++) {
            const val = s.data[r][c];
            if (typeof val !== 'string' || val.startsWith('=')) continue;
            if (action === 'trim') s.data[r][c] = val.trim().replace(/\s+/g, ' ');
            else if (action === 'upper') s.data[r][c] = val.toUpperCase();
            else if (action === 'lower') s.data[r][c] = val.toLowerCase();
            else if (action === 'proper') s.data[r][c] = val.replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
          }
        }
      }
      this.rebuildEngine();
      this.render();
      this.onChange('clean');
    }

    // ---- Conditional Formatting Evaluator ----
    _evalConditionalStyle(r, c, evalVal, rawVal, sIdx) {
      const s = this.activeSheet;
      const rules = s.conditionalFormats || [];
      for (let i = rules.length - 1; i >= 0; i--) {
        const rule = rules[i];
        if (r < rule.r1 || r > rule.r2 || c < rule.c1 || c > rule.c2) continue;
        if (evalVal === '' || evalVal === null || evalVal === undefined) continue;
        let match = false;
        const num = typeof evalVal === 'number' ? evalVal : Number(evalVal);
        if (rule.type === 'databar' && Number.isFinite(num)) {
          let minV = Infinity, maxV = -Infinity;
          for (let rr = rule.r1; rr <= rule.r2; rr++) {
            for (let cc = rule.c1; cc <= rule.c2; cc++) {
              const v = Number(this.getEvaluatedValue(sIdx, rr, cc));
              if (Number.isFinite(v)) {
                if (v < minV) minV = v;
                if (v > maxV) maxV = v;
              }
            }
          }
          const baseMin = Math.min(0, minV);
          const span = maxV > baseMin ? (maxV - baseMin) : 1;
          const pct = Math.max(4, Math.min(100, Math.round(((num - baseMin) / span) * 100)));
          return { databarPct: pct, databarColor: rule.bg || 'rgba(16, 185, 129, 0.28)' };
        }
        if (rule.type === 'gt' && Number.isFinite(num)) match = num > Number(rule.v1);
        else if (rule.type === 'lt' && Number.isFinite(num)) match = num < Number(rule.v1);
        else if (rule.type === 'between' && Number.isFinite(num)) match = num >= Number(rule.v1) && num <= Number(rule.v2);
        else if (rule.type === 'contains') match = String(evalVal).toLowerCase().includes(String(rule.v1 || '').toLowerCase());
        else if (rule.type === 'duplicates') {
          let cnt = 0;
          for (let rr = rule.r1; rr <= rule.r2; rr++) {
            for (let cc = rule.c1; cc <= rule.c2; cc++) {
              if (String(this.getEvaluatedValue(sIdx, rr, cc)).toLowerCase() === String(evalVal).toLowerCase()) cnt++;
            }
          }
          match = cnt > 1;
        }
        if (match) return { bg: rule.bg || '#fee2e2', color: rule.color || '#991b1b' };
      }
      return null;
    }

    // ---- Column Filters ----
    setColumnFilter(colIdx, allowedValuesSet) {
      const s = this.activeSheet;
      if (!allowedValuesSet) delete s.filters[colIdx];
      else s.filters[colIdx] = Array.from(allowedValuesSet);
      this.render();
      this.onChange('filter');
    }

    clearAllFilters() {
      this.activeSheet.filters = {};
      this.render();
      this.onChange('filter');
    }

    _isRowFilteredOut(r) {
      const s = this.activeSheet;
      const sIdx = this.workbook.activeSheetIndex;
      if (r === 0) return false; // keep header row visible
      const entries = Object.entries(s.filters || {});
      if (!entries.length) return false;
      for (const [colKey, allowedArr] of entries) {
        const colIdx = parseInt(colKey, 10);
        const val = formatCellValue(this.getEvaluatedValue(sIdx, r, colIdx), s.formats[`${r}:${colIdx}`]) || '(Blank)';
        if (!allowedArr.includes(val)) return true;
      }
      return false;
    }

    // ---- DOM Grid Rendering & Interaction ----
    mount(containerEl) {
      this.activeContainer = containerEl;
      this.render();
    }

    render() {
      const container = this.activeContainer;
      if (!container) return;
      const s = this.activeSheet;
      const sIdx = this.workbook.activeSheetIndex;
      const rows = s.data.length;
      const cols = s.data[0] ? s.data[0].length : DEFAULT_COLS;
      const sel = this.getNormSel();

      // Build merge lookup maps
      const mergeSpanMap = new Map(); // "r:c" -> { rowSpan, colSpan }
      const mergeHiddenSet = new Set();
      (s.merges || []).forEach(m => {
        const rSpan = Math.max(1, m.e.r - m.s.r + 1);
        const cSpan = Math.max(1, m.e.c - m.s.c + 1);
        mergeSpanMap.set(`${m.s.r}:${m.s.c}`, { rSpan, cSpan });
        for (let r = m.s.r; r <= m.e.r; r++) {
          for (let c = m.s.c; c <= m.e.c; c++) {
            if (r !== m.s.r || c !== m.s.c) mergeHiddenSet.add(`${r}:${c}`);
          }
        }
      });

      const table = document.createElement('table');
      table.className = 'excel-grid-table';

      // Colgroup for crisp column widths
      const colgroup = document.createElement('colgroup');
      const cornerCol = document.createElement('col');
      cornerCol.style.width = '46px';
      colgroup.appendChild(cornerCol);
      for (let c = 0; c < cols; c++) {
        const colEl = document.createElement('col');
        colEl.style.width = (s.colWidths[c] || 105) + 'px';
        colgroup.appendChild(colEl);
      }
      table.appendChild(colgroup);

      // Header Row
      const thead = document.createElement('thead');
      const hdrTr = document.createElement('tr');
      const cornerTh = document.createElement('th');
      cornerTh.className = 'grid-corner-th';
      cornerTh.title = 'Select Entire Sheet';
      cornerTh.onclick = () => {
        this.selection = { r1: 0, c1: 0, r2: rows - 1, c2: cols - 1, activeR: 0, activeC: 0 };
        this.render();
        this.onSelectionChange(this.selection);
      };
      hdrTr.appendChild(cornerTh);

      let leftStickyOffset = 46;
      for (let c = 0; c < cols; c++) {
        const th = document.createElement('th');
        th.className = 'grid-col-th' + ((c >= sel.c1 && c <= sel.c2) ? ' col-selected' : '');
        th.dataset.col = c;
        const colW = s.colWidths[c] || 105;
        if (s.freeze.col > 0 && c < s.freeze.col) {
          th.classList.add('frozen-col-hdr');
          th.style.left = leftStickyOffset + 'px';
        }
        leftStickyOffset += colW;

        const hasFilter = Boolean(s.filters && s.filters[c]);
        th.innerHTML = `<span class="col-label">${colToLetter(c)}</span><button type="button" class="col-filter-btn ${hasFilter ? 'active' : ''}" data-filter-col="${c}" title="Filter / Sort Column">&#9662;</button><div class="col-resizer" data-resize-col="${c}"></div>`;
        th.onclick = (e) => {
          if (e.target.closest('.col-resizer') || e.target.closest('.col-filter-btn')) return;
          if (e.shiftKey || (this.rangeSelectMode && this._selKind === 'col')) {
            const anchorC = this.selection.activeC;
            this.selection = { r1: 0, c1: anchorC, r2: rows - 1, c2: c, activeR: 0, activeC: anchorC };
          } else {
            this.selection = { r1: 0, c1: c, r2: rows - 1, c2: c, activeR: 0, activeC: c };
          }
          this._selKind = 'col';
          this.render();
          this.onSelectionChange(this.selection);
        };
        hdrTr.appendChild(th);
      }
      thead.appendChild(hdrTr);
      table.appendChild(thead);

      // Body Rows
      const tbody = document.createElement('tbody');
      const defaultRH = (typeof window !== 'undefined' && window.innerWidth <= 768) ? 32 : 26;
      let topStickyOffset = 28;
      for (let r = 0; r < rows; r++) {
        if (this._isRowFilteredOut(r)) continue;
        const tr = document.createElement('tr');
        const rH = s.rowHeights[r] || defaultRH;
        let rowHasWrap = false;
        if (!s.rowHeights[r]) {
          for (let cw = 0; cw < cols; cw++) {
            if (s.styles[`${r}:${cw}`]?.wrap) { rowHasWrap = true; break; }
          }
        }
        tr.style.height = rowHasWrap ? 'auto' : (rH + 'px');
        const isFrozenRow = s.freeze.row > 0 && r < s.freeze.row;

        const rTh = document.createElement('th');
        rTh.className = 'grid-row-th' + ((r >= sel.r1 && r <= sel.r2) ? ' row-selected' : '');
        rTh.innerHTML = `<span>${r + 1}</span><div class="row-resizer" data-resize-row="${r}"></div>`;
        if (isFrozenRow) {
          rTh.classList.add('frozen-row-hdr');
          rTh.style.top = topStickyOffset + 'px';
        }
        rTh.onclick = (e) => {
          if (e.target.closest('.row-resizer')) return;
          if (e.shiftKey || (this.rangeSelectMode && this._selKind === 'row')) {
            const anchorR = this.selection.activeR;
            this.selection = { r1: anchorR, c1: 0, r2: r, c2: cols - 1, activeR: anchorR, activeC: 0 };
          } else {
            this.selection = { r1: r, c1: 0, r2: r, c2: cols - 1, activeR: r, activeC: 0 };
          }
          this._selKind = 'row';
          this.render();
          this.onSelectionChange(this.selection);
        };
        tr.appendChild(rTh);

        let cellLeftOffset = 46;
        for (let c = 0; c < cols; c++) {
          const colW = s.colWidths[c] || 105;
          const k = `${r}:${c}`;
          if (mergeHiddenSet.has(k)) {
            cellLeftOffset += colW;
            continue;
          }

          const td = document.createElement('td');
          td.className = 'grid-cell';
          td.dataset.r = r;
          td.dataset.c = c;

          const span = mergeSpanMap.get(k);
          if (span) {
            if (span.rSpan > 1) td.rowSpan = span.rSpan;
            if (span.cSpan > 1) td.colSpan = span.cSpan;
          }

          if (isFrozenRow) {
            td.classList.add('frozen-cell');
            td.style.top = topStickyOffset + 'px';
          }
          if (s.freeze.col > 0 && c < s.freeze.col) {
            td.classList.add('frozen-col-cell');
            td.style.left = cellLeftOffset + 'px';
          }
          cellLeftOffset += colW;

          const inSel = r >= sel.r1 && r <= sel.r2 && c >= sel.c1 && c <= sel.c2;
          const isActive = r === sel.activeR && c === sel.activeC;
          if (inSel) td.classList.add('cell-selected');
          if (isActive) td.classList.add('cell-active');

          const raw = s.data[r][c];
          const evalVal = this.getEvaluatedValue(sIdx, r, c);
          const fmt = s.formats[k];
          const st = s.styles[k] || {};
          const display = formatCellValue(evalVal, fmt, st.decimals);
          const isError = Boolean(evalVal && typeof evalVal === 'object' && evalVal.value);

          // Apply cell formatting & conditional formatting
          const cfStyle = this._evalConditionalStyle(r, c, evalVal, raw, sIdx);
          if (st.bold) td.style.fontWeight = '700';
          if (st.italic) td.style.fontStyle = 'italic';
          const decos = [];
          if (st.underline) decos.push('underline');
          if (st.strike) decos.push('line-through');
          if (decos.length) td.style.textDecoration = decos.join(' ');
          if (st.fontFamily) td.style.fontFamily = st.fontFamily;
          if (st.fontSize) td.style.fontSize = st.fontSize + 'px';
          if (cfStyle && cfStyle.color) td.style.color = cfStyle.color;
          else if (st.color) td.style.color = st.color;
          if (cfStyle && cfStyle.databarPct !== undefined) {
            td.style.backgroundImage = `linear-gradient(90deg, ${cfStyle.databarColor} ${cfStyle.databarPct}%, transparent ${cfStyle.databarPct}%)`;
          } else if (cfStyle && cfStyle.bg) {
            td.style.backgroundColor = cfStyle.bg;
          } else if (st.bg) {
            td.style.backgroundColor = st.bg;
          }

          if (st.align) td.style.textAlign = st.align;
          else if (!this.showFormulas && typeof evalVal === 'number') td.style.textAlign = 'right';

          if (st.vAlign) td.style.verticalAlign = st.vAlign;
          if (st.wrap) {
            td.style.whiteSpace = 'normal';
            td.style.wordBreak = 'break-word';
          }
          if (st.border === 'all') td.style.boxShadow = 'inset 0 0 0 1px #475569';
          else if (st.border === 'top') td.style.borderTop = '2px solid #0f172a';
          else if (st.border === 'bottom') td.style.borderBottom = '2px solid #0f172a';
          else if (st.border === 'thick-bottom') td.style.borderBottom = '3px double #0f172a';
          else if (st.border === 'thick-box') td.style.boxShadow = 'inset 0 0 0 2px #0f172a';
          else if (st.border === 'outer') td.style.outline = '1px solid #334155';

          if (isError) {
            td.classList.add('cell-error');
            td.title = evalVal.message || 'Formula Error';
          }

          const commentTxt = s.comments && s.comments[k];
          if (commentTxt) {
            td.classList.add('es-has-comment');
            td.dataset.comment = commentTxt;
            td.title = (td.title ? td.title + ' | ' : '') + 'Note: ' + commentTxt;
          }

          const dv = s.dataValidations[k];
          if (dv && dv.type === 'list') {
            td.classList.add('has-validation-list');
          }

          if (this.showFormulas && typeof raw === 'string' && raw.startsWith('=')) {
            td.textContent = raw;
            td.style.fontFamily = "'Consolas', monospace";
            td.style.color = '#0369a1';
          } else {
            td.textContent = display;
          }
          if (isActive && dv && dv.type === 'list' && Array.isArray(dv.items)) {
            const selDrop = document.createElement('select');
            selDrop.className = 'cell-dv-select';
            const emptyOpt = document.createElement('option');
            emptyOpt.value = '';
            emptyOpt.textContent = '▾';
            selDrop.appendChild(emptyOpt);
            dv.items.forEach(optVal => {
              const o = document.createElement('option');
              o.value = optVal;
              o.textContent = optVal;
              if (String(raw) === String(optVal)) o.selected = true;
              selDrop.appendChild(o);
            });
            selDrop.onchange = (ev) => {
              ev.stopPropagation();
              if (ev.target.value !== '') this.setCellRaw(r, c, ev.target.value);
            };
            selDrop.onmousedown = (ev) => ev.stopPropagation();
            td.appendChild(selDrop);
          }

          if (isActive && !isError) {
            const handle = document.createElement('div');
            handle.className = 'es-fill-handle';
            handle.title = 'Drag down to fill series / formulas';
            handle.dataset.r = r;
            handle.dataset.c = c;
            td.appendChild(handle);
          }

          if (r === sel.r2 && c === sel.c2) {
            td.classList.add('cell-sel-end');
            const extH = document.createElement('div');
            extH.className = 'es-sel-extend-handle';
            extH.title = 'Drag corner to select multiple rows & columns';
            extH.dataset.r = r;
            extH.dataset.c = c;
            td.appendChild(extH);
          }

          tr.appendChild(td);
        }
        if (isFrozenRow) topStickyOffset += rH;
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);

      container.replaceChildren(table);
      this._attachGridEvents(container, table);
    }

    _attachGridEvents(container, table) {
      let isDragging = false;
      let dragMoved = false;
      let wasAlreadyActive = false;
      let startR = 0, startC = 0;

      // Unified Pointer Events for Touch + Mouse Dragging on Resizers, Fill Handle & Range Extend Handle
      table.onpointerdown = (e) => {
        if (e.target.closest('input.grid-inline-editor')) return;

        // Resize columns (mouse or touch)
        const colRes = e.target.closest('.col-resizer');
        if (colRes) {
          e.preventDefault();
          e.stopPropagation();
          const c = parseInt(colRes.dataset.resizeCol, 10);
          const startX = e.clientX;
          const startW = this.activeSheet.colWidths[c] || 105;
          const onMove = (mv) => {
            const newW = Math.max(45, Math.min(420, startW + (mv.clientX - startX)));
            this.activeSheet.colWidths[c] = newW;
            const colsEl = table.querySelectorAll('colgroup col');
            if (colsEl[c + 1]) colsEl[c + 1].style.width = newW + 'px';
          };
          const onUp = () => {
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerup', onUp);
            this.onChange('resize');
          };
          document.addEventListener('pointermove', onMove);
          document.addEventListener('pointerup', onUp);
          return;
        }

        // Resize rows (mouse or touch)
        const rowRes = e.target.closest('.row-resizer');
        if (rowRes) {
          e.preventDefault();
          e.stopPropagation();
          const r = parseInt(rowRes.dataset.resizeRow, 10);
          const startY = e.clientY;
          const startH = this.activeSheet.rowHeights[r] || 26;
          const onMove = (mv) => {
            const newH = Math.max(22, Math.min(180, startH + (mv.clientY - startY)));
            this.activeSheet.rowHeights[r] = newH;
          };
          const onUp = () => {
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerup', onUp);
            this.render();
            this.onChange('resize');
          };
          document.addEventListener('pointermove', onMove);
          document.addEventListener('pointerup', onUp);
          return;
        }

        // Drag Fill Handle (auto-fill down via mouse or touch)
        const fillH = e.target.closest('.es-fill-handle');
        if (fillH) {
          e.preventDefault();
          e.stopPropagation();
          const originR = this.getNormSel().r1;
          const c1 = this.getNormSel().c1;
          const c2 = this.getNormSel().c2;
          let targetR = parseInt(fillH.dataset.r, 10);
          const onFillMove = (mv) => {
            const hit = document.elementFromPoint(mv.clientX, mv.clientY);
            const overTd = hit && hit.closest && hit.closest('td.grid-cell');
            if (overTd) targetR = Math.max(originR, parseInt(overTd.dataset.r, 10));
          };
          const onFillUp = () => {
            document.removeEventListener('pointermove', onFillMove);
            document.removeEventListener('pointerup', onFillUp);
            if (targetR > originR) {
              this.fillSeriesRange(originR, c1, targetR, c2);
              this.selection = { r1: originR, c1, r2: targetR, c2, activeR: originR, activeC: c1 };
              this.render();
              this.onSelectionChange(this.selection);
            }
          };
          document.addEventListener('pointermove', onFillMove);
          document.addEventListener('pointerup', onFillUp);
          return;
        }

        // Drag Touch Range Selection Extend Handle across multiple rows & columns
        const extH = e.target.closest('.es-sel-extend-handle');
        if (extH) {
          e.preventDefault();
          e.stopPropagation();
          const onExtMove = (mv) => {
            const hit = document.elementFromPoint(mv.clientX, mv.clientY);
            const overTd = hit && hit.closest && hit.closest('td.grid-cell');
            if (overTd) {
              const r = parseInt(overTd.dataset.r, 10);
              const c = parseInt(overTd.dataset.c, 10);
              if (this.selection.r2 !== r || this.selection.c2 !== c) {
                this.selection.r2 = r;
                this.selection.c2 = c;
                this._updateSelectionHighlight(table);
                this.onSelectionChange(this.selection);
              }
            }
          };
          const onExtUp = () => {
            document.removeEventListener('pointermove', onExtMove);
            document.removeEventListener('pointerup', onExtUp);
            this.render();
          };
          document.addEventListener('pointermove', onExtMove);
          document.addEventListener('pointerup', onExtUp);
          return;
        }
      };

      // Long-press on mobile touch opens context menu on cell / row / col header
      let longPressTimer = null;
      table.addEventListener('touchstart', (ev) => {
        if (ev.touches.length !== 1) return;
        const t = ev.touches[0];
        const target = ev.target;
        clearTimeout(longPressTimer);
        longPressTimer = setTimeout(() => {
          const rectTarget = target.closest && target.closest('td.grid-cell, th.grid-row-th, th.grid-col-th');
          if (rectTarget) {
            rectTarget.dispatchEvent(new MouseEvent('contextmenu', {
              bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY
            }));
          }
        }, 520);
      }, { passive: true });
      table.addEventListener('touchmove', () => clearTimeout(longPressTimer), { passive: true });
      table.addEventListener('touchend', () => clearTimeout(longPressTimer), { passive: true });

      table.onmousedown = (e) => {
        if (e.target.closest('input.grid-inline-editor')) return;
        if (e.target.closest('.col-resizer, .row-resizer, .es-fill-handle, .es-sel-extend-handle')) return;

        const td = e.target.closest('td.grid-cell');
        if (!td || e.target.closest('.cell-dv-select')) return;
        const r = parseInt(td.dataset.r, 10);
        const c = parseInt(td.dataset.c, 10);

        if (e.shiftKey || (this.rangeSelectMode && this._selKind === 'cell')) {
          this.selection.r2 = r;
          this.selection.c2 = c;
          this._selKind = 'cell';
          this.render();
          this.onSelectionChange(this.selection);
          return;
        }
        this._selKind = 'cell';

        isDragging = true;
        dragMoved = false;
        wasAlreadyActive = (
          r === this.selection.activeR &&
          c === this.selection.activeC &&
          this.selection.r1 === this.selection.r2 &&
          this.selection.c1 === this.selection.c2
        );
        startR = r;
        startC = c;
        this.selection = { r1: r, c1: c, r2: r, c2: c, activeR: r, activeC: c };
        this._updateSelectionHighlight(table);
        this.onSelectionChange(this.selection);
        document.addEventListener('mouseup', stopDrag, { once: true });
      };

      table.onmousemove = (e) => {
        if (!isDragging) return;
        const td = e.target.closest('td.grid-cell');
        if (!td) return;
        const r = parseInt(td.dataset.r, 10);
        const c = parseInt(td.dataset.c, 10);
        if (this.selection.r2 !== r || this.selection.c2 !== c) {
          dragMoved = true;
          this.selection.r2 = r;
          this.selection.c2 = c;
          this._updateSelectionHighlight(table);
          this.onSelectionChange(this.selection);
        }
      };

      const stopDrag = () => {
        const shouldOpenTapEdit = isDragging && wasAlreadyActive && !dragMoved && !this.editingCell && !this.rangeSelectMode;
        isDragging = false;
        dragMoved = false;
        wasAlreadyActive = false;
        if (shouldOpenTapEdit) {
          setTimeout(() => this.startCellEdit(startR, startC), 0);
        }
      };

      table.ondblclick = (e) => {
        const colRes = e.target.closest('.col-resizer');
        if (colRes) {
          e.preventDefault();
          const c = parseInt(colRes.dataset.resizeCol, 10);
          const fitW = this.autoFitColumn(c);
          this.onStatus(`Auto-fitted column ${colToLetter(c)} (${fitW}px)`);
          return;
        }
        const td = e.target.closest('td.grid-cell');
        if (!td) return;
        this.startCellEdit(parseInt(td.dataset.r, 10), parseInt(td.dataset.c, 10));
      };
    }

    _updateSelectionHighlight(table) {
      const sel = this.getNormSel();
      let activeTd = null;
      let endTd = null;
      table.querySelectorAll('td.grid-cell').forEach(td => {
        const r = parseInt(td.dataset.r, 10);
        const c = parseInt(td.dataset.c, 10);
        const isAct = r === sel.activeR && c === sel.activeC;
        const isEnd = r === sel.r2 && c === sel.c2;
        td.classList.toggle('cell-selected', r >= sel.r1 && r <= sel.r2 && c >= sel.c1 && c <= sel.c2);
        td.classList.toggle('cell-active', isAct);
        td.classList.toggle('cell-sel-end', isEnd);
        if (isAct) activeTd = td;
        if (isEnd) endTd = td;
      });
      if (!this.editingCell) {
        if (activeTd && !activeTd.classList.contains('cell-error')) {
          let fh = table.querySelector('.es-fill-handle');
          if (!fh) {
            fh = document.createElement('div');
            fh.className = 'es-fill-handle';
            fh.title = 'Drag down to fill series / formulas';
          }
          fh.dataset.r = sel.activeR;
          fh.dataset.c = sel.activeC;
          if (fh.parentNode !== activeTd) activeTd.appendChild(fh);
        }
        if (endTd) {
          let eh = table.querySelector('.es-sel-extend-handle');
          if (!eh) {
            eh = document.createElement('div');
            eh.className = 'es-sel-extend-handle';
            eh.title = 'Drag corner to select multiple rows & columns';
          }
          eh.dataset.r = sel.r2;
          eh.dataset.c = sel.c2;
          if (eh.parentNode !== endTd) endTd.appendChild(eh);
        }
      }
    }

    startCellEdit(r, c, initialChar = null) {
      if (this._isProtectedBlock()) return;
      const container = this.activeContainer;
      if (!container) return;
      const td = container.querySelector(`td[data-r="${r}"][data-c="${c}"]`);
      if (!td) return;
      if (this.editingCell) return;

      this.editingCell = { r, c };
      const origRaw = String(this.getRawValue(this.workbook.activeSheetIndex, r, c) ?? '');
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'grid-inline-editor';
      input.value = initialChar !== null ? initialChar : origRaw;

      td.textContent = '';
      td.appendChild(input);
      input.focus();
      if (initialChar === null) input.select();

      let committed = false;
      const finish = (save, moveDir = null) => {
        if (committed) return;
        committed = true;
        this.editingCell = null;
        if (save) {
          const val = input.value;
          if (val !== origRaw) {
            this.setCellRaw(r, c, val);
          } else {
            this.render();
          }
        } else {
          this.render();
        }
        if (moveDir) {
          const nr = Math.max(0, Math.min(this.activeSheet.data.length - 1, r + moveDir.dr));
          const nc = Math.max(0, Math.min(this.activeSheet.data[0].length - 1, c + moveDir.dc));
          this.selection = { r1: nr, c1: nc, r2: nr, c2: nc, activeR: nr, activeC: nc };
          this.render();
          this.onSelectionChange(this.selection);
        }
      };

      input.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); finish(true, { dr: 1, dc: 0 }); }
        else if (e.key === 'Tab') { e.preventDefault(); finish(true, { dr: 0, dc: e.shiftKey ? -1 : 1 }); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false, null); }
      };
      input.onblur = () => finish(true, null);
    }

    moveSelection(dr, dc, extend = false) {
      const s = this.activeSheet;
      const nr = Math.max(0, Math.min(s.data.length - 1, (extend ? this.selection.r2 : this.selection.activeR) + dr));
      const nc = Math.max(0, Math.min(s.data[0].length - 1, (extend ? this.selection.c2 : this.selection.activeC) + dc));
      if (extend) {
        this.selection.r2 = nr;
        this.selection.c2 = nc;
      } else {
        this.selection = { r1: nr, c1: nc, r2: nr, c2: nc, activeR: nr, activeC: nc };
      }
      this.render();
      this.onSelectionChange(this.selection);
      const td = this.activeContainer?.querySelector(`td[data-r="${nr}"][data-c="${nc}"]`);
      if (td && td.scrollIntoView) td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  return {
    SpreadsheetController,
    colToLetter,
    letterToCol,
    addrToStr,
    parseCellRef,
    parseRangeRef,
    createBlankSheet,
    formatCellValue,
    parseUserInput,
    shiftFormulaRefs
  };
}));
