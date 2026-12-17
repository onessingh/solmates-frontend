/**
 * SOLMATES Excel Studio - 12 Ready-Made Interactive Excel Templates
 * Each template loads real values, live formulas, styling, number formats, and chart config.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SolmatesTemplates = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const hdrStyle = (bg = '#0f2b46', fg = '#ffffff') => ({ bold: true, bg, color: fg, align: 'center' });
  const makeHeaderStyles = (cols, bg, fg) => {
    const styles = {};
    for (let c = 0; c < cols; c++) styles[`0:${c}`] = hdrStyle(bg, fg);
    return styles;
  };

  const TEMPLATES = [
    {
      id: 'student-marks',
      name: 'Student Marks Sheet',
      category: 'Academic',
      desc: 'Track subject scores with auto Total, Percentage, Pass/Fail status, and Class Rank.',
      icon: 'graduation-cap',
      sheets: [{
        name: 'Marks Sheet',
        colWidths: { 0: 150, 1: 85, 2: 85, 3: 85, 4: 85, 5: 85, 6: 90, 7: 85, 8: 75 },
        styles: Object.assign(makeHeaderStyles(9, '#0f2b46'), { '6:0': { bold: true }, '6:5': { bold: true } }),
        formats: { '1:6': '0.0', '2:6': '0.0', '3:6': '0.0', '4:6': '0.0', '5:6': '0.0' },
        data: [
          ['Student Name', 'Finance', 'Marketing', 'OB & HRM', 'Analytics', 'Total', '% Score', 'Status', 'Rank'],
          ['Aarav Sharma', 82, 78, 86, 80, '=SUM(B2:E2)', '=ROUND((F2/400)*100, 1)', '=IF(MIN(B2:E2)>=40, "Pass", "Fail")', '=RANK.EQ(F2, $F$2:$F$6, 0)'],
          ['Neha Verma', 91, 88, 92, 95, '=SUM(B3:E3)', '=ROUND((F3/400)*100, 1)', '=IF(MIN(B3:E3)>=40, "Pass", "Fail")', '=RANK.EQ(F3, $F$2:$F$6, 0)'],
          ['Rohan Mehta', 68, 72, 75, 70, '=SUM(B4:E4)', '=ROUND((F4/400)*100, 1)', '=IF(MIN(B4:E4)>=40, "Pass", "Fail")', '=RANK.EQ(F4, $F$2:$F$6, 0)'],
          ['Priya Singh', 84, 79, 88, 85, '=SUM(B5:E5)', '=ROUND((F5/400)*100, 1)', '=IF(MIN(B5:E5)>=40, "Pass", "Fail")', '=RANK.EQ(F5, $F$2:$F$6, 0)'],
          ['Kabir Das', 55, 36, 62, 58, '=SUM(B6:E6)', '=ROUND((F6/400)*100, 1)', '=IF(MIN(B6:E6)>=40, "Pass", "Fail")', '=RANK.EQ(F6, $F$2:$F$6, 0)'],
          ['Class Average', '=AVERAGE(B2:B6)', '=AVERAGE(C2:C6)', '=AVERAGE(D2:D6)', '=AVERAGE(E2:E6)', '=AVERAGE(F2:F6)', '=AVERAGE(G2:G6)', '=COUNTIF(H2:H6,"Pass")&" Pass"', '']
        ]
      }],
      defaultChart: { type: 'column', range: 'A1:F6', title: 'Student Total Marks Comparison' }
    },
    {
      id: 'attendance-tracker',
      name: 'Attendance Tracker',
      category: 'Academic & HR',
      desc: 'Monitor classes/days attended with auto percentage and 75% eligibility alerts.',
      icon: 'calendar-check',
      sheets: [{
        name: 'Attendance',
        colWidths: { 0: 155, 1: 95, 2: 95, 3: 105, 4: 110, 5: 130 },
        styles: makeHeaderStyles(6, '#1d4ed8'),
        formats: { '1:4': '0.0', '2:4': '0.0', '3:4': '0.0', '4:4': '0.0', '5:4': '0.0' },
        data: [
          ['Student / Emp', 'Attended', 'Total Held', 'Missed', 'Attendance %', 'Eligibility (>=75%)'],
          ['Ananya Roy', 36, 40, '=C2-B2', '=IF(C2=0, 0, ROUND((B2/C2)*100, 1))', '=IF(E2>=75, "Eligible", "Shortage")'],
          ['Vikram Joshi', 28, 40, '=C3-B3', '=IF(C3=0, 0, ROUND((B3/C3)*100, 1))', '=IF(E3>=75, "Eligible", "Shortage")'],
          ['Simran Kaur', 34, 40, '=C4-B4', '=IF(C4=0, 0, ROUND((B4/C4)*100, 1))', '=IF(E4>=75, "Eligible", "Shortage")'],
          ['Devansh Patel', 24, 40, '=C5-B5', '=IF(C5=0, 0, ROUND((B5/C5)*100, 1))', '=IF(E5>=75, "Eligible", "Shortage")'],
          ['Pooja Nair', 38, 40, '=C6-B6', '=IF(C6=0, 0, ROUND((B6/C6)*100, 1))', '=IF(E6>=75, "Eligible", "Shortage")']
        ]
      }],
      defaultChart: { type: 'bar', range: 'A1:B6', title: 'Sessions Attended by Member' }
    },
    {
      id: 'monthly-expense',
      name: 'Monthly Expense Tracker',
      category: 'Personal Finance',
      desc: 'Log daily spending and see category-wise SUMIF totals automatically.',
      icon: 'wallet',
      sheets: [{
        name: 'Expenses',
        colWidths: { 0: 110, 1: 120, 2: 165, 3: 100, 4: 40, 5: 125, 6: 110 },
        styles: Object.assign(makeHeaderStyles(4, '#059669'), { '0:5': hdrStyle('#0f2b46'), '0:6': hdrStyle('#0f2b46'), '6:5': { bold: true }, '6:6': { bold: true } }),
        formats: { '1:3': 'inr', '2:3': 'inr', '3:3': 'inr', '4:3': 'inr', '5:3': 'inr', '6:3': 'inr', '1:6': 'inr', '2:6': 'inr', '3:6': 'inr', '4:6': 'inr', '6:6': 'inr' },
        data: [
          ['Date', 'Category', 'Description', 'Amount (Rs)', '', 'Category Summary', 'Total Spent'],
          ['2026-12-01', 'Housing', 'Monthly Rent', 12000, '', 'Housing', '=SUMIF(B2:B7, F2, D2:D7)'],
          ['2026-12-03', 'Food', 'Groceries & Mess', 3200, '', 'Food', '=SUMIF(B2:B7, F3, D2:D7)'],
          ['2026-12-05', 'Transport', 'Metro Pass', 1400, '', 'Transport', '=SUMIF(B2:B7, F4, D2:D7)'],
          ['2026-12-08', 'Study', 'Reference Books', 950, '', 'Study', '=SUMIF(B2:B7, F5, D2:D7)'],
          ['2026-12-10', 'Food', 'Weekend Dinner', 850, '', '', ''],
          ['2026-12-12', 'Transport', 'Auto / Cab', 420, '', 'Grand Total', '=SUM(D2:D7)']
        ]
      }],
      defaultChart: { type: 'doughnut', range: 'F1:G5', title: 'Expense Share by Category' }
    },
    {
      id: 'salary-calculator',
      name: 'Salary Calculator',
      category: 'HR & Payroll',
      desc: 'Automated payroll sheet computing Gross Pay, PF (12%), TDS, and Net In-Hand Salary.',
      icon: 'banknote',
      sheets: [{
        name: 'Payroll',
        colWidths: { 0: 145, 1: 95, 2: 95, 3: 90, 4: 105, 5: 90, 6: 90, 7: 115 },
        styles: makeHeaderStyles(8, '#6d28d9'),
        data: [
          ['Employee', 'Basic', 'HRA (40%)', 'Bonus', 'Gross Salary', 'PF (12%)', 'Tax/TDS', 'Net Take-Home'],
          ['Karan Malhotra', 45000, '=ROUND(B2*0.4,0)', 5000, '=SUM(B2:D2)', '=ROUND(B2*0.12,0)', '=ROUND(MAX(0,(E2-50000)*0.1),0)', '=E2-F2-G2'],
          ['Ritu Kapoor', 60000, '=ROUND(B3*0.4,0)', 8000, '=SUM(B3:D3)', '=ROUND(B3*0.12,0)', '=ROUND(MAX(0,(E3-50000)*0.1),0)', '=E3-F3-G3'],
          ['Sandeep Rao', 35000, '=ROUND(B4*0.4,0)', 3000, '=SUM(B4:D4)', '=ROUND(B4*0.12,0)', '=ROUND(MAX(0,(E4-50000)*0.1),0)', '=E4-F4-G4'],
          ['Total Payroll', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)', '=SUM(F2:F4)', '=SUM(G2:G4)', '=SUM(H2:H4)']
        ]
      }],
      defaultChart: { type: 'column', range: 'A1:E4', title: 'Basic vs Gross Salary' }
    },
    {
      id: 'employee-db',
      name: 'Employee Database',
      category: 'HR & Recruitment',
      desc: 'Master HR directory with DATEDIF tenure calculation and XLOOKUP instant employee search.',
      icon: 'users',
      sheets: [{
        name: 'Directory',
        colWidths: { 0: 80, 1: 145, 2: 115, 3: 115, 4: 105, 5: 100, 6: 40, 7: 135, 8: 130 },
        styles: Object.assign(makeHeaderStyles(6, '#0f2b46'), { '0:7': hdrStyle('#7c3aed'), '0:8': hdrStyle('#7c3aed') }),
        data: [
          ['Emp ID', 'Full Name', 'Department', 'Join Date', 'Salary', 'Years Exp', '', 'Quick Lookup ID', 'E102'],
          ['E101', 'Meera Nair', 'Finance', '2020-04-10', 78000, '=DATEDIF(DATE(2020,4,10), TODAY(), "Y")', '', 'Employee Name', '=XLOOKUP(I1, A2:A5, B2:B5, "Not Found")'],
          ['E102', 'Arjun Khanna', 'Marketing', '2022-07-01', 64000, '=DATEDIF(DATE(2022,7,1), TODAY(), "Y")', '', 'Department', '=XLOOKUP(I1, A2:A5, C2:C5, "-")'],
          ['E103', 'Sneha Iyer', 'Operations', '2019-01-15', 92000, '=DATEDIF(DATE(2019,1,15), TODAY(), "Y")', '', 'Monthly Salary', '=XLOOKUP(I1, A2:A5, E2:E5, 0)'],
          ['E104', 'Rahul Bansal', 'Analytics', '2024-03-01', 58000, '=DATEDIF(DATE(2024,3,1), TODAY(), "Y")', '', 'Total Staff', '=COUNTA(A2:A5)']
        ]
      }]
    },
    {
      id: 'sales-report',
      name: 'Sales Report',
      category: 'Sales & Marketing',
      desc: 'Regional product sales dashboard with Revenue, Target Achievement %, and Status.',
      icon: 'trending-up',
      sheets: [{
        name: 'Sales Report',
        colWidths: { 0: 130, 1: 95, 2: 85, 3: 100, 4: 105, 5: 105, 6: 105, 7: 115 },
        styles: makeHeaderStyles(8, '#ea580c'),
        data: [
          ['Region', 'Rep', 'Units', 'Unit Price', 'Revenue', 'Target', 'Achieved %', 'Status'],
          ['North', 'Aman', 120, 850, '=C2*D2', 95000, '=IF(F2=0,0,ROUND((E2/F2)*100,1))', '=IF(G2>=100,"Target Met","Gap")'],
          ['South', 'Divya', 145, 850, '=C3*D3', 110000, '=IF(F3=0,0,ROUND((E3/F3)*100,1))', '=IF(G3>=100,"Target Met","Gap")'],
          ['West', 'Kunal', 88, 850, '=C4*D4', 90000, '=IF(F4=0,0,ROUND((E4/F4)*100,1))', '=IF(G4>=100,"Target Met","Gap")'],
          ['East', 'Riya', 132, 850, '=C5*D5', 100000, '=IF(F5=0,0,ROUND((E5/F5)*100,1))', '=IF(G5>=100,"Target Met","Gap")'],
          ['Total', '', '=SUM(C2:C5)', '', '=SUM(E2:E5)', '=SUM(F2:F5)', '=ROUND((E6/F6)*100,1)', '=COUNTIF(H2:H5,"Target Met")&"/4 Met"']
        ]
      }],
      defaultChart: { type: 'column', range: 'A1:A5', title: 'Regional Sales Performance' }
    },
    {
      id: 'profit-loss',
      name: 'Business Profit & Loss',
      category: 'Business & Finance',
      desc: 'Monthly P&L statement tracking Revenue, COGS, Gross Profit, Operating Expenses, and Net Margin.',
      icon: 'bar-chart-3',
      sheets: [{
        name: 'P&L Statement',
        colWidths: { 0: 120, 1: 110, 2: 105, 3: 115, 4: 110, 5: 110, 6: 105 },
        styles: makeHeaderStyles(7, '#059669'),
        data: [
          ['Month', 'Revenue', 'COGS', 'Gross Profit', 'OpEx', 'Net Profit', 'Margin %'],
          ['July', 320000, 180000, '=B2-C2', 65000, '=D2-E2', '=IF(B2=0,0,ROUND((F2/B2)*100,1))'],
          ['August', 355000, 195000, '=B3-C3', 68000, '=D3-E3', '=IF(B3=0,0,ROUND((F3/B3)*100,1))'],
          ['September', 310000, 185000, '=B4-C4', 72000, '=D4-E4', '=IF(B4=0,0,ROUND((F4/B4)*100,1))'],
          ['October', 410000, 220000, '=B5-C5', 75000, '=D5-E5', '=IF(B5=0,0,ROUND((F5/B5)*100,1))'],
          ['November', 445000, 235000, '=B6-C6', 78000, '=D6-E6', '=IF(B6=0,0,ROUND((F6/B6)*100,1))'],
          ['Total', '=SUM(B2:B6)', '=SUM(C2:C6)', '=SUM(D2:D6)', '=SUM(E2:E6)', '=SUM(F2:F6)', '=ROUND((F7/B7)*100,1)']
        ]
      }],
      defaultChart: { type: 'line', range: 'A1:B6', title: 'Monthly Revenue Trend' }
    },
    {
      id: 'inventory-mgmt',
      name: 'Inventory Management',
      category: 'Operations',
      desc: 'Track Opening, Inward, Sold stock, Valuation, Low-Stock flags, and Reorder Qty.',
      icon: 'package',
      sheets: [{
        name: 'Inventory',
        colWidths: { 0: 145, 1: 80, 2: 75, 3: 75, 4: 95, 5: 85, 6: 115, 7: 100 },
        styles: makeHeaderStyles(8, '#0891b2'),
        data: [
          ['Product', 'Open', 'In', 'Out', 'Avail Stock', 'Min Lvl', 'Status', 'Reorder Qty'],
          ['Wireless Mouse', 60, 25, 72, '=B2+C2-D2', 20, '=IF(E2<=F2,"REORDER","OK")', '=IF(E2<=F2, MAX(0, 60-E2), 0)'],
          ['USB-C Hub', 45, 30, 20, '=B3+C3-D3', 20, '=IF(E3<=F3,"REORDER","OK")', '=IF(E3<=F3, MAX(0, 60-E3), 0)'],
          ['Laptop Stand', 30, 10, 32, '=B4+C4-D4', 15, '=IF(E4<=F4,"REORDER","OK")', '=IF(E4<=F4, MAX(0, 50-E4), 0)'],
          ['Desk Lamp', 50, 20, 28, '=B5+C5-D5', 15, '=IF(E5<=F5,"REORDER","OK")', '=IF(E5<=F5, MAX(0, 50-E5), 0)']
        ]
      }]
    },
    {
      id: 'budget-planner',
      name: 'Monthly Budget Planner',
      category: 'Personal Finance',
      desc: 'Compare Planned Budget vs Actual Spend and highlight Over/Under Budget items.',
      icon: 'piggy-bank',
      sheets: [{
        name: 'Budget',
        colWidths: { 0: 165, 1: 115, 2: 115, 3: 115, 4: 130 },
        styles: makeHeaderStyles(5, '#0f2b46'),
        data: [
          ['Budget Category', 'Planned (Rs)', 'Actual (Rs)', 'Variance', 'Budget Status'],
          ['Rent & Utilities', 15000, 14800, '=B2-C2', '=IF(C2<=B2,"Under Budget","Over Budget")'],
          ['Food & Groceries', 6000, 6850, '=B3-C3', '=IF(C3<=B3,"Under Budget","Over Budget")'],
          ['Education / Courses', 3000, 2500, '=B4-C4', '=IF(C4<=B4,"Under Budget","Over Budget")'],
          ['Travel & Fuel', 2500, 2300, '=B5-C5', '=IF(C5<=B5,"Under Budget","Over Budget")'],
          ['Savings / SIP', 10000, 10000, '=B6-C6', '=IF(C6>=B6,"Goal Met","Short")'],
          ['Totals', '=SUM(B2:B6)', '=SUM(C2:C6)', '=SUM(D2:D6)', '=IF(D7>=0,"Net Surplus","Deficit")']
        ]
      }],
      defaultChart: { type: 'column', range: 'A1:C6', title: 'Planned vs Actual Budget' }
    },
    {
      id: 'gst-invoice',
      name: 'GST Calculator Sheet',
      category: 'Business & Tax',
      desc: 'Invoice calculator computing Taxable Base, CGST, SGST, and Total Payable Amount.',
      icon: 'receipt',
      sheets: [{
        name: 'GST Invoice',
        colWidths: { 0: 155, 1: 65, 2: 95, 3: 105, 4: 80, 5: 90, 6: 90, 7: 115 },
        styles: makeHeaderStyles(8, '#4f46e5'),
        data: [
          ['Item / Service', 'Qty', 'Rate', 'Taxable Amt', 'GST %', 'CGST', 'SGST', 'Invoice Total'],
          ['MBA Study Kit', 4, 1200, '=B2*C2', 18, '=ROUND(D2*(E2/200),2)', '=ROUND(D2*(E2/200),2)', '=D2+F2+G2'],
          ['Consulting Fee', 1, 15000, '=B3*C3', 18, '=ROUND(D3*(E3/200),2)', '=ROUND(D3*(E3/200),2)', '=D3+F3+G3'],
          ['Printed Books', 5, 400, '=B4*C4', 5, '=ROUND(D4*(E4/200),2)', '=ROUND(D4*(E4/200),2)', '=D4+F4+G4'],
          ['Grand Total', '=SUM(B2:B4)', '', '=SUM(D2:D4)', '', '=SUM(F2:F4)', '=SUM(G2:G4)', '=SUM(H2:H4)']
        ]
      }]
    },
    {
      id: 'project-tracker',
      name: 'Project Tracker',
      category: 'Operations',
      desc: 'Track project milestones, owners, remaining days, completion %, and risk status.',
      icon: 'kanban',
      sheets: [{
        name: 'Project Tasks',
        colWidths: { 0: 180, 1: 115, 2: 105, 3: 105, 4: 90, 5: 110, 6: 120 },
        styles: makeHeaderStyles(7, '#0f2b46'),
        data: [
          ['Task Name', 'Owner', 'Start Date', 'Due Date', 'Est Days', 'Progress %', 'Task Health'],
          ['Market Research', 'Asha', '2026-12-01', '2026-12-10', '=DAYS(DATE(2026,12,10),DATE(2026,12,1))', 100, '=IF(F2=100,"Completed","Active")'],
          ['Financial Model', 'Rohan', '2026-12-08', '2026-12-20', '=DAYS(DATE(2026,12,20),DATE(2026,12,8))', 65, '=IF(F3=100,"Completed",IF(F3>=50,"On Track","At Risk"))'],
          ['Deck Presentation', 'Neha', '2026-12-15', '2026-12-28', '=DAYS(DATE(2026,12,28),DATE(2026,12,15))', 30, '=IF(F4=100,"Completed",IF(F4>=50,"On Track","At Risk"))'],
          ['Overall Summary', '', '', '', '=SUM(E2:E4)', '=ROUND(AVERAGE(F2:F4),1)', '=COUNTIF(G2:G4,"Completed")&" Done"']
        ]
      }]
    },
    {
      id: 'academic-result',
      name: 'Academic Result Sheet',
      category: 'Academic',
      desc: 'DU SOL MBA semester CGPA/SGPA & division calculator across credit-weighted papers.',
      icon: 'award',
      sheets: [{
        name: 'Semester Result',
        colWidths: { 0: 195, 1: 75, 2: 85, 3: 90, 4: 110, 5: 105 },
        styles: makeHeaderStyles(6, '#1e40af'),
        data: [
          ['Course Paper', 'Credits', 'Marks/100', 'Grade Pt', 'Weighted Pts', 'Paper Status'],
          ['Financial Management', 4, 82, '=IFS(C2>=85,10,C2>=75,9,C2>=65,8,C2>=55,7,C2>=40,6,TRUE(),0)', '=B2*D2', '=IF(C2>=40,"Pass","Backlog")'],
          ['Marketing Strategy', 4, 76, '=IFS(C3>=85,10,C3>=75,9,C3>=65,8,C3>=55,7,C3>=40,6,TRUE(),0)', '=B3*D3', '=IF(C3>=40,"Pass","Backlog")'],
          ['Business Analytics', 4, 88, '=IFS(C4>=85,10,C4>=75,9,C4>=65,8,C4>=55,7,C4>=40,6,TRUE(),0)', '=B4*D4', '=IF(C4>=40,"Pass","Backlog")'],
          ['Operations & Supply', 4, 71, '=IFS(C5>=85,10,C5>=75,9,C5>=65,8,C5>=55,7,C5>=40,6,TRUE(),0)', '=B5*D5', '=IF(C5>=40,"Pass","Backlog")'],
          ['Semester SGPA', '=SUM(B2:B5)', '=ROUND(AVERAGE(C2:C5),1)', '=IF(B6=0,0,ROUND(E6/B6,2))', '=SUM(E2:E5)', '=IF(COUNTIF(F2:F5,"Backlog")=0,"All Clear","Reappear")']
        ]
      }],
      defaultChart: { type: 'column', range: 'A1:C5', title: 'Subject Marks Profile' }
    }
  ];

  // Expand catalog to 100 distinct, formula-powered templates across 7 categories
  const EXTRA_SPECS = [
    // Academic & MBA (13)
    ['cgpa-multi-sem', 'Multi-Semester CGPA Tracker', 'Academic & MBA', 'Calculate cumulative SGPA & CGPA across 4 MBA semesters.', '#1e40af', 'calc_ratio', ['Sem I', 'Sem II', 'Sem III', 'Sem IV']],
    ['breakeven-mba', 'MBA Break-Even Volume Planner', 'Academic & MBA', 'Compute contribution margin & break-even units across product lines.', '#0f766e', 'margin', ['Product A', 'Product B', 'Product C', 'Enterprise']],
    ['survey-tally', 'Research Survey Data Tally', 'Academic & MBA', 'Aggregate Likert survey responses with weighted mean & % share.', '#4338ca', 'budget', ['Q1 Satisfaction', 'Q2 Speed', 'Q3 Support', 'Q4 Value']],
    ['exam-prep-planner', 'MBA Exam Revision Scoreboard', 'Academic & MBA', 'Track chapter completion %, mock scores, and readiness status.', '#1d4ed8', 'score', ['Financial Mgmt', 'Marketing', 'OB & HRM', 'Analytics']],
    ['scholarship-calc', 'Merit Scholarship Eligibility Sheet', 'Academic & MBA', 'Evaluate GPA & attendance cutoff criteria with IF logic.', '#0369a1', 'score', ['Candidate 1', 'Candidate 2', 'Candidate 3', 'Candidate 4']],
    ['case-valuation', 'DCF & Valuation Multiples Sheet', 'Academic & MBA', 'Compare peer EBITDA, Revenue multiples & implied enterprise values.', '#0f2b46', 'margin', ['Peer Co 1', 'Peer Co 2', 'Peer Co 3', 'Target Co']],
    ['stats-dispersion', 'Descriptive Statistics Calculator', 'Academic & MBA', 'Auto MEAN, MEDIAN, MIN, MAX & Spread range for sample datasets.', '#6d28d9', 'budget', ['Sample Set A', 'Sample Set B', 'Sample Set C', 'Sample Set D']],
    ['group-assignment', 'Team Assignment Marks Split', 'Academic & MBA', 'Weight individual vs group rubric scores cleanly for semester grading.', '#1e3a8a', 'score', ['Member 1', 'Member 2', 'Member 3', 'Member 4']],
    ['campus-placement', 'Placement Offer Comparator', 'Academic & MBA', 'Compare Fixed CTC, Variable Bonus, Relocation & In-Hand estimates.', '#047857', 'margin', ['Offer TechCorp', 'Offer FinBank', 'Offer ConsultCo', 'Offer Startup']],
    ['library-fine', 'Library Book Return & Fine Log', 'Academic & MBA', 'Compute overdue days and automated per-day late fee totals.', '#b45309', 'budget', ['Corporate Fin', 'Kotler Mktg', 'OpMgmt', 'BizAnalytics']],
    ['tuition-installment', 'Semester Fee Installment Tracker', 'Academic & MBA', 'Track total tuition, paid tranches & pending dues per student.', '#1d4ed8', 'budget', ['Tranche 1', 'Tranche 2', 'Exam Fee', 'Lab Fee']],
    ['workshop-feedback', 'Seminar Feedback Rating Sheet', 'Academic & MBA', 'Tally speaker scores across Content, Delivery & Q&A clarity.', '#0e7490', 'score', ['Session 1', 'Session 2', 'Session 3', 'Keynote']],
    ['hostel-mess', 'Hostel & Mess Monthly Bill Split', 'Academic & MBA', 'Split shared utilities, Wi-Fi & mess charges fairly across roommates.', '#059669', 'budget', ['Room Rent', 'Mess Bill', 'Electricity', 'Broadband']],

    // Business & Finance (18)
    ['cashflow-forecast', '12-Month Cash Flow Forecast', 'Business & Finance', 'Project monthly cash inflows, outflows & cumulative closing balance.', '#065f46', 'budget', ['Month 1', 'Month 2', 'Month 3', 'Month 4']],
    ['working-capital', 'Working Capital Schedule', 'Business & Finance', 'Calculate current assets, current liabilities & Net Working Capital.', '#0f2b46', 'budget', ['Inventory', 'Receivables', 'Cash Reserve', 'Short Debt']],
    ['vendor-ledger', 'Vendor Payable & Due Ledger', 'Business & Finance', 'Track vendor invoice value, advance paid & net payable balance.', '#9a3412', 'budget', ['Cloud Host', 'Office Supplies', 'Logistics', 'Agency']],
    ['startup-burn', 'Startup Runway & Burn Rate', 'Business & Finance', 'Monitor monthly cash burn, revenue offset & remaining runway.', '#b91c1c', 'budget', ['Engineering', 'Marketing', 'Cloud Ops', 'G&A']],
    ['saas-mrr', 'SaaS MRR & Churn Tracker', 'Business & Finance', 'Calculate New MRR, Churned MRR & Net Dollar Expansion.', '#1d4ed8', 'margin', ['Starter Plan', 'Growth Plan', 'Pro Plan', 'Enterprise']],
    ['petty-cash', 'Office Petty Cash Register', 'Business & Finance', 'Daily receipt vs voucher disbursement log with running balance.', '#047857', 'budget', ['Courier', 'Refreshments', 'Stationery', 'Local Travel']],
    ['bank-recon', 'Bank Reconciliation Summary', 'Business & Finance', 'Match book balance against bank statement & unpresented cheques.', '#1e3a8a', 'budget', ['Opening Bal', 'Deposits', 'Unpresented', 'Bank Charges']],
    ['retail-markup', 'Retail Margin & Markup Sheet', 'Business & Finance', 'Compare Cost, Selling Price, Markup % vs Gross Margin %.', '#7c2d12', 'margin', ['SKU Alpha', 'SKU Beta', 'SKU Gamma', 'SKU Delta']],
    ['purchase-order', 'Purchase Order Approval Sheet', 'Business & Finance', 'Line-item quantity, unit price, GST tax & grand PO total.', '#0f766e', 'budget', ['Laptops', 'Monitors', 'Desks', 'Chairs']],
    ['depreciation-sln', 'Fixed Asset Depreciation (SLN)', 'Business & Finance', 'Compute annual straight-line depreciation & net book value.', '#334155', 'margin', ['Servers', 'Furniture', 'Vehicles', 'Machinery']],
    ['lease-rent', 'Commercial Rent & Escalation Log', 'Business & Finance', 'Track monthly base rent, maintenance & annual 5% escalation.', '#0369a1', 'budget', ['HQ Floor 1', 'Warehouse A', 'Retail Pod', 'CoWork Hub']],
    ['freelance-billing', 'Freelance Retainer Billing Sheet', 'Business & Finance', 'Bill client hours, hourly rate, TDS deduction & net receivable.', '#4338ca', 'margin', ['UI Design', 'Frontend Dev', 'SEO Audit', 'Maintenance']],
    ['tds-tracker', 'TDS Deduction & Challan Log', 'Business & Finance', 'Calculate 10% / 2% TDS deductions and net vendor payout.', '#991b1b', 'margin', ['Consultant A', 'Contractor B', 'Auditor C', 'Designer D']],
    ['equity-cap-table', 'Startup Cap Table Summary', 'Business & Finance', 'Compute founder & investor % shareholding across issued shares.', '#0f2b46', 'budget', ['Founder 1', 'Founder 2', 'Seed Angel', 'ESOP Pool']],
    ['commission-tier', 'Sales Commission Tier Sheet', 'Business & Finance', 'Auto-compute tiered commission payout based on quota closed.', '#059669', 'margin', ['Rep North', 'Rep West', 'Rep South', 'Rep East']],
    ['fx-conversion', 'Multi-Currency Invoice Converter', 'Business & Finance', 'Convert USD/EUR/GBP invoices into INR with bank spread margin.', '#1d4ed8', 'margin', ['US Client', 'UK Client', 'EU Client', 'SG Client']],
    ['audit-checklist', 'Financial Audit Variance Sheet', 'Business & Finance', 'Flag material variances exceeding 5% threshold automatically.', '#7c3aed', 'budget', ['Travel Exp', 'Ad Spend', 'Payroll', 'Software']],
    ['capex-budget', 'Capital Expenditure (CapEx) Plan', 'Business & Finance', 'Compare approved budget vs committed CapEx spend.', '#b45309', 'budget', ['IT Infra', 'R&D Lab', 'Facility', 'Security']],

    // HR & Payroll (16)
    ['leave-balance', 'Employee Leave Balance Tracker', 'HR & Payroll', 'Track Annual, Sick & Casual leave accrued vs availed.', '#0e7490', 'budget', ['Emp 101', 'Emp 102', 'Emp 103', 'Emp 104']],
    ['overtime-pay', 'Overtime Hours & Payout Sheet', 'HR & Payroll', 'Calculate 1.5x overtime hours and extra monthly payout.', '#b45309', 'margin', ['Shift Tech A', 'Shift Tech B', 'Support Lead', 'Driver D']],
    ['recruitment-funnel', 'Hiring Pipeline Conversion Sheet', 'HR & Payroll', 'Measure applicants, shortlisted, interviewed & offer acceptance.', '#1d4ed8', 'score', ['SDE Role', 'Analyst Role', 'Sales Exec', 'HR Ops']],
    ['appraisal-matrix', 'Annual Performance Appraisal', 'HR & Payroll', 'Combine KPI achievement, Manager rating & Weighted score.', '#059669', 'score', ['Riya K', 'Arjun M', 'Sneha T', 'Karan P']],
    ['shift-roster', 'Weekly Shift Hours Roster', 'HR & Payroll', 'Total weekly shift hours per staff against 45h cap.', '#334155', 'budget', ['Staff A', 'Staff B', 'Staff C', 'Staff D']],
    ['training-hours', 'L&D Employee Training Log', 'HR & Payroll', 'Monitor completed training hours vs annual compliance target.', '#0f766e', 'score', ['Compliance', 'Excel Skill', 'Leadership', 'Security']],
    ['attrition-rate', 'Monthly Attrition Rate Tracker', 'HR & Payroll', 'Calculate headcount exits divided by average team strength.', '#991b1b', 'budget', ['Q1', 'Q2', 'Q3', 'Q4']],
    ['reimbursement-claim', 'Employee Expense Reimbursement', 'HR & Payroll', 'Sum travel, hotel & meal claims with policy cap check.', '#1e40af', 'budget', ['Flight', 'Hotel', 'Meals', 'Cab']],
    ['pf-esi-calc', 'PF & ESI Statutory Deduction Sheet', 'HR & Payroll', 'Compute 12% EPF employee/employer shares and net payout.', '#065f46', 'margin', ['Basic 25k', 'Basic 35k', 'Basic 48k', 'Basic 60k']],
    ['gratuity-est', 'Employee Gratuity Estimator', 'HR & Payroll', 'Estimate gratuity liability using tenure & last drawn basic pay.', '#4338ca', 'margin', ['5 Yrs Staff', '7 Yrs Lead', '10 Yrs Mgr', '12 Yrs Dir']],
    ['onboarding-check', 'New Hire Onboarding Scoreboard', 'HR & Payroll', 'Track IT setup, NDA, Bank KYC & Induction completion %.', '#0369a1', 'score', ['Joinee 1', 'Joinee 2', 'Joinee 3', 'Joinee 4']],
    ['contractor-time', 'Contractor Hourly Timesheet', 'HR & Payroll', 'Log billable consulting hours & compute weekly invoice due.', '#7c2d12', 'margin', ['Week 1', 'Week 2', 'Week 3', 'Week 4']],
    ['bonus-prorata', 'Diwali / Annual Pro-Rata Bonus', 'HR & Payroll', 'Calculate pro-rata bonus payout from months worked.', '#d97706', 'margin', ['12 Months', '9 Months', '6 Months', '3 Months']],
    ['headcount-plan', 'Department Headcount Budget', 'HR & Payroll', 'Compare approved hiring plan vs current active headcount.', '#0f2b46', 'budget', ['Engineering', 'Sales', 'Marketing', 'Support']],
    ['interview-score', 'Candidate Interview Scorecard', 'HR & Payroll', 'Average technical, communication & culture scores automatically.', '#1d4ed8', 'score', ['Candidate A', 'Candidate B', 'Candidate C', 'Candidate D']],
    ['probation-review', '90-Day Probation Confirmation', 'HR & Payroll', 'Evaluate punctuality, delivery & team collaboration ratings.', '#059669', 'score', ['Trainee 1', 'Trainee 2', 'Trainee 3', 'Trainee 4']],

    // Sales & Marketing (16)
    ['daily-sales', 'Daily POS Sales Register', 'Sales & Marketing', 'Record daily cash, UPI & card sales with daily total.', '#059669', 'budget', ['Monday', 'Tuesday', 'Wednesday', 'Thursday']],
    ['ad-roas', 'Meta & Google Ads ROAS Sheet', 'Sales & Marketing', 'Compute Cost Per Click, CPA & Return on Ad Spend.', '#1d4ed8', 'margin', ['Search Ads', 'Meta Reels', 'YouTube Ads', 'Display']],
    ['email-campaign', 'Email Marketing CTR Tracker', 'Sales & Marketing', 'Calculate Open Rate % and Click-Through Rate % cleanly.', '#7c3aed', 'score', ['Welcome Drip', 'Promo Blast', 'Cart Recovery', 'Newsletter']],
    ['regional-quota', 'Regional Sales Quota Tracker', 'Sales & Marketing', 'Monitor North, South, East & West quota attainment %.', '#0f766e', 'score', ['North Zone', 'South Zone', 'West Zone', 'East Zone']],
    ['discount-matrix', 'Bulk Order Discount Tier Matrix', 'Sales & Marketing', 'Compute unit rate after 5%, 10% & 15% volume discounts.', '#b45309', 'margin', ['Tier 10 Units', 'Tier 50 Units', 'Tier 100 Units', 'Tier 500 Units']],
    ['ltv-cac', 'Customer LTV to CAC Ratio Sheet', 'Sales & Marketing', 'Evaluate unit economics profitability across acquisition channels.', '#0f2b46', 'margin', ['Organic SEO', 'Paid Social', 'Referral', 'Partner']],
    ['affiliate-payout', 'Affiliate Partner Commission Log', 'Sales & Marketing', 'Track referred sales & automated 15% partner payout.', '#047857', 'margin', ['Partner Alpha', 'Partner Beta', 'Creator X', 'Blog Y']],
    ['product-mix', 'Top SKU Revenue Mix Analysis', 'Sales & Marketing', 'Rank best-selling SKUs and share of total store revenue.', '#c2410c', 'budget', ['Pro Bundle', 'Starter Kit', 'Addon Pack', 'Annual Pass']],
    ['store-footfall', 'Retail Store Footfall Conversion', 'Sales & Marketing', 'Divide billed orders by store visitors for conversion rate.', '#0369a1', 'score', ['Mall Store', 'High Street', 'Airport Kiosk', 'Express']],
    ['influencer-roi', 'Influencer Campaign ROI Sheet', 'Sales & Marketing', 'Compare creator fee against promo-code attributed orders.', '#db2777', 'margin', ['Creator A', 'Creator B', 'Creator C', 'Creator D']],
    ['subscription-renew', 'Annual Renewal & Retention Log', 'Sales & Marketing', 'Track due renewals, renewed accounts & renewal rate %.', '#059669', 'score', ['Cohort Jan', 'Cohort Feb', 'Cohort Mar', 'Cohort Apr']],
    ['wholesale-price', 'Wholesale Margin Price List', 'Sales & Marketing', 'MRP, Dealer Margin, GST & Net Wholesale Billing Rate.', '#1e40af', 'margin', ['Item 101', 'Item 102', 'Item 103', 'Item 104']],
    ['field-sales', 'Field Sales Visit & Order Log', 'Sales & Marketing', 'Track dealer visits, orders booked & average ticket size.', '#0f766e', 'budget', ['Exec 1', 'Exec 2', 'Exec 3', 'Exec 4']],
    ['pipeline-forecast', 'Weighted CRM Deal Forecast', 'Sales & Marketing', 'Multiply deal size by stage win-probability % cleanly.', '#4338ca', 'margin', ['Deal Acme', 'Deal Zenith', 'Deal Metro', 'Deal Nova']],
    ['seo-traffic', 'Monthly Organic SEO Growth Sheet', 'Sales & Marketing', 'Compare clicks, impressions & CTR MoM across landing pages.', '#0284c7', 'score', ['Home Page', 'Blog Hub', 'Tools Page', 'Pricing']],
    ['festive-promo', 'Festive Sale Lift Comparison', 'Sales & Marketing', 'Measure baseline sales vs festive promotion lift %.', '#ea580c', 'margin', ['Electronics', 'Apparel', 'Home', 'Accessories']],

    // Inventory, Ops & Personal (25)
    ['stock-aging', 'Warehouse Stock Aging Sheet', 'Inventory & Ops', 'Flag slow-moving inventory aged over 90 days cleanly.', '#0e7490', 'budget', ['Batch 01', 'Batch 02', 'Batch 03', 'Batch 04']],
    ['supplier-sla', 'Supplier On-Time Delivery SLA', 'Inventory & Ops', 'Compute % of purchase orders delivered before promised SLA.', '#059669', 'score', ['Vendor East', 'Vendor West', 'Vendor North', 'Vendor Import']],
    ['bom-cost', 'Bill of Materials (BOM) Costing', 'Inventory & Ops', 'Sum sub-component quantities and costs per finished assembly.', '#334155', 'margin', ['Chassis', 'PCB Board', 'Battery', 'Packaging']],
    ['scrap-rate', 'Production Rejection & Scrap Log', 'Inventory & Ops', 'Track total units produced vs defective units & defect %.', '#991b1b', 'score', ['Line A', 'Line B', 'Line C', 'Line D']],
    ['fleet-fuel', 'Fleet Mileage & Fuel Cost Sheet', 'Inventory & Ops', 'Calculate km per liter & fuel cost per km across trucks.', '#b45309', 'margin', ['Truck 01', 'Truck 02', 'Van 03', 'Van 04']],
    ['machine-maint', 'Equipment Maintenance Schedule', 'Inventory & Ops', 'Track service cost, downtime hours & next due check.', '#0f2b46', 'budget', ['CNC Press', 'Conveyor', 'HVAC Unit', 'Generator']],
    ['sla-tickets', 'Customer Support SLA Tracker', 'Inventory & Ops', 'Measure resolved tickets within 24h SLA response window.', '#1d4ed8', 'score', ['Billing', 'Tech Bug', 'Onboarding', 'Account']],
    ['warehouse-bin', 'Bin-Wise Inventory Valuation', 'Inventory & Ops', 'Multiply stock qty by FIFO unit cost per storage rack.', '#047857', 'margin', ['Rack A1', 'Rack A2', 'Rack B1', 'Rack B2']],
    ['delivery-cost', 'Last-Mile Courier Cost Compare', 'Inventory & Ops', 'Compare base rate + weight surcharge across 4 carriers.', '#4338ca', 'budget', ['BlueDart', 'Delhivery', 'DTDC', 'XpressBees']],
    ['energy-audit', 'Monthly Factory Power Usage Log', 'Inventory & Ops', 'Track kWh units consumed and monthly tariff bill.', '#0369a1', 'budget', ['Solar Offset', 'Grid Peak', 'Grid Off-Peak', 'Backup DG']],
    ['wedding-budget', 'Event / Wedding Budget Sheet', 'Personal & Tax', 'Compare planned budget vs actual spend across event categories.', '#db2777', 'budget', ['Venue', 'Catering', 'Decor', 'Photography']],
    ['trip-splitter', 'Group Travel Expense Splitter', 'Personal & Tax', 'Track shared trip expenses & equal per-person settlement.', '#0891b2', 'budget', ['Flights', 'Hotel Stay', 'Local Cab', 'Food']],
    ['emi-compare', 'Home / Car Loan EMI Comparator', 'Personal & Tax', 'Compare monthly EMI, interest rate & total tenure cost.', '#1e40af', 'margin', ['Bank SBI', 'Bank HDFC', 'Bank ICICI', 'NBFC Alt']],
    ['sip-wealth', 'Monthly SIP Mutual Fund Growth', 'Personal & Tax', 'Estimate annual invested capital vs 12% compounded value.', '#059669', 'margin', ['Nifty 50', 'Midcap', 'Flexicap', 'ELSS Tax']],
    ['emergency-fund', '6-Month Emergency Fund Planner', 'Personal & Tax', 'Calculate essential monthly expenses × 6 target corpus.', '#0f766e', 'budget', ['Rent/EMI', 'Groceries', 'Utilities', 'Insurance']],
    ['tax-80c', 'Section 80C Tax Saving Planner', 'Personal & Tax', 'Track EPF, PPF, ELSS & LIC against ₹1,50,000 limit.', '#7c3aed', 'budget', ['EPF', 'PPF', 'ELSS Fund', 'Term Life']],
    ['home-renovation', 'Home Renovation Cost Estimator', 'Personal & Tax', 'Budget painting, tiling, carpentry & electrical quotes.', '#b45309', 'budget', ['Painting', 'Flooring', 'Kitchen', 'Lighting']],
    ['grocery-planner', 'Monthly Grocery & Pantry Sheet', 'Personal & Tax', 'Compare quantity, rate & total spend on household staples.', '#059669', 'margin', ['Grains', 'Dairy', 'Vegetables', 'Household']],
    ['utility-bills', 'Annual Electricity & Utility Log', 'Personal & Tax', 'Monitor electricity, water, gas & internet spend monthly.', '#0284c7', 'budget', ['Electricity', 'Water', 'Gas Pipe', 'Fiber Net']],
    ['subscription-audit', 'SaaS & OTT Subscription Audit', 'Personal & Tax', 'Sum monthly recurring subscriptions to spot unused spend.', '#dc2626', 'budget', ['OTT Stream', 'Cloud Drive', 'Music', 'Apps']],
    ['diet-calories', 'Daily Nutrition & Calorie Tracker', 'Personal & Tax', 'Track breakfast, lunch, dinner & snack calorie intake.', '#16a34a', 'budget', ['Breakfast', 'Lunch', 'Evening', 'Dinner']],
    ['workout-log', 'Weekly Workout & Volume Log', 'Personal & Tax', 'Track sets × reps × weight to compute total training load.', '#ea580c', 'margin', ['Squats', 'Bench Press', 'Rows', 'Deadlift']],
    ['pomodoro-study', 'Daily Study Hours & Focus Log', 'Personal & Tax', 'Measure planned vs completed deep-work study blocks.', '#4f46e5', 'score', ['Quant', 'Verbal', 'Case Prep', 'Mock Test']],
    ['car-ownership', 'Annual Car Running Cost Sheet', 'Personal & Tax', 'Sum fuel, insurance, servicing & toll costs per year.', '#334155', 'budget', ['Fuel', 'Insurance', 'Service', 'Fastag Toll']],
    ['gold-tracker', 'Gold & Sovereign Bond Tracker', 'Personal & Tax', 'Calculate grams held × current market rate & unrealized gain.', '#d97706', 'margin', ['24K Coin', 'SGB Tranche 1', 'SGB Tranche 2', 'Digital Gold']]
  ];

  function buildGeneratedExcelTemplate(spec, idx) {
    const [id, name, category, desc, color, kind, rows] = spec;
    let data = [];
    if (kind === 'budget') {
      const base = 4000 + (idx % 7) * 1500;
      data = [
        ['Category / Item', 'Planned', 'Actual', 'Variance', 'Status'],
        [rows[0], base, base - 350, '=B2-C2', '=IF(D2>=0,"Under Budget","Over Budget")'],
        [rows[1], base + 2000, base + 2450, '=B3-C3', '=IF(D3>=0,"Under Budget","Over Budget")'],
        [rows[2], base + 1200, base + 900, '=B4-C4', '=IF(D4>=0,"Under Budget","Over Budget")'],
        [rows[3], base + 800, base + 800, '=B5-C5', '=IF(D5>=0,"Under Budget","Over Budget")'],
        ['Total', '=SUM(B2:B5)', '=SUM(C2:C5)', '=SUM(D2:D5)', '=IF(D6>=0,"Saved","Deficit")']
      ];
    } else if (kind === 'margin') {
      const q = 10 + (idx % 5) * 5;
      data = [
        ['Line Item', 'Units / Rate', 'Unit Cost', 'Total Value', 'Margin %'],
        [rows[0], q, 220, '=B2*C2', '=ROUND(((340-C2)/340)*100,1)'],
        [rows[1], q + 8, 410, '=B3*C3', '=ROUND(((580-C3)/580)*100,1)'],
        [rows[2], q + 4, 150, '=B4*C4', '=ROUND(((240-C4)/240)*100,1)'],
        [rows[3], q + 12, 310, '=B5*C5', '=ROUND(((460-C5)/460)*100,1)'],
        ['Summary', '=SUM(B2:B5)', '=ROUND(AVERAGE(C2:C5),1)', '=SUM(D2:D5)', '=ROUND(AVERAGE(E2:E5),1)']
      ];
    } else if (kind === 'score') {
      data = [
        ['Participant / Item', 'Target', 'Achieved', 'Score %', 'Grade / Status'],
        [rows[0], 100, 86, '=ROUND((C2/B2)*100,1)', '=IF(D2>=75,"Pass / Met","Needs Focus")'],
        [rows[1], 100, 92, '=ROUND((C3/B3)*100,1)', '=IF(D3>=75,"Pass / Met","Needs Focus")'],
        [rows[2], 100, 68, '=ROUND((C4/B4)*100,1)', '=IF(D4>=75,"Pass / Met","Needs Focus")'],
        [rows[3], 100, 81, '=ROUND((C5/B5)*100,1)', '=IF(D5>=75,"Pass / Met","Needs Focus")'],
        ['Overall Average', '=SUM(B2:B5)', '=SUM(C2:C5)', '=ROUND(AVERAGE(D2:D5),1)', '=COUNTIF(D2:D5,">=75")&" Met"']
      ];
    } else {
      data = [
        ['Period', 'Credits', 'Points', 'Weighted', 'Rating'],
        [rows[0], 20, 8.4, '=B2*C2', '=IF(C2>=8,"Distinction","Merit")'],
        [rows[1], 20, 8.7, '=B3*C3', '=IF(C3>=8,"Distinction","Merit")'],
        [rows[2], 22, 8.9, '=B4*C4', '=IF(C4>=8,"Distinction","Merit")'],
        [rows[3], 18, 9.1, '=B5*C5', '=IF(C5>=8,"Distinction","Merit")'],
        ['Cumulative CGPA', '=SUM(B2:B5)', '=ROUND(D6/B6,2)', '=SUM(D2:D5)', 'Confirmed']
      ];
    }
    return {
      id,
      name,
      category,
      desc,
      icon: 'file-spreadsheet',
      sheets: [{
        name: name.slice(0, 24),
        colWidths: { 0: 165, 1: 100, 2: 100, 3: 105, 4: 130 },
        styles: makeHeaderStyles(5, color),
        data
      }]
    };
  }

  EXTRA_SPECS.forEach((spec, idx) => {
    TEMPLATES.push(buildGeneratedExcelTemplate(spec, idx));
  });

  // Helper to construct complete 7-8 Sheet Modern 2026-27 Workbooks with Cross-Sheet Formulas
  function makeSheet(name, bg, data, widths) {
    const colCount = (data[0] || []).length;
    const styles = makeHeaderStyles(colCount, bg);
    const lastRow = data.length - 1;
    if (lastRow > 0) {
      for (let c = 0; c < colCount; c++) styles[`${lastRow}:${c}`] = { bold: true, bg: '#f1f5f9' };
    }
    const colWidths = {};
    for (let c = 0; c < colCount; c++) colWidths[c] = (widths && widths[c]) || (c === 0 ? 175 : 110);
    return { name: name.slice(0, 31), colWidths, styles, data };
  }

  function buildDomainMultiSheetSuite(cfg) {
    const [id, name, category, desc, color, sheetSpecs, chartTitle] = cfg;
    const sheets = [];
    // Sheet 1: Cross-sheet Executive Summary pulling live totals from all operational sheets!
    const summaryData = [['Module / Sheet', 'Primary Metric', 'Total Value', 'Benchmark / Status']];
    sheetSpecs.forEach((ss, idx) => {
      const sName = ss.sheetName;
      const sumCol = ss.sumColLetter || 'D';
      const lastRowNum = ss.data.length;
      const valFormula = ss.summaryFormula ? ss.summaryFormula : `=${sName}!${sumCol}${lastRowNum}`;
      summaryData.push([
        ss.label,
        ss.metricName,
        valFormula,
        `=IF(C${idx + 2}>=0,"Live Linked","Review")`
      ]);
      sheets.push(makeSheet(sName, ss.color || color, ss.data, ss.widths));
    });
    summaryData.push([
      'Portfolio Rollup',
      `${sheets.length + 1} Connected Sheets`,
      `=SUM(C2:C${sheetSpecs.length + 1})`,
      '100% Live Synced'
    ]);
    sheets.unshift(makeSheet('Exec_Summary', '#0f2b46', summaryData, [185, 165, 125, 130]));
    return {
      id,
      name,
      category,
      isMultiPagePack: true,
      desc,
      icon: 'layers',
      sheets,
      defaultChart: { type: 'column', range: `A1:C${sheetSpecs.length + 1}`, title: chartTitle }
    };
  }

  const MULTI_SHEET_SUITES_CFG = [
    [
      'suite-company-finance',
      'Company Finance & MIS Command Suite (8 Sheets)',
      'Business & Finance',
      'Complete 8-sheet financial workbook: Cross-sheet Exec Summary, Revenue, OpEx, Payroll, Cash Flow, P&L, GST & Forecast.',
      '#0f2b46',
      [
        {
          sheetName: 'Revenue_Log', label: 'Sales & Revenue', metricName: 'Gross Revenue', color: '#059669', sumColLetter: 'D',
          data: [
            ['Stream', 'Q3 Actual', 'Q4 Target', 'Q4 Actual', 'Growth %'],
            ['Enterprise Plans', 1850000, 2100000, 2340000, '=ROUND(((D2-B2)/B2)*100,1)'],
            ['Self-Serve SaaS', 920000, 1100000, 1280000, '=ROUND(((D3-B3)/B3)*100,1)'],
            ['Campus Licenses', 640000, 750000, 820000, '=ROUND(((D4-B4)/B4)*100,1)'],
            ['Total Revenue', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND(((D5-B5)/B5)*100,1)']
          ]
        },
        {
          sheetName: 'OpEx_Ledger', label: 'Operating Expenses', metricName: 'Total OpEx Spend', color: '#b45309', sumColLetter: 'D',
          data: [
            ['Department', 'Budget', 'Approved', 'Actual Spend', 'Variance'],
            ['Cloud & Infra', 240000, 240000, 210000, '=B2-D2'],
            ['Growth & Ads', 480000, 500000, 465000, '=B3-D3'],
            ['Office & Admin', 190000, 190000, 182000, '=B4-D4'],
            ['Total OpEx', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)']
          ]
        },
        {
          sheetName: 'Payroll_Sheet', label: 'Team Payroll', metricName: 'Monthly Net Pay', color: '#6d28d9', sumColLetter: 'D',
          data: [
            ['Team Unit', 'Headcount', 'Gross Cost', 'Net Disbursed', 'Avg CTC'],
            ['Engineering', 8, 720000, 648000, '=ROUND(C2/B2,0)'],
            ['Sales & Growth', 6, 450000, 405000, '=ROUND(C3/B3,0)'],
            ['Operations', 4, 240000, 216000, '=ROUND(C4/B4,0)'],
            ['Total Payroll', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND(C5/B5,0)']
          ]
        },
        {
          sheetName: 'Cash_Flow', label: 'Cash Flow', metricName: 'Closing Balance', color: '#0369a1', sumColLetter: 'D',
          data: [
            ['Month', 'Inflows', 'Outflows', 'Closing Cash', 'Status'],
            ['October', 1420000, 980000, '=B2-C2', '=IF(D2>0,"Positive","Deficit")'],
            ['November', 1580000, 1020000, '=D2+B3-C3', '=IF(D3>0,"Positive","Deficit")'],
            ['December', 1840000, 1110000, '=D3+B4-C4', '=IF(D4>0,"Positive","Deficit")'],
            ['Quarter Close', '=SUM(B2:B4)', '=SUM(C2:C4)', '=D4', 'Verified']
          ]
        },
        {
          sheetName: 'Profit_Loss', label: 'P&L Statement', metricName: 'Operating EBITDA', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Line Item', 'Q3 Amount', 'Q4 Target', 'Q4 Actual', 'Margin %'],
            ['Gross Revenue', 3410000, 3950000, '=Revenue_Log!D5', 100],
            ['Direct Cost (COGS)', 520000, 560000, 590000, '=ROUND((D3/D2)*100,1)'],
            ['Operating OpEx', 890000, 930000, '=OpEx_Ledger!D5', '=ROUND((D4/D2)*100,1)'],
            ['Net Operating EBITDA', '=B2-B3-B4', '=C2-C3-C4', '=D2-D3-D4', '=ROUND((D5/D2)*100,1)']
          ]
        },
        {
          sheetName: 'GST_Register', label: 'GST Tax Summary', metricName: 'Net GST Payable', color: '#be123c', sumColLetter: 'D',
          data: [
            ['Tax Head', 'Output GST', 'Input Credit', 'Net Payable', 'Filing'],
            ['CGST (9%)', 198000, 62000, '=B2-C2', 'GSTR-3B Ready'],
            ['SGST (9%)', 198000, 62000, '=B3-C3', 'GSTR-3B Ready'],
            ['IGST (18%)', 216000, 84000, '=B4-C4', 'Reconciled'],
            ['Total GST', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'On Time']
          ]
        },
        {
          sheetName: 'FY27_Forecast', label: 'FY27 Projection', metricName: 'Projected Annual', color: '#1d4ed8', sumColLetter: 'D',
          data: [
            ['Quarter', 'Base Revenue', 'Growth Factor', 'Projected Rev', 'Target EBITDA'],
            ['Q1 FY27', 4440000, 1.12, '=ROUND(B2*C2,0)', '=ROUND(D2*0.24,0)'],
            ['Q2 FY27', '=D2', 1.15, '=ROUND(B3*C3,0)', '=ROUND(D3*0.25,0)'],
            ['Q3 FY27', '=D3', 1.18, '=ROUND(B4*C4,0)', '=ROUND(D4*0.27,0)'],
            ['FY27 Projected', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),2)', '=SUM(D2:D4)', '=SUM(E2:E4)']
          ]
        }
      ],
      'Company Financial Command Overview'
    ],
    [
      'suite-startup-model',
      'Startup Investor Financial Model (7 Sheets)',
      'Business & Finance',
      '7-sheet venture model: KPI Summary, User Funnel, SaaS Revenue, Team Plan, Burn & Runway & Cap Table.',
      '#1d4ed8',
      [
        {
          sheetName: 'User_Funnel', label: 'Acquisition Funnel', metricName: 'Paying Customers', color: '#2563eb', sumColLetter: 'D',
          data: [
            ['Channel', 'Monthly Visits', 'Signup %', 'Paying Users', 'Blended CAC'],
            ['Organic SEO', 48000, 14, '=ROUND(B2*(C2/100)*0.12,0)', 95],
            ['Campus Viral', 26000, 22, '=ROUND(B3*(C3/100)*0.18,0)', 60],
            ['Paid Performance', 18000, 11, '=ROUND(B4*(C4/100)*0.15,0)', 280],
            ['Total Funnel', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),1)', '=SUM(D2:D4)', '=ROUND(AVERAGE(E2:E4),0)']
          ]
        },
        {
          sheetName: 'SaaS_Revenue', label: 'MRR & ARR Plan', metricName: 'Annual ARR Runrate', color: '#059669', sumColLetter: 'D',
          data: [
            ['Plan Tier', 'Active Seats', 'Monthly Fee', 'Annual ARR', 'Share %'],
            ['Pro Student', 1400, 149, '=B2*C2*12', '=ROUND((D2/D5)*100,1)'],
            ['Analyst Suite', 620, 399, '=B3*C3*12', '=ROUND((D3/D5)*100,1)'],
            ['Campus Pack', 18, 15000, '=B4*C4*12', '=ROUND((D4/D5)*100,1)'],
            ['Total ARR', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', 100]
          ]
        },
        {
          sheetName: 'Team_Hiring', label: 'Hiring Plan', metricName: 'Monthly Team Burn', color: '#6d28d9', sumColLetter: 'D',
          data: [
            ['Role', 'Count', 'Monthly Salary', 'Monthly Total', 'Annual Cost'],
            ['Product Eng', 4, 85000, '=B2*C2', '=D2*12'],
            ['Growth & SEO', 2, 55000, '=B3*C3', '=D3*12'],
            ['Design & QA', 2, 50000, '=B4*C4', '=D4*12'],
            ['Hiring Subtotal', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', '=SUM(E2:E4)']
          ]
        },
        {
          sheetName: 'OpEx_Burn', label: 'Runway & Burn', metricName: 'Runway Months', color: '#b91c1c', sumColLetter: 'D',
          data: [
            ['Metric', 'Seed Cash', 'Net Burn/Mo', 'Runway Months', 'Status'],
            ['Base Scenario', 18000000, 750000, '=ROUND(B2/C2,1)', '=IF(D2>=18,"Healthy","Extend")'],
            ['Growth Hire Case', 18000000, 920000, '=ROUND(B3/C3,1)', '=IF(D3>=18,"Healthy","Monitor")'],
            ['Lean Mode', 18000000, 540000, '=ROUND(B4/C4,1)', '=IF(D4>=18,"Healthy","Extend")'],
            ['Avg Runway', '=AVERAGE(B2:B4)', '=AVERAGE(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', 'Board Tracked']
          ]
        },
        {
          sheetName: 'Unit_Econ', label: 'Unit Economics', metricName: 'LTV / CAC Ratio', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Cohort', 'Avg LTV', 'Avg CAC', 'LTV/CAC Ratio', 'Payback Mo'],
            ['Student Cohort', 2100, 320, '=ROUND(B2/C2,2)', '=ROUND(C2/150,1)'],
            ['SMB Pro Cohort', 9800, 1450, '=ROUND(B3/C3,2)', '=ROUND(C3/400,1)'],
            ['Campus Partner', 180000, 22000, '=ROUND(B4/C4,2)', '=ROUND(C4/15000,1)'],
            ['Blended Avg', '=AVERAGE(B2:B4)', '=AVERAGE(C2:C4)', '=ROUND(AVERAGE(D2:D4),2)', '=ROUND(AVERAGE(E2:E4),1)']
          ]
        },
        {
          sheetName: 'Cap_Table', label: 'Equity Cap Table', metricName: 'Total Issued Shares', color: '#334155', sumColLetter: 'D',
          data: [
            ['Stakeholder', 'Class', 'Share %', 'Shares Held', 'Vesting'],
            ['Founders', 'Common', 72, '=ROUND(C2*10000,0)', '4 Yr Standard'],
            ['Seed Angels', 'Pref Seed', 18, '=ROUND(C3*10000,0)', 'Immediate'],
            ['ESOP Pool', 'Options', 10, '=ROUND(C4*10000,0)', 'Allocated'],
            ['Total Equity', 'All Classes', '=SUM(C2:C4)', '=SUM(D2:D4)', '100% Reconciled']
          ]
        }
      ],
      'Startup Investor Model Snapshot'
    ],
    [
      'suite-mba-semester',
      'MBA 4-Semester Academic & Career Suite (8 Sheets)',
      'Academic & MBA',
      'Full 8-sheet university tracker: Master CGPA Dashboard, Sem I–IV Marks, Attendance, Case Scores & Placement Offers.',
      '#1e40af',
      [
        {
          sheetName: 'Sem1_Grades', label: 'MBA Semester I', metricName: 'Sem I SGPA', color: '#1e40af', sumColLetter: 'D',
          data: [
            ['Paper Name', 'Credits', 'Marks', 'Grade Pt', 'Status'],
            ['Accounting & Fin', 4, 81, '=IFS(C2>=85,10,C2>=75,9,C2>=65,8,C2>=40,6,TRUE(),0)', '=IF(C2>=40,"Pass","Back")'],
            ['Org Behavior', 4, 86, '=IFS(C3>=85,10,C3>=75,9,C3>=65,8,C3>=40,6,TRUE(),0)', '=IF(C3>=40,"Pass","Back")'],
            ['Managerial Econ', 4, 78, '=IFS(C4>=85,10,C4>=75,9,C4>=65,8,C4>=40,6,TRUE(),0)', '=IF(C4>=40,"Pass","Back")'],
            ['Sem I SGPA', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),1)', '=ROUND(AVERAGE(D2:D4),2)', 'Cleared']
          ]
        },
        {
          sheetName: 'Sem2_Grades', label: 'MBA Semester II', metricName: 'Sem II SGPA', color: '#1d4ed8', sumColLetter: 'D',
          data: [
            ['Paper Name', 'Credits', 'Marks', 'Grade Pt', 'Status'],
            ['Corporate Finance', 4, 84, '=IFS(C2>=85,10,C2>=75,9,C2>=65,8,C2>=40,6,TRUE(),0)', '=IF(C2>=40,"Pass","Back")'],
            ['Marketing Mgmt', 4, 89, '=IFS(C3>=85,10,C3>=75,9,C3>=65,8,C3>=40,6,TRUE(),0)', '=IF(C3>=40,"Pass","Back")'],
            ['Business Research', 4, 80, '=IFS(C4>=85,10,C4>=75,9,C4>=65,8,C4>=40,6,TRUE(),0)', '=IF(C4>=40,"Pass","Back")'],
            ['Sem II SGPA', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),1)', '=ROUND(AVERAGE(D2:D4),2)', 'Cleared']
          ]
        },
        {
          sheetName: 'Sem3_Grades', label: 'MBA Semester III', metricName: 'Sem III SGPA', color: '#4338ca', sumColLetter: 'D',
          data: [
            ['Paper Name', 'Credits', 'Marks', 'Grade Pt', 'Status'],
            ['Strategic Mgmt', 4, 87, '=IFS(C2>=85,10,C2>=75,9,C2>=65,8,C2>=40,6,TRUE(),0)', '=IF(C2>=40,"Pass","Back")'],
            ['Global OB & HRM', 4, 83, '=IFS(C3>=85,10,C3>=75,9,C3>=65,8,C3>=40,6,TRUE(),0)', '=IF(C3>=40,"Pass","Back")'],
            ['Investment Mgmt', 4, 88, '=IFS(C4>=85,10,C4>=75,9,C4>=65,8,C4>=40,6,TRUE(),0)', '=IF(C4>=40,"Pass","Back")'],
            ['Sem III SGPA', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),1)', '=ROUND(AVERAGE(D2:D4),2)', 'Cleared']
          ]
        },
        {
          sheetName: 'Sem4_Grades', label: 'MBA Semester IV', metricName: 'Sem IV SGPA', color: '#6d28d9', sumColLetter: 'D',
          data: [
            ['Paper Name', 'Credits', 'Marks', 'Grade Pt', 'Status'],
            ['Business Analytics', 4, 91, '=IFS(C2>=85,10,C2>=75,9,C2>=65,8,C2>=40,6,TRUE(),0)', '=IF(C2>=40,"Pass","Back")'],
            ['Capstone Project', 6, 90, '=IFS(C3>=85,10,C3>=75,9,C3>=65,8,C3>=40,6,TRUE(),0)', '=IF(C3>=40,"Pass","Back")'],
            ['Corporate Ethics', 4, 85, '=IFS(C4>=85,10,C4>=75,9,C4>=65,8,C4>=40,6,TRUE(),0)', '=IF(C4>=40,"Pass","Back")'],
            ['Sem IV SGPA', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),1)', '=ROUND(AVERAGE(D2:D4),2)', 'Target']
          ]
        },
        {
          sheetName: 'Attendance_Log', label: 'Attendance %', metricName: 'Overall Attendance', color: '#0369a1', sumColLetter: 'D',
          data: [
            ['Subject', 'Attended', 'Total Held', 'Percent %', 'Eligibility'],
            ['Finance Core', 34, 40, '=ROUND((B2/C2)*100,1)', '=IF(D2>=75,"Eligible","Short")'],
            ['Marketing', 36, 40, '=ROUND((B3/C3)*100,1)', '=IF(D3>=75,"Eligible","Short")'],
            ['Analytics', 38, 40, '=ROUND((B4/C4)*100,1)', '=IF(D4>=75,"Eligible","Short")'],
            ['Avg Attendance', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', '=IF(D5>=75,"Eligible","Short")']
          ]
        },
        {
          sheetName: 'Case_Scores', label: 'Case Competitions', metricName: 'Avg Case Score', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Event / Club', 'Deck (/50)', 'Viva (/50)', 'Total (/100)', 'Standing'],
            ['FinTech Challenge', 44, 45, '=B2+C2', '=IF(D2>=85,"Finalist","Merit")'],
            ['StratCase National', 46, 42, '=B3+C3', '=IF(D3>=85,"Finalist","Merit")'],
            ['Ops Kaizen Bowl', 40, 41, '=B4+C4', '=IF(D4>=85,"Finalist","Merit")'],
            ['Average Score', '=AVERAGE(B2:B4)', '=AVERAGE(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', 'Top 10%']
          ]
        },
        {
          sheetName: 'Job_Offers', label: 'Placement Offers', metricName: 'Best Offer CTC', color: '#059669', sumColLetter: 'D',
          data: [
            ['Company', 'Fixed Base', 'Bonus', 'Total CTC', 'Preference'],
            ['Apex Consulting', 1100000, 150000, '=B2+C2', 'Shortlisted'],
            ['FinEdge Corp', 1050000, 120000, '=B3+C3', 'Offer Held'],
            ['RetailX Ops', 980000, 100000, '=B4+C4', 'Backup'],
            ['Max CTC Offer', '=MAX(B2:B4)', '=MAX(C2:C4)', '=MAX(D2:D4)', 'Ready']
          ]
        }
      ],
      'MBA Academic & Career Summary'
    ],
    [
      'suite-sales-crm',
      'Sales, CRM & Marketing ROAS Suite (7 Sheets)',
      'Sales & Marketing',
      '7-sheet revenue command workbook: Growth Overview, Daily Sales, CRM Pipeline, Ad ROAS, Quotas, Top SKUs & Commissions.',
      '#059669',
      [
        {
          sheetName: 'Daily_Sales', label: 'Daily POS Sales', metricName: 'Period Revenue', color: '#059669', sumColLetter: 'D',
          data: [
            ['Day', 'UPI Sales', 'Card & Net', 'Daily Total', 'Target Met'],
            ['Monday', 42000, 28000, '=B2+C2', '=IF(D2>=65000,"Yes","No")'],
            ['Tuesday', 48500, 31500, '=B3+C3', '=IF(D3>=65000,"Yes","No")'],
            ['Wednesday', 53000, 34000, '=B4+C4', '=IF(D4>=65000,"Yes","No")'],
            ['Sales Subtotal', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Strong']
          ]
        },
        {
          sheetName: 'CRM_Pipeline', label: 'Weighted Pipeline', metricName: 'Expected Deal Value', color: '#1d4ed8', sumColLetter: 'D',
          data: [
            ['Account', 'Deal Value', 'Win Prob %', 'Weighted Val', 'Stage'],
            ['Acme Corp', 650000, 75, '=ROUND(B2*(C2/100),0)', 'Negotiation'],
            ['Nova Systems', 480000, 50, '=ROUND(B3*(C3/100),0)', 'Proposal'],
            ['Metro Labs', 820000, 80, '=ROUND(B4*(C4/100),0)', 'Verbal Yes'],
            ['Pipeline Total', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),0)', '=SUM(D2:D4)', 'Closing Soon']
          ]
        },
        {
          sheetName: 'Ads_ROAS', label: 'Paid Ad Campaigns', metricName: 'Attributed Revenue', color: '#7c3aed', sumColLetter: 'D',
          data: [
            ['Campaign', 'Ad Spend', 'Orders', 'Revenue', 'ROAS'],
            ['Google Search', 45000, 142, 215000, '=ROUND(D2/B2,2)'],
            ['Meta Reels', 38000, 118, 172000, '=ROUND(D3/B3,2)'],
            ['YouTube Demo', 22000, 54, 88000, '=ROUND(D4/B4,2)'],
            ['Total Ads', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND(D5/B5,2)']
          ]
        },
        {
          sheetName: 'Regional_Quotas', label: 'Zone Quotas', metricName: 'Zone Bookings', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Zone', 'Quota Target', 'Booked Deals', 'Attained Value', 'Achv %'],
            ['North NCR', 1200000, 28, 1340000, '=ROUND((D2/B2)*100,1)'],
            ['West Cluster', 1000000, 22, 1080000, '=ROUND((D3/B3)*100,1)'],
            ['South Hub', 950000, 21, 910000, '=ROUND((D4/B4)*100,1)'],
            ['Zone Totals', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND((D5/B5)*100,1)']
          ]
        },
        {
          sheetName: 'Top_SKUs', label: 'Best-Seller SKUs', metricName: 'SKU Revenue', color: '#ea580c', sumColLetter: 'D',
          data: [
            ['Product', 'Units Sold', 'Unit Price', 'Gross Sales', 'Rank'],
            ['Pro Suite Pack', 420, 1499, '=B2*C2', '=RANK.EQ(D2,$D$2:$D$4,0)'],
            ['Starter Kit', 680, 699, '=B3*C3', '=RANK.EQ(D3,$D$2:$D$4,0)'],
            ['Team License', 95, 4999, '=B4*C4', '=RANK.EQ(D4,$D$2:$D$4,0)'],
            ['SKU Totals', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', 'Top 3']
          ]
        },
        {
          sheetName: 'Commissions', label: 'Rep Commissions', metricName: 'Total Payout', color: '#0f2b46', sumColLetter: 'D',
          data: [
            ['Sales Rep', 'Closed Rev', 'Rate %', 'Commission', 'Status'],
            ['Arjun Nair', 1340000, 6, '=ROUND(B2*(C2/100),0)', 'Approved'],
            ['Sneha Joshi', 1080000, 5, '=ROUND(B3*(C3/100),0)', 'Approved'],
            ['Karan Gill', 910000, 4, '=ROUND(B4*(C4/100),0)', 'Pending'],
            ['Commission Sum', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', 'Payroll Sync']
          ]
        }
      ],
      'Sales & Marketing Command View'
    ],
    [
      'suite-hr-payroll',
      'Complete HR, Payroll & Attendance Suite (7 Sheets)',
      'HR & Payroll',
      '7-sheet People Ops workbook: HR Summary, Master Payroll, Attendance, Leaves, Hiring Pipeline, Appraisals & Statutory PF.',
      '#6d28d9',
      [
        {
          sheetName: 'Master_Payroll', label: 'Monthly Payroll', metricName: 'Net Salary Payout', color: '#6d28d9', sumColLetter: 'D',
          data: [
            ['Employee', 'Gross Pay', 'PF + TDS', 'Net In-Hand', 'Bank Status'],
            ['Ritu Kapoor', 72000, 10800, '=B2-C2', 'Cleared'],
            ['Karan Malhotra', 58000, 7900, '=B3-C3', 'Cleared'],
            ['Sandeep Rao', 44000, 5280, '=B4-C4', 'Cleared'],
            ['Total Payroll', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Processed']
          ]
        },
        {
          sheetName: 'Attendance', label: 'Attendance Log', metricName: 'Avg Attendance %', color: '#1d4ed8', sumColLetter: 'D',
          data: [
            ['Team Member', 'Days Present', 'Working Days', 'Attendance %', 'Status'],
            ['Ritu Kapoor', 21, 22, '=ROUND((B2/C2)*100,1)', '=IF(D2>=85,"Full","Check")'],
            ['Karan Malhotra', 20, 22, '=ROUND((B3/C3)*100,1)', '=IF(D3>=85,"Full","Check")'],
            ['Sandeep Rao', 19, 22, '=ROUND((B4/C4)*100,1)', '=IF(D4>=85,"Full","Check")'],
            ['Team Average', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', 'Healthy']
          ]
        },
        {
          sheetName: 'Leave_Tracker', label: 'Leave Balances', metricName: 'Remaining Days', color: '#0e7490', sumColLetter: 'D',
          data: [
            ['Employee', 'Annual Quota', 'Availed', 'Balance Left', 'Carry Cap'],
            ['Ritu Kapoor', 24, 6, '=B2-C2', '=MIN(D2,15)'],
            ['Karan Malhotra', 24, 9, '=B3-C3', '=MIN(D3,15)'],
            ['Sandeep Rao', 24, 4, '=B4-C4', '=MIN(D4,15)'],
            ['Total Balances', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Synced']
          ]
        },
        {
          sheetName: 'Hiring_Funnel', label: 'Recruitment Funnel', metricName: 'Active Offers', color: '#059669', sumColLetter: 'D',
          data: [
            ['Open Role', 'Applicants', 'Interviewed', 'Offers Out', 'Accept %'],
            ['Backend Dev', 140, 24, 4, '=ROUND((D2/C2)*100,1)'],
            ['Data Analyst', 110, 18, 3, '=ROUND((D3/C3)*100,1)'],
            ['Growth Lead', 65, 12, 2, '=ROUND((D4/C4)*100,1)'],
            ['Hiring Totals', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND(AVERAGE(E2:E4),1)']
          ]
        },
        {
          sheetName: 'Appraisals', label: 'KPI Appraisals', metricName: 'Avg Appraisal Rating', color: '#b45309', sumColLetter: 'D',
          data: [
            ['Staff', 'Delivery (/5)', 'Ownership (/5)', 'Final Rating', 'Increment %'],
            ['Ritu Kapoor', 4.6, 4.8, '=ROUND(AVERAGE(B2:C2),2)', '=IF(D2>=4.5,14,9)'],
            ['Karan Malhotra', 4.3, 4.4, '=ROUND(AVERAGE(B3:C3),2)', '=IF(D3>=4.5,14,9)'],
            ['Sandeep Rao', 4.1, 4.2, '=ROUND(AVERAGE(B4:C4),2)', '=IF(D4>=4.5,14,9)'],
            ['Team Rating', '=ROUND(AVERAGE(B2:B4),2)', '=ROUND(AVERAGE(C2:C4),2)', '=ROUND(AVERAGE(D2:D4),2)', 'Cycle Ready']
          ]
        },
        {
          sheetName: 'PF_TDS_Calc', label: 'Statutory PF & TDS', metricName: 'Total Challan Due', color: '#0f2b46', sumColLetter: 'D',
          data: [
            ['Component', 'Emp Share', 'Employer Share', 'Total Remit', 'Due Date'],
            ['EPF (12%+12%)', 14800, 14800, '=B2+C2', '15th Monthly'],
            ['TDS u/s 192', 9180, 0, '=B3+C3', '7th Monthly'],
            ['Prof Tax', 600, 0, '=B4+C4', 'Monthly'],
            ['Statutory Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Compliant']
          ]
        }
      ],
      'HR & Payroll Control Center'
    ],
    [
      'suite-ecommerce-ops',
      'E-Commerce & Inventory Ops Pack (7 Sheets)',
      'Inventory & Ops',
      '7-sheet D2C & Warehouse workbook: Ops Overview, Stock Ledger, Reorder Alerts, SKU Margins, Dispatch SLA, RTO & Couriers.',
      '#0e7490',
      [
        {
          sheetName: 'Stock_Ledger', label: 'Inventory Valuation', metricName: 'Closing Stock Value', color: '#0e7490', sumColLetter: 'D',
          data: [
            ['SKU Name', 'Units On Hand', 'Unit Cost', 'Stock Value', 'Warehouse'],
            ['Smart Bottle Pro', 420, 310, '=B2*C2', 'Delhi Hub'],
            ['Travel Organizer', 290, 240, '=B3*C3', 'Mumbai Hub'],
            ['Desk Stand Alu', 180, 480, '=B4*C4', 'BLR Hub'],
            ['Total Inventory', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', '3 Hubs Active']
          ]
        },
        {
          sheetName: 'Reorder_Alerts', label: 'Reorder Planning', metricName: 'Units to Order', color: '#b91c1c', sumColLetter: 'D',
          data: [
            ['SKU Code', 'Current Qty', 'Reorder Level', 'Order Qty', 'Alert'],
            ['SKU-101', 420, 250, '=MAX(0,C2-B2+100)', '=IF(B2<=C2,"REORDER NOW","OK")'],
            ['SKU-102', 90, 150, '=MAX(0,C3-B3+100)', '=IF(B3<=C3,"REORDER NOW","OK")'],
            ['SKU-103', 65, 120, '=MAX(0,C4-B4+100)', '=IF(B4<=C4,"REORDER NOW","OK")'],
            ['Total Reorder', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=COUNTIF(E2:E4,"REORDER NOW")&" Alerts"']
          ]
        },
        {
          sheetName: 'SKU_Margins', label: 'Contribution Margins', metricName: 'Avg Margin %', color: '#059669', sumColLetter: 'D',
          data: [
            ['Product', 'Selling Price', 'Landed + Ship', 'Gross Margin %', 'Tier'],
            ['Smart Bottle Pro', 899, 410, '=ROUND(((B2-C2)/B2)*100,1)', 'Star SKU'],
            ['Travel Organizer', 649, 315, '=ROUND(((B3-C3)/B3)*100,1)', 'Volume'],
            ['Desk Stand Alu', 1299, 590, '=ROUND(((B4-C4)/B4)*100,1)', 'High Margin'],
            ['Catalog Average', '=AVERAGE(B2:B4)', '=AVERAGE(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', 'Healthy']
          ]
        },
        {
          sheetName: 'Dispatch_SLA', label: 'Fulfillment SLA', metricName: 'Same-Day %', color: '#1d4ed8', sumColLetter: 'D',
          data: [
            ['Hub', 'Orders Packed', 'Within 12h', 'SLA %', 'Grade'],
            ['North Hub', 1240, 1190, '=ROUND((C2/B2)*100,1)', '=IF(D2>=95,"Gold","Review")'],
            ['West Hub', 980, 945, '=ROUND((C3/B3)*100,1)', '=IF(D3>=95,"Gold","Review")'],
            ['South Hub', 1120, 1085, '=ROUND((C4/B4)*100,1)', '=IF(D4>=95,"Gold","Review")'],
            ['Network SLA', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND((C5/B5)*100,1)', 'Tracked']
          ]
        },
        {
          sheetName: 'RTO_Returns', label: 'Returns & RTO Loss', metricName: 'RTO Rate %', color: '#ea580c', sumColLetter: 'D',
          data: [
            ['Payment Mode', 'Shipped', 'RTO / Returned', 'RTO %', 'Action'],
            ['UPI Prepaid', 2200, 68, '=ROUND((C2/B2)*100,1)', 'Low Risk'],
            ['Cards & Wallet', 640, 24, '=ROUND((C3/B3)*100,1)', 'Low Risk'],
            ['Cash On Delivery', 500, 88, '=ROUND((C4/B4)*100,1)', 'Enable OTP'],
            ['Blended RTO', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND((C5/B5)*100,1)', 'Monitored']
          ]
        },
        {
          sheetName: 'Courier_Compare', label: 'Carrier Spend', metricName: 'Courier Total Bill', color: '#334155', sumColLetter: 'D',
          data: [
            ['Partner', 'Parcels', 'Avg Rate', 'Total Spend', 'On-Time %'],
            ['Delhivery Air', 1420, 68, '=B2*C2', '96.2%'],
            ['BlueDart Exp', 1100, 82, '=B3*C3', '98.1%'],
            ['XpressBees', 820, 56, '=B4*C4', '93.5%'],
            ['Carrier Spend', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),0)', '=SUM(D2:D4)', 'Reconciled']
          ]
        }
      ],
      'E-Commerce Ops Control Summary'
    ],
    [
      'suite-personal-wealth',
      'Personal Wealth, Tax & SIP Planner (7 Sheets)',
      'Personal & Tax',
      '7-sheet personal finance suite: Net Worth Summary, Monthly Budget, Expenses, 12% SIP Growth, Loan EMI, Sec 80C & Emergency Fund.',
      '#0f766e',
      [
        {
          sheetName: 'Monthly_Budget', label: 'Monthly Budget', metricName: 'Monthly Savings', color: '#059669', sumColLetter: 'D',
          data: [
            ['Head', 'Budgeted', 'Actual Spent', 'Net Saved', 'Status'],
            ['Housing & Bills', 22000, 21200, '=B2-C2', '=IF(D2>=0,"Under","Over")'],
            ['Food & Dining', 11000, 10400, '=B3-C3', '=IF(D3>=0,"Under","Over")'],
            ['Travel & Lifestyle', 8000, 7200, '=B4-C4', '=IF(D4>=0,"Under","Over")'],
            ['Total Budget', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Balanced']
          ]
        },
        {
          sheetName: 'Daily_Expenses', label: 'Daily Ledger', metricName: 'Tracked Spend', color: '#0369a1', sumColLetter: 'D',
          data: [
            ['Date', 'Category', 'Note', 'Amount (INR)', 'Mode'],
            ['2026-12-01', 'Rent', 'Monthly Apartment', 16500, 'UPI'],
            ['2026-12-04', 'Groceries', 'Weekly Fresh Basket', 2850, 'UPI'],
            ['2026-12-07', 'Metro & Cab', 'Commute Pass', 1450, 'Card'],
            ['Ledger Sum', '-', '3 Entries', '=SUM(D2:D4)', 'Active']
          ]
        },
        {
          sheetName: 'SIP_Growth', label: 'Mutual Fund SIPs', metricName: 'Projected 10-Yr Corpus', color: '#4338ca', sumColLetter: 'D',
          data: [
            ['Fund Category', 'Monthly SIP', 'Years', 'Estimated Value (12%)', 'Allocation'],
            ['Nifty 50 Index', 12000, 10, '=ROUND(B2*12*C2*1.92,0)', '50%'],
            ['Flexicap Equity', 8000, 10, '=ROUND(B3*12*C3*2.05,0)', '33%'],
            ['Midcap Growth', 4000, 10, '=ROUND(B4*12*C4*2.18,0)', '17%'],
            ['Wealth Goal', '=SUM(B2:B4)', 10, '=SUM(D2:D4)', '100%']
          ]
        },
        {
          sheetName: 'Loan_EMI', label: 'Loan & EMI Plan', metricName: 'Monthly EMI Total', color: '#b45309', sumColLetter: 'D',
          data: [
            ['Facility', 'Principal', 'Annual Rate %', 'Monthly EMI', 'Tenure Mos'],
            ['Car Loan', 600000, 9.0, '=ROUND(PMT((C2/100)/12,60,-B2),0)', 60],
            ['Education Loan', 450000, 8.5, '=ROUND(PMT((C3/100)/12,48,-B3),0)', 48],
            ['Consumer EMI', 60000, 12.0, '=ROUND(PMT((C4/100)/12,12,-B4),0)', 12],
            ['Total EMIs', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', 'Manageable']
          ]
        },
        {
          sheetName: 'Tax_Sec_80C', label: 'Tax Sec 80C', metricName: 'Claimed Deduction', color: '#7c3aed', sumColLetter: 'D',
          data: [
            ['Instrument', 'Annual Limit', 'Invested YTD', 'Eligible Claim', 'Remaining'],
            ['EPF Payroll', 150000, 54000, '=B2-0-96000', '=C2'],
            ['PPF Account', 150000, 46000, 46000, 'Voluntary'],
            ['ELSS Tax Fund', 150000, 50000, 50000, '3-Yr Lock'],
            ['80C Total', 150000, '=SUM(C2:C4)', '=MIN(150000,SUM(C2:C4))', '=MAX(0,150000-C5)']
          ]
        },
        {
          sheetName: 'Emergency_Fund', label: 'Emergency Corpus', metricName: 'Safety Buffer Saved', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Bucket', 'Target 6-Mo', 'Current Saved', 'Progress Val', 'Ready %'],
            ['Liquid Bank FD', 180000, 145000, '=C2', '=ROUND((C2/B2)*100,1)'],
            ['Sweep Savings', 90000, 82000, '=C3', '=ROUND((C3/B3)*100,1)'],
            ['Liquid Fund', 60000, 54000, '=C4', '=ROUND((C4/B4)*100,1)'],
            ['Total Safety Net', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND((C5/B5)*100,1)']
          ]
        }
      ],
      'Personal Wealth & Tax Snapshot'
    ],
    [
      'suite-agency-tracker',
      'Agency & Project Delivery Suite (7 Sheets)',
      'Inventory & Ops',
      '7-sheet client delivery pack: Portfolio Overview, Active Retainers, Timesheets, Milestones, Billing, Team Capacity & Margins.',
      '#4338ca',
      [
        {
          sheetName: 'Retainers', label: 'Client Retainers', metricName: 'Monthly Retainer Fee', color: '#4338ca', sumColLetter: 'D',
          data: [
            ['Client Name', 'Service Track', 'Contract Mos', 'Monthly Fee', 'Renewal'],
            ['Apex FinTech', 'Growth & SEO', 6, 145000, 'March 2027'],
            ['Urban D2C', 'Creative + Ads', 12, 185000, 'Sept 2027'],
            ['EduCampus', 'Portal Dev', 3, 95000, 'Jan 2027'],
            ['Total Retainers', '3 Clients', '-', '=SUM(D2:D4)', 'Active']
          ]
        },
        {
          sheetName: 'Sprint_Hours', label: 'Billable Hours', metricName: 'Total Billable Hrs', color: '#1d4ed8', sumColLetter: 'D',
          data: [
            ['Owner', 'Planned Hrs', 'Logged Hrs', 'Billable Hrs', 'Util %'],
            ['Design Lead', 160, 148, 136, '=ROUND((D2/B2)*100,1)'],
            ['Full-Stack Dev', 160, 156, 144, '=ROUND((D3/B3)*100,1)'],
            ['Ad Strategist', 160, 142, 132, '=ROUND((D4/B4)*100,1)'],
            ['Sprint Sum', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=ROUND(AVERAGE(E2:E4),1)']
          ]
        },
        {
          sheetName: 'Milestones', label: 'Delivery Gates', metricName: 'Avg Completion %', color: '#059669', sumColLetter: 'D',
          data: [
            ['Deliverable', 'Owner', 'Due Date', 'Completion %', 'Health'],
            ['UX Wireframes', 'Design', 'Dec 10', 100, '=IF(D2=100,"Done","WIP")'],
            ['Analytics Setup', 'Growth', 'Dec 18', 85, '=IF(D3>=75,"On Track","Lag")'],
            ['Final Launch', 'Tech', 'Dec 26', 55, '=IF(D4>=50,"On Track","Lag")'],
            ['Avg Progress', '-', '-', '=ROUND(AVERAGE(D2:D4),1)', 'Green']
          ]
        },
        {
          sheetName: 'Client_Billing', label: 'Invoices Raised', metricName: 'Billed Amount', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Invoice #', 'Client', 'Status', 'Total Incl GST', 'Due Date'],
            ['INV-2041', 'Apex FinTech', 'Paid', 171100, 'Dec 07'],
            ['INV-2042', 'Urban D2C', 'Paid', 218300, 'Dec 08'],
            ['INV-2043', 'EduCampus', 'Pending', 112100, 'Dec 20'],
            ['Billing Total', '-', '2/3 Paid', '=SUM(D2:D4)', 'Tracked']
          ]
        },
        {
          sheetName: 'Team_Load', label: 'Capacity Load', metricName: 'Available Hours', color: '#b45309', sumColLetter: 'D',
          data: [
            ['Pod Role', 'Weekly Cap', 'Assigned', 'Free Buffer', 'Load'],
            ['Design Pod', 80, 68, '=B2-C2', '=IF(C2<=B2,"Balanced","Heavy")'],
            ['Dev Pod', 80, 74, '=B3-C3', '=IF(C3<=B3,"Balanced","Heavy")'],
            ['Growth Pod', 80, 62, '=B4-C4', '=IF(C4<=B4,"Balanced","Heavy")'],
            ['Total Capacity', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Optimal']
          ]
        },
        {
          sheetName: 'Margin_Audit', label: 'Client Margins', metricName: 'Avg Project Margin %', color: '#0f2b46', sumColLetter: 'D',
          data: [
            ['Account', 'Fee Revenue', 'Delivery Cost', 'Margin %', 'Rating'],
            ['Apex FinTech', 145000, 68000, '=ROUND(((B2-C2)/B2)*100,1)', 'A+'],
            ['Urban D2C', 185000, 92000, '=ROUND(((B3-C3)/B3)*100,1)', 'A'],
            ['EduCampus', 95000, 52000, '=ROUND(((B4-C4)/B4)*100,1)', 'B+'],
            ['Portfolio Avg', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', 'Healthy']
          ]
        }
      ],
      'Agency Client Delivery Overview'
    ],
    [
      'suite-retail-pos',
      'Retail Store POS & Margin Suite (7 Sheets)',
      'Sales & Marketing',
      '7-sheet retail workbook: Store Dashboard, POS Register, Wholesale Price List, Festive Lift, Purchases, Petty Cash & Roster.',
      '#c2410c',
      [
        {
          sheetName: 'POS_Register', label: 'Counter Sales', metricName: 'Store Turnover', color: '#c2410c', sumColLetter: 'D',
          data: [
            ['Counter', 'Cash Sales', 'UPI QR Sales', 'Total Collected', 'Variance'],
            ['Counter 1', 18400, 54200, '=B2+C2', 0],
            ['Counter 2', 14200, 48900, '=B3+C3', 0],
            ['Express Kiosk', 6800, 31500, '=B4+C4', 0],
            ['Day Close POS', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Matched']
          ]
        },
        {
          sheetName: 'Wholesale_Rates', label: 'Wholesale Pricing', metricName: 'Avg Margin %', color: '#1e40af', sumColLetter: 'D',
          data: [
            ['Product Line', 'MRP', 'Wholesale', 'Dealer Margin %', 'GST %'],
            ['Premium Pack', 999, 680, '=ROUND(((B2-C2)/B2)*100,1)', 18],
            ['Family Box', 599, 410, '=ROUND(((B3-C3)/B3)*100,1)', 12],
            ['Mini Refill', 299, 210, '=ROUND(((B4-C4)/B4)*100,1)', 12],
            ['Catalog Avg', '=ROUND(AVERAGE(B2:B4),0)', '=ROUND(AVERAGE(C2:C4),0)', '=ROUND(AVERAGE(D2:D4),1)', '-']
          ]
        },
        {
          sheetName: 'Festive_Lift', label: 'Promo Lift %', metricName: 'Promo Sales Lift', color: '#ea580c', sumColLetter: 'D',
          data: [
            ['Category', 'Regular Week', 'Festive Week', 'Lift %', 'Driver'],
            ['Apparel', 240000, 410000, '=ROUND(((C2-B2)/B2)*100,1)', 'Combo Deals'],
            ['Footwear', 145000, 228000, '=ROUND(((C3-B3)/B3)*100,1)', 'BOGO Offer'],
            ['Accessories', 85000, 148000, '=ROUND(((C4-B4)/B4)*100,1)', 'Gift Packs'],
            ['Overall Lift', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND(((C5-B5)/B5)*100,1)', 'Success']
          ]
        },
        {
          sheetName: 'Vendor_Orders', label: 'Purchase Orders', metricName: 'PO Total Value', color: '#0f766e', sumColLetter: 'D',
          data: [
            ['Supplier', 'Cartons', 'Rate/Carton', 'PO Value', 'ETA'],
            ['Shree Textiles', 45, 4200, '=B2*C2', 'Dec 18'],
            ['Metro Footwear', 30, 5600, '=B3*C3', 'Dec 20'],
            ['Prime Packaging', 60, 1200, '=B4*C4', 'Dec 19'],
            ['Orders Total', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', 'Confirmed']
          ]
        },
        {
          sheetName: 'Petty_Cash', label: 'Store Petty Cash', metricName: 'Closing Balance', color: '#059669', sumColLetter: 'D',
          data: [
            ['Voucher', 'Opening Cash', 'Spent', 'Closing Bal', 'Checked'],
            ['Courier Dispatch', 15000, 1850, '=B2-C2', 'Signed'],
            ['Staff Tea/Snacks', '=D2', 1120, '=B3-C3', 'Signed'],
            ['Cleaning Supplies', '=D3', 980, '=B4-C4', 'Signed'],
            ['Cash in Till', 15000, '=SUM(C2:C4)', '=D4', 'Audited']
          ]
        },
        {
          sheetName: 'Shift_Roster', label: 'Staff Shift Hours', metricName: 'Total Shift Hours', color: '#334155', sumColLetter: 'D',
          data: [
            ['Associate', 'Mon-Wed', 'Thu-Sun', 'Weekly Hours', 'Compliance'],
            ['Deepak S.', 22, 24, '=B2+C2', '=IF(D2<=48,"OK","Overtime")'],
            ['Meera K.', 21, 23, '=B3+C3', '=IF(D3<=48,"OK","Overtime")'],
            ['Tarun V.', 20, 24, '=B4+C4', '=IF(D4<=48,"OK","Overtime")'],
            ['Roster Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Balanced']
          ]
        }
      ],
      'Retail Store Daily & Margin Control'
    ],
    [
      'suite-clinic-ops',
      'Clinic & Healthcare Operations Suite (7 Sheets)',
      'Inventory & Ops',
      '7-sheet Healthcare & Hospital Ops workbook: Clinic KPI Summary, OPD Volume, Doctor Util, Lab TAT, Pharmacy Stock, Billing & CSAT.',
      '#0d9488',
      [
        {
          sheetName: 'OPD_Volume', label: 'OPD Visits', metricName: 'Weekly Patients', color: '#0d9488', sumColLetter: 'D',
          data: [
            ['Department', 'Walk-In', 'Pre-Booked', 'Total Visits', 'Wait Time'],
            ['General Med', 145, 190, '=B2+C2', '12 mins'],
            ['Pediatrics', 82, 118, '=B3+C3', '14 mins'],
            ['Orthopedics', 64, 96, '=B4+C4', '16 mins'],
            ['OPD Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '< 15m Avg']
          ]
        },
        {
          sheetName: 'Doctor_Util', label: 'Doctor Utilization', metricName: 'Avg Util %', color: '#0369a1', sumColLetter: 'D',
          data: [
            ['Consultant', 'Slots Open', 'Booked', 'Util Rate %', 'Status'],
            ['Dr. A. Mehta', 120, 108, '=ROUND((C2/B2)*100,1)', 'Optimal'],
            ['Dr. S. Iyer', 100, 92, '=ROUND((C3/B3)*100,1)', 'High Load'],
            ['Dr. R. Verma', 100, 84, '=ROUND((C4/B4)*100,1)', 'Optimal'],
            ['Clinic Avg', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND(AVERAGE(D2:D4),1)', 'Balanced']
          ]
        },
        {
          sheetName: 'Lab_TAT', label: 'Lab Turnaround', metricName: 'Avg Report Mins', color: '#4338ca', sumColLetter: 'D',
          data: [
            ['Test Type', 'Samples', 'SLA Limit', 'Avg TAT (Min)', 'SLA Met'],
            ['CBC Panel', 210, 35, 22, '=IF(D2<=C2,"Met","Delay")'],
            ['Lipid Profile', 145, 45, 34, '=IF(D3<=C3,"Met","Delay")'],
            ['HbA1c Test', 110, 40, 28, '=IF(D4<=C4,"Met","Delay")'],
            ['Lab Average', '=SUM(B2:B4)', '=ROUND(AVERAGE(C2:C4),0)', '=ROUND(AVERAGE(D2:D4),1)', '100% On Time']
          ]
        },
        {
          sheetName: 'Pharmacy_Stock', label: 'Pharmacy Inventory', metricName: 'Closing Stock Val', color: '#059669', sumColLetter: 'D',
          data: [
            ['Category', 'Units', 'Avg Cost', 'Stock Value', 'Expiry Check'],
            ['Antibiotics', 640, 120, '=B2*C2', 'OK > 6 Mo'],
            ['Chronic Care', 820, 165, '=B3*C3', 'OK > 9 Mo'],
            ['OTC & Vitamins', 940, 85, '=B4*C4', 'OK > 12 Mo'],
            ['Pharmacy Sum', '=SUM(B2:B4)', '-', '=SUM(D2:D4)', 'NABH Safe']
          ]
        },
        {
          sheetName: 'GST_Billing', label: 'Clinic Revenue', metricName: 'Net Receipts', color: '#1e40af', sumColLetter: 'D',
          data: [
            ['Service Line', 'Consult & Proc', 'Diagnostics', 'Net Receipts', 'Collection'],
            ['OPD Consults', 285000, 0, '=B2+C2', 'Exempt HC'],
            ['Pathology Lab', 0, 198000, '=B3+C3', '100% UPI/Card'],
            ['Pharmacy POS', 246000, 0, '=B4+C4', 'GST 12% Incl'],
            ['Total Receipts', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', 'Audited']
          ]
        },
        {
          sheetName: 'Patient_CSAT', label: 'Patient CSAT', metricName: 'Avg Rating (/5)', color: '#d97706', sumColLetter: 'D',
          data: [
            ['Touchpoint', 'Responses', 'Promoters', 'Avg Score (/5)', 'Badge'],
            ['Front Desk QR', 420, 392, 4.7, 'Excellent'],
            ['Doctor Care', 420, 408, 4.9, 'Top Rated'],
            ['Lab & Pharmacy', 380, 355, 4.6, 'Strong'],
            ['Clinic CSAT', '=SUM(B2:B4)', '=SUM(C2:C4)', '=ROUND(AVERAGE(D2:D4),2)', 'NABH Gold']
          ]
        }
      ],
      'Healthcare & Clinic Operations View'
    ]
  ];

  // Prepend Complete 7-8 Sheet Modern Suites right to the top of TEMPLATES
  MULTI_SHEET_SUITES_CFG.slice().reverse().forEach((cfg) => {
    TEMPLATES.unshift(buildDomainMultiSheetSuite(cfg));
  });

  return { TEMPLATES };
}));
