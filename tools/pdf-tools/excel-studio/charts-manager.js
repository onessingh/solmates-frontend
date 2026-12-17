/**
 * SOLMATES Excel Studio - Live Chart.js Data Visualization Manager
 * Supports Column, Bar, Pie, Line, Area, Doughnut, and Scatter charts synced live to sheet ranges.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesChartsManager = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PALETTE = [
    '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#0f2b46'
  ];

  let _chartInstance = null;
  const _canvasCharts = new WeakMap();

  function parseRangeStr(rangeStr) {
    const clean = String(rangeStr || 'A1:B6').trim().toUpperCase();
    const parts = clean.split(':');
    const parseAddr = (a) => {
      const m = a.match(/^([A-Z]+)(\d+)$/);
      if (!m) return null;
      let col = 0;
      for (let i = 0; i < m[1].length; i++) col = col * 26 + (m[1].charCodeAt(i) - 64);
      return { row: parseInt(m[2], 10) - 1, col: col - 1 };
    };
    const s = parseAddr(parts[0]);
    const e = parseAddr(parts[1] || parts[0]);
    if (!s || !e) return null;
    return {
      r1: Math.min(s.row, e.row),
      c1: Math.min(s.col, e.col),
      r2: Math.max(s.row, e.row),
      c2: Math.max(s.col, e.col)
    };
  }

  function extractChartDataset(config, getValFn) {
    const rng = parseRangeStr(config.range);
    if (!rng) return { labels: [], datasets: [], error: 'Invalid range syntax (use e.g. A1:B6)' };
    const sheetIdx = config.sheetIndex || 0;
    const matrix = [];
    for (let r = rng.r1; r <= rng.r2; r++) {
      const row = [];
      for (let c = rng.c1; c <= rng.c2; c++) {
        row.push(getValFn(sheetIdx, r, c));
      }
      matrix.push(row);
    }
    if (matrix.length === 0) return { labels: [], datasets: [] };

    const firstRowIsHeader = matrix.length > 1 && matrix[0].slice(1).some(v => typeof v === 'string' && v.trim() !== '' && Number.isNaN(Number(v)));
    const startRow = firstRowIsHeader ? 1 : 0;
    const colHeaders = firstRowIsHeader ? matrix[0] : matrix[0].map((_, idx) => `Series ${idx}`);

    const isCircular = config.type === 'pie' || config.type === 'doughnut';
    const isScatter = config.type === 'scatter';

    if (isScatter) {
      const pts = [];
      for (let r = startRow; r < matrix.length; r++) {
        const x = Number(matrix[r][0]);
        const y = Number(matrix[r][1] !== undefined ? matrix[r][1] : matrix[r][0]);
        if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ x, y });
      }
      return {
        labels: [],
        datasets: [{
          label: colHeaders[1] || 'Points',
          data: pts,
          backgroundColor: PALETTE[0],
          borderColor: PALETTE[0],
          pointRadius: 5
        }]
      };
    }

    const labels = [];
    for (let r = startRow; r < matrix.length; r++) {
      labels.push(String(matrix[r][0] ?? `Row ${r + 1}`));
    }

    const numSeriesCols = Math.max(1, (matrix[0] ? matrix[0].length : 1) - 1);
    const datasets = [];
    for (let cOff = 1; cOff <= numSeriesCols; cOff++) {
      const colDataIdx = (matrix[0].length === 1) ? 0 : cOff;
      const values = [];
      for (let r = startRow; r < matrix.length; r++) {
        const n = Number(matrix[r][colDataIdx]);
        values.push(Number.isFinite(n) ? n : 0);
      }
      const baseColor = PALETTE[(cOff - 1) % PALETTE.length];
      datasets.push({
        label: String(colHeaders[colDataIdx] || `Series ${cOff}`),
        data: values,
        backgroundColor: isCircular ? values.map((_, i) => PALETTE[i % PALETTE.length]) : (config.type === 'area' ? baseColor + '33' : baseColor + 'cc'),
        borderColor: isCircular ? '#ffffff' : baseColor,
        borderWidth: 2,
        fill: config.type === 'area',
        tension: 0.3
      });
    }

    return { labels, datasets };
  }

  function renderChart(canvasEl, config, getValFn, isDark = false) {
    if (!canvasEl) return null;
    if (typeof Chart === 'undefined') {
      throw new Error('Chart.js failed to load.');
    }
    const prev = _canvasCharts.get(canvasEl);
    if (prev) {
      prev.destroy();
      _canvasCharts.delete(canvasEl);
    }

    const extracted = extractChartDataset(config, getValFn);
    if (extracted.error) throw new Error(extracted.error);

    const chartJsType = (config.type === 'column' || config.type === 'bar')
      ? 'bar'
      : (config.type === 'area' ? 'line' : config.type);

    const textColor = isDark ? '#e2e8f0' : '#1e293b';
    const gridColor = isDark ? 'rgba(148,163,184,0.18)' : 'rgba(15,43,70,0.08)';

    const opts = {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: config.type === 'bar' ? 'y' : 'x',
      plugins: {
        legend: {
          display: config.showLegend !== false,
          labels: { color: textColor, font: { family: 'Inter, sans-serif', size: 12 } }
        },
        title: {
          display: Boolean(config.title),
          text: config.title || '',
          color: textColor,
          font: { family: 'Outfit, Inter, sans-serif', size: 15, weight: '700' }
        }
      }
    };

    if (chartJsType !== 'pie' && chartJsType !== 'doughnut') {
      opts.scales = {
        x: {
          title: { display: Boolean(config.xLabel), text: config.xLabel || '', color: textColor },
          ticks: { color: textColor },
          grid: { color: gridColor }
        },
        y: {
          title: { display: Boolean(config.yLabel), text: config.yLabel || '', color: textColor },
          ticks: { color: textColor },
          grid: { color: gridColor },
          beginAtZero: true
        }
      };
    }

    const inst = new Chart(canvasEl.getContext('2d'), {
      type: chartJsType,
      data: {
        labels: extracted.labels,
        datasets: extracted.datasets
      },
      options: opts
    });
    _canvasCharts.set(canvasEl, inst);
    _chartInstance = inst;
    return inst;
  }

  function destroyChart(canvasEl) {
    if (canvasEl && _canvasCharts.has(canvasEl)) {
      _canvasCharts.get(canvasEl).destroy();
      _canvasCharts.delete(canvasEl);
      return;
    }
    if (_chartInstance) {
      _chartInstance.destroy();
      _chartInstance = null;
    }
  }

  function downloadChartPng(canvasEl, filename = 'solmates_chart.png') {
    if (!canvasEl) return;
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvasEl.toDataURL('image/png', 1.0);
    link.click();
  }

  return {
    renderChart,
    destroyChart,
    downloadChartPng,
    extractChartDataset,
    parseRangeStr
  };
}));
