/**
 * SOLMATES Excel Studio - Learn Excel Curriculum (10 Modules) & Interactive Quiz + Live Grid Challenges
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesLearnQuiz = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LEARN_MODULES = [
    {
      id: 'beginners',
      title: 'Excel for Beginners',
      difficulty: 'Beginner',
      duration: '15 mins',
      summary: 'Understand Rows, Columns, Cell References (A1), Relative vs Absolute ($A$1), and entering your first formula.',
      lessons: [
        'Every cell has a coordinate like B3 (Column B, Row 3). Ranges look like B2:B10.',
        'All Excel formulas always start with an equals sign (=). Example: =B2+C2 or =SUM(B2:B10).',
        'Lock cell references using $ ($B$1) when copying a formula down so fixed tax/rate cells never shift!'
      ],
      tryFormula: '=SUM(B2:B5)'
    },
    {
      id: 'basic-to-advanced',
      title: 'Basic to Advanced Formulas',
      difficulty: 'Intermediate',
      duration: '25 mins',
      summary: 'Step up from SUM/AVERAGE to IF, IFS, COUNTIF, SUMIFS, XLOOKUP, and INDEX/MATCH.',
      lessons: [
        'Start with single-condition IF(B2>=40,"Pass","Fail"), then upgrade to IFS() for multiple grades.',
        'Remember SUMIF puts criteria before sum_range, while SUMIFS puts sum_range FIRST!',
        'Prefer XLOOKUP over VLOOKUP because it works left-or-right and includes built-in Not Found fallback.'
      ],
      tryFormula: '=XLOOKUP("Neha", A2:A5, B2:B5, "Missing")'
    },
    {
      id: 'practical-examples',
      title: 'Practical Excel Examples',
      difficulty: 'Beginner',
      duration: '20 mins',
      summary: 'Real-world marksheets, GST invoices, discount pricing, and attendance registers explained step by step.',
      lessons: [
        'Marksheet Total: =SUM(B2:E2), Percentage: =IF(F2=0,0,ROUND((E2/F2)*100,2)), Status: =IF(G2>=40,"Pass","Fail").',
        'GST Billing: Tax = ROUND(Amount*Rate/100, 2), Net Payable = Amount + Tax.',
        'Profit %: =IF(Cost=0, 0, ROUND(((Sell-Cost)/Cost)*100, 2)).'
      ],
      tryFormula: '=IF(A2=0, 0, ROUND(((B2-A2)/A2)*100, 2))'
    },
    {
      id: 'shortcuts',
      title: 'Essential Excel Keyboard Shortcuts',
      difficulty: 'Beginner',
      duration: '10 mins',
      summary: 'Work 3x faster with Studio & Excel navigation, editing, copy/paste, and undo shortcuts.',
      lessons: [
        'Ctrl+C / Ctrl+X / Ctrl+V: Copy, Cut & Paste with automatic relative formula shifting.',
        'Ctrl+Z / Ctrl+Y: Undo and Redo recent changes (up to 50 steps).',
        'F2 or Double-Click: Edit active cell formula directly; Tab / Enter / Arrow Keys: Move across grid.',
        'Ctrl+F: Open Find & Replace across the active worksheet.'
      ],
      tryFormula: '=SUM(A2:A10)'
    },
    {
      id: 'data-management',
      title: 'Data Management & Cleaning',
      difficulty: 'Intermediate',
      duration: '20 mins',
      summary: 'Master Sorting A-Z/Z-A, Filters, Remove Duplicates, Text to Columns, Dropdown Validation, and TRIM/PROPER.',
      lessons: [
        'Always TRIM(A2) and clean messy casing with PROPER(A2) before running lookups or duplicate checks.',
        'Use Data Validation Dropdowns to restrict statuses (Pass/Fail, Paid/Pending) so reports stay clean.',
        'Use Text to Columns when names or CSV strings are stuck inside a single column.'
      ],
      tryFormula: '=TRIM(PROPER(A2))'
    },
    {
      id: 'charts-reports',
      title: 'Charts & Executive Reports',
      difficulty: 'Intermediate',
      duration: '20 mins',
      summary: 'Choose the right visualization (Column vs Line vs Pie vs Scatter) and bind charts to summary ranges.',
      lessons: [
        'Use Column/Bar charts to compare categories (Regions, Subjects, Products).',
        'Use Line or Area charts for time-series monthly/yearly trends.',
        'Use Doughnut/Pie charts only for 3-6 category shares adding up to 100%.'
      ],
      tryFormula: '=TAKE(SORT(A2:B10, 2, -1), 5)'
    },
    {
      id: 'business-excel',
      title: 'Business Excel & Financial Modeling',
      difficulty: 'Intermediate',
      duration: '30 mins',
      summary: 'Build P&L statements, loan EMI schedules (PMT/IPMT/PPMT), NPV, and IRR capital budgeting models.',
      lessons: [
        'Monthly EMI: =ROUND(ABS(PMT(AnnualRate/12/100, Months, Loan)), 2).',
        'Capital Budgeting: NPV(rate, CF1:CFn) - InitialOutlay, and IRR(CF0:CFn) checks break-even discount rate.',
        'Always protect ratio formulas with IF(Denom=0, 0, ...) before sharing client workbooks.'
      ],
      tryFormula: '=ROUND(ABS(PMT(0.09/12, 24, 500000)), 2)'
    },
    {
      id: 'mba-students',
      title: 'Excel for MBA Students',
      difficulty: 'Intermediate',
      duration: '30 mins',
      summary: 'Solve Finance, Marketing, HR, and Operations case studies cleanly using Excel.',
      lessons: [
        'Finance: IRR, NPV, PMT, SLN/DB depreciation, and weighted portfolio return (SUMPRODUCT).',
        'Marketing: Conversion Rate %, ROAS, Cohort growth %, and CORREL(AdSpend, Sales).',
        'Operations: Reorder level alerts (IF), inventory balances, and delivery SLA delays (MAX(0, DAYS(...))).'
      ],
      tryFormula: '=SUMPRODUCT(B2:B5, C2:C5)'
    },
    {
      id: 'business-analysts',
      title: 'Excel for Business Analysts',
      difficulty: 'Advanced',
      duration: '35 mins',
      summary: 'Dynamic Arrays (FILTER, SORT, UNIQUE, CHOOSECOLS), Database queries (DSUM/DAVERAGE), and KPI dashboards.',
      lessons: [
        'Combine =SORT(UNIQUE(A2:A100)) with =SUMIF($A$2:$A$100, D2, $B$2:$B$100) to build dynamic summary tables.',
        'Use =TAKE(SORT(A2:C50, 3, -1), 5) to surface Top 5 SKUs/Reps live.',
        'Use AGGREGATE(9, 6, range) to compute totals safely even if some source rows contain errors.'
      ],
      tryFormula: '=UNIQUE(A2:A20)'
    },
    {
      id: 'office-jobs',
      title: 'Excel for Office & MIS Jobs',
      difficulty: 'Beginner',
      duration: '25 mins',
      summary: 'Most-asked interview tasks: reconciling two lists, MIS reporting, XLOOKUP/VLOOKUP, COUNTIFS, and data cleanup.',
      lessons: [
        'List Reconciliation: =IF(COUNTIF($B$2:$B$100, A2)>0, "Matched", "Missing").',
        'Duplicate Audit: =IF(COUNTIF($A$2:$A$100, A2)>1, "Duplicate", "Unique").',
        'MIS Multi-Filter Summary: COUNTIFS & SUMIFS handle Region + Month + Category breakdowns effortlessly.'
      ],
      tryFormula: '=IF(COUNTIF($B$2:$B$50, A2)>0, "Matched", "Missing")'
    }
  ];

  const QUIZ_MCQS = [
    {
      id: 'q1', level: 'Beginner',
      question: 'Which symbol MUST every Excel formula start with?',
      options: ['#', '=', '@', '$'],
      correct: 1,
      explanation: 'Every Excel formula begins with = (equals sign), e.g., =SUM(A1:A5).'
    },
    {
      id: 'q2', level: 'Beginner',
      question: 'Which formula correctly adds cells B2 through B6?',
      options: ['=ADD(B2:B6)', '=TOTAL(B2-B6)', '=SUM(B2:B6)', '=COUNT(B2:B6)'],
      correct: 2,
      explanation: 'SUM(start:end) adds numeric values across a range.'
    },
    {
      id: 'q3', level: 'Beginner',
      question: 'What does wrapping a reference as $B$2 accomplish when copying a formula?',
      options: ['Converts value to Dollars', 'Locks both Column B and Row 2 (Absolute Reference)', 'Hides the cell', 'Rounds to 2 decimals'],
      correct: 1,
      explanation: '$ locks the column and/or row so the reference does not shift when copied.'
    },
    {
      id: 'q4', level: 'Beginner',
      question: 'Which function removes extra leading/trailing/middle spaces from messy text?',
      options: ['CLEANSPACES()', 'TRIM()', 'SPLIT()', 'PROPER()'],
      correct: 1,
      explanation: 'TRIM() removes extra spaces while leaving single spaces between words.'
    },
    {
      id: 'q5', level: 'Beginner',
      question: 'What is the difference between COUNT(A1:A5) and COUNTA(A1:A5)?',
      options: ['COUNT counts numbers only; COUNTA counts all non-empty cells', 'COUNT includes blanks', 'COUNTA adds values', 'No difference'],
      correct: 0,
      explanation: 'COUNT only counts numeric cells; COUNTA counts numbers, text, and booleans (anything non-blank).'
    },
    {
      id: 'q6', level: 'Intermediate',
      question: 'In =SUMIFS(arg1, arg2, arg3), what MUST arg1 be?',
      options: ['Criteria value', 'Criteria range', 'Sum range (numbers to add)', 'Sheet name'],
      correct: 2,
      explanation: 'Unlike SUMIF (where sum_range is last), SUMIFS ALWAYS takes sum_range FIRST.'
    },
    {
      id: 'q7', level: 'Intermediate',
      question: 'Which formula prevents #DIV/0! when Denominator cell C2 might be 0?',
      options: ['=B2/C2', '=IF(C2=0, 0, B2/C2)', '=SUM(B2,C2)', '=ABS(B2/C2)'],
      correct: 1,
      explanation: 'Checking IF(C2=0, 0, B2/C2) or IFERROR(B2/C2, 0) eliminates #DIV/0! errors cleanly.'
    },
    {
      id: 'q8', level: 'Intermediate',
      question: 'Why do analysts prefer XLOOKUP over VLOOKUP?',
      options: ['XLOOKUP can look left or right and has built-in Not Found fallback', 'VLOOKUP only works on numbers', 'XLOOKUP ignores case sensitivity only', 'VLOOKUP cannot return text'],
      correct: 0,
      explanation: 'XLOOKUP searches any column and returns any column without needing col_index_num counting.'
    },
    {
      id: 'q9', level: 'Intermediate',
      question: 'Which function calculates a fixed monthly loan EMI?',
      options: ['NPV()', 'IRR()', 'PMT()', 'SLN()'],
      correct: 2,
      explanation: 'PMT(rate/12, months, principal) computes constant periodic EMI payments.'
    },
    {
      id: 'q10', level: 'Intermediate',
      question: 'Which formula calculates completed years of employee experience from Joining Date in A2 to Today?',
      options: ['=DAYS(A2, TODAY())', '=DATEDIF(A2, TODAY(), "Y")', '=YEAR(A2)', '=WORKDAY(A2, 365)'],
      correct: 1,
      explanation: 'DATEDIF(start_date, TODAY(), "Y") gives exact completed years.'
    },
    {
      id: 'q11', level: 'Advanced',
      question: 'How do you dynamically return the Top 3 products sorted descending by column 2 in range A2:B20?',
      options: ['=TAKE(SORT(A2:B20, 2, -1), 3)', '=MAX(A2:B20, 3)', '=UNIQUE(A2:B20)', '=DROP(A2:B20, 3)'],
      correct: 0,
      explanation: 'SORT(A2:B20, 2, -1) sorts highest first, and TAKE(..., 3) keeps the top 3 rows.'
    },
    {
      id: 'q12', level: 'Advanced',
      question: 'What does SUMPRODUCT(A2:A5, B2:B5) compute?',
      options: ['Sums all cells then multiplies by 2', 'Multiplies each pair (A2*B2 + A3*B3 + ...) and sums the products', 'Sorts two arrays', 'Counts matching text pairs'],
      correct: 1,
      explanation: 'SUMPRODUCT multiplies corresponding array elements and returns their sum — ideal for revenue and weighted averages.'
    },
    {
      id: 'q13', level: 'Advanced',
      question: 'Which AGGREGATE options value skips nested errors like #DIV/0! inside a range?',
      options: ['0', '2', '6', '1'],
      correct: 2,
      explanation: 'In AGGREGATE(fn_num, options, range), option 6 (or 2/3/7) ignores error values inside the referenced range.'
    },
    {
      id: 'q14', level: 'Advanced',
      question: 'How does Excel DSUM(database, field, criteria) treat multiple rows under the criteria header?',
      options: ['AND logic across rows', 'OR logic across criteria rows (AND across columns in the same row)', 'Deletes duplicates', 'Ignores headers'],
      correct: 1,
      explanation: 'Database D-functions combine conditions horizontally with AND and vertically (multiple criteria rows) with OR.'
    }
  ];

  // Live Interactive Spreadsheet Challenges
  const PRACTICAL_CHALLENGES = [
    {
      id: 'ch-sum',
      level: 'Beginner',
      title: 'Challenge 1: Calculate Total Sales in B5',
      prompt: 'Enter a formula in cell B5 that sums cells B2 through B4.',
      targetCell: { row: 4, col: 1 }, // B5 (0-based row 4, col 1)
      expectedValue: 1850,
      mustUseFormula: true,
      requiredFunc: 'SUM',
      hint: 'Click B5 and type =SUM(B2:B4)',
      sheet: {
        name: 'Challenge 1',
        data: [
          ['Month', 'Sales (Rs)'],
          ['October', 500],
          ['November', 650],
          ['December', 700],
          ['Total', '']
        ]
      }
    },
    {
      id: 'ch-if',
      level: 'Beginner',
      title: 'Challenge 2: Check Pass/Fail in C2',
      prompt: 'Write an IF formula in cell C2 that shows "Pass" if B2 >= 40, otherwise "Fail".',
      targetCell: { row: 1, col: 2 }, // C2
      expectedValue: 'Pass',
      mustUseFormula: true,
      requiredFunc: 'IF',
      hint: 'Click C2 and type =IF(B2>=40, "Pass", "Fail")',
      sheet: {
        name: 'Challenge 2',
        data: [
          ['Student', 'Marks', 'Result'],
          ['Riya', 68, ''],
          ['Aman', 32, '']
        ]
      }
    },
    {
      id: 'ch-profit',
      level: 'Intermediate',
      title: 'Challenge 3: Profit Percentage in D2',
      prompt: 'Write a formula in cell D2 calculating Profit % from Cost (B2=800) and Selling Price (C2=1000). Expected answer: 25.',
      targetCell: { row: 1, col: 3 }, // D2
      expectedValue: 25,
      mustUseFormula: true,
      hint: 'Click D2 and type =((C2-B2)/B2)*100 (or wrap with IF(B2=0,0,...))',
      sheet: {
        name: 'Challenge 3',
        data: [
          ['Product', 'Cost Price', 'Selling Price', 'Profit %'],
          ['Study Kit', 800, 1000, '']
        ]
      }
    },
    {
      id: 'ch-xlookup',
      level: 'Intermediate',
      title: 'Challenge 4: Lookup Price with VLOOKUP or XLOOKUP in E2',
      prompt: 'Lookup the Price of "Laptop" (from D2) using table A2:B4 and return 55000 in cell E2.',
      targetCell: { row: 1, col: 4 }, // E2
      expectedValue: 55000,
      mustUseFormula: true,
      hint: 'Try =XLOOKUP(D2, A2:A4, B2:B4, "Not Found") or =VLOOKUP(D2, A2:B4, 2, FALSE())',
      sheet: {
        name: 'Challenge 4',
        data: [
          ['Item', 'Price', '', 'Search', 'Found Price'],
          ['Mouse', 800, '', 'Laptop', ''],
          ['Keyboard', 1500, '', '', ''],
          ['Laptop', 55000, '', '', '']
        ]
      }
    },
    {
      id: 'ch-sumifs',
      level: 'Advanced',
      title: 'Challenge 5: Multi-Condition SUMIFS in E2',
      prompt: 'In E2, compute total Sales (C2:C5) where Region (A2:A5) is "North" AND Channel (B2:B5) is "Online". Expected: 1400.',
      targetCell: { row: 1, col: 4 }, // E2
      expectedValue: 1400,
      mustUseFormula: true,
      requiredFunc: 'SUMIFS',
      hint: 'Remember sum_range comes FIRST: =SUMIFS(C2:C5, A2:A5, "North", B2:B5, "Online")',
      sheet: {
        name: 'Challenge 5',
        data: [
          ['Region', 'Channel', 'Sales', '', 'North Online Total'],
          ['North', 'Online', 800, '', ''],
          ['South', 'Online', 500, '', ''],
          ['North', 'Retail', 300, '', ''],
          ['North', 'Online', 600, '', '']
        ]
      }
    }
  ];

  return {
    LEARN_MODULES,
    QUIZ_MCQS,
    PRACTICAL_CHALLENGES
  };
}));
