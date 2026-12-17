/**
 * SOLMATES Excel Studio - Intelligent Work-Based Formula Finder
 * Maps real student, business, HR, sales, inventory, data, text, date, and analytics work
 * to the exact Excel formulas — including English & Hinglish natural query matching (100% frontend).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesTaskFinder = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TASK_CATEGORIES = [
    { id: 'A', label: 'A. Student & Academic Work', icon: 'graduation-cap', color: '#2563eb' },
    { id: 'B', label: 'B. Business & Finance', icon: 'briefcase', color: '#059669' },
    { id: 'C', label: 'C. HR & Recruitment', icon: 'users', color: '#7c3aed' },
    { id: 'D', label: 'D. Sales & Marketing', icon: 'trending-up', color: '#ea580c' },
    { id: 'E', label: 'E. Inventory & Operations', icon: 'package', color: '#0891b2' },
    { id: 'F', label: 'F. Data Management', icon: 'layers', color: '#4f46e5' },
    { id: 'G', label: 'G. Text & Data Cleaning', icon: 'sparkles', color: '#db2777' },
    { id: 'H', label: 'H. Date & Attendance', icon: 'calendar-days', color: '#d97706' },
    { id: 'I', label: 'I. Reports & Business Analytics', icon: 'pie-chart', color: '#0f2b46' }
  ];

  const t = (id, categoryId, title, keywords, summary, formulas) => ({
    id, categoryId, title, keywords, summary, formulas
  });

  const fItem = (name, formula, whySuitable, syntax, args, sampleData, expectedResult, practicalExample, alternatives = []) => ({
    name, formula, whySuitable, syntax, args, sampleData, expectedResult, practicalExample, alternatives
  });

  const TASKS = [
    // A. Student & Academic Work
    t('stu-total-marks', 'A', 'Calculate Total Marks', 'total marks sum subjects score marksheet jodna kul ank', 'Add scores across all subjects for each student.', [
      fItem('SUM', '=SUM(B2:F2)', 'Adds every subject mark cleanly while ignoring any text headers.', '=SUM(number1, [number2], ...)',
        [{ name: 'B2:F2', desc: 'Range containing subject marks for one student.' }],
        [['Student', 'Sub1', 'Sub2', 'Sub3', 'Sub4', 'Sub5'], ['Aarav', 78, 82, 74, 88, 79]], '401', 'For Aarav with marks 78, 82, 74, 88, 79 -> =SUM(B2:F2) gives 401.', ['SUBTOTAL'])
    ]),
    t('stu-percentage', 'A', 'Calculate Percentage Marks', 'percentage marks out of max divide div/0 pratishat %', 'Divide obtained marks by maximum marks cleanly without division-by-zero errors.', [
      fItem('Percentage (Safe)', '=IF(H2=0, 0, ROUND((G2/H2)*100, 2))', 'Prevents #DIV/0! if Max Marks is blank or 0 and rounds cleanly to 2 decimals.', '=IF(max_marks=0, 0, ROUND((obtained/max_marks)*100, 2))',
        [{ name: 'G2', desc: 'Obtained marks cell.' }, { name: 'H2', desc: 'Maximum marks cell.' }],
        [['Obtained', 'Max Marks'], [401, 500]], '80.2', '401 out of 500 = 80.20%.', ['IFERROR((G2/H2)*100, 0)'])
    ]),
    t('stu-avg-marks', 'A', 'Calculate Average Marks', 'average mean class marks ausat', 'Compute mean marks per student or class average per subject.', [
      fItem('AVERAGE', '=ROUND(AVERAGE(B2:F2), 2)', 'Calculates arithmetic mean across subjects automatically.', '=AVERAGE(range)',
        [{ name: 'B2:F2', desc: 'Subject scores.' }],
        [['Sub1', 'Sub2', 'Sub3'], [75, 85, 92]], '84', 'Class or subject mean.', ['MEDIAN', 'AVERAGEIF'])
    ]),
    t('stu-high-low', 'A', 'Find Highest & Lowest Marks', 'highest lowest maximum minimum topper marks min max', 'Identify class topper and lowest score instantly.', [
      fItem('MAX', '=MAX(G2:G50)', 'Finds the highest score in the marks column.', '=MAX(range)', [{ name: 'G2:G50', desc: 'Total or subject marks column.' }], [['Marks'], [64], [95], [78]], '95', 'Topper marks = 95.', ['MAXIFS']),
      fItem('MIN', '=MIN(G2:G50)', 'Finds the lowest score in the marks column.', '=MIN(range)', [{ name: 'G2:G50', desc: 'Marks column.' }], [['Marks'], [64], [95], [78]], '64', 'Lowest score = 64.', ['MINIFS'])
    ]),
    t('stu-pass-fail', 'A', 'Check Pass / Fail & Grades', 'pass fail result status grade condition conditions', 'Automatically classify students as Pass or Fail (or assign grades).', [
      fItem('IF', '=IF(B2>=40, "Pass", "Fail")', 'Simple threshold check against passing marks (e.g. 40).', '=IF(test, "Pass", "Fail")',
        [{ name: 'B2>=40', desc: 'Passing condition.' }], [['Student', 'Marks'], ['Riya', 62], ['Dev', 34]], 'Pass / Fail', 'Use =IF(AND(B2>=40, C2>=40), "Pass", "Fail") if every subject must pass.', ['IFS']),
      fItem('IFS (Multi-Grade)', '=IFS(B2>=85,"Distinction", B2>=60,"First Div", B2>=40,"Pass", TRUE(),"Fail")', 'Assigns letter grades or divisions without messy nested IFs.', '=IFS(test1, val1, ...)', [{ name: 'B2', desc: 'Percentage cell.' }], [['Percent'], [72]], 'First Div', 'Evaluates conditions top to bottom.', ['SWITCH'])
    ]),
    t('stu-attendance', 'A', 'Calculate Attendance Percentage', 'attendance percentage present total classes lecture %', 'Find student attendance % and check 75% exam eligibility.', [
      fItem('Attendance %', '=IF(B2=0, 0, ROUND((A2/B2)*100, 1))', 'Safely divides Classes Attended by Total Classes.', '=IF(total=0, 0, ROUND((attended/total)*100, 1))',
        [{ name: 'A2', desc: 'Classes Attended.' }, { name: 'B2', desc: 'Total Classes Held.' }],
        [['Attended', 'Total'], [34, 40]], '85', 'Add eligibility column: =IF(C2>=75, "Eligible", "Shortage").', ['COUNTIF'])
    ]),
    t('stu-count-pass-fail', 'A', 'Count Passed & Failed Students', 'count passed failed students kitne pass kitne fail countif', 'Count how many students passed or failed in the result column.', [
      fItem('COUNTIF', '=COUNTIF(H2:H50, "Pass")', 'Counts exact text matches like "Pass" or "Fail".', '=COUNTIF(range, criteria)',
        [{ name: 'H2:H50', desc: 'Result status column.' }], [['Result'], ['Pass'], ['Fail'], ['Pass']], '2', 'Use =COUNTIF(H2:H50, "Fail") for failed count.', ['COUNTIFS'])
    ]),
    t('stu-marksheet', 'A', 'Prepare Complete Student Marksheet', 'marksheet total percentage result rank report card', 'Combine SUM, safe percentage, IF result, and RANK.EQ in one marksheet.', [
      fItem('SUM + IF + RANK.EQ', '=IF(MIN(B2:E2)>=40, "Pass", "Fail")', 'Checks if every subject meets passing marks (40) before declaring Pass.', '=IF(MIN(subject_range)>=40, "Pass", "Fail")',
        [{ name: 'B2:E2', desc: 'All subject scores for the student.' }], [['S1', 'S2', 'S3', 'S4'], [55, 62, 38, 70]], 'Fail', 'One subject below 40 triggers Fail automatically.', ['AND', 'SUM'])
    ]),
    t('stu-rank', 'A', 'Rank Students by Score', 'rank position topper first second third rank.eq', 'Rank students dynamically so the highest score gets Rank #1.', [
      fItem('RANK.EQ', '=RANK.EQ(G2, $G$2:$G$50, 0)', 'Order 0 ranks highest number as #1. Lock range with $ so it works when copied down.', '=RANK.EQ(number, ref, [order])',
        [{ name: 'G2', desc: 'Student total.' }, { name: '$G$2:$G$50', desc: 'Fixed total column.' }], [['Marks'], [410], [455], [390]], '2 (for 410)', 'Use $G$2:$G$50 so copy-paste keeps the full list.', ['SORT'])
    ]),
    t('stu-find-record', 'A', 'Find Student Record by Roll Number / Name', 'find student record search roll number lookup vlookup xlookup', 'Pull student name, marks, or grade automatically from a roll number.', [
      fItem('XLOOKUP', '=XLOOKUP(J2, A2:A50, C2:E50, "Not Found")', 'Looks up Roll Number anywhere and returns multiple columns cleanly with built-in fallback.', '=XLOOKUP(lookup_val, lookup_array, return_array, [if_not_found])',
        [{ name: 'J2', desc: 'Search Roll No.' }, { name: 'A2:A50', desc: 'Roll No column.' }, { name: 'C2:E50', desc: 'Columns to return.' }],
        [['Roll', 'Name', 'Total'], [101, 'Neha', 432], [102, 'Rohan', 398]], 'Neha / 432', 'Also works with =VLOOKUP(101, A2:C50, 2, FALSE()).', ['VLOOKUP', 'INDEX'])
    ]),

    // B. Business & Finance
    t('fin-profit-loss', 'B', 'Calculate Profit & Loss (Rs. & Status)', 'profit loss selling price cost price munafa nuksan mujhe profit calculate karna hai', 'Subtract Cost Price from Selling Price and automatically label Profit, Loss, or Break-Even.', [
      fItem('Profit / Loss Amount', '=B2-A2', 'Direct difference: Selling Price (B2) minus Cost Price (A2). Positive = Profit, Negative = Loss.', '=Selling_Price - Cost_Price',
        [{ name: 'B2', desc: 'Selling Price / Revenue.' }, { name: 'A2', desc: 'Cost Price / Expense.' }],
        [['Cost Price', 'Selling Price'], [1200, 1550]], '350', '1550 - 1200 = Rs. 350 Profit.', ['SUM']),
      fItem('Profit Percentage', '=IF(A2=0, 0, ROUND(((B2-A2)/A2)*100, 2))', 'Computes Profit % over Cost Price safely (no #DIV/0! error).', '=IF(Cost=0, 0, ROUND(((Selling-Cost)/Cost)*100, 2))',
        [{ name: 'A2', desc: 'Cost Price.' }, { name: 'B2', desc: 'Selling Price.' }],
        [['Cost', 'Selling'], [1200, 1500]], '25', '(300 / 1200) * 100 = 25%.', ['ROUND']),
      fItem('Profit / Loss Status (IF)', '=IF(B2>A2, "Profit", IF(B2<A2, "Loss", "Break-Even"))', 'Labels each row automatically as Profit, Loss, or Break-Even.', '=IF(Selling>Cost, "Profit", IF(Selling<Cost, "Loss", "Break-Even"))',
        [{ name: 'B2', desc: 'Selling Price.' }, { name: 'A2', desc: 'Cost Price.' }],
        [['Cost', 'Selling'], [1000, 850]], 'Loss', 'Great for P&L summary sheets.', ['IFS'])
    ]),
    t('fin-profit-pct', 'B', 'Calculate Profit Percentage & Margin', 'profit percentage margin markup gross margin %', 'Compute Profit % on Cost (Markup) or Net Profit Margin % on Sales.', [
      fItem('Profit % on Cost', '=IF(A2=0, 0, ROUND(((B2-A2)/A2)*100, 2))', 'Standard markup percentage formula with zero guard.', '=IF(Cost=0, 0, ROUND(((Selling-Cost)/Cost)*100, 2))',
        [{ name: 'A2', desc: 'Cost Price.' }, { name: 'B2', desc: 'Selling Price.' }], [['Cost', 'Selling'], [800, 1000]], '25', 'For Margin % on Selling Price: =IF(B2=0, 0, ROUND(((B2-A2)/B2)*100, 2)).', ['IFERROR'])
    ]),
    t('fin-revenue', 'B', 'Calculate Revenue (Qty x Price)', 'revenue total billing quantity price units sold', 'Multiply quantity sold by unit price per row or total revenue across all rows.', [
      fItem('Row Revenue', '=A2*B2', 'Simple Units x Unit Price per transaction row.', '=Qty * Price',
        [{ name: 'A2', desc: 'Quantity.' }, { name: 'B2', desc: 'Unit Price.' }], [['Qty', 'Price'], [12, 450]], '5400', 'Copy down for each invoice line.', ['PRODUCT']),
      fItem('Total Portfolio Revenue', '=SUMPRODUCT(A2:A20, B2:B20)', 'Computes grand total revenue in a single cell without needing a helper column.', '=SUMPRODUCT(qty_range, price_range)',
        [{ name: 'A2:A20', desc: 'Qty column.' }, { name: 'B2:B20', desc: 'Unit price column.' }], [['Qty', 'Price'], [10, 100], [5, 200]], '2000', 'Multiplies pairs and sums automatically.', ['SUM'])
    ]),
    t('fin-discount', 'B', 'Calculate Discount Amount & Final Price', 'discount price off sale percentage final price', 'Compute discount amount and final payable price after % discount.', [
      fItem('Net Price After Discount', '=ROUND(A2*(1-B2/100), 2)', 'Reduces Original Price (A2) by Discount % (B2 entered like 15).', '=ROUND(Price*(1-DiscountPct/100), 2)',
        [{ name: 'A2', desc: 'MRP / Base Price.' }, { name: 'B2', desc: 'Discount % (e.g. 15).' }], [['MRP', 'Disc %'], [2000, 15]], '1700', 'Discount saved = A2*(B2/100) = 300; Final = 1700.', ['PRODUCT'])
    ]),
    t('fin-gst', 'B', 'Calculate GST (Exclusive & Inclusive)', 'gst tax cgst sgst igst 18% invoice billing', 'Add GST on base price or reverse-extract GST from an MRP-inclusive bill.', [
      fItem('Add GST (Exclusive)', '=ROUND(A2*(B2/100), 2)', 'Calculates GST tax value (e.g. 18% -> use =ROUND(A2*(1+B2/100), 2) for Total with GST).', '=ROUND(Base*(GST_Pct/100), 2)',
        [{ name: 'A2', desc: 'Base Price.' }, { name: 'B2', desc: 'GST Rate % (e.g. 18).' }], [['Base', 'GST %'], [1000, 18]], '180 (Total 1180)', 'For CGST/SGST split, divide GST by 2.', ['ROUND']),
      fItem('Extract GST (Inclusive)', '=ROUND(A2 - (A2/(1+B2/100)), 2)', 'Extracts embedded GST from a GST-inclusive total bill.', '=ROUND(Gross - Gross/(1+GST_Pct/100), 2)',
        [{ name: 'A2', desc: 'Total Inclusive Bill.' }, { name: 'B2', desc: 'GST Rate %.' }], [['Gross', 'GST %'], [1180, 18]], '180', 'Taxable base = 1000, GST = 180.', ['ROUND'])
    ]),
    t('fin-commission', 'B', 'Calculate Sales Commission', 'commission slab tiered incentive sales target', 'Apply fixed commission % or tiered slab rates using IF.', [
      fItem('Tiered Commission', '=IF(A2>=100000, A2*0.10, IF(A2>=50000, A2*0.05, A2*0.02))', 'Awards 10% above 1L, 5% above 50k, and 2% below.', '=IF(Sales>=Tier1, Sales*Rate1, ...)',
        [{ name: 'A2', desc: 'Sales value.' }], [['Sales'], [120000]], '12000', 'Scales easily with IFS().', ['IFS', 'VLOOKUP'])
    ]),
    t('fin-salary', 'B', 'Calculate Net Salary (Gross - Deductions)', 'salary payroll hra da pf tds net pay', 'Combine Basic + HRA + Allowances and subtract PF/TDS.', [
      fItem('Net Salary', '=(B2+C2+D2)-(E2+F2)', 'Adds earning components and subtracts deduction columns cleanly.', '=(Basic+HRA+Allowances)-(PF+TDS)',
        [{ name: 'B2:D2', desc: 'Basic, HRA, Allowances.' }, { name: 'E2:F2', desc: 'PF, Tax/Deductions.' }],
        [['Basic', 'HRA', 'Bonus', 'PF', 'TDS'], [40000, 16000, 4000, 4800, 2200]], '53000', 'Tip: PF is often =ROUND(B2*0.12, 0).', ['SUM'])
    ]),
    t('fin-emi', 'B', 'Calculate Monthly Loan EMI', 'emi loan interest principal installment pmt monthly', 'Compute fixed monthly loan EMI from Principal, Annual Interest %, and Months.', [
      fItem('PMT (Monthly EMI)', '=ROUND(ABS(PMT(B2/12/100, C2, A2)), 2)', 'Divides annual % rate by 12 and 100, and returns positive monthly EMI.', '=ROUND(ABS(PMT(AnnualRatePct/12/100, Months, LoanAmount)), 2)',
        [{ name: 'A2', desc: 'Loan Principal.' }, { name: 'B2', desc: 'Annual Interest % (e.g. 9.5).' }, { name: 'C2', desc: 'Tenure in Months.' }],
        [['Loan', 'Rate %', 'Months'], [500000, 9, 24]], '22842.37', 'Total Interest = (EMI * Months) - Loan.', ['IPMT', 'PPMT'])
    ]),
    t('fin-interest', 'B', 'Calculate Simple & Compound Interest', 'simple compound interest rate time principal', 'Compute Simple Interest or Compound Interest growth.', [
      fItem('Simple Interest', '=ROUND((A2*B2*C2)/100, 2)', 'Standard (P * R * T) / 100 formula.', '=(P * R * T)/100',
        [{ name: 'A2', desc: 'Principal.' }, { name: 'B2', desc: 'Annual Rate %.' }, { name: 'C2', desc: 'Years.' }], [['P', 'R', 'T'], [50000, 8, 3]], '12000', 'For Compound Interest: =ROUND(A2*POWER(1+B2/100, C2)-A2, 2).', ['POWER', 'FV'])
    ]),
    t('fin-expenses', 'B', 'Calculate Monthly Expenses & Budget Variance', 'monthly expense budget spending tracker sumif', 'Total expenses by category and check remaining budget.', [
      fItem('SUM / SUMIF', '=SUMIF(B2:B50, "Food", C2:C50)', 'Totals all transactions belonging to one expense category.', '=SUMIF(category_col, "Food", amount_col)',
        [{ name: 'B2:B50', desc: 'Category column.' }, { name: 'C2:C50', desc: 'Amount column.' }], [['Category', 'Amt'], ['Food', 650], ['Travel', 400], ['Food', 350]], '1000', 'Remaining Budget = Budget - SUM(C2:C50).', ['SUMIFS'])
    ]),
    t('fin-growth', 'B', 'Calculate Business Growth Rate %', 'growth rate yoy mom business revenue change percentage', 'Measure period-over-period % growth cleanly without #DIV/0! errors.', [
      fItem('Growth %', '=IF(A2=0, 0, ROUND(((B2-A2)/ABS(A2))*100, 2))', 'Computes ((New - Old) / |Old|) * 100 safely.', '=IF(Old=0, 0, ROUND(((New-Old)/ABS(Old))*100, 2))',
        [{ name: 'A2', desc: 'Previous period value.' }, { name: 'B2', desc: 'Current period value.' }], [['LastYr', 'ThisYr'], [200000, 250000]], '25', '25% YoY growth.', ['IFERROR'])
    ]),

    // C. HR & Recruitment
    t('hr-exp', 'C', 'Calculate Employee Experience (Years & Months)', 'employee experience tenure joining date today datedif', 'Compute completed years of service from Joining Date to Today.', [
      fItem('DATEDIF', '=DATEDIF(B2, TODAY(), "Y")', 'Computes exact completed years between Joining Date and TODAY().', '=DATEDIF(start_date, TODAY(), "Y")',
        [{ name: 'B2', desc: 'Date of Joining.' }], [['Emp', 'DOJ'], ['Meera', '2021-06-01']], '5', 'Combine with "YM" for Years & Months: =DATEDIF(B2,TODAY(),"Y")&" Yrs "&DATEDIF(B2,TODAY(),"YM")&" Mos".', ['DAYS'])
    ]),
    t('hr-salary-inc', 'C', 'Calculate Salary with Performance Incentives', 'salary incentive bonus appraisal hr', 'Add conditional bonus/incentive on top of base salary.', [
      fItem('IF + Base Salary', '=B2 + IF(C2>=90, B2*0.15, IF(C2>=75, B2*0.08, 0))', 'Adds 15% or 8% performance bonus based on KPI score.', '=Base + IF(KPI>=90, Base*0.15, 0)',
        [{ name: 'B2', desc: 'Base Salary.' }, { name: 'C2', desc: 'Performance Score.' }], [['Base', 'KPI'], [50000, 92]], '57500', 'Automates appraisal sheets.', ['IFS'])
    ]),
    t('hr-workdays', 'C', 'Calculate Employee Working Days', 'working days business days weekends holidays networkdays', 'Count weekdays (Mon-Fri) between two dates excluding company holidays.', [
      fItem('NETWORKDAYS', '=NETWORKDAYS(A2, B2)', 'Excludes Saturdays & Sundays automatically (pass optional holiday range as 3rd arg).', '=NETWORKDAYS(start_date, end_date, [holidays])',
        [{ name: 'A2', desc: 'Start date.' }, { name: 'B2', desc: 'End date.' }], [['From', 'To'], ['2026-12-01', '2026-12-31']], '23', 'Supports a holiday list cell range.', ['WORKDAY', 'DAYS'])
    ]),
    t('hr-overtime', 'C', 'Calculate Overtime Hours & Pay', 'overtime hours extra pay wage hr', 'Calculate hours worked above standard shift (e.g. 8 hrs) and multiply by 1.5x/2x rate.', [
      fItem('MAX(0, Hours - 8)', '=MAX(0, A2-8)*B2*1.5', 'Ensures negative overtime never occurs when worked hours <= 8.', '=MAX(0, TotalHours - StdHours) * HourlyRate * 1.5',
        [{ name: 'A2', desc: 'Hours Worked.' }, { name: 'B2', desc: 'Hourly Rate.' }], [['Hours', 'Rate'], [11, 300]], '1350', '3 OT hrs x 300 x 1.5 = 1350.', ['IF'])
    ]),
    t('hr-attendance', 'C', 'Track Employee Attendance Days', 'employee attendance present absent leave half day countif', 'Count Present, Absent, and Leave days from a daily attendance register.', [
      fItem('COUNTIF (Attendance)', '=COUNTIF(C2:AG2, "P") + COUNTIF(C2:AG2, "HD")*0.5', 'Counts full Present days plus half-days (0.5 each).', '=COUNTIF(row_range, "P") + COUNTIF(row_range, "HD")*0.5',
        [{ name: 'C2:AG2', desc: 'Daily P/A/HD markers across month.' }], [['D1', 'D2', 'D3', 'D4'], ['P', 'P', 'HD', 'A']], '2.5', 'Use for payroll payable days.', ['COUNTIFS'])
    ]),
    t('hr-find-emp', 'C', 'Find Employee Record by ID', 'find employee id department lookup xlookup vlookup', 'Look up employee details instantly from Employee ID.', [
      fItem('XLOOKUP', '=XLOOKUP(G2, A2:A100, B2:E100, "ID Not Found")', 'Returns Name, Dept, Role, Salary in one lookup without counting columns.', '=XLOOKUP(emp_id, id_col, return_cols, "Not Found")',
        [{ name: 'G2', desc: 'Search Employee ID.' }], [['EmpID', 'Name', 'Dept'], ['E101', 'Karan', 'Ops']], 'Karan / Ops', 'Safer and cleaner than VLOOKUP.', ['VLOOKUP'])
    ]),
    t('hr-perf', 'C', 'Calculate Weighted Performance Score', 'performance score kpi weighted average appraisal sumproduct', 'Combine multiple KPI weights cleanly into a single appraisal score.', [
      fItem('SUMPRODUCT', '=SUMPRODUCT(B2:E2, $B$1:$E$1)', 'Multiplies each KPI rating by its weight % and sums them.', '=SUMPRODUCT(scores, weights)',
        [{ name: 'B2:E2', desc: 'Employee ratings.' }, { name: '$B$1:$E$1', desc: 'Weights adding up to 1 (or 100%).' }], [['W1=0.4', 'W2=0.6'], [80, 90]], '86', 'Divide by SUM(weights) if weights do not sum to 1.', ['AVERAGE'])
    ]),

    // D. Sales & Marketing
    t('mkt-total-sales', 'D', 'Calculate Total Sales & Category Sales', 'total sales product region sumifs', 'Compute overall revenue or filter by Salesperson/Region.', [
      fItem('SUMIFS', '=SUMIFS(D2:D100, B2:B100, "North", C2:C100, "Online")', 'Sums revenue only for matching Region AND Channel.', '=SUMIFS(sales_range, col1, val1, col2, val2)',
        [{ name: 'D2:D100', desc: 'Sales column.' }], [['Region', 'Channel', 'Sales'], ['North', 'Online', 25000]], '25000', 'Single condition? Use SUMIF().', ['DSUM'])
    ]),
    t('mkt-conv-rate', 'D', 'Calculate Conversion Rate %', 'conversion rate leads customers marketing funnel %', 'Divide Converted Customers by Total Leads safely.', [
      fItem('Conversion %', '=IF(A2=0, 0, ROUND((B2/A2)*100, 2))', 'Avoids #DIV/0! when Leads = 0.', '=IF(Leads=0, 0, ROUND((Conversions/Leads)*100, 2))',
        [{ name: 'A2', desc: 'Leads / Clicks.' }, { name: 'B2', desc: 'Purchases / Signups.' }], [['Clicks', 'Orders'], [2500, 125]], '5', '5.00% conversion rate.', ['IFERROR'])
    ]),
    t('mkt-sales-growth', 'D', 'Calculate Month-over-Month Sales Growth', 'sales growth monthly mom comparison %', 'Compare This Month vs Last Month sales in percentage.', [
      fItem('MoM Growth %', '=IF(A2=0, 0, ROUND(((B2-A2)/A2)*100, 2))', 'Shows positive growth or negative dip cleanly.', '=IF(PrevMonth=0, 0, ROUND(((CurrMonth-PrevMonth)/PrevMonth)*100, 2))',
        [{ name: 'A2', desc: 'Previous month.' }, { name: 'B2', desc: 'Current month.' }], [['Jan', 'Feb'], [80000, 96000]], '20', '+20% growth.', ['ROUND'])
    ]),
    t('mkt-monthly-rev', 'D', 'Calculate Monthly Revenue Totals', 'monthly revenue month wise sales summary', 'Aggregate daily transaction dates into monthly revenue totals.', [
      fItem('SUMIFS by Date Range', '=SUMIFS(C2:C100, A2:A100, ">="&E2, A2:A100, "<="&EOMONTH(E2, 0))', 'Sums all dates falling within the month starting in cell E2.', '=SUMIFS(rev_col, date_col, ">="&month_start, date_col, "<="&EOMONTH(month_start, 0))',
        [{ name: 'E2', desc: 'First day of month.' }], [['Date', 'Rev'], ['2026-12-05', 15000]], '15000', 'EOMONTH automatically finds the last day of any month.', ['SUMIF'])
    ]),
    t('mkt-campaign', 'D', 'Compare Campaign ROI & ROAS', 'campaign roi roas marketing spend performance', 'Calculate Return on Ad Spend (ROAS) and Campaign ROI %.', [
      fItem('ROI % / ROAS', '=IF(A2=0, 0, ROUND(((B2-A2)/A2)*100, 1))', 'Measures net return over ad spend; for ROAS use =IF(A2=0, 0, ROUND(B2/A2, 2)).', '=IF(Spend=0, 0, ROUND(((Rev-Spend)/Spend)*100, 1))',
        [{ name: 'A2', desc: 'Ad Spend.' }, { name: 'B2', desc: 'Campaign Revenue.' }], [['Spend', 'Revenue'], [10000, 45000]], '350% ROI (4.5x ROAS)', 'Compare multiple campaigns with RANK.EQ.', ['RANK.EQ'])
    ]),
    t('mkt-target', 'D', 'Calculate Target Achievement %', 'target achievement quota sales goal %', 'Measure % of monthly sales quota achieved and Bonus eligibility.', [
      fItem('Target Achievement %', '=IF(B2=0, 0, ROUND((A2/B2)*100, 1))', 'Shows how close each rep is to 100% target.', '=IF(Target=0, 0, ROUND((Actual/Target)*100, 1))',
        [{ name: 'A2', desc: 'Actual Sales.' }, { name: 'B2', desc: 'Target Quota.' }], [['Actual', 'Target'], [92000, 100000]], '92', 'Add =IF(C2>=100, "Achieved", "In Progress").', ['IF'])
    ]),
    t('mkt-top-prod', 'D', 'Find Top-Performing Products', 'top performing products best sellers top 5 sort take', 'Sort products by Revenue descending and extract Top N automatically.', [
      fItem('TAKE + SORT', '=TAKE(SORT(A2:B20, 2, -1), 5)', 'Sorts table by Column 2 (Revenue) descending and keeps top 5 rows.', '=TAKE(SORT(range, col_idx, -1), N)',
        [{ name: 'A2:B20', desc: 'Product & Revenue table.' }], [['Prod', 'Rev'], ['P1', 300], ['P2', 900], ['P3', 600]], 'P2, P3, P1', 'Updates live whenever product revenue changes.', ['MAX', 'RANK.EQ'])
    ]),

    // E. Inventory & Operations
    t('inv-stock', 'E', 'Calculate Available Stock', 'available stock opening received sold closing inventory', 'Compute closing stock from Opening + Received - Issued/Sold.', [
      fItem('Stock Balance', '=A2+B2-C2', 'Simple inventory ledger balance.', '=Opening + Inward - Outward',
        [{ name: 'A2', desc: 'Opening Stock.' }, { name: 'B2', desc: 'Purchased/Inward.' }, { name: 'C2', desc: 'Sold/Issued.' }], [['Open', 'In', 'Out'], [100, 40, 65]], '75', 'Track live stock balance per SKU.', ['SUM'])
    ]),
    t('inv-low-stock', 'E', 'Identify Low-Stock Alerts', 'low stock reorder alert threshold shortage', 'Flag items falling at or below Minimum Reorder Level.', [
      fItem('IF (Reorder Alert)', '=IF(A2<=B2, "REORDER NOW", "OK")', 'Alerts warehouse immediately when Stock <= Min Level.', '=IF(CurrentStock<=MinLevel, "REORDER NOW", "OK")',
        [{ name: 'A2', desc: 'Current Stock.' }, { name: 'B2', desc: 'Min Threshold.' }], [['Stock', 'Min'], [8, 15]], 'REORDER NOW', 'Combine with Conditional Formatting to highlight red.', ['COUNTIF'])
    ]),
    t('inv-reorder-qty', 'E', 'Calculate Optimal Reorder Quantity', 'reorder quantity max level shortfall stock', 'Compute exact units needed to bring stock back up to Max Target Level.', [
      fItem('MAX(0, Target - Current)', '=IF(A2<=B2, MAX(0, C2-A2), 0)', 'Orders only when below Min Level, bringing inventory up to Max Target (C2).', '=IF(Current<=Min, MAX(0, MaxTarget-Current), 0)',
        [{ name: 'A2', desc: 'Current Stock.' }, { name: 'B2', desc: 'Reorder Point.' }, { name: 'C2', desc: 'Target Max Stock.' }], [['Cur', 'Min', 'Max'], [10, 15, 50]], '40', 'Returns 0 when stock is healthy.', ['MAX'])
    ]),
    t('inv-delay', 'E', 'Calculate Delivery Delay Days', 'delivery delay late shipment logistics dispatch', 'Find days delayed beyond Promised Delivery Date.', [
      fItem('MAX(0, Actual - Promised)', '=MAX(0, DAYS(B2, A2))', 'Returns 0 for early/on-time deliveries and positive delay days if late.', '=MAX(0, DAYS(ActualDate, PromisedDate))',
        [{ name: 'A2', desc: 'Promised Date.' }, { name: 'B2', desc: 'Actual Delivery Date.' }], [['Promised', 'Actual'], ['2026-12-10', '2026-12-14']], '4', 'Use AVERAGEIF on delay > 0 for average late days.', ['DATEDIF'])
    ]),
    t('inv-productivity', 'E', 'Calculate Team / Shift Productivity', 'productivity output per hour efficiency ops', 'Measure output units per labor hour or efficiency % vs standard.', [
      fItem('Output per Hour', '=IF(B2=0, 0, ROUND(A2/B2, 2))', 'Safely calculates units produced per hour.', '=IF(Hours=0, 0, ROUND(Units/Hours, 2))',
        [{ name: 'A2', desc: 'Units Produced.' }, { name: 'B2', desc: 'Hours Worked.' }], [['Units', 'Hours'], [420, 8]], '52.5', '52.5 units/hr.', ['IFERROR'])
    ]),
    t('inv-movement', 'E', 'Track SKU Inventory Inward / Outward', 'inventory movement sku inward outward sumifs', 'Total inward purchases and outward sales for a specific SKU.', [
      fItem('SUMIFS Movement', '=SUMIFS(C2:C100, A2:A100, E2, B2:B100, "IN") - SUMIFS(C2:C100, A2:A100, E2, B2:B100, "OUT")', 'Computes net stock for SKU in E2 directly from transaction logs.', '=SUMIFS(..., "IN") - SUMIFS(..., "OUT")',
        [{ name: 'E2', desc: 'SKU ID.' }], [['SKU', 'Type', 'Qty'], ['S1', 'IN', 50], ['S1', 'OUT', 20]], '30', 'Zero manual stock tallying.', ['DSUM'])
    ]),

    // F. Data Management
    t('data-find-dup', 'F', 'Find Duplicate Values', 'find duplicates duplicate entries repeated countif', 'Flag every entry that appears more than once in a column.', [
      fItem('COUNTIF Duplicate Flag', '=IF(COUNTIF($A$2:$A$100, A2)>1, "Duplicate", "Unique")', 'Counts occurrences of A2 across the locked range; >1 means duplicate.', '=IF(COUNTIF($A$2:$A$100, A2)>1, "Duplicate", "Unique")',
        [{ name: '$A$2:$A$100', desc: 'Full list.' }, { name: 'A2', desc: 'Current cell.' }], [['Email'], ['a@x.com'], ['b@x.com'], ['a@x.com']], 'Duplicate', 'Pair with Data Tools -> Remove Duplicates to clean.', ['UNIQUE'])
    ]),
    t('data-rem-dup', 'F', 'Extract Unique List / Remove Duplicates', 'remove duplicates unique distinct list', 'Generate a clean deduplicated list dynamically via formula (or use Data Tools -> Remove Duplicates).', [
      fItem('UNIQUE', '=UNIQUE(A2:A50)', 'Spills distinct rows/values automatically without altering original data.', '=UNIQUE(range)',
        [{ name: 'A2:A50', desc: 'List with duplicates.' }], [['City'], ['Delhi'], ['Pune'], ['Delhi']], 'Delhi, Pune', 'Also check Data -> Remove Duplicates button for permanent cleanup.', ['COUNTIF'])
    ]),
    t('data-count-entries', 'F', 'Count Specific Entries or Non-Empty Rows', 'count specific entries counta countif rows', 'Count how many items match a label OR count all filled rows.', [
      fItem('COUNTA / COUNTIF', '=COUNTA(A2:A100)', 'Counts all filled text/numeric cells; use COUNTIF(A2:A100, "Paid") for a specific label.', '=COUNTA(range)',
        [{ name: 'A2:A100', desc: 'Column to count.' }], [['Entry'], ['One'], ['Two'], ['']], '2', 'Use COUNT() if you only want numeric entries.', ['COUNTIF', 'COUNT'])
    ]),
    t('data-count-blank', 'F', 'Count Missing / Blank Cells', 'count blank empty missing cells countblank', 'Find how many rows have missing data or unsubmitted fields.', [
      fItem('COUNTBLANK', '=COUNTBLANK(B2:B100)', 'Counts every completely empty cell in the range.', '=COUNTBLANK(range)',
        [{ name: 'B2:B100', desc: 'Range to inspect.' }], [['Phone'], ['9811...'], [''], ['9822...']], '1', 'Great for data quality checks.', ['ISBLANK', 'COUNTA'])
    ]),
    t('data-match-lists', 'F', 'Match Two Lists (Compare Column A vs Column B)', 'match compare two lists missing entries reconcilation', 'Check whether each value in List 1 also exists in List 2.', [
      fItem('COUNTIF / XMATCH Match', '=IF(COUNTIF($B$2:$B$100, A2)>0, "Matched", "Not in List B")', 'Fast, readable check returning Matched or Not in List B without #N/A errors.', '=IF(COUNTIF(listB, A2)>0, "Matched", "Missing")',
        [{ name: '$B$2:$B$100', desc: 'Second list.' }, { name: 'A2', desc: 'Item from List A.' }], [['ListA', 'ListB'], ['S101', 'S102'], ['S102', 'S103']], 'Not in List B / Matched', 'Alternative: =IFNA(XMATCH(A2, $B$2:$B$100), "Missing").', ['XMATCH', 'VLOOKUP'])
    ]),
    t('data-extract-match', 'F', 'Extract All Matching Records Dynamically', 'extract filter matching rows records criteria', 'Pull every row belonging to a selected category, city, or status.', [
      fItem('FILTER', '=FILTER(A2:D50, C2:C50="Approved")', 'Extracts all matching rows into a clean sub-table automatically.', '=FILTER(table, condition_range=value)',
        [{ name: 'A2:D50', desc: 'Full table.' }, { name: 'C2:C50="Approved"', desc: 'Filter criteria.' }], [['Name', 'Amt', 'Status'], ['A', 500, 'Approved'], ['B', 200, 'Hold']], 'Row A', 'Replaces manual copy-paste filtering.', ['DSUM', 'SORT'])
    ]),
    t('data-combine-split', 'F', 'Combine Text / Split Columns & Sort/Filter', 'combine join split columns sort filter', 'Merge multiple columns or sort records dynamically.', [
      fItem('TEXTJOIN / SORT', '=TEXTJOIN(" | ", TRUE(), A2:C2)', 'Joins non-empty columns with a custom separator cleanly; use SORT(A2:C20, 2, -1) to sort dynamically.', '=TEXTJOIN(delim, TRUE(), range)',
        [{ name: 'A2:C2', desc: 'Columns to merge.' }], [['City', 'State', 'Pin'], ['Noida', 'UP', 201301]], 'Noida | UP | 201301', 'Use Data -> Text to Columns to split delimited columns.', ['CONCAT', 'SORT'])
    ]),

    // G. Text & Data Cleaning
    t('txt-names', 'G', 'Extract First & Last Name from Full Name', 'extract first last name split full name left right find', 'Split "Rohan Sharma" into First Name and Last Name automatically.', [
      fItem('LEFT + FIND (First Name)', '=LEFT(A2, FIND(" ", TRIM(A2))-1)', 'Extracts everything before the first space.', '=LEFT(cell, FIND(" ", TRIM(cell))-1)',
        [{ name: 'A2', desc: 'Full Name.' }], [['Full Name'], ['Rohan Sharma']], 'Rohan', 'Last Name: =RIGHT(TRIM(A2), LEN(TRIM(A2))-FIND(" ", TRIM(A2))).', ['MID', 'RIGHT'])
    ]),
    t('txt-spaces', 'G', 'Remove Extra Leading & Trailing Spaces', 'remove extra spaces clean messy text trim', 'Fix ragged spacing before doing lookups or comparisons.', [
      fItem('TRIM', '=TRIM(A2)', 'Removes leading/trailing spaces and collapses multiple middle spaces to one.', '=TRIM(text)',
        [{ name: 'A2', desc: 'Messy cell.' }], [['Input'], ['  DU   SOL  ']], 'DU SOL', 'Essential before VLOOKUP/XLOOKUP when lookups fail unexpectedly.', ['SUBSTITUTE'])
    ]),
    t('txt-case', 'G', 'Change Text Case (UPPER / lower / Title Case)', 'uppercase lowercase proper case capital letters change case', 'Standardize names, emails, or codes cleanly.', [
      fItem('PROPER / UPPER / LOWER', '=PROPER(TRIM(A2))', 'PROPER capitalizes each word; UPPER makes all caps; LOWER makes all lowercase (great for emails).', '=PROPER(text)',
        [{ name: 'A2', desc: 'Text cell.' }], [['Name'], ['ankit sharma']], 'Ankit Sharma', 'Or use Data Tools -> Clean -> Case!', ['UPPER', 'LOWER'])
    ]),
    t('txt-combine-cols', 'G', 'Combine Multiple Columns into One', 'combine merge columns concat textjoin full address', 'Merge First Name + Last Name or Street + City + Pin.', [
      fItem('TEXTJOIN', '=TEXTJOIN(", ", TRUE(), A2:C2)', 'Cleanly joins cells while skipping any blanks automatically.', '=TEXTJOIN(", ", TRUE(), A2:C2)',
        [{ name: 'A2:C2', desc: 'Cells to join.' }], [['First', 'Middle', 'Last'], ['Neha', '', 'Gupta']], 'Neha, Gupta', 'Use CONCAT(A2, " ", C2) for simple joins.', ['CONCAT'])
    ]),
    t('txt-extract-num', 'G', 'Extract Substrings / Numbers by Position', 'extract numbers characters mid right code invoice text', 'Pull numeric IDs or codes at known positions or strip text prefixes.', [
      fItem('SUBSTITUTE / MID', '=VALUE(SUBSTITUTE(A2, "ORD-", ""))', 'Strips a known text prefix and converts the remaining digits into a real number, or use MID(A2, start, len).', '=MID(text, start_num, num_chars)',
        [{ name: 'A2', desc: 'Code string like ORD-4590.' }], [['OrderID'], ['ORD-4590']], '4590', 'Use Data -> Text to Columns with "-" delimiter for bulk splitting.', ['MID', 'RIGHT'])
    ]),
    t('txt-replace', 'G', 'Replace Specific Words or Characters', 'replace substitute remove dashes symbols text', 'Replace hyphens, old domains, or typos across cells.', [
      fItem('SUBSTITUTE', '=SUBSTITUTE(A2, "-", "/")', 'Replaces every occurrence of old text with new text.', '=SUBSTITUTE(text, old_text, new_text)',
        [{ name: 'A2', desc: 'Original text.' }], [['Ref'], ['SOL-2026-03']], 'SOL/2026/03', 'For position-based replacement, use REPLACE().', ['REPLACE'])
    ]),

    // H. Date & Attendance
    t('dt-age', 'H', 'Calculate Age from Date of Birth', 'age birth date dob years old datedif', 'Compute exact age in completed years as of today.', [
      fItem('DATEDIF (Age)', '=DATEDIF(A2, TODAY(), "Y")', 'Computes exact completed years between DOB and today.', '=DATEDIF(dob, TODAY(), "Y")',
        [{ name: 'A2', desc: 'Date of Birth.' }], [['DOB'], ['1999-08-15']], '27', 'Supports "Y" (years), "M" (months), "D" (days).', ['YEARFRAC'])
    ]),
    t('dt-days-between', 'H', 'Calculate Days Between Two Dates', 'days between dates duration deadline difference', 'Find exact calendar days or business days between start and end dates.', [
      fItem('DAYS / NETWORKDAYS', '=DAYS(B2, A2)', 'Calendar days between Start (A2) and End (B2). Use NETWORKDAYS(A2, B2) for Mon-Fri workdays only.', '=DAYS(end_date, start_date)',
        [{ name: 'A2', desc: 'Start Date.' }, { name: 'B2', desc: 'End Date.' }], [['Start', 'End'], ['2026-12-01', '2026-12-15']], '14', 'Use NETWORKDAYS() for HR leave calculations.', ['NETWORKDAYS', 'DATEDIF'])
    ]),
    t('dt-month-year', 'H', 'Extract Day, Month, or Year from Date', 'extract month year day from date calendar', 'Break a full date into Day, Month, Year, or formatted month name.', [
      fItem('MONTH / YEAR / TEXT', '=TEXT(A2, "mmm-yyyy")', 'MONTH(A2) returns 1-12, YEAR(A2) returns 2026, TEXT(A2,"mmm-yyyy") returns "Dec-2026".', '=TEXT(date, "mmm-yyyy")',
        [{ name: 'A2', desc: 'Date cell.' }], [['Date'], ['2026-12-15']], 'Dec-2026', 'Great for monthly sales pivot grouping.', ['MONTH', 'YEAR', 'DAY'])
    ]),

    // I. Reports & Business Analytics
    t('rep-cat-totals', 'I', 'Calculate Category-Wise Totals & Summaries', 'category wise totals summary report sumif dsum', 'Total sales, expenses, or marks grouped by category.', [
      fItem('SUMIF + UNIQUE', '=SUMIF($A$2:$A$50, D2, $B$2:$B$50)', 'List unique categories with =UNIQUE(A2:A50) in D2, then SUMIF each category cleanly.', '=SUMIF(cat_range, category_cell, val_range)',
        [{ name: 'D2', desc: 'Category label.' }], [['Cat', 'Amt'], ['Ads', 500], ['Ads', 700]], '1200', 'Gives instant pivot-table summaries in the grid.', ['UNIQUE', 'DSUM'])
    ]),
    t('rep-top5', 'I', 'Find Top 5 Performers / Accounts', 'top 5 performers highest ranking sort take', 'Automatically extract the Top 5 performers sorted highest to lowest.', [
      fItem('TAKE + SORT', '=TAKE(SORT(A2:C30, 3, -1), 5)', 'Sorts table by Column 3 descending and displays the top 5 rows.', '=TAKE(SORT(table, score_col, -1), 5)',
        [{ name: 'A2:C30', desc: 'Performance table.' }], [['Name', 'Dept', 'Rev'], ['A', 'S', 900], ['B', 'S', 400]], 'Top 5 rows', 'Updates dynamically as data changes.', ['RANK.EQ', 'LARGE'])
    ]),
    t('rep-yearly', 'I', 'Compare Yearly / Multi-Period Performance', 'compare yearly performance variance yoy trend', 'Calculate YoY Variance (Rs.) and % Change side by side.', [
      fItem('Variance & % Change', '=IF(A2=0, 0, ROUND(((B2-A2)/ABS(A2))*100, 2))', 'Computes exact YoY percentage change safely across positive or zero bases.', '=IF(LastYr=0, 0, ROUND(((ThisYr-LastYr)/ABS(LastYr))*100, 2))',
        [{ name: 'A2', desc: 'Previous Year.' }, { name: 'B2', desc: 'Current Year.' }], [['2025', '2026'], [1500000, 1875000]], '25', '+25% YoY improvement.', ['CORREL'])
    ]),
    t('rep-trends', 'I', 'Analyse Trends, Median & Correlation', 'trend analysis correlation stats forecast median stdev', 'Measure dispersion (STDEV.S), middle benchmark (MEDIAN), and relationship (CORREL).', [
      fItem('CORREL / STDEV.S', '=ROUND(CORREL(A2:A12, B2:B12), 3)', 'Checks how strongly two metrics move together (-1 to +1).', '=CORREL(array1, array2)',
        [{ name: 'A2:A12', desc: 'Input variable e.g. Ad Spend.' }, { name: 'B2:B12', desc: 'Outcome e.g. Revenue.' }], [['Ad', 'Rev'], [10, 120], [20, 230], [30, 345]], '1.0', 'Pair with a Line or Scatter chart in Charts panel!', ['MEDIAN', 'STDEV.S'])
    ])
  ];

  // Weighted task matching engine (handles English + Hinglish phrases accurately)
  const SYNONYMS = {
    munafa: 'profit', nuksan: 'loss', labh: 'profit', hani: 'loss',
    jodna: 'sum total', ghatana: 'subtract difference', pratishat: 'percentage',
    ank: 'marks', upasthiti: 'attendance', vetan: 'salary', kar: 'gst tax',
    byaj: 'interest emi', bikri: 'sales revenue', kharch: 'expense budget',
    karna: '', mujhe: '', hai: '', kaise: '', nikale: 'calculate', nikalna: 'calculate', batana: 'check'
  };

  function searchTasks(query) {
    const raw = String(query || '').toLowerCase().trim();
    if (!raw) return TASKS.slice();
    const words = raw.split(/[^a-z0-9%]+/i).filter(Boolean).map(w => SYNONYMS[w] !== undefined ? SYNONYMS[w] : w).join(' ').split(/\s+/).filter(Boolean);
    if (!words.length) return TASKS.slice();

    const scored = [];
    for (const task of TASKS) {
      const hayTitle = task.title.toLowerCase();
      const hayKw = task.keywords.toLowerCase();
      const haySummary = task.summary.toLowerCase();
      const hayFormulas = task.formulas.map(x => x.name.toLowerCase() + ' ' + x.whySuitable.toLowerCase()).join(' ');
      let score = 0;

      if (hayTitle.includes(raw) || hayKw.includes(raw)) score += 40;
      for (const w of words) {
        if (w.length < 2 && w !== '%') continue;
        if (hayTitle.includes(w)) score += 15;
        if (hayKw.includes(w)) score += 12;
        if (hayFormulas.includes(w)) score += 8;
        if (haySummary.includes(w)) score += 5;
      }
      if (score > 0) scored.push({ task, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map(s => s.task);
  }

  return {
    TASK_CATEGORIES,
    TASKS,
    searchTasks
  };
}));
