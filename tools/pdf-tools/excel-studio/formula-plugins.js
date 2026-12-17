/**
 * SOLMATES Excel Studio - Custom HyperFormula 2.7 Function Plugins
 * Extends HyperFormula with verified Excel 365 / Statistical / Database / Lookup functions
 * and exposes truthful engine compatibility verification.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesExcelPlugins = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const COMPATIBILITY_NOTES = {
    INDIRECT: {
      status: 'alternative',
      label: 'Limited in Browser Engine',
      reason: 'Dynamic string-to-reference evaluation via INDIRECT is not built into the browser dependency graph.',
      alternative: 'Use INDEX(range, row, col), OFFSET(start, rows, cols), or CHOOSE(idx, A1, B1) for dynamic lookups.'
    },
    LET: {
      status: 'alternative',
      label: 'Not Supported in Browser Engine',
      reason: 'Excel 365 inline variable binding LET() requires a recursive lexical scope not supported by HyperFormula 2.7.',
      alternative: 'Place intermediate calculations in helper cells and reference them cleanly.'
    },
    LAMBDA: {
      status: 'alternative',
      label: 'Not Supported in Browser Engine',
      reason: 'Excel 365 user-defined anonymous LAMBDA() functions require Excel Name Manager runtime.',
      alternative: 'Write standard nested formulas or use SUMPRODUCT / FILTER / Formula Generator helpers.'
    },
    CELL: {
      status: 'alternative',
      label: 'Not Supported in Browser Engine',
      reason: 'Host desktop metadata inspection CELL("filename"/"format", ref) is unavailable in browser sandboxes.',
      alternative: 'Use ROW(ref), COLUMN(ref), ISNUMBER(ref), ISTEXT(ref), ISFORMULA(ref), or TYPE(ref).'
    }
  };

  let _registered = false;

  function resolveHFModule(input) {
    if (input && input.HyperFormula && input.FunctionPlugin) return input;
    if (input && input.HyperFormula && input.HyperFormula.FunctionPlugin) return input.HyperFormula;
    if (typeof HyperFormula !== 'undefined') {
      if (HyperFormula && HyperFormula.FunctionPlugin) return HyperFormula;
      if (HyperFormula && HyperFormula.HyperFormula) return HyperFormula;
    }
    return input;
  }

  function registerSolmatesExcelPlugins(hfInput) {
    const hfModule = resolveHFModule(hfInput);
    if (!hfModule || !hfModule.HyperFormula || !hfModule.FunctionPlugin) return false;
    const { HyperFormula, FunctionPlugin, FunctionArgumentType, SimpleRangeValue, CellError, ErrorType } = hfModule;
    if (_registered) return true;

    const isCellError = (v) => Boolean(v && typeof v === 'object' && (v instanceof CellError || v.type || String(v.value || '').startsWith('#')));
    const isBlank = (v) => v === null || v === undefined || v === '' || (hfModule.EmptyValue && v === hfModule.EmptyValue);
    const toScalarList = (arg) => {
      if (arg && typeof arg === 'object') {
        if (typeof arg.valuesFromTopLeftCorner === 'function') return arg.valuesFromTopLeftCorner();
        if (Array.isArray(arg.data)) {
          const out = [];
          for (const row of arg.data) for (const cell of row) out.push(cell);
          return out;
        }
        if (typeof arg.data === 'function') {
          const out = [];
          for (const row of arg.data()) for (const cell of row) out.push(cell);
          return out;
        }
      }
      return [arg];
    };
    const toMatrix = (arg) => {
      if (arg && typeof arg === 'object') {
        if (Array.isArray(arg.data)) return arg.data.map(r => r.slice());
        if (typeof arg.data === 'function') return arg.data().map(r => r.slice());
      }
      return [[arg]];
    };
    const toNumericList = (arg) => {
      const out = [];
      for (const v of toScalarList(arg)) {
        if (typeof v === 'number' && Number.isFinite(v)) out.push(v);
      }
      return out;
    };
    const valsEqual = (a, b) => {
      if (isBlank(a) && isBlank(b)) return true;
      if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase();
      return a === b;
    };
    const wildcardToRegex = (pattern) => {
      const esc = String(pattern).replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\\\*/g, '.*').replace(/\\\?/g, '.');
      return new RegExp('^' + esc + '$', 'i');
    };
    const matchCriteria = (val, crit) => {
      if (isCellError(val)) return false;
      if (isBlank(crit)) return isBlank(val);
      if (typeof crit === 'number' || typeof crit === 'boolean') return valsEqual(val, crit);
      const s = String(crit);
      const opMatch = s.match(/^(<=|>=|<>|<|>|=)(.*)$/);
      if (opMatch) {
        const op = opMatch[1];
        const rhsRaw = opMatch[2].trim();
        const rhsNum = Number(rhsRaw);
        const rhsIsNum = rhsRaw !== '' && !Number.isNaN(rhsNum);
        const valNum = typeof val === 'number' ? val : (rhsIsNum && val !== '' && !isBlank(val) && !Number.isNaN(Number(val)) ? Number(val) : null);
        if (op === '=' && rhsRaw === '') return isBlank(val);
        if (op === '<>' && rhsRaw === '') return !isBlank(val);
        if (rhsIsNum && valNum !== null) {
          if (op === '>') return valNum > rhsNum;
          if (op === '<') return valNum < rhsNum;
          if (op === '>=') return valNum >= rhsNum;
          if (op === '<=') return valNum <= rhsNum;
          if (op === '=') return valNum === rhsNum;
          if (op === '<>') return valNum !== rhsNum;
        }
        const lv = isBlank(val) ? '' : String(val).toLowerCase();
        const rv = rhsRaw.toLowerCase();
        if (op === '=') return (rhsRaw.includes('*') || rhsRaw.includes('?')) ? wildcardToRegex(rhsRaw).test(String(val ?? '')) : lv === rv;
        if (op === '<>') return (rhsRaw.includes('*') || rhsRaw.includes('?')) ? !wildcardToRegex(rhsRaw).test(String(val ?? '')) : lv !== rv;
        if (op === '>') return lv > rv;
        if (op === '<') return lv < rv;
        if (op === '>=') return lv >= rv;
        if (op === '<=') return lv <= rv;
      }
      if (s.includes('*') || s.includes('?')) {
        return !isBlank(val) && wildcardToRegex(s).test(String(val));
      }
      return valsEqual(val, crit);
    };
    const compareExcelValues = (a, b, order = 1) => {
      const ba = isBlank(a), bb = isBlank(b);
      if (ba && bb) return 0;
      if (ba) return 1;
      if (bb) return -1;
      const na = typeof a === 'number', nb = typeof b === 'number';
      if (na && nb) return (a - b) * order;
      if (na && !nb) return -1 * order;
      if (!na && nb) return 1 * order;
      return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' }) * order;
    };
    const getArgArraySize = (plugin, argAst, state) => plugin.arraySizeForAst(argAst, state);
    const makeArraySize = (plugin, ast, state, width, height) => {
      const probe = getArgArraySize(plugin, ast.args[0], state);
      return new probe.constructor(Math.max(1, width), Math.max(1, height));
    };
    const toNonRefArraySize = (base) => new base.constructor(Math.max(1, base.width), Math.max(1, base.height));
    const toArrayResult = (mat) => {
      if (mat.length === 1 && mat[0].length === 1) return mat[0][0];
      return SimpleRangeValue.onlyValues(mat);
    };

    class SolmatesStudioPlugin extends FunctionPlugin {
      concatFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('CONCAT'), (...args) => {
          let res = '';
          for (const a of args) {
            for (const v of toScalarList(a)) {
              if (isCellError(v)) return v;
              if (!isBlank(v)) res += String(v);
            }
          }
          return res;
        });
      }

      textjoinFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('TEXTJOIN'), (delim, ignoreEmpty, ...args) => {
          if (isCellError(delim)) return delim;
          const d = isBlank(delim) ? '' : String(delim);
          const skipEmpty = Boolean(ignoreEmpty);
          const parts = [];
          for (const a of args) {
            for (const v of toScalarList(a)) {
              if (isCellError(v)) return v;
              const empty = isBlank(v) || String(v) === '';
              if (skipEmpty && empty) continue;
              parts.push(empty ? '' : String(v));
            }
          }
          return parts.join(d);
        });
      }

      averageifsFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('AVERAGEIFS'), (avgArg, ...pairs) => {
          if (pairs.length < 2 || pairs.length % 2 !== 0) return new CellError(ErrorType.VALUE);
          const avgVals = toScalarList(avgArg);
          const pairList = [];
          for (let i = 0; i < pairs.length; i += 2) {
            const rng = toScalarList(pairs[i]);
            if (rng.length !== avgVals.length) return new CellError(ErrorType.VALUE);
            pairList.push({ rng, crit: pairs[i + 1] });
          }
          let sum = 0, count = 0;
          for (let idx = 0; idx < avgVals.length; idx++) {
            const v = avgVals[idx];
            if (typeof v !== 'number' || !Number.isFinite(v)) continue;
            if (pairList.every(p => matchCriteria(p.rng[idx], p.crit))) {
              sum += v;
              count++;
            }
          }
          return count === 0 ? new CellError(ErrorType.DIV_BY_ZERO) : sum / count;
        });
      }

      _findIndex(lookupVal, lookupList, matchMode = 0, searchMode = 1) {
        const len = lookupList.length;
        const indices = [];
        if (searchMode === -1) {
          for (let i = len - 1; i >= 0; i--) indices.push(i);
        } else {
          for (let i = 0; i < len; i++) indices.push(i);
        }
        if (matchMode === 0) {
          for (const i of indices) {
            if (!isCellError(lookupList[i]) && valsEqual(lookupList[i], lookupVal)) return i;
          }
          return -1;
        }
        if (matchMode === 2) {
          const rx = wildcardToRegex(isBlank(lookupVal) ? '' : String(lookupVal));
          for (const i of indices) {
            const item = lookupList[i];
            if (!isCellError(item) && !isBlank(item) && rx.test(String(item))) return i;
          }
          return -1;
        }
        if (matchMode === -1 || matchMode === 1) {
          for (const i of indices) {
            if (!isCellError(lookupList[i]) && valsEqual(lookupList[i], lookupVal)) return i;
          }
          let bestIdx = -1;
          for (const i of indices) {
            const item = lookupList[i];
            if (isCellError(item) || isBlank(item)) continue;
            const cmp = compareExcelValues(item, lookupVal, 1);
            if (matchMode === -1 && cmp <= 0) {
              if (bestIdx === -1 || compareExcelValues(item, lookupList[bestIdx], 1) > 0) bestIdx = i;
            } else if (matchMode === 1 && cmp >= 0) {
              if (bestIdx === -1 || compareExcelValues(item, lookupList[bestIdx], 1) < 0) bestIdx = i;
            }
          }
          return bestIdx;
        }
        return -1;
      }

      xlookupFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('XLOOKUP'), (lookupVal, lookupArg, returnArg, ifNotFound, matchMode = 0, searchMode = 1) => {
          if (isCellError(lookupVal)) return lookupVal;
          const lMat = toMatrix(lookupArg);
          const rMat = toMatrix(returnArg);
          const isRowLookup = lMat.length === 1 && lMat[0].length > 1;
          const lookupVec = isRowLookup ? lMat[0] : lMat.map(r => r[0]);
          const idx = this._findIndex(lookupVal, lookupVec, matchMode || 0, searchMode || 1);
          if (idx === -1) {
            return ifNotFound !== undefined ? ifNotFound : new CellError(ErrorType.NA);
          }
          if (isRowLookup) {
            if (rMat.length === 1) return rMat[0][idx] ?? new CellError(ErrorType.REF);
            return SimpleRangeValue.onlyValues(rMat.map(row => [row[idx]]));
          }
          if (!rMat[idx]) return new CellError(ErrorType.REF);
          return rMat[idx].length === 1 ? rMat[idx][0] : SimpleRangeValue.onlyValues([rMat[idx]]);
        });
      }

      xmatchFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('XMATCH'), (lookupVal, lookupArg, matchMode = 0, searchMode = 1) => {
          if (isCellError(lookupVal)) return lookupVal;
          const lookupVec = toScalarList(lookupArg);
          const idx = this._findIndex(lookupVal, lookupVec, matchMode || 0, searchMode || 1);
          return idx === -1 ? new CellError(ErrorType.NA) : idx + 1;
        });
      }

      rankFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('RANK.EQ'), (num, refArg, order = 0) => {
          const nums = toNumericList(refArg);
          if (!nums.includes(num)) return new CellError(ErrorType.NA);
          let better = 0;
          for (const n of nums) {
            if (order ? n < num : n > num) better++;
          }
          return better + 1;
        });
      }

      modeFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('MODE.SNGL'), (...args) => {
          const counts = new Map();
          let bestVal = null, bestCnt = 1;
          for (const a of args) {
            for (const v of toNumericList(a)) {
              const c = (counts.get(v) || 0) + 1;
              counts.set(v, c);
              if (c > bestCnt) { bestCnt = c; bestVal = v; }
            }
          }
          return bestVal === null ? new CellError(ErrorType.NA) : bestVal;
        });
      }

      percentileFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('PERCENTILE'), (arrArg, k) => {
          const nums = toNumericList(arrArg).sort((a, b) => a - b);
          if (!nums.length || k < 0 || k > 1) return new CellError(ErrorType.NUM);
          const pos = k * (nums.length - 1);
          const lo = Math.floor(pos);
          const hi = Math.ceil(pos);
          if (lo === hi) return nums[lo];
          return nums[lo] + (pos - lo) * (nums[hi] - nums[lo]);
        });
      }

      quartileFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('QUARTILE'), (arrArg, quart) => {
          if (quart < 0 || quart > 4) return new CellError(ErrorType.NUM);
          const nums = toNumericList(arrArg).sort((a, b) => a - b);
          if (!nums.length) return new CellError(ErrorType.NUM);
          const pos = (quart / 4) * (nums.length - 1);
          const lo = Math.floor(pos);
          const hi = Math.ceil(pos);
          return lo === hi ? nums[lo] : nums[lo] + (pos - lo) * (nums[hi] - nums[lo]);
        });
      }

      irrFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('IRR'), (valArg, guess = 0.1) => {
          const cf = toNumericList(valArg);
          if (cf.length < 2) return new CellError(ErrorType.NUM);
          const hasPos = cf.some(v => v > 0), hasNeg = cf.some(v => v < 0);
          if (!hasPos || !hasNeg) return new CellError(ErrorType.NUM);
          let r = typeof guess === 'number' ? guess : 0.1;
          for (let iter = 0; iter < 100; iter++) {
            let npv = 0, dnpv = 0;
            for (let t = 0; t < cf.length; t++) {
              const denom = Math.pow(1 + r, t);
              npv += cf[t] / denom;
              if (t > 0) dnpv -= (t * cf[t]) / Math.pow(1 + r, t + 1);
            }
            if (Math.abs(npv) < 1e-7) return r;
            if (Math.abs(dnpv) < 1e-12) break;
            const next = r - npv / dnpv;
            if (!Number.isFinite(next) || next <= -0.999) break;
            if (Math.abs(next - r) < 1e-8) return next;
            r = next;
          }
          // Fallback bisection in [-0.95, 5.0]
          let lo = -0.95, hi = 5.0;
          const evalNpv = (rate) => cf.reduce((acc, v, t) => acc + v / Math.pow(1 + rate, t), 0);
          let fLo = evalNpv(lo);
          for (let i = 0; i < 80; i++) {
            const mid = (lo + hi) / 2;
            const fMid = evalNpv(mid);
            if (Math.abs(fMid) < 1e-7) return mid;
            if (fLo * fMid <= 0) hi = mid;
            else { lo = mid; fLo = fMid; }
          }
          return new CellError(ErrorType.NUM);
        });
      }

      aggregateFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('AGGREGATE'), (fnNum, options, ...refs) => {
          const ignoreErr = [2, 3, 6, 7].includes(options);
          const raw = [];
          for (const rf of refs) {
            for (const v of toScalarList(rf)) {
              if (isCellError(v)) {
                if (ignoreErr) continue;
                return v;
              }
              raw.push(v);
            }
          }
          const nums = raw.filter(v => typeof v === 'number' && Number.isFinite(v));
          switch (fnNum) {
            case 1: return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : new CellError(ErrorType.DIV_BY_ZERO);
            case 2: return nums.length;
            case 3: return raw.filter(v => !isBlank(v)).length;
            case 4: return nums.length ? Math.max(...nums) : 0;
            case 5: return nums.length ? Math.min(...nums) : 0;
            case 6: return nums.length ? nums.reduce((a, b) => a * b, 1) : 0;
            case 7:
            case 10: {
              if (nums.length < (fnNum === 7 ? 2 : 1)) return new CellError(ErrorType.DIV_BY_ZERO);
              const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
              const sumSq = nums.reduce((a, b) => a + (b - mean) ** 2, 0);
              const v = sumSq / (fnNum === 7 ? nums.length - 1 : nums.length);
              return Math.sqrt(v);
            }
            case 8: {
              if (nums.length < 1) return new CellError(ErrorType.DIV_BY_ZERO);
              const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
              return Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length);
            }
            case 9: return nums.reduce((a, b) => a + b, 0);
            case 11: {
              if (nums.length < 2) return new CellError(ErrorType.DIV_BY_ZERO);
              const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
              return nums.reduce((a, b) => a + (b - mean) ** 2, 0) / (nums.length - 1);
            }
            case 12: {
              if (!nums.length) return new CellError(ErrorType.NUM);
              const s = nums.slice().sort((a, b) => a - b);
              const m = Math.floor(s.length / 2);
              return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
            }
            case 13: {
              const cnt = new Map();
              let best = null, bestC = 1;
              for (const n of nums) {
                const c = (cnt.get(n) || 0) + 1;
                cnt.set(n, c);
                if (c > bestC) { bestC = c; best = n; }
              }
              return best === null ? new CellError(ErrorType.NA) : best;
            }
            default:
              return new CellError(ErrorType.VALUE);
          }
        });
      }

      errorTypeFn(ast, state) {
        if (!ast.args || ast.args.length !== 1) return new CellError(ErrorType.NA);
        const val = this.evaluateAst(ast.args[0], state);
        if (!isCellError(val)) return new CellError(ErrorType.NA);
        const map = { NULL: 1, DIV_BY_ZERO: 2, VALUE: 3, REF: 4, NAME: 5, NUM: 6, NA: 7, SPILL: 9 };
        return map[val.type] || new CellError(ErrorType.NA);
      }

      typeFn(ast, state) {
        if (!ast.args || ast.args.length !== 1) return new CellError(ErrorType.NA);
        const val = this.evaluateAst(ast.args[0], state);
        if (val && typeof val === 'object' && (typeof val.data === 'function' || Array.isArray(val.data))) return 64;
        if (isCellError(val)) return 16;
        if (typeof val === 'boolean') return 4;
        if (typeof val === 'number') return 1;
        if (typeof val === 'string') return 2;
        return 1;
      }

      // ---- Dynamic Array Functions ----
      sequenceFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('SEQUENCE'), (rows, cols = 1, start = 1, step = 1) => {
          const r = Math.max(1, Math.min(200, rows));
          const c = Math.max(1, Math.min(50, cols));
          const mat = [];
          let val = start;
          for (let i = 0; i < r; i++) {
            const row = [];
            for (let j = 0; j < c; j++) {
              row.push(val);
              val += step;
            }
            mat.push(row);
          }
          return toArrayResult(mat);
        });
      }
      sequenceSize(ast, state) {
        const r = Math.max(1, Math.min(200, Number(this.evaluateAst(ast.args[0], state)) || 1));
        const c = ast.args[1] ? Math.max(1, Math.min(50, Number(this.evaluateAst(ast.args[1], state)) || 1)) : 1;
        return makeArraySize(this, ast, state, c, r);
      }

      sortFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('SORT'), (arrArg, sortIdx = 1, sortOrder = 1, byCol = false) => {
          let mat = toMatrix(arrArg);
          if (byCol) {
            const transposed = mat[0].map((_, colI) => mat.map(r => r[colI]));
            const idx = (sortIdx || 1) - 1;
            if (idx < 0 || idx >= transposed[0].length) return new CellError(ErrorType.VALUE);
            transposed.sort((a, b) => compareExcelValues(a[idx], b[idx], sortOrder === -1 ? -1 : 1));
            mat = transposed[0].map((_, rowI) => transposed.map(c => c[rowI]));
          } else {
            const idx = (sortIdx || 1) - 1;
            if (idx < 0 || idx >= (mat[0] ? mat[0].length : 0)) return new CellError(ErrorType.VALUE);
            mat.sort((a, b) => compareExcelValues(a[idx], b[idx], sortOrder === -1 ? -1 : 1));
          }
          return toArrayResult(mat);
        });
      }
      sortSize(ast, state) { return toNonRefArraySize(getArgArraySize(this, ast.args[0], state)); }

      sortbyFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('SORTBY'), (arrArg, ...pairs) => {
          const mat = toMatrix(arrArg);
          if (!pairs.length) return toArrayResult(mat);
          const keys = [];
          for (let i = 0; i < pairs.length; i++) {
            const item = pairs[i];
            if (item && typeof item === 'object' && (typeof item.data === 'function' || Array.isArray(item.data))) {
              const next = pairs[i + 1];
              const order = (typeof next === 'number' && (next === 1 || next === -1)) ? next : 1;
              if (typeof next === 'number' && (next === 1 || next === -1)) i++;
              keys.push({ vec: toScalarList(item), order });
            }
          }
          const idxs = mat.map((_, i) => i);
          idxs.sort((ia, ib) => {
            for (const k of keys) {
              const cmp = compareExcelValues(k.vec[ia], k.vec[ib], k.order);
              if (cmp !== 0) return cmp;
            }
            return 0;
          });
          return toArrayResult(idxs.map(i => mat[i]));
        });
      }

      uniqueFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('UNIQUE'), (arrArg, byCol = false, exactlyOnce = false) => {
          const mat = toMatrix(arrArg);
          if (byCol) return toArrayResult(mat);
          const counts = new Map();
          const rowKeys = mat.map(r => r.map(c => isBlank(c) ? '' : String(c).toLowerCase()).join('\u0001'));
          rowKeys.forEach(k => counts.set(k, (counts.get(k) || 0) + 1));
          const seen = new Set();
          const out = [];
          mat.forEach((row, i) => {
            const k = rowKeys[i];
            if (exactlyOnce) {
              if (counts.get(k) === 1) out.push(row);
            } else if (!seen.has(k)) {
              seen.add(k);
              out.push(row);
            }
          });
          return out.length ? toArrayResult(out) : new CellError(ErrorType.CALC || ErrorType.NA);
        });
      }
      uniqueSize(ast, state) { return toNonRefArraySize(getArgArraySize(this, ast.args[0], state)); }

      takeFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('TAKE'), (arrArg, rows, cols) => {
          let mat = toMatrix(arrArg);
          if (rows !== undefined && !isBlank(rows)) {
            if (rows > 0) mat = mat.slice(0, rows);
            else if (rows < 0) mat = mat.slice(rows);
            else return new CellError(ErrorType.CALC || ErrorType.VALUE);
          }
          if (cols !== undefined && !isBlank(cols)) {
            if (cols > 0) mat = mat.map(r => r.slice(0, cols));
            else if (cols < 0) mat = mat.map(r => r.slice(cols));
          }
          return toArrayResult(mat);
        });
      }
      takeSize(ast, state) {
        const base = getArgArraySize(this, ast.args[0], state);
        const rArg = ast.args[1] ? Math.abs(Number(this.evaluateAst(ast.args[1], state))) : base.height;
        const cArg = ast.args[2] ? Math.abs(Number(this.evaluateAst(ast.args[2], state))) : base.width;
        return new base.constructor(Math.max(1, Math.min(base.width, cArg || base.width)), Math.max(1, Math.min(base.height, rArg || base.height)));
      }

      dropFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DROP'), (arrArg, rows, cols) => {
          let mat = toMatrix(arrArg);
          if (rows !== undefined && !isBlank(rows)) {
            if (rows > 0) mat = mat.slice(rows);
            else if (rows < 0) mat = mat.slice(0, Math.max(0, mat.length + rows));
          }
          if (cols !== undefined && !isBlank(cols)) {
            if (cols > 0) mat = mat.map(r => r.slice(cols));
            else if (cols < 0) mat = mat.map(r => r.slice(0, Math.max(0, r.length + cols)));
          }
          if (!mat.length || !mat[0].length) return new CellError(ErrorType.VALUE);
          return toArrayResult(mat);
        });
      }
      dropSize(ast, state) { return toNonRefArraySize(getArgArraySize(this, ast.args[0], state)); }

      choosecolsFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('CHOOSECOLS'), (arrArg, ...colNums) => {
          const mat = toMatrix(arrArg);
          const width = mat[0] ? mat[0].length : 0;
          const indices = [];
          for (const cn of colNums) {
            const idx = cn > 0 ? cn - 1 : width + cn;
            if (idx < 0 || idx >= width) return new CellError(ErrorType.VALUE);
            indices.push(idx);
          }
          return toArrayResult(mat.map(r => indices.map(i => r[i])));
        });
      }
      choosecolsSize(ast, state) {
        const base = getArgArraySize(this, ast.args[0], state);
        return new base.constructor(Math.max(1, ast.args.length - 1), base.height);
      }

      vstackFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('VSTACK'), (...arrays) => {
          const mats = arrays.map(toMatrix);
          const maxW = Math.max(...mats.map(m => (m[0] ? m[0].length : 1)));
          const out = [];
          for (const m of mats) {
            for (const r of m) {
              const padded = r.slice();
              while (padded.length < maxW) padded.push(new CellError(ErrorType.NA));
              out.push(padded);
            }
          }
          return toArrayResult(out);
        });
      }
      vstackSize(ast, state) {
        const sizes = ast.args.map(a => getArgArraySize(this, a, state));
        const maxW = Math.max(...sizes.map(s => s.width));
        const totalH = sizes.reduce((acc, s) => acc + s.height, 0);
        return new sizes[0].constructor(maxW, totalH);
      }

      frequencyFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('FREQUENCY'), (dataArg, binsArg) => {
          const data = toNumericList(dataArg);
          const bins = toNumericList(binsArg).slice().sort((a, b) => a - b);
          const counts = new Array(bins.length + 1).fill(0);
          for (const d of data) {
            let placed = false;
            for (let i = 0; i < bins.length; i++) {
              if (d <= bins[i]) { counts[i]++; placed = true; break; }
            }
            if (!placed) counts[bins.length]++;
          }
          return toArrayResult(counts.map(c => [c]));
        });
      }
      frequencySize(ast, state) {
        const bSize = getArgArraySize(this, ast.args[1], state);
        const len = Math.max(1, bSize.height * bSize.width + 1);
        return new bSize.constructor(1, len);
      }

      // ---- Shared Database D-Functions Evaluator ----
      _evalDbValues(dbArg, fieldArg, critArg) {
        const dbMat = toMatrix(dbArg);
        const critMat = toMatrix(critArg);
        if (dbMat.length < 2 || critMat.length < 2) return new CellError(ErrorType.VALUE);
        const headers = dbMat[0].map(h => String(h ?? '').trim().toLowerCase());
        let colIdx = -1;
        if (typeof fieldArg === 'number') {
          colIdx = Math.floor(fieldArg) - 1;
        } else {
          colIdx = headers.indexOf(String(fieldArg ?? '').trim().toLowerCase());
        }
        if (colIdx < 0 || colIdx >= headers.length) return new CellError(ErrorType.VALUE);

        const critHeaders = critMat[0].map(h => String(h ?? '').trim().toLowerCase());
        const critColIndices = critHeaders.map(ch => headers.indexOf(ch));
        const matched = [];
        for (let r = 1; r < dbMat.length; r++) {
          const row = dbMat[r];
          // OR across criteria rows, AND across columns inside a criteria row
          let rowMatchesAny = false;
          for (let cr = 1; cr < critMat.length; cr++) {
            const cRow = critMat[cr];
            if (cRow.every(isBlank)) continue;
            let andOk = true;
            for (let cc = 0; cc < cRow.length; cc++) {
              if (isBlank(cRow[cc])) continue;
              const dbCol = critColIndices[cc];
              if (dbCol === -1 || !matchCriteria(row[dbCol], cRow[cc])) {
                andOk = false;
                break;
              }
            }
            if (andOk) { rowMatchesAny = true; break; }
          }
          if (rowMatchesAny) matched.push(row[colIdx]);
        }
        return matched;
      }

      dsumFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DSUM'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          return vals.filter(v => typeof v === 'number' && Number.isFinite(v)).reduce((a, b) => a + b, 0);
        });
      }
      daverageFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DAVERAGE'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          const nums = vals.filter(v => typeof v === 'number' && Number.isFinite(v));
          return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : new CellError(ErrorType.DIV_BY_ZERO);
        });
      }
      dcountFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DCOUNT'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          return vals.filter(v => typeof v === 'number' && Number.isFinite(v)).length;
        });
      }
      dcountaFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DCOUNTA'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          return vals.filter(v => !isBlank(v)).length;
        });
      }
      dmaxFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DMAX'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          const nums = vals.filter(v => typeof v === 'number' && Number.isFinite(v));
          return nums.length ? Math.max(...nums) : 0;
        });
      }
      dminFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DMIN'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          const nums = vals.filter(v => typeof v === 'number' && Number.isFinite(v));
          return nums.length ? Math.min(...nums) : 0;
        });
      }
      dgetFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DGET'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          if (vals.length === 0) return new CellError(ErrorType.VALUE);
          if (vals.length > 1) return new CellError(ErrorType.NUM);
          return vals[0];
        });
      }
      dproductFn(ast, state) {
        return this.runFunction(ast.args, state, this.metadata('DPRODUCT'), (dbArg, field, crit) => {
          const vals = this._evalDbValues(dbArg, field, crit);
          if (isCellError(vals)) return vals;
          const nums = vals.filter(v => typeof v === 'number' && Number.isFinite(v));
          return nums.length ? nums.reduce((a, b) => a * b, 1) : 0;
        });
      }
    }

    SolmatesStudioPlugin.implementedFunctions = {
      CONCAT: { method: 'concatFn', parameters: [{ argumentType: FunctionArgumentType.ANY }], repeatLastArgs: 1 },
      TEXTJOIN: { method: 'textjoinFn', parameters: [{ argumentType: FunctionArgumentType.STRING }, { argumentType: FunctionArgumentType.BOOLEAN }, { argumentType: FunctionArgumentType.ANY }], repeatLastArgs: 1 },
      AVERAGEIFS: { method: 'averageifsFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }], repeatLastArgs: 2 },
      XLOOKUP: {
        method: 'xlookupFn',
        parameters: [
          { argumentType: FunctionArgumentType.SCALAR },
          { argumentType: FunctionArgumentType.RANGE },
          { argumentType: FunctionArgumentType.RANGE },
          { argumentType: FunctionArgumentType.SCALAR, optionalArg: true },
          { argumentType: FunctionArgumentType.INTEGER, optionalArg: true },
          { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }
        ]
      },
      XMATCH: {
        method: 'xmatchFn',
        parameters: [
          { argumentType: FunctionArgumentType.SCALAR },
          { argumentType: FunctionArgumentType.RANGE },
          { argumentType: FunctionArgumentType.INTEGER, optionalArg: true },
          { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }
        ]
      },
      'RANK.EQ': { method: 'rankFn', parameters: [{ argumentType: FunctionArgumentType.NUMBER }, { argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }] },
      RANK: { method: 'rankFn', parameters: [{ argumentType: FunctionArgumentType.NUMBER }, { argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }] },
      'MODE.SNGL': { method: 'modeFn', parameters: [{ argumentType: FunctionArgumentType.ANY }], repeatLastArgs: 1 },
      PERCENTILE: { method: 'percentileFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.NUMBER }] },
      'PERCENTILE.INC': { method: 'percentileFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.NUMBER }] },
      QUARTILE: { method: 'quartileFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER }] },
      'QUARTILE.INC': { method: 'quartileFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER }] },
      IRR: { method: 'irrFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.NUMBER, optionalArg: true }] },
      AGGREGATE: { method: 'aggregateFn', parameters: [{ argumentType: FunctionArgumentType.INTEGER }, { argumentType: FunctionArgumentType.INTEGER }, { argumentType: FunctionArgumentType.RANGE }], repeatLastArgs: 1 },
      'ERROR.TYPE': { method: 'errorTypeFn', parameters: [{ argumentType: FunctionArgumentType.ANY }] },
      TYPE: { method: 'typeFn', parameters: [{ argumentType: FunctionArgumentType.ANY }] },
      SEQUENCE: {
        method: 'sequenceFn', arraySizeMethod: 'sequenceSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.INTEGER }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }, { argumentType: FunctionArgumentType.NUMBER, optionalArg: true }, { argumentType: FunctionArgumentType.NUMBER, optionalArg: true }]
      },
      SORT: {
        method: 'sortFn', arraySizeMethod: 'sortSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }, { argumentType: FunctionArgumentType.BOOLEAN, optionalArg: true }]
      },
      SORTBY: {
        method: 'sortbyFn', arraySizeMethod: 'sortSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.ANY }], repeatLastArgs: 1
      },
      UNIQUE: {
        method: 'uniqueFn', arraySizeMethod: 'uniqueSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.BOOLEAN, optionalArg: true }, { argumentType: FunctionArgumentType.BOOLEAN, optionalArg: true }]
      },
      TAKE: {
        method: 'takeFn', arraySizeMethod: 'takeSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }]
      },
      DROP: {
        method: 'dropFn', arraySizeMethod: 'dropSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }, { argumentType: FunctionArgumentType.INTEGER, optionalArg: true }]
      },
      CHOOSECOLS: {
        method: 'choosecolsFn', arraySizeMethod: 'choosecolsSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.INTEGER }], repeatLastArgs: 1
      },
      VSTACK: {
        method: 'vstackFn', arraySizeMethod: 'vstackSize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }], repeatLastArgs: 1
      },
      FREQUENCY: {
        method: 'frequencyFn', arraySizeMethod: 'frequencySize', arrayFunction: true,
        parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.RANGE }]
      },
      DSUM: { method: 'dsumFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DAVERAGE: { method: 'daverageFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DCOUNT: { method: 'dcountFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DCOUNTA: { method: 'dcountaFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DMAX: { method: 'dmaxFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DMIN: { method: 'dminFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DGET: { method: 'dgetFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] },
      DPRODUCT: { method: 'dproductFn', parameters: [{ argumentType: FunctionArgumentType.RANGE }, { argumentType: FunctionArgumentType.SCALAR }, { argumentType: FunctionArgumentType.RANGE }] }
    };

    const translations = { enGB: {}, enUS: {} };
    Object.keys(SolmatesStudioPlugin.implementedFunctions).forEach((fn) => {
      translations.enGB[fn] = fn;
      translations.enUS[fn] = fn;
    });

    HyperFormula.registerFunctionPlugin(SolmatesStudioPlugin, translations);
    _registered = true;
    return true;
  }

  function getFunctionCompatibility(fnName, hfInput) {
    const key = String(fnName || '').toUpperCase().trim();
    if (COMPATIBILITY_NOTES[key]) return COMPATIBILITY_NOTES[key];
    const resolved = resolveHFModule(hfInput);
    const HF = resolved && resolved.HyperFormula ? resolved.HyperFormula : (typeof window !== 'undefined' && window.HyperFormula ? (window.HyperFormula.HyperFormula || window.HyperFormula) : null);
    if (HF && typeof HF.getRegisteredFunctionNames === 'function') {
      const reg = new Set(HF.getRegisteredFunctionNames('enGB'));
      if (reg.has(key)) {
        const isPlugin = Boolean(registerSolmatesExcelPlugins && SolmatesPluginNames.has(key));
        return {
          status: 'verified',
          label: isPlugin ? 'Supported (Studio Engine Plugin)' : 'Supported (Native Engine)',
          reason: 'Verified active in SOLMATES Excel Studio HyperFormula engine.',
          alternative: null
        };
      }
    }
    return {
      status: 'alternative',
      label: 'Check Engine Compatibility',
      reason: `${key} is not in the active HyperFormula function registry.`,
      alternative: 'Use equivalent supported Excel functions or helper formulas.'
    };
  }

  const SolmatesPluginNames = new Set([
    'CONCAT', 'TEXTJOIN', 'AVERAGEIFS', 'XLOOKUP', 'XMATCH',
    'RANK.EQ', 'RANK', 'MODE.SNGL', 'PERCENTILE', 'PERCENTILE.INC',
    'QUARTILE', 'QUARTILE.INC', 'IRR', 'AGGREGATE', 'ERROR.TYPE', 'TYPE',
    'SEQUENCE', 'SORT', 'SORTBY', 'UNIQUE', 'TAKE', 'DROP', 'CHOOSECOLS', 'VSTACK', 'FREQUENCY',
    'DSUM', 'DAVERAGE', 'DCOUNT', 'DCOUNTA', 'DMAX', 'DMIN', 'DGET', 'DPRODUCT'
  ]);

  return {
    registerSolmatesExcelPlugins,
    getFunctionCompatibility,
    COMPATIBILITY_NOTES,
    SolmatesPluginNames
  };
}));
