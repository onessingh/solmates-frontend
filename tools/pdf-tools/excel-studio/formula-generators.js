/**
 * SOLMATES Excel Studio - Interactive 10-Calculator Formula Generator
 * Builds live, syntax-verified Excel formulas with cell reference substitution & #DIV/0! guards.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesFormulaGenerators = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const cleanRef = (val, fallback) => {
    const s = String(val || fallback || 'A2').trim().toUpperCase().replace(/[^A-Z0-9:$!.]/g, '');
    return s || fallback;
  };

  const GENERATORS = [
    {
      id: 'percentage',
      title: 'Percentage Calculator',
      desc: 'Calculate obtained out of total with built-in zero protection.',
      fields: [
        { key: 'obtained', label: 'Obtained Value Cell', defaultVal: 'B2' },
        { key: 'total', label: 'Maximum / Total Cell', defaultVal: 'C2' },
        { key: 'decimals', label: 'Decimal Places', type: 'select', options: ['0', '1', '2'], defaultVal: '2' }
      ],
      generate: (v) => {
        const a = cleanRef(v.obtained, 'B2'), b = cleanRef(v.total, 'C2'), d = (isNaN(parseInt(v.decimals, 10)) ? 2 : parseInt(v.decimals, 10));
        return `=IF(${b}=0, 0, ROUND((${a}/${b})*100, ${d}))`;
      },
      note: 'Guards against #DIV/0! when total is 0 or empty.'
    },
    {
      id: 'profit_loss',
      title: 'Profit / Loss Calculator',
      desc: 'Generate Profit Amount, Profit %, or Profit/Loss Status label.',
      fields: [
        { key: 'cost', label: 'Cost Price Cell', defaultVal: 'B2' },
        { key: 'selling', label: 'Selling Price Cell', defaultVal: 'C2' },
        { key: 'mode', label: 'Output Type', type: 'select', options: ['Profit/Loss Amount', 'Profit Percentage %', 'Profit/Loss Status Label'], defaultVal: 'Profit Percentage %' }
      ],
      generate: (v) => {
        const cp = cleanRef(v.cost, 'B2'), sp = cleanRef(v.selling, 'C2');
        if (v.mode === 'Profit/Loss Amount') return `=${sp}-${cp}`;
        if (v.mode === 'Profit/Loss Status Label') return `=IF(${sp}>${cp}, "Profit", IF(${sp}<${cp}, "Loss", "Break-Even"))`;
        return `=IF(${cp}=0, 0, ROUND(((${sp}-${cp})/${cp})*100, 2))`;
      },
      note: 'Profit % uses Cost Price as denominator and returns 0 cleanly if Cost = 0.'
    },
    {
      id: 'gst',
      title: 'GST Calculator',
      desc: 'Add exclusive GST, get total bill, or extract GST from inclusive MRP.',
      fields: [
        { key: 'amount', label: 'Amount Cell', defaultVal: 'B2' },
        { key: 'rate', label: 'GST Rate % (number or cell)', defaultVal: '18' },
        { key: 'mode', label: 'Calculation Mode', type: 'select', options: ['Add GST Amount Only', 'Total Price With GST', 'Extract GST From Inclusive Price'], defaultVal: 'Total Price With GST' }
      ],
      generate: (v) => {
        const amt = cleanRef(v.amount, 'B2'), rate = cleanRef(v.rate, '18');
        if (v.mode === 'Add GST Amount Only') return `=ROUND(${amt}*(${rate}/100), 2)`;
        if (v.mode === 'Extract GST From Inclusive Price') return `=ROUND(${amt}-(${amt}/(1+${rate}/100)), 2)`;
        return `=ROUND(${amt}*(1+${rate}/100), 2)`;
      },
      note: 'Works whether GST Rate is a numeric constant (18) or a cell reference (C2).'
    },
    {
      id: 'discount',
      title: 'Discount Calculator',
      desc: 'Compute discounted net price or saved discount amount.',
      fields: [
        { key: 'price', label: 'Original MRP Cell', defaultVal: 'B2' },
        { key: 'discPct', label: 'Discount % (cell or number)', defaultVal: '15' },
        { key: 'mode', label: 'Result', type: 'select', options: ['Final Price After Discount', 'Discount Amount Saved'], defaultVal: 'Final Price After Discount' }
      ],
      generate: (v) => {
        const p = cleanRef(v.price, 'B2'), d = cleanRef(v.discPct, '15');
        if (v.mode === 'Discount Amount Saved') return `=ROUND(${p}*(${d}/100), 2)`;
        return `=ROUND(${p}*(1-${d}/100), 2)`;
      },
      note: 'Rounds cleanly to 2 decimal places.'
    },
    {
      id: 'salary',
      title: 'Salary Calculator',
      desc: 'Compute Net Take-Home Pay from Basic + Allowances minus PF/Tax.',
      fields: [
        { key: 'basic', label: 'Basic Salary Cell', defaultVal: 'B2' },
        { key: 'allowances', label: 'HRA / Allowances Range or Cell', defaultVal: 'C2:D2' },
        { key: 'deductions', label: 'PF / Tax Deductions Range or Cell', defaultVal: 'E2:F2' }
      ],
      generate: (v) => {
        const b = cleanRef(v.basic, 'B2'), a = cleanRef(v.allowances, 'C2:D2'), d = cleanRef(v.deductions, 'E2:F2');
        return `=ROUND((${b}+SUM(${a}))-SUM(${d}), 2)`;
      },
      note: 'Supports single cells (C2) as well as ranges (C2:D2).'
    },
    {
      id: 'attendance',
      title: 'Attendance Calculator',
      desc: 'Calculate Attendance % or Check Exam Eligibility (>= threshold%).',
      fields: [
        { key: 'attended', label: 'Classes Attended Cell', defaultVal: 'B2' },
        { key: 'held', label: 'Total Classes Held Cell', defaultVal: 'C2' },
        { key: 'minPct', label: 'Required % Threshold', defaultVal: '75' },
        { key: 'mode', label: 'Output Mode', type: 'select', options: ['Attendance %', 'Eligibility Status'], defaultVal: 'Attendance %' }
      ],
      generate: (v) => {
        const a = cleanRef(v.attended, 'B2'), h = cleanRef(v.held, 'C2'), thr = cleanRef(v.minPct, '75');
        if (v.mode === 'Eligibility Status') return `=IF(${h}=0, "No Classes", IF((${a}/${h})*100>=${thr}, "Eligible", "Shortage"))`;
        return `=IF(${h}=0, 0, ROUND((${a}/${h})*100, 1))`;
      },
      note: 'Division-by-zero protected if Total Classes Held is 0.'
    },
    {
      id: 'emi',
      title: 'EMI Calculator',
      desc: 'Calculate monthly loan installment using Excel PMT().',
      fields: [
        { key: 'loan', label: 'Loan Principal Cell', defaultVal: 'B2' },
        { key: 'annualRate', label: 'Annual Interest % Cell or Number', defaultVal: '9.5' },
        { key: 'months', label: 'Tenure in Months Cell or Number', defaultVal: '24' }
      ],
      generate: (v) => {
        const p = cleanRef(v.loan, 'B2'), r = cleanRef(v.annualRate, '9.5'), n = cleanRef(v.months, '24');
        return `=IF(OR(${n}<=0, ${p}<=0), 0, IF(${r}=0, ROUND(${p}/${n}, 2), ROUND(ABS(PMT(${r}/12/100, ${n}, ${p})), 2)))`;
      },
      note: 'Handles 0% interest loans and empty/zero tenure safely without errors.'
    },
    {
      id: 'pass_fail',
      title: 'Pass / Fail & Grading Calculator',
      desc: 'Classify Pass/Fail or multi-tier Grades from marks.',
      fields: [
        { key: 'marks', label: 'Marks / Percentage Cell', defaultVal: 'B2' },
        { key: 'passMark', label: 'Passing Marks Threshold', defaultVal: '40' },
        { key: 'mode', label: 'Rule Style', type: 'select', options: ['Pass / Fail', 'Grade (A+ / A / B / Pass / Fail)'], defaultVal: 'Pass / Fail' }
      ],
      generate: (v) => {
        const m = cleanRef(v.marks, 'B2'), p = cleanRef(v.passMark, '40');
        if (v.mode !== 'Pass / Fail') {
          return `=IFS(${m}>=85, "A+", ${m}>=70, "A", ${m}>=55, "B", ${m}>=${p}, "Pass", TRUE(), "Fail")`;
        }
        return `=IF(${m}>=${p}, "Pass", "Fail")`;
      },
      note: 'Multi-grade mode uses Excel IFS() with safe fallback.'
    },
    {
      id: 'ranking',
      title: 'Ranking Calculator',
      desc: 'Assign rank #1 to highest (or lowest) value in a column.',
      fields: [
        { key: 'scoreCell', label: 'Target Cell to Rank', defaultVal: 'B2' },
        { key: 'rangeRef', label: 'Full Range (use $ to lock)', defaultVal: '$B$2:$B$20' },
        { key: 'order', label: 'Order', type: 'select', options: ['Highest = Rank 1 (Descending)', 'Lowest = Rank 1 (Ascending)'], defaultVal: 'Highest = Rank 1 (Descending)' }
      ],
      generate: (v) => {
        const c = cleanRef(v.scoreCell, 'B2'), rng = cleanRef(v.rangeRef, '$B$2:$B$20');
        const ord = v.order.includes('Ascending') ? 1 : 0;
        return `=IFERROR(RANK.EQ(${c}, ${rng}, ${ord}), "-")`;
      },
      note: 'IFERROR prevents errors on blank cells.'
    },
    {
      id: 'conditional_total',
      title: 'Conditional Total Calculator',
      desc: 'Sum, Count, or Average values only when a category/condition matches.',
      fields: [
        { key: 'critRange', label: 'Criteria Column Range', defaultVal: 'A2:A20' },
        { key: 'criteria', label: 'Criteria (text like "Sales" or >500)', defaultVal: '"Sales"' },
        { key: 'sumRange', label: 'Values Column Range', defaultVal: 'B2:B20' },
        { key: 'op', label: 'Calculation', type: 'select', options: ['SUMIF', 'AVERAGEIF', 'COUNTIF'], defaultVal: 'SUMIF' }
      ],
      generate: (v) => {
        const cr = cleanRef(v.critRange, 'A2:A20'), sr = cleanRef(v.sumRange, 'B2:B20');
        const rawCrit = String(v.criteria || '"Sales"').trim();
        const crit = (/^".*"$/.test(rawCrit) || /^[A-Z]+\d+$/.test(rawCrit.toUpperCase())) ? rawCrit : `"${rawCrit.replace(/"/g, '')}"`;
        if (v.op === 'COUNTIF') return `=COUNTIF(${cr}, ${crit})`;
        if (v.op === 'AVERAGEIF') return `=IFERROR(AVERAGEIF(${cr}, ${crit}, ${sr}), 0)`;
        return `=SUMIF(${cr}, ${crit}, ${sr})`;
      },
      note: 'Automatically wraps text criteria in double quotes unless a cell ref is provided.'
    }
  ];

  return { GENERATORS };
}));
