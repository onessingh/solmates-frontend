/**
 * SOLMATES PowerPoint Studio - Themes, Templates, Slide Assistant, Generators, Learn & Quiz
 */
(function (global) {
  const THEMES = [
    { id: 'clean', name: 'Clean Light', bg: '#ffffff', titleColor: '#0f172a', textColor: '#334155', accentBg: '#ea580c', accentText: '#ffffff' },
    { id: 'navy', name: 'Executive Navy', bg: '#0f172a', titleColor: '#ffffff', textColor: '#cbd5e1', accentBg: '#2563eb', accentText: '#ffffff' },
    { id: 'sunset', name: 'Warm Corporate', bg: '#fff7ed', titleColor: '#9a3412', textColor: '#431407', accentBg: '#ea580c', accentText: '#ffffff' },
    { id: 'emerald', name: 'MBA Forest', bg: '#ecfdf5', titleColor: '#064e3b', textColor: '#065f46', accentBg: '#059669', accentText: '#ffffff' },
    { id: 'slate', name: 'Modern Dark', bg: '#1e293b', titleColor: '#f8fafc', textColor: '#e2e8f0', accentBg: '#f59e0b', accentText: '#0f172a' },
    { id: 'royal', name: 'Royal Indigo', bg: '#eef2ff', titleColor: '#312e81', textColor: '#3730a3', accentBg: '#4f46e5', accentText: '#ffffff' }
  ];

  function elText(id, x, y, w, h, text, opts) {
    return Object.assign({
      id: id, type: 'text', x, y, w, h, text,
      fontSize: 16, bold: false, italic: false, underline: false,
      color: '#0f172a', bg: 'transparent', align: 'left'
    }, opts || {});
  }
  function elShape(id, x, y, w, h, text, opts) {
    return Object.assign({
      id: id, type: 'shape', shape: 'roundRect', x, y, w, h, text,
      fontSize: 15, bold: true, color: '#ffffff', bg: '#ea580c', align: 'center'
    }, opts || {});
  }
  function elTable(id, x, y, w, h, rows) {
    return { id, type: 'table', x, y, w, h, rows };
  }
  function elChart(id, x, y, w, h, title, labels, values) {
    return { id, type: 'chart', x, y, w, h, title, labels, values };
  }

  // Flagship 8-Slide Modern 2026-27 Suites across Core Work Domains
  const FLAGSHIP_SPECS = [
    {
      id: 'startup_pitch',
      name: 'SaaS & AI Startup Seed Pitch (8 Slides)',
      category: 'Business & Pitch',
      desc: 'Modern Bento cover, problem gap, solution stack, KPI cards, ARR chart, pricing table, GTM roadmap & investor ask.',
      bgHero: '#0b1120', bgAccent: '#f97316', bgTint: '#fff7ed', ink: '#9a3412',
      pill: 'SEED PITCH • 2026–27 EDITION',
      title: 'Next-Gen EdTech & Office Workspace',
      sub: 'Browser-Native Productivity & AI-Free Formula Intelligence for 40M+ Learners',
      problemL: 'Slow Desktop Suites\n• Heavy downloads & paid licenses\n• Zero guided formula discovery',
      problemR: 'Fragmented Study Prep\n• Disconnected PDFs & notes\n• Weak mobile spreadsheet UX',
      k1: '34.2K\nMonthly Users', k2: '₹0.05\nInfra Cost/User', k3: '3.4x\nQoQ Growth',
      chartTitle: 'Quarterly Active Learners (Thousands)', chartLabels: ['Q1', 'Q2', 'Q3', 'Q4'], chartVals: [9, 18, 34, 62],
      tableRows: [
        ['Tier / Segment', 'Pricing', 'Gross Margin', 'Annual Goal'],
        ['Student Free Core', '₹0 Forever', '98% (Client-Side)', '120K Learners'],
        ['Campus Pro Pack', '₹499 / Yr', '92%', '18K Paid Seats'],
        ['University License', '₹1.8L / Yr', '89%', '25 Institutes']
      ],
      milestones: ['Q1\nCore UX Launch', 'Q2\nMobile Sync', 'Q3\nCampus Rollout', 'Q4\nBreak-Even'],
      askTitle: 'Seed Ask: ₹4.5 Cr for 18-Month Runway',
      askSub: '45% Engineering • 35% Campus Growth • 20% Reserve  |  founders@solmates.in'
    },
    {
      id: 'mba_case',
      name: 'MBA Strategy & Capstone Case Study (8 Slides)',
      category: 'Academic & MBA',
      desc: 'Executive cover, case agenda, problem diagnosis, strategic SWOT grid, revenue chart, option evaluation table, 90-day plan & conclusion.',
      bgHero: '#1e1b4b', bgAccent: '#4f46e5', bgTint: '#eef2ff', ink: '#312e81',
      pill: 'MBA CAPSTONE • STRATEGIC MANAGEMENT',
      title: 'Omnichannel Retail Expansion Strategy',
      sub: 'Solving Tier-2 Last-Mile Unit Economics & Private Label Margin Growth',
      problemL: 'Logistics Margin Bleed\n• Tier-3 COD return rate at 22%\n• Duplicate warehouse inventory',
      problemR: 'Low Store Attach Rate\n• Offline walk-ins miss loyalty rewards\n• No unified stock visibility',
      k1: '+14.2%\nNet Margin Lift', k2: '11.4%\nTarget WACC', k3: '₹14.2Cr\n5-Yr NPV',
      chartTitle: 'Projected EBITDA Margin Recovery (%)', chartLabels: ['FY25', 'FY26', 'FY27', 'FY28'], chartVals: [9, 13, 18, 23],
      tableRows: [
        ['Strategic Dimension', 'Strength / Opportunity', 'Risk Mitigation'],
        ['Store Pickup (BOPIS)', 'Cuts shipping fee by ₹48/order', 'POS QR instant handover'],
        ['Private Label SKU', '+18% higher gross margin', 'Curate top 40 fast-movers'],
        ['Quick Loyalty', '2.1x repeat frequency', 'UPI cashback tiering']
      ],
      milestones: ['Phase 1\nTop 12 Stores', 'Phase 2\nERP Unified Stock', 'Phase 3\nPrivate Label Mix', 'Phase 4\nNational Rollout'],
      askTitle: 'Recommendation: Phased Omnichannel Pivot',
      askSub: 'Expected 18.6% Project IRR within 14 Months  |  Presented by MBA Strategy Group'
    },
    {
      id: 'qbr_deck',
      name: 'Executive QBR & Board Review (8 Slides)',
      category: 'Business & Pitch',
      desc: 'Modern executive slate cover, quarter agenda, wins vs misses, 3 KPI bento cards, ARR bar chart, department scorecard, Q+1 priorities & close.',
      bgHero: '#0f172a', bgAccent: '#0284c7', bgTint: '#f0f9ff', ink: '#0c4a6e',
      pill: 'QUARTERLY BUSINESS REVIEW • FY26–27',
      title: 'Q4 Executive Performance & FY27 Plan',
      sub: 'Revenue Operations • Gross Margins • Enterprise Retention • Strategic Hiring',
      problemL: 'Core Highlights\n• Record ₹51.2L quarterly billing\n• 94% logo retention across cohorts',
      problemR: 'Operational Bottlenecks\n• Onboarding cycle took 19 days\n• Mid-market outbound CAC rose 8%',
      k1: '₹51.2L\nQ4 Revenue', k2: '20.4%\nOperating Margin', k3: '94%\nClient Retention',
      chartTitle: 'Quarterly Revenue Progression (₹ Lakhs)', chartLabels: ['Q1', 'Q2', 'Q3', 'Q4'], chartVals: [31, 38, 44, 51],
      tableRows: [
        ['Business Unit', 'Q4 Target', 'Q4 Actual', 'Variance'],
        ['Enterprise Direct', '₹28.0 L', '₹31.4 L', '+12.1%'],
        ['Self-Serve SMB', '₹12.0 L', '₹11.8 L', '-1.7%'],
        ['Partner Channel', '₹8.0 L', '₹8.0 L', 'On Plan']
      ],
      milestones: ['Month 1\n10-Day Onboard', 'Month 2\nAutomated Renew', 'Month 3\nPartner Scale', 'Q1 Close\n₹60L Run-Rate'],
      askTitle: 'Board Approval: Q1 Expansion Priorities',
      askSub: 'Self-Serve Funnel Upgrade + 4 Key Account Executives  |  Executive Leadership Team'
    },
    {
      id: 'product_launch',
      name: '2026 Product Launch & GTM Playbook (8 Slides)',
      category: 'Marketing & Sales',
      desc: 'Modern terracotta cover, launch goals, audience gap, 3 launch KPIs, channel projection chart, budget table, 90-day rollout & launch checklist.',
      bgHero: '#431407', bgAccent: '#ea580c', bgTint: '#fff7ed', ink: '#9a3412',
      pill: 'GO-TO-MARKET • PRODUCT LAUNCH 2026',
      title: 'Flagship V2 Product Launch & GTM',
      sub: 'Positioning • Channel Allocation • Creator Launch • 90-Day Conversion Plan',
      problemL: 'Market Friction\n• Buyers fatigued by bloated suites\n• Hidden paywalls break workflows',
      problemR: 'Our Sharp Edge\n• Instant browser launch in <1s\n• Zero-cost export to .DOCX/.XLSX/.PPTX',
      k1: '100K\nLaunch Reach', k2: '4.6x\nTarget ROAS', k3: '32%\nD7 Activation',
      chartTitle: 'Channel Mix Allocation (% Budget)', chartLabels: ['SEO', 'Creators', 'Referral', 'Paid'], chartVals: [35, 30, 20, 15],
      tableRows: [
        ['GTM Channel', 'Owner', 'Budget Split', 'Target CPL'],
        ['SEO & Tool Hubs', 'Growth Team', '35%', '₹45'],
        ['Creator Demos', 'Brand Team', '30%', '₹95'],
        ['Referral Rewards', 'Product Team', '20%', '₹60']
      ],
      milestones: ['Wk 1–2\nBeta Ambassadors', 'Wk 3–4\nPublic Launch Day', 'Mo 2\nCase Campaigns', 'Mo 3\nScale Paid Ads'],
      askTitle: 'Ready for Public Launch Sign-Off',
      askSub: 'Press Kit, Demo Video & Tracking Dashboard Live  |  Product Marketing Team'
    },
    {
      id: 'agency_proposal_2026',
      name: 'Digital Agency Pitch & Retainer Deck (8 Slides)',
      category: 'Marketing & Sales',
      desc: 'Sleek agency portfolio aesthetic: cover, discovery insights, audit findings, projected ROI cards, ROAS trend chart, retainer scope table, sprint plan & sign-off.',
      bgHero: '#18181b', bgAccent: '#e11d48', bgTint: '#fff1f2', ink: '#9f1239',
      pill: 'CLIENT PROPOSAL • CREATIVE & PERFORMANCE',
      title: '90-Day Performance & Brand Scale Proposal',
      sub: 'Full-Funnel Creative Engine • Landing Page CRO • Attribution Analytics',
      problemL: 'Audit Observations\n• High ad fatigue after Day 14\n• Checkout drop-off at mobile OTP step',
      problemR: 'Growth Levers\n• Weekly UGC hook refresh sprints\n• 1-Click UPI express checkout uplift',
      k1: '+140%\nQualified Leads', k2: '-28%\nBlended CPA', k3: '4.8x\nTarget MER',
      chartTitle: 'Expected Monthly Revenue Lift (₹ Lakhs)', chartLabels: ['Base', 'M1', 'M2', 'M3'], chartVals: [18, 24, 34, 46],
      tableRows: [
        ['Retainer Track', 'Weekly Deliverables', 'Outcome Metric'],
        ['Performance Creative', '8 Reels + 6 Static Hooks', 'CTR >= 2.2%'],
        ['Paid Media Ops', 'Meta + Google Search Bids', 'ROAS >= 4.2x'],
        ['CRO & Landing Page', '2 A/B Tests / Month', '+1.4% CVR']
      ],
      milestones: ['Week 1\nPixel & Audit', 'Week 2–4\nCreative Sprint 1', 'Month 2\nLookalike Scale', 'Month 3\nQBR & Scale'],
      askTitle: 'Let Us Kick Off Your Growth Sprint',
      askSub: 'Dedicated Pod Ready to Onboard Within 48 Hours  |  hello@solmates-agency.in'
    },
    {
      id: 'ecommerce_scale_2026',
      name: 'D2C & E-Commerce Scale Blueprint (8 Slides)',
      category: 'Marketing & Sales',
      desc: 'Modern retail brand deck: cover, consumer funnel, unit cost gaps, margin bento cards, cohort revenue chart, SKU economics table, warehouse plan & closing.',
      bgHero: '#7c2d12', bgAccent: '#d97706', bgTint: '#fefce8', ink: '#854d0e',
      pill: 'D2C RETAIL • OMNICHANNEL GROWTH',
      title: 'D2C Brand Profitability & Scale Deck',
      sub: 'AOV Expansion • Prepaid Share Lift • Quick-Commerce Channel Rollout',
      problemL: 'Margin Killers\n• Heavy COD RTO returns (19%)\n• Single-item orders under ₹499',
      problemR: 'Profit Catalysts\n• Curated 3-pack value bundles\n• Prepaid UPI 5% instant nudge',
      k1: '62%\nGross Margin', k2: '+₹310\nBundle AOV', k3: '38%\nRepeat Rate',
      chartTitle: 'Orders Growth by Channel (K / Month)', chartLabels: ['D2C', 'Amazon', 'Blinkit', 'Zepto'], chartVals: [14, 22, 19, 16],
      tableRows: [
        ['SKU Category', 'Selling Price', 'Landing COGS', 'Contrib Margin'],
        ['Hero Starter Kit', '₹899', '₹310', '44%'],
        ['Pro 3-Pack Bundle', '₹1,499', '₹460', '53%'],
        ['Monthly Refill Sub', '₹649', '₹215', '56%']
      ],
      milestones: ['Month 1\nBundle Checkout', 'Month 2\nCOD Verify Bot', 'Month 3\nDark Store Stock', 'Month 4\nLoyalty Club'],
      askTitle: 'Scaling Profitably Across Quick-Commerce',
      askSub: 'CM2 Positive Across All 4 Marketplaces  |  D2C Growth Team'
    },
    {
      id: 'hr_culture_2026',
      name: 'People, Culture & Day-1 Onboarding (8 Slides)',
      category: 'Operations & Project',
      desc: 'Emerald HR welcome deck: cover, values, first-week essentials, team stats cards, headcount chart, benefits & leave policy table, 30-60-90 checklist & contacts.',
      bgHero: '#064e3b', bgAccent: '#10b981', bgTint: '#ecfdf5', ink: '#065f46',
      pill: 'PEOPLE & CULTURE • WELCOME HANDBOOK',
      title: 'Welcome Onboard: Culture & 90-Day Guide',
      sub: 'Core Values • Hybrid Rhythm • Growth Benefits • Your First 90 Days',
      problemL: 'Our Working Norms\n• Deep-work mornings, sync afternoons\n• Written clarity over endless calls',
      problemR: 'Growth & Ownership\n• High autonomy with bi-weekly demos\n• Transparent quarterly OKR feedback',
      k1: '4.6/5\neNPS Score', k2: '₹25K/Yr\nLearning Budget', k3: 'Hybrid\n3+2 Flex Week',
      chartTitle: 'Team Growth Trajectory (Employees)', chartLabels: ['2024', '2025', '2026', '2027E'], chartVals: [28, 46, 74, 110],
      tableRows: [
        ['Policy Area', 'Allowance / Norm', 'Approval Owner'],
        ['Annual + Casual Leave', '24 Paid Days + Holidays', 'Manager Portal'],
        ['Upskilling Stipend', '₹25,000 / Financial Year', 'People Ops'],
        ['Health Insurance', '₹5 Lakh Family Floater', 'Day-1 Active']
      ],
      milestones: ['Day 1\nTools & Buddy', 'Day 30\nFirst Solo Ship', 'Day 60\nOwn Metric KPI', 'Day 90\nGrowth Check-In'],
      askTitle: 'We Are Thrilled to Have You Here!',
      askSub: 'Reach #people-help anytime for laptop, payroll or policy support  |  HR Team'
    },
    {
      id: 'ai_tech_demo_2026',
      name: 'AI & Cloud Architecture Product Deck (8 Slides)',
      category: 'Operations & Project',
      desc: 'Dark cyber-tech presentation: cover, architecture overview, latency bottleneck vs edge speed, SLA KPIs, latency chart, stack comparison table, release phases & security.',
      bgHero: '#020617', bgAccent: '#06b6d4', bgTint: '#ecfeff', ink: '#155e75',
      pill: 'ENGINEERING ARCHITECTURE • CLOUD & EDGE',
      title: 'Zero-Backend Edge Productivity Architecture',
      sub: 'Sub-50ms Client Execution • IndexedDB Local Persistence • Full Privacy',
      problemL: 'Legacy Server Suites\n• Cloud roundtrips slow down formulas\n• Rising server GPU/compute bills',
      problemR: 'Client-First Engine\n• Local HyperFormula + Canvas grid\n• Offline-resilient local storage',
      k1: '42ms\nP95 Compute', k2: '99.98%\nEdge Uptime', k3: '₹0\nAPI Token Cost',
      chartTitle: 'Document Export Latency Comparison (ms)', chartLabels: ['Legacy', 'Cloud', 'Hybrid', 'Edge'], chartVals: [980, 620, 290, 48],
      tableRows: [
        ['Layer', 'Client Engine', 'Privacy Guarantee'],
        ['Spreadsheets', 'HyperFormula + SheetJS', 'Data stays in browser'],
        ['Documents', 'Clean DOM + DocxBridge', 'Zero third-party upload'],
        ['Decks', 'Vector Shapes + PptxGenJS', 'Instant .PPTX bundle']
      ],
      milestones: ['Sprint 1\nCore Parsers', 'Sprint 2\nRibbon Parity', 'Sprint 3\n7-Page Packs', 'Sprint 4\nPWAs & Mobile'],
      askTitle: 'Built for Speed, Privacy & Zero Cost Scale',
      askSub: 'Zero External API Dependencies  |  Platform Engineering Team'
    },
    {
      id: 'sales_strategy',
      name: 'B2B Enterprise Sales Funnel Deck (8 Slides)',
      category: 'Marketing & Sales',
      desc: 'Midnight enterprise deck: cover, revenue agenda, buyer pain vs value, quota bento cards, pipeline chart, competitive battlecard table, deal timeline & close.',
      bgHero: '#1e293b', bgAccent: '#8b5cf6', bgTint: '#f5f3ff', ink: '#5b21b6',
      pill: 'ENTERPRISE SALES • PIPELINE STRATEGY',
      title: 'Annual Sales Pipeline & Quota Playbook',
      sub: 'Outbound Cadence • Multi-Thread Enterprise Closing • Expansion Revenue',
      problemL: 'Deal Stalling Points\n• Single-threaded champion risk\n• Late security/procurement reviews',
      problemR: 'Winning Plays\n• ROI calculator shared on Demo 1\n• Mutual close plan from Discovery',
      k1: '₹2.4Cr\nActive Pipeline', k2: '31%\nDemo-to-Win', k3: '38 Days\nAvg Sales Cycle',
      chartTitle: 'Funnel Conversion Volume by Stage', chartLabels: ['Leads', 'SQLs', 'Demos', 'Won'], chartVals: [120, 64, 36, 12],
      tableRows: [
        ['Segment', 'Target ACV', 'Close Cycle', 'Win Rate'],
        ['Mid-Market SaaS', '₹4.5 Lakh', '24 Days', '34%'],
        ['Enterprise Teams', '₹16.0 Lakh', '48 Days', '26%'],
        ['Expansion Upsell', '₹2.8 Lakh', '12 Days', '62%']
      ],
      milestones: ['Week 1\nICP Outbound', 'Week 2\nROI Discovery', 'Week 3\nSecurity Clear', 'Week 4\nSigned MSA'],
      askTitle: 'Q1 Quota Focus: Discipline & Multi-Threading',
      askSub: 'Updated Battlecards & ROI Calculator Live in Workspace  |  Revenue Ops'
    },
    {
      id: 'project_roadmap',
      name: 'Agile Project Delivery & Roadmap (8 Slides)',
      category: 'Operations & Project',
      desc: 'Clean forest-teal delivery deck: cover, project charter, risk vs mitigation, sprint KPIs, velocity chart, RACI ownership table, 4-sprint roadmap & sign-off.',
      bgHero: '#0f2b46', bgAccent: '#059669', bgTint: '#ecfdf5', ink: '#065f46',
      pill: 'PROJECT DELIVERY • AGILE CHARTER',
      title: 'Enterprise Rollout & Sprint Delivery Plan',
      sub: 'Scope Milestones • Stakeholder RACI • QA Sign-Off • Zero-Downtime Cutover',
      problemL: 'Scope Risks\n• Unfrozen change requests mid-sprint\n• Third-party API sandbox delays',
      problemR: 'Control Guardrails\n• Weekly Friday sprint demo sign-off\n• Automated E2E regression gate',
      k1: '96%\nOn-Time Sprint', k2: '0 P0\nRelease Bugs', k3: '4 Weeks\nGo-Live Window',
      chartTitle: 'Team Sprint Velocity (Story Points)', chartLabels: ['Sp 1', 'Sp 2', 'Sp 3', 'Sp 4'], chartVals: [28, 34, 39, 44],
      tableRows: [
        ['Workstream', 'Owner', 'Target Date', 'Gate Status'],
        ['Core UX & Schemas', 'Product Lead', 'Week 1', 'Complete'],
        ['Formula & File Bridge', 'Tech Lead', 'Week 2', 'In QA'],
        ['Mobile & Load UAT', 'QA Lead', 'Week 3–4', 'Scheduled']
      ],
      milestones: ['Sprint 1\nDiscovery & UX', 'Sprint 2\nCore Build', 'Sprint 3\nE2E Testing', 'Sprint 4\nProduction Go'],
      askTitle: 'Stakeholder Sign-Off & Go-Live Checklist',
      askSub: 'Weekly Friday Demo @ 4:00 PM IST  |  Program Management Office'
    },
    {
      id: 'healthcare_ops_2026',
      name: 'Healthcare & Hospital Ops Brief (8 Slides)',
      category: 'Operations & Project',
      desc: 'Clinical teal modern deck: cover, OPD goals, bottleneck vs triage fix, hospital KPIs, OPD throughput chart, department SLA table, quality timeline & close.',
      bgHero: '#0c4a6e', bgAccent: '#0d9488', bgTint: '#f0fdfa', ink: '#115e59',
      pill: 'HEALTHCARE OPS • QUALITY & NABH BRIEF',
      title: 'Hospital OPD Efficiency & Patient Care Deck',
      sub: 'Triage Turnaround • Bed Utilization • Lab SLA Compliance • Patient CSAT',
      problemL: 'OPD Congestion\n• 42-min peak morning wait time\n• Manual discharge billing delays',
      problemR: 'Digital Triage Wins\n• QR pre-registration drops wait 38%\n• Automated pharmacy queue sync',
      k1: '-38%\nWait Time Cut', k2: '91%\nBed Occupancy', k3: '4.7★\nPatient CSAT',
      chartTitle: 'Diagnostic Report Turnaround (Minutes)', chartLabels: ['Q1', 'Q2', 'Q3', 'Q4'], chartVals: [54, 42, 31, 22],
      tableRows: [
        ['Department', 'Avg Wait', 'Target SLA', 'NABH Score'],
        ['General OPD', '14 Mins', '< 20 Mins', '98%'],
        ['Emergency Triage', '3 Mins', '< 5 Mins', '100%'],
        ['Diagnostic Lab', '22 Mins', '< 30 Mins', '96%']
      ],
      milestones: ['Month 1\nQR Check-In', 'Month 2\nLab Auto-Sync', 'Month 3\nBed Flow Dash', 'Month 4\nNABH Audit'],
      askTitle: 'Delivering Faster, Safer Patient Journeys',
      askSub: 'Zero Clinical Disruption During Rollout  |  Hospital Operations Team'
    },
    {
      id: 'academic_defense',
      name: 'Thesis Viva & Research Defense (8 Slides)',
      category: 'Academic & MBA',
      desc: 'Academic navy & gold deck: title page, research agenda, problem gap, sample & stats KPIs, findings chart, hypothesis results table, future work & thank-you.',
      bgHero: '#172554', bgAccent: '#d97706', bgTint: '#eff6ff', ink: '#1e3a8a',
      pill: 'THESIS DEFENSE • RESEARCH PRESENTATION',
      title: 'Impact of Browser Workspaces on Productivity',
      sub: 'Empirical Quantitative Study (n = 240) • Reliability, Regression & Adoption Model',
      problemL: 'Research Gap\n• Prior studies focus only on desktop tools\n• Limited data on zero-install cohorts',
      problemR: 'Key Contribution\n• Validates 40% faster assignment prep\n• Tests ease-of-use vs adoption',
      k1: 'n = 240\nValid Sample', k2: '0.84\nR² Model Fit', k3: 'p < 0.001\nSignificance',
      chartTitle: 'Task Speed Improvement Across Groups (%)', chartLabels: ['Manual', 'Basic', 'Guided', 'Suite'], chartVals: [18, 32, 54, 78],
      tableRows: [
        ['Hypothesis', 'Test Statistic', 'P-Value', 'Result'],
        ['H1: Ease -> Adoption', 'β = 0.48', '0.000', 'Supported'],
        ['H2: Templates -> Speed', 'β = 0.61', '0.000', 'Supported'],
        ['H3: Mobile -> Retention', 'β = 0.39', '0.002', 'Supported']
      ],
      milestones: ['Ch 1–2\nLit Synthesis', 'Ch 3\nSurvey Design', 'Ch 4\nSPSS / SEM Run', 'Ch 5\nViva Defense'],
      askTitle: 'Thank You — Open for Viva Questions',
      askSub: 'Full Statistical Appendix Available on Request  |  Department of Management'
    }
  ];

  function buildEightSlideDeck(cfg) {
    const id = cfg.id;
    const dark = cfg.bgHero || '#0f172a';
    const acc = cfg.bgAccent || '#ea580c';
    const tint = cfg.bgTint || '#fff7ed';
    const ink = cfg.ink || '#0f172a';
    return {
      id: id,
      name: cfg.name,
      category: cfg.category,
      desc: cfg.desc,
      isMultiPagePack: true,
      slides: [
        // Slide 1: Modern 2026 Split/Hero Cover
        {
          id: id + '_s1',
          bg: dark,
          notes: 'Slide 1 Cover: Set the tone clearly in 15 seconds.',
          elements: [
            elShape(id + '_bar', 0, 0, 2.5, 100, '', { bg: acc, color: acc, shape: 'rect' }),
            elShape(id + '_pill', 7, 14, 42, 8, cfg.pill || cfg.category.toUpperCase(), { bg: acc, color: '#ffffff', fontSize: 11, shape: 'pill' }),
            elText(id + '_h1', 7, 27, 84, 24, cfg.title, { fontSize: 32, bold: true, color: '#ffffff' }),
            elText(id + '_sub', 7, 54, 82, 16, cfg.sub, { fontSize: 15, color: '#cbd5e1' }),
            elShape(id + '_ftr', 7, 78, 34, 9, 'Ready-to-Edit • 8 Slides', { bg: '#1e293b', color: '#e2e8f0', fontSize: 12, shape: 'roundRect', border: true })
          ]
        },
        // Slide 2: Modern 4-Tile Bento Agenda
        {
          id: id + '_s2',
          bg: '#ffffff',
          notes: 'Slide 2 Agenda: Briefly preview all 4 pillars of today’s deck.',
          elements: [
            elText(id + '_a0', 6, 7, 88, 12, 'Executive Overview & Agenda', { fontSize: 25, bold: true, color: ink }),
            elShape(id + '_a1', 6, 24, 42, 29, '01. Context & Challenges\nIdentify high-friction workflow gaps', { bg: tint, color: ink, fontSize: 15 }),
            elShape(id + '_a2', 52, 24, 42, 29, '02. Headline KPIs & Impact\nQuantified outcomes and targets', { bg: '#eff6ff', color: '#1e3a8a', fontSize: 15 }),
            elShape(id + '_a3', 6, 58, 42, 29, '03. Data & Scorecard Matrix\nPerformance breakdown by track', { bg: '#f0fdf4', color: '#065f46', fontSize: 15 }),
            elShape(id + '_a4', 52, 58, 42, 29, '04. 90-Day Roadmap & Ask\nPhased execution and next actions', { bg: '#f8fafc', color: '#0f172a', fontSize: 15, border: true })
          ]
        },
        // Slide 3: Contrast Split (Challenges vs 2026 Opportunity)
        {
          id: id + '_s3',
          bg: '#f8fafc',
          notes: 'Slide 3 Diagnosis: Contrast current friction with modern advantage.',
          elements: [
            elText(id + '_p0', 6, 7, 88, 12, 'Problem Diagnosis vs. Strategic Shift', { fontSize: 24, bold: true, color: dark }),
            elShape(id + '_pl', 6, 23, 42, 52, cfg.problemL, { bg: '#fff1f2', color: '#881337', fontSize: 14, align: 'left' }),
            elShape(id + '_pr', 52, 23, 42, 52, cfg.problemR, { bg: '#ecfdf5', color: '#065f46', fontSize: 14, align: 'left' }),
            elShape(id + '_pbar', 6, 80, 88, 11, 'Key Takeaway: Structured execution unlocks immediate velocity & margin.', { bg: dark, color: '#ffffff', fontSize: 13 })
          ]
        },
        // Slide 4: 3-Card Bento KPI Showcase
        {
          id: id + '_s4',
          bg: '#ffffff',
          notes: 'Slide 4 Metrics: Highlight top 3 quantified numbers clearly.',
          elements: [
            elText(id + '_k0', 6, 7, 88, 12, 'Core KPI Highlights & Benchmarks', { fontSize: 25, bold: true, color: ink }),
            elShape(id + '_k1', 6, 25, 27, 42, cfg.k1, { bg: acc, color: '#ffffff', fontSize: 18 }),
            elShape(id + '_k2', 36, 25, 27, 42, cfg.k2, { bg: dark, color: '#ffffff', fontSize: 18 }),
            elShape(id + '_k3', 66, 25, 28, 42, cfg.k3, { bg: '#059669', color: '#ffffff', fontSize: 18 }),
            elText(id + '_kn', 6, 74, 88, 14, 'All metrics can be edited directly or linked to your latest quarterly tracker data.', { fontSize: 13, color: '#475569' })
          ]
        },
        // Slide 5: Interactive Visual Bar Chart + Insight Panel
        {
          id: id + '_s5',
          bg: '#ffffff',
          notes: 'Slide 5 Trend Chart: Walk through momentum over periods.',
          elements: [
            elText(id + '_c0', 6, 7, 88, 12, 'Performance Trend & Momentum', { fontSize: 24, bold: true, color: dark }),
            elChart(id + '_ch', 6, 23, 56, 62, cfg.chartTitle, cfg.chartLabels, cfg.chartVals),
            elShape(id + '_ci', 65, 23, 29, 62, 'Key Insight\n\nSustained acceleration driven by tighter execution, higher conversion, and disciplined unit costs.', { bg: tint, color: ink, fontSize: 14 })
          ]
        },
        // Slide 6: Clean Structured Scorecard / Matrix Table
        {
          id: id + '_s6',
          bg: '#ffffff',
          notes: 'Slide 6 Table: Compare tracks, pricing, or segments line-by-line.',
          elements: [
            elText(id + '_t0', 6, 7, 88, 12, 'Structured Breakdown & Scorecard', { fontSize: 24, bold: true, color: ink }),
            elTable(id + '_tb', 6, 23, 88, 58, cfg.tableRows)
          ]
        },
        // Slide 7: 4-Stage Modern Chevron / Phase Roadmap
        {
          id: id + '_s7',
          bg: '#f8fafc',
          notes: 'Slide 7 Roadmap: Assign clear owners to each execution milestone.',
          elements: [
            elText(id + '_r0', 6, 7, 88, 12, 'Phased Execution Roadmap', { fontSize: 24, bold: true, color: dark }),
            elShape(id + '_m1', 6, 26, 20, 44, cfg.milestones[0], { bg: dark, color: '#ffffff', fontSize: 14, shape: 'chevron' }),
            elShape(id + '_m2', 29, 26, 20, 44, cfg.milestones[1], { bg: acc, color: '#ffffff', fontSize: 14, shape: 'chevron' }),
            elShape(id + '_m3', 52, 26, 20, 44, cfg.milestones[2], { bg: '#2563eb', color: '#ffffff', fontSize: 14, shape: 'chevron' }),
            elShape(id + '_m4', 75, 26, 19, 44, cfg.milestones[3], { bg: '#059669', color: '#ffffff', fontSize: 14, shape: 'chevron' }),
            elText(id + '_rn', 6, 76, 88, 12, 'Click any chevron box to customize sprint timelines, owners, or milestone targets.', { fontSize: 13, color: '#475569' })
          ]
        },
        // Slide 8: Bold Executive Close / Ask Slide
        {
          id: id + '_s8',
          bg: dark,
          notes: 'Slide 8 Close: End decisively with clear decision or contact details.',
          elements: [
            elShape(id + '_s8b', 0, 0, 100, 3, '', { bg: acc, color: acc, shape: 'rect' }),
            elText(id + '_s8h', 8, 28, 84, 18, cfg.askTitle, { fontSize: 29, bold: true, color: '#ffffff', align: 'center' }),
            elShape(id + '_s8p', 16, 54, 68, 14, cfg.askSub, { bg: acc, color: '#ffffff', fontSize: 14, shape: 'pill' }),
            elText(id + '_s8q', 8, 76, 84, 10, 'Thank You  •  Questions & Discussion', { fontSize: 14, color: '#94a3b8', align: 'center' })
          ]
        }
      ]
    };
  }

  const TEMPLATES = FLAGSHIP_SPECS.map(buildEightSlideDeck);

  // Domain-specific 7-Slide modern generator for 92 specialized work templates
  const PPT_EXTRA_SPECS = [
    // Business & Pitch (14)
    ['seed_saas_pitch', 'SaaS Seed Funding Deck', 'Business & Pitch', 'Problem, Cloud Architecture, ARR Metrics & Seed Ask.', '#0f2b46', '#2563eb', '+180% YoY ARR', '94% NRR', '₹4.2Cr Ask'],
    ['angel_demo_day', 'Accelerator Demo Day Pitch', 'Business & Pitch', 'High-contrast 7-slide demo day deck built for fast investor pitches.', '#18181b', '#ea580c', '45K Users', '3.2x LTV/CAC', '18 Mo Runway'],
    ['fintech_investor', 'FinTech UPI & Credit Pitch', 'Business & Pitch', 'Merchant adoption, fraud reduction KPIs & RBI-compliant scale.', '#064e3b', '#059669', '₹120Cr TPV', '0.08% Default', '14 Cities'],
    ['edtech_cohort', 'EdTech Cohort Business Pitch', 'Business & Pitch', 'Student completion uplift, peer learning & unit economics deck.', '#1e3a8a', '#3b82f6', '88% Completion', '4.8★ NPS', '₹1,299 ARPU'],
    ['d2c_brand_deck', 'D2C Consumer Brand Pitch', 'Business & Pitch', 'Repeat purchase cohorts, quick-commerce mix & gross margin deck.', '#7c2d12', '#f97316', '62% Gross Margin', '38% Repeat', '25K Orders/Mo'],
    ['series_a_deck', 'Series A Expansion Deck', 'Business & Pitch', 'Scale story, regional unit profitability & 24-month deployment.', '#312e81', '#4f46e5', '₹22Cr ARR', 'Payback 5 Mo', '3 New Hubs'],
    ['franchise_deck', 'Retail Franchise Pitch Deck', 'Business & Pitch', 'Store CapEx, royalty structure, store payback & rollout map.', '#0f766e', '#14b8a6', '14 Mo Payback', '₹18L Setup', '28% Store IRR'],
    ['agency_creds', 'Creative & Digital Agency Deck', 'Business & Pitch', 'Services portfolio, client ROAS case studies & retainer packages.', '#1e293b', '#e11d48', '4.6x Avg ROAS', '40+ Brands', '95% Retention'],
    ['b2b_enterprise', 'Enterprise Partnership Deck', 'Business & Pitch', 'Integration SLA, security posture & enterprise ROI case.', '#0f172a', '#0284c7', '99.95% SLA', '40% Time Saved', 'ISO Ready'],
    ['board_annual', 'Annual Board Strategy Deck', 'Business & Pitch', 'FY performance review, capital allocation & FY27 strategic pillars.', '#1e293b', '#d97706', '+24% Revenue', '21% EBITDA', 'Zero Debt'],
    ['ma_synergy', 'M&A Deal Synergy Brief', 'Business & Pitch', 'Cross-sell synergies, cost rationalization & 100-day plan.', '#3b0764', '#9333ea', '₹18Cr Synergy', 'Day-1 Ready', '16% Accretive'],
    ['export_trade', 'Global Export Trade Proposal', 'Business & Pitch', 'FOB/CIF pricing, quality certifications & container lead times.', '#065f46', '#10b981', '12 Countries', '99.2% On-Time', 'ISO 9001'],
    ['clean_energy', 'Solar & EV Infra Pitch', 'Business & Pitch', 'CapEx per MW, PPA tariff stability & ESG carbon savings.', '#14532d', '#16a34a', '25 Yr PPA', '19% Project IRR', '40K Ton CO2'],
    ['real_estate_pitch', 'Commercial Real Estate Deck', 'Business & Pitch', 'Location yield, Grade-A tenant mix & rental escalation schedule.', '#1f2937', '#b45309', '8.9% Rental Yield', '96% Leased', '5 Yr Lock-In'],

    // Academic & MBA (18)
    ['mba_finance_pres', 'MBA Corporate Finance Deck', 'Academic & MBA', 'Capital structure, WACC derivation & sensitivity valuation.', '#1e3a8a', '#2563eb', '11.4% WACC', '₹14.2Cr NPV', '18.6% IRR'],
    ['mba_marketing_stp', 'MBA Marketing 4Ps & STP Deck', 'Academic & MBA', 'Consumer segmentation, perceptual map & campaign mix.', '#831843', '#db2777', '3 Segments', '2.8x Brand Recall', 'Omni-Channel'],
    ['mba_ob_leadership', 'OB & Organizational Culture', 'Academic & MBA', 'Change management Kotter 8-step & employee engagement analysis.', '#0f766e', '#0d9488', '78% Engagement', 'Kotter Model', 'Zero Silos'],
    ['mba_econ_policy', 'Managerial Economics Briefing', 'Academic & MBA', 'Demand elasticity, oligopoly game theory & pricing tiers.', '#312e81', '#6366f1', '-1.4 Elasticity', 'Nash Eqbm', '+11% Margin'],
    ['mba_hr_analytics', 'People Analytics & Retention', 'Academic & MBA', 'Attrition predictors, ESOP incentives & hiring funnel velocity.', '#064e3b', '#10b981', '-6% Attrition', '19 Days To Hire', '4.4/5 eNPS'],
    ['mba_operations', 'Lean Six Sigma & Kaizen Deck', 'Academic & MBA', 'DMAIC framework, defect PPM drop & cycle time optimization.', '#334155', '#0ea5e9', '-42% Defects', '3.8 -> 5.1σ', '₹38L Saved'],
    ['mba_international', 'Global Business & Cross-Culture', 'Academic & MBA', 'Hofstede 6 dimensions, market entry mode & FX hedging.', '#1e1b4b', '#7c3aed', '6 Dimensions', 'JV Entry Mode', '85% Hedged'],
    ['mba_mis_bi', 'Enterprise MIS & BI Dashboard', 'Academic & MBA', 'ERP data pipeline, executive KPIs & automated exception alerts.', '#0f2b46', '#059669', 'Real-Time MIS', '-60% Manual Hrs', '99.9% Accuracy'],
    ['mba_ethics_esg', 'Business Ethics & ESG Report', 'Academic & MBA', 'Governance board charter, scope-2 emissions & CSR impact.', '#14532d', '#22c55e', '100% Compliance', '30% Solar Mix', 'Zero Fines'],
    ['mba_entrepreneur', 'Entrepreneurship Venture Plan', 'Academic & MBA', 'Lean canvas, MVP validation experiment & 12-month unit plan.', '#9a3412', '#f97316', '320 Interviews', 'MVP Live', 'Break-Even M9'],
    ['mba_digital_mkt', 'Digital Funnel & Performance Deck', 'Academic & MBA', 'SEO, Meta/Google ROAS comparison & retargeting cohort flow.', '#1d4ed8', '#38bdf8', '4.2x Blended ROAS', '₹145 CPA', '+34% Organic'],
    ['mba_fintech_bank', 'Digital Banking & CBDC Seminar', 'Academic & MBA', 'UPI architecture, e-Rupee rails & open credit protocols.', '#0c4a6e', '#0284c7', 'Instant Finality', 'Zero MDR Base', 'API-First'],
    ['mba_healthcare_mg', 'Hospital Ops & Patient Flow', 'Academic & MBA', 'OPD triage wait-time cut, bed turnover & NABH quality score.', '#065f46', '#14b8a6', '-35% Wait Time', '91% Bed Occ.', 'NABH Gold'],
    ['mba_retail_merch', 'Retail Merchandising & Assortment', 'Academic & MBA', 'GMROI optimization, planogram efficiency & private label share.', '#7c2d12', '#ea580c', '3.4x GMROI', '28% Pvt Label', '+15% Basket'],
    ['mba_tax_planning', 'Corporate Tax & GST Compliance', 'Academic & MBA', 'Input tax credit reconciliation, GSTR-2B match & direct tax.', '#1e293b', '#f59e0b', '100% ITC Match', 'Zero Late Fee', 'Quarterly Audit'],
    ['thesis_proposal', 'Master Thesis Proposal Deck', 'Academic & MBA', 'Research gap, theoretical model, survey design & timeline.', '#172554', '#2563eb', 'n = 250 Sample', 'SEM-PLS Model', 'p < 0.01'],
    ['literature_review', 'Academic Literature Synthesis', 'Academic & MBA', 'Chronological meta-review table across 15 peer-reviewed papers.', '#3b0764', '#a855f7', '15 Journals', '2019–2026', '3 Core Gaps'],
    ['campus_club', 'MBA Club Annual Orientation', 'Academic & MBA', 'Club vision, upcoming case competitions & membership sign-up.', '#9a3412', '#ea580c', '12 Events/Yr', '₹50K Prize Pool', '200 Members'],

    // Marketing & Sales (18)
    ['social_growth', 'Social Media Growth Playbook', 'Marketing & Sales', 'Reels/Shorts cadence, hook frameworks & creator collab ROI.', '#831843', '#ec4899', '+120% Reach', '4.8% Eng Rate', '15K Leads'],
    ['brand_relaunch', 'Brand Identity & Relaunch Deck', 'Marketing & Sales', 'Updated visual system, messaging pillars & launch PR rollout.', '#111827', '#f43f5e', 'Unified Voice', '360° Rollout', 'Day-1 Launch'],
    ['seo_roadmap', '6-Month SEO Authority Roadmap', 'Marketing & Sales', 'Technical audit fixes, programmatic content clusters & backlinks.', '#064e3b', '#10b981', '+210% Traffic', 'DR 48 -> 62', '85 Top-3 Kw'],
    ['content_strategy', 'B2B Content Engine Blueprint', 'Marketing & Sales', 'Whitepapers, SEO guides, webinars & LinkedIn thought leadership.', '#1e3a8a', '#3b82f6', '24 Assets/Qtr', '₹310 CPL', '42% SQL Conv'],
    ['key_account', 'Enterprise Key Account Plan', 'Marketing & Sales', 'Stakeholder org map, expansion white space & QBR milestones.', '#0f2b46', '#0284c7', '₹85L Account', '3x Seat Upsell', '98% CSAT'],
    ['outbound_cadence', 'SDR Cold Outbound Cadence', 'Marketing & Sales', '14-day multichannel touch plan across Email, LinkedIn & Call.', '#312e81', '#6366f1', '42% Open Rate', '9.5% Reply', '18 Meetings/Wk'],
    ['competitor_battle', 'Sales Competitor Battlecard', 'Marketing & Sales', 'Side-by-side pricing, feature wins & objection scripts.', '#7f1d1d', '#ef4444', '74% Win Rate', '2x Faster Deploy', '40% Lower TCO'],
    ['partner_enable', 'Channel Partner Enablement', 'Marketing & Sales', 'Reseller margins, co-selling rules & deal registration SLA.', '#065f46', '#059669', '20% Tier Margin', '24h Deal Reg', '60 Partners'],
    ['ecommerce_cro', 'E-Commerce CRO Checkout Audit', 'Marketing & Sales', 'Cart abandonment drops, UPI 1-click uplift & AOV bundles.', '#9a3412', '#f97316', '+1.4% CVR', '+₹280 AOV', '-18% Dropoff'],
    ['app_aso_launch', 'Mobile App Launch & ASO Plan', 'Marketing & Sales', 'Store screenshots, keyword rank boost & D1/D7 retention loops.', '#0c4a6e', '#06b6d4', '4.7★ Rating', '36% D7 Ret', '100K Installs'],
    ['festive_campaign', 'Diwali Festive Campaign Plan', 'Marketing & Sales', 'Early-bird VIP drops, bundle pricing & countdown urgency ads.', '#7c2d12', '#f59e0b', '3.1x Revenue', '18K Orders', '5.4x ROAS'],
    ['customer_voice', 'Voice of Customer (NPS) Report', 'Marketing & Sales', 'Detractor themes, promoter quotes & product backlog priorities.', '#1e293b', '#10b981', 'NPS +54', '1,400 Surveys', 'Top 3 Fixes'],
    ['pr_media_kit', 'Brand PR & Media Fact Sheet', 'Marketing & Sales', 'Company timeline, founder bios, press coverage & media assets.', '#18181b', '#2563eb', '45 Press Hits', '3M Readers', '2026 Factbook'],
    ['pricing_tier', 'SaaS Packaging & Pricing Study', 'Marketing & Sales', 'Good/Better/Best tier design, usage meters & annual discount.', '#312e81', '#4f46e5', '+22% ARPU', '64% Pro Tier', '18% Annual'],
    ['referral_program', 'Viral User Referral Blueprint', 'Marketing & Sales', 'Two-sided reward loop, share triggers & fraud rate guardrails.', '#0f766e', '#14b8a6', '0.38 K-Factor', '-45% Blended CAC', '22% Referrers'],
    ['webinar_funnel', 'High-Converting Webinar Deck', 'Marketing & Sales', 'Hook story, 3 teaching frameworks, live demo & limited offer.', '#831843', '#db2777', '48% Show Rate', '14% Demo Book', '₹12L Pipeline'],
    ['trade_show_booth', 'Trade Expo Booth Display Loop', 'Marketing & Sales', 'High-font looping slides for exhibition LED screens.', '#0f172a', '#ea580c', 'Visit Booth #14', 'Live Demo', 'Scan QR Trial'],
    ['year_in_review', 'Annual Marketing Impact Review', 'Marketing & Sales', 'Channels attribution, top campaigns & next-year budget split.', '#064e3b', '#22c55e', '4.9x Blended ROI', '140K MQLs', 'FY27 Budget'],

    // Operations, HR & Product (22)
    ['sprint_review', 'Agile Sprint Demo & Retro Deck', 'Operations & Project', 'Shipped story points, live demo links & velocity trend.', '#0f172a', '#3b82f6', '42 Pts Shipped', 'Zero P0 Bugs', '94% Sprint Goal'],
    ['product_prd_deck', 'Product Strategy & Roadmap Deck', 'Operations & Project', 'Now / Next / Later horizon plan aligned with user telemetry.', '#1e3a8a', '#06b6d4', 'Now: Q1 Core', 'Next: Mobile UX', 'Later: Smart'],
    ['incident_postmortem', 'Blameless Incident Postmortem', 'Operations & Project', 'Timeline, root cause 5-Whys & automated safeguard tasks.', '#7f1d1d', '#dc2626', '18m MTTR', 'Root Cause Fixed', '5 Action Items'],
    ['hr_onboarding', 'New Employee Day-1 Onboarding', 'Operations & Project', 'Culture values, org structure, IT setup & 30-60-90 checklist.', '#065f46', '#10b981', 'Day 1 Ready', 'Mentor Paired', '30-60-90 Plan'],
    ['hr_allhands', 'Monthly Townhall / All-Hands', 'Operations & Project', 'Company wins, new joiners spotlight, KPIs & open AMA.', '#1e293b', '#ea580c', '18 New Hires', 'Q4 Record', 'Open Q&A'],
    ['safety_training', 'Workplace Safety & Compliance', 'Operations & Project', 'Emergency exits, PPE compliance, ergonomics & drill dates.', '#14532d', '#16a34a', 'Zero LTI Target', 'Quarterly Drill', '100% Certified'],
    ['info_security', 'Cybersecurity Awareness Deck', 'Operations & Project', 'Phishing checks, 2FA password rules & data privacy protocol.', '#0f172a', '#6366f1', '100% 2FA', 'Zero Breaches', 'Report Phish'],
    ['vendor_qbr', 'Vendor SLA & Procurement Review', 'Operations & Project', 'Cost savings achieved, quality scorecards & contract renewal.', '#334155', '#f59e0b', '₹24L Saved', '99.1% SLA', '2-Yr Renewal'],
    ['warehouse_ops', 'Fulfillment Center Ops Deck', 'Operations & Project', 'Pick-pack speed, inventory accuracy & return processing SLA.', '#431407', '#ea580c', '99.6% Inv Acc', '<4h Dispatch', '-22% RTO'],
    ['sop_guide', 'Standard Operating Procedure (SOP)', 'Operations & Project', 'Step-by-step workflow visual flowchart & escalation matrix.', '#0c4a6e', '#0284c7', '5 Core Steps', 'L1 -> L2 Escalate', 'Audit Logged'],
    ['cloud_migration', 'Cloud Infrastructure Migration', 'Operations & Project', 'Lift-and-shift vs containerized rollout, latency & cost drop.', '#172554', '#38bdf8', '-31% Infra Bill', '45ms P95', 'Zero Downtime'],
    ['design_system', 'UI/UX Design System Showcase', 'Operations & Project', 'Typography tokens, accessible contrast & responsive breakpoints.', '#3b0764', '#a855f7', 'WCAG AA', 'Mobile-First', '32 Components'],
    ['data_analytics', 'Executive BI & Data Warehouse', 'Operations & Project', 'Single source of truth metrics definitions & reporting cadence.', '#0f2b46', '#10b981', '12 Core KPIs', 'Daily Refresh', 'Self-Serve BI'],
    ['ai_automation', 'Workflow Automation Case Study', 'Operations & Project', 'Client-side browser automation eliminating manual server load.', '#064e3b', '#14b8a6', '₹0 Server Load', '10x Faster Task', '100% Private'],
    ['qa_release', 'QA Release Readiness Sign-Off', 'Operations & Project', 'E2E automated pass rates, browser matrix & zero blocker check.', '#1e293b', '#22c55e', '100% E2E Pass', '0 Critical Bugs', 'Go-Live Green'],
    ['csr_impact', 'Annual CSR & Community Report', 'Operations & Project', 'Student scholarships, digital literacy camps & volunteer hours.', '#065f46', '#059669', '5,000 Students', '1,200 Vol Hrs', '18 Schools'],
    ['dei_culture', 'Inclusion & Leadership Charter', 'Operations & Project', 'Fair hiring rubrics, mentorship circles & pulse survey wins.', '#831843', '#db2777', '48% Diversity', '4.6 Culture Score', 'Mentorship'],
    ['supply_resilience', 'Dual-Sourcing Risk Strategy', 'Operations & Project', 'Backup regional suppliers, buffer stock norms & lead-time SLA.', '#7c2d12', '#f97316', '2x Backup Vendors', '14d Buffer', '99% Continuity'],
    ['event_keynote', 'Annual Summit Keynote Deck', 'Operations & Project', 'Bold visual headline slides built for large stage projection.', '#09090b', '#f59e0b', '2027 Vision', '3 Bold Bets', 'Welcome All'],
    ['hackathon_pitch', '24-Hour Hackathon Demo Deck', 'Operations & Project', 'Problem, live architecture screenshot, stack & impact demo.', '#1e1b4b', '#ec4899', 'Live Prototype', '0ms Backend Cost', 'Built in 24h'],
    ['career_roadmap', 'Student Career Growth Blueprint', 'Operations & Project', 'Skill stack, portfolio projects, ATS CV & interview prep.', '#1e3a8a', '#10b981', '90-Day Plan', '3 Live Projects', 'Offer Ready'],
    ['freelance_deck', 'Freelancer Portfolio & Rate Card', 'Operations & Project', 'Showcase top 3 client outcomes, scope tiers & turnaround SLA.', '#1f2937', '#ea580c', '14+ Clients', '7-Day Delivery', 'Clear Pricing'],
    ['training_workshop', 'Productivity Skills Workshop', 'Operations & Project', '60-minute hands-on mastery guide for Docs, Sheets & Slides.', '#9a3412', '#ea580c', '3 Core Suites', '100% Client-Side', 'Zero Install']
  ];

  // Add 18 specialized decks so total exceeds 100 complete 7-8 slide decks
  const EXTRA_18_MINI = [
    ['kpi_monthly_ops', 'Monthly Ops Control Tower', 'Operations & Project', 'Track throughput, backlog SLA & shift productivity across 7 slides.', '#0f2b46', '#0ea5e9', '99.1% SLA', '-14% Cost', 'Zero Backlog'],
    ['quarterly_hr_deck', 'Quarterly People & Hiring Update', 'Operations & Project', 'Summarize headcount, offer acceptance rate & training completion.', '#064e3b', '#10b981', '24 Hires', '89% Offer Acc', '4.5 eNPS'],
    ['budget_2027', 'FY27 Annual Operating Plan (AOP)', 'Business & Pitch', 'Department budgets, gross margin goals & headcount envelope.', '#1e293b', '#f59e0b', '₹12Cr OpEx', '22% EBITDA', 'Approved'],
    ['investor_update', 'Monthly Investor Update Deck', 'Business & Pitch', 'Cash balance, MRR growth, key wins & asks from investors.', '#172554', '#3b82f6', '+14% MoM MRR', '20 Mo Runway', '2 Hiring Asks'],
    ['customer_onboard', 'Client Kickoff & Implementation', 'Business & Pitch', '30-day onboarding milestones, shared owners & support desk.', '#0f766e', '#14b8a6', 'Day 14 Live', 'Dedicated CSM', '24/7 Portal'],
    ['mba_quant_stats', 'MBA Quantitative Methods Deck', 'Academic & MBA', 'Regression R², ANOVA hypothesis tests & confidence intervals.', '#312e81', '#818cf8', 'R² = 0.84', 'F = 18.4', 'p < 0.001'],
    ['mba_banking_npa', 'Banking Risk & Basel III Brief', 'Academic & MBA', 'CRAR capital buffers, GNPA trends & credit underwriting.', '#0c4a6e', '#0284c7', '15.8% CRAR', '1.9% GNPA', 'Basel III OK'],
    ['mba_consumer_bhv', 'Consumer Behavior & Choice Deck', 'Academic & MBA', 'Purchase funnel psychology, cognitive biases & trust cues.', '#831843', '#f43f5e', '5 Stage Funnel', 'Social Proof', '+26% Trust'],
    ['mba_project_pert', 'CPM & PERT Project Scheduling', 'Academic & MBA', 'Critical path slack analysis, crash costs & milestone Gantt.', '#334155', '#ea580c', '28d Crit Path', 'Zero Slack', 'On Budget'],
    ['mba_macro_policy', 'Macroeconomics & RBI Policy Brief', 'Academic & MBA', 'Repo rate transmission, CPI inflation outlook & GDP drivers.', '#14532d', '#22c55e', '6.8% GDP Est', '4.4% CPI', 'Neutral Stance'],
    ['podcast_sponsor', 'Podcast & Creator Sponsor Kit', 'Marketing & Sales', 'Audience demographics, download numbers & ad read slots.', '#3b0764', '#ec4899', '85K Listeners', '72% Tier-1', '68% Completion'],
    ['youtube_channel', 'YouTube Growth Strategy Deck', 'Marketing & Sales', 'Thumbnail CTR playbook, retention hooks & brand integrations.', '#7f1d1d', '#ef4444', '9.2% Avg CTR', '58% Avg View', '250K Subs'],
    ['linkedin_b2b', 'LinkedIn Executive Branding Plan', 'Marketing & Sales', 'Founder carousel cadence, inbound DM funnels & social selling.', '#1e3a8a', '#0ea5e9', '1.8M Impr/Qtr', '65 Inbound/Mo', '₹0 Ad Spend'],
    ['email_lifecycle', 'CRM Email Lifecycle Flows', 'Marketing & Sales', 'Welcome series, activation nudges & winback automations.', '#065f46', '#10b981', '46% Open Rate', '11% Click Rate', '+19% LTV'],
    ['retail_pop_up', 'Pop-Up Experience Store Proposal', 'Marketing & Sales', 'High-footfall weekend activation, QR checkout & PR buzz.', '#9a3412', '#f97316', '3-Day PopUp', '4,500 Visitors', '3.8x ROI'],
    ['cyber_incident', 'Security Incident Escalation SOP', 'Operations & Project', 'Severity P0–P3 definitions, war-room roles & disclosure SLA.', '#09090b', '#dc2626', '15m Triage', 'War-Room Ready', 'Audit Safe'],
    ['remote_handbook', 'Remote Team Collaboration Guide', 'Operations & Project', 'Async documentation norms, core sync hours & tool stack.', '#0f172a', '#2563eb', '4h Overlap', 'Async First', 'Zero Burnout'],
    ['graduation_farewell', 'Batch Farewell & Highlights Deck', 'Academic & MBA', 'Batch memories, top awards, faculty thank-you & alumni link.', '#431407', '#f59e0b', 'Class of 2027', '120 Graduates', 'Stay Connected']
  ];

  function buildGeneratedDeck(spec, idx) {
    const [id, name, category, desc, bgDark, accent, k1, k2, k3] = spec;
    const base = 22 + ((idx || 0) % 5) * 6;
    return {
      id,
      name,
      category,
      desc,
      isMultiPagePack: true,
      slides: [
        {
          id: id + '_s1',
          bg: bgDark,
          notes: 'Slide 1 Cover: Introduce ' + name + ' cleanly.',
          elements: [
            elShape(id + '_bar', 0, 0, 2.5, 100, '', { bg: accent, color: accent, shape: 'rect' }),
            elShape(id + '_b1', 7, 14, 34, 9, category.toUpperCase(), { bg: accent, color: '#ffffff', fontSize: 11, shape: 'pill' }),
            elText(id + '_t1', 7, 27, 84, 22, name, { fontSize: 30, bold: true, color: '#ffffff' }),
            elText(id + '_t2', 7, 52, 82, 16, desc, { fontSize: 15, color: '#cbd5e1' }),
            elShape(id + '_f1', 7, 77, 30, 9, '7 Slides • Modern Edition', { bg: '#1e293b', color: '#e2e8f0', fontSize: 12, shape: 'roundRect', border: true })
          ]
        },
        {
          id: id + '_s2',
          bg: '#ffffff',
          notes: 'Slide 2 Agenda: Frame the 4 structured sections.',
          elements: [
            elText(id + '_t3', 6, 7, 88, 12, 'Overview & Discussion Flow', { fontSize: 24, bold: true, color: bgDark }),
            elShape(id + '_ag1', 6, 24, 42, 29, '01. Core Objectives\nDefine goals, scope & priorities', { bg: '#f8fafc', color: '#0f172a', fontSize: 14, border: true }),
            elShape(id + '_ag2', 52, 24, 42, 29, '02. Key Benchmarks\nReview headline KPIs & trends', { bg: '#eff6ff', color: '#1e3a8a', fontSize: 14 }),
            elShape(id + '_ag3', 6, 58, 42, 29, '03. Strategy & Matrix\nEvaluate levers and tradeoffs', { bg: '#ecfdf5', color: '#065f46', fontSize: 14 }),
            elShape(id + '_ag4', 52, 58, 42, 29, '04. Execution Timeline\nAssign owners & sign-off dates', { bg: '#fff7ed', color: '#9a3412', fontSize: 14 })
          ]
        },
        {
          id: id + '_s3',
          bg: '#f8fafc',
          notes: 'Slide 3 Focus: Contrast current gaps with recommended improvements.',
          elements: [
            elText(id + '_t4', 6, 7, 88, 12, 'Current Gaps vs. Strategic Opportunity', { fontSize: 24, bold: true, color: bgDark }),
            elShape(id + '_gapL', 6, 24, 42, 56, 'Key Friction Points\n• Inconsistent tracking across teams\n• Manual bottlenecks slow down decisions\n• Missed conversion & efficiency upside', { bg: '#fff1f2', color: '#881337', fontSize: 14, align: 'left' }),
            elShape(id + '_gapR', 52, 24, 42, 56, 'Target 2026 Outcome\n• ' + k1 + ' primary target\n• ' + k2 + ' operational benchmark\n• ' + k3 + ' strategic impact', { bg: '#ecfdf5', color: '#065f46', fontSize: 14, align: 'left' })
          ]
        },
        {
          id: id + '_s4',
          bg: '#ffffff',
          notes: 'Slide 4 Metrics: Present the 3 core numbers.',
          elements: [
            elText(id + '_t5', 6, 7, 88, 12, 'Key Highlights & Impact Metrics', { fontSize: 24, bold: true, color: bgDark }),
            elShape(id + '_c1', 6, 26, 27, 40, k1, { bg: accent, color: '#ffffff', fontSize: 17 }),
            elShape(id + '_c2', 36, 26, 27, 40, k2, { bg: bgDark, color: '#ffffff', fontSize: 17 }),
            elShape(id + '_c3', 66, 26, 28, 40, k3, { bg: '#059669', color: '#ffffff', fontSize: 17 }),
            elText(id + '_kn2', 6, 74, 88, 12, 'Customize KPI labels or numbers directly by clicking any colored card.', { fontSize: 13, color: '#475569' })
          ]
        },
        {
          id: id + '_s5',
          bg: '#ffffff',
          notes: 'Slide 5 Trend: Visual progression over quarters.',
          elements: [
            elText(id + '_t6', 6, 7, 88, 12, 'Quarterly Progression & Momentum', { fontSize: 24, bold: true, color: bgDark }),
            elChart(id + '_ch', 6, 23, 56, 62, name.slice(0, 26) + ' Index', ['Q1', 'Q2', 'Q3', 'Q4'], [base, base + 12, base + 25, base + 42]),
            elShape(id + '_cin', 65, 23, 29, 62, 'Performance Readout\n\nUpward trajectory supported by phased rollout, clean measurement & team accountability.', { bg: '#f1f5f9', color: '#0f172a', fontSize: 14 })
          ]
        },
        {
          id: id + '_s6',
          bg: '#ffffff',
          notes: 'Slide 6 Action Matrix: Walk through execution table.',
          elements: [
            elText(id + '_t7', 6, 7, 88, 12, 'Action Plan & Milestone Scorecard', { fontSize: 24, bold: true, color: bgDark }),
            elTable(id + '_tb', 6, 24, 88, 52, [
              ['Phase', 'Priority Focus', 'Target Benchmark'],
              ['Phase 1 (Weeks 1–2)', 'Immediate Rollout & Baseline Audit', k1],
              ['Phase 2 (Weeks 3–6)', 'Core Optimization & Automation', k2],
              ['Phase 3 (Weeks 7–12)', 'Full Scale & Target Achievement', k3]
            ])
          ]
        },
        {
          id: id + '_s7',
          bg: bgDark,
          notes: 'Slide 7 Closing: Summarize immediate next steps.',
          elements: [
            elShape(id + '_fbar', 0, 0, 100, 3, '', { bg: accent, color: accent, shape: 'rect' }),
            elText(id + '_t8', 8, 28, 84, 18, 'Next Steps & Alignment', { fontSize: 30, bold: true, color: '#ffffff', align: 'center' }),
            elShape(id + '_pill', 18, 52, 64, 13, k1 + '  •  ' + k2 + '  •  ' + k3, { bg: accent, color: '#ffffff', fontSize: 14, shape: 'pill' }),
            elText(id + '_t9', 8, 72, 84, 12, 'Thank You  •  Ready for Questions & Feedback', { fontSize: 15, color: '#cbd5e1', align: 'center' })
          ]
        }
      ]
    };
  }

  PPT_EXTRA_SPECS.concat(EXTRA_18_MINI).forEach((spec, idx) => {
    TEMPLATES.push(buildGeneratedDeck(spec, idx));
  });

  const ASSISTANT_TASKS = [
    {
      id: 'ptask_cover',
      title: 'Insert Dark Executive Title Slide',
      category: 'Opening & Closing',
      keywords: 'title cover front slide opening intro presentation',
      why: 'Dark navy background with crisp white typography immediately establishes executive polish.',
      slide: { bg: '#0f172a', notes: 'Introduce topic and speaker in 15 seconds.', elements: [
        elText('a1', 8, 24, 84, 18, 'Presentation Title Here', { fontSize: 32, bold: true, color: '#ffffff' }),
        elText('a2', 8, 46, 84, 12, 'Subtitle • Author Name • Date', { fontSize: 16, color: '#cbd5e1' })
      ]}
    },
    {
      id: 'ptask_agenda',
      title: 'Insert Structured 4-Point Agenda Slide',
      category: 'Structure & Flow',
      keywords: 'agenda contents index outline overview topics',
      why: 'Audiences stay engaged 2x longer when they know the exact 4 milestones of your talk.',
      slide: { bg: '#ffffff', notes: 'Briefly preview the 4 topics without reading everything.', elements: [
        elText('a1', 6, 8, 88, 12, 'Today\'s Agenda', { fontSize: 26, bold: true, color: '#9a3412' }),
        elShape('s1', 6, 26, 42, 22, '01. Context & Problem', { bg: '#ea580c', fontSize: 15 }),
        elShape('s2', 52, 26, 42, 22, '02. Key Data & Insights', { bg: '#2563eb', fontSize: 15 }),
        elShape('s3', 6, 54, 42, 22, '03. Strategic Plan', { bg: '#059669', fontSize: 15 }),
        elShape('s4', 52, 54, 42, 22, '04. Financials & Q&A', { bg: '#4f46e5', fontSize: 15 })
      ]}
    },
    {
      id: 'ptask_kpi',
      title: 'Insert 3-Card KPI Metrics Slide',
      category: 'Data & Metrics',
      keywords: 'kpi metrics numbers stats performance highlights revenue',
      why: 'Three bold number cards beat dense spreadsheets on slides every time.',
      slide: { bg: '#ffffff', notes: 'Pause on each KPI number for 5 seconds.', elements: [
        elText('a1', 6, 8, 88, 12, 'Key Performance Highlights', { fontSize: 26, bold: true, color: '#0f172a' }),
        elShape('s1', 6, 28, 27, 38, '+28%\nYoY Revenue Growth', { bg: '#1d4ed8', fontSize: 17 }),
        elShape('s2', 36, 28, 27, 38, '94.2%\nCustomer Retention', { bg: '#059669', fontSize: 17 }),
        elShape('s3', 66, 28, 28, 38, '₹18.4 Cr\nAnnual Run Rate', { bg: '#ea580c', fontSize: 17 })
      ]}
    },
    {
      id: 'ptask_swot',
      title: 'Insert SWOT Analysis Matrix Slide',
      category: 'MBA & Strategy',
      keywords: 'swot strengths weaknesses opportunities threats matrix',
      why: 'Clean bordered table layout keeps all 4 quadrants aligned inside 16:9 margins.',
      slide: { bg: '#ffffff', notes: 'Highlight top 1 item per quadrant.', elements: [
        elText('a1', 6, 8, 88, 12, 'SWOT Analysis Matrix', { fontSize: 26, bold: true, color: '#312e81' }),
        elTable('tb1', 6, 24, 88, 52, [
          ['Strengths', 'Weaknesses'],
          ['Low CAC & strong user trust', 'Limited enterprise sales team'],
          ['Opportunities', 'Threats'],
          ['Tier-2 expansion & SaaS bundles', 'Price competition from incumbents']
        ])
      ]}
    },
    {
      id: 'ptask_roadmap',
      title: 'Insert Timeline / Implementation Roadmap Slide',
      category: 'Operations & Project',
      keywords: 'timeline roadmap phases q1 q2 q3 q4 schedule',
      why: 'Visual phase blocks communicate deadlines faster than paragraphs.',
      slide: { bg: '#ffffff', notes: 'Explain critical dependencies between Phase 1 and Phase 2.', elements: [
        elText('a1', 6, 8, 88, 12, 'Implementation Roadmap', { fontSize: 26, bold: true, color: '#064e3b' }),
        elShape('s1', 6, 30, 27, 34, 'Q1: Foundation\nAudit & Pilot', { bg: '#059669', fontSize: 15 }),
        elShape('s2', 36, 30, 27, 34, 'Q2: Expansion\nScale Partnerships', { bg: '#2563eb', fontSize: 15 }),
        elShape('s3', 66, 30, 28, 34, 'Q3: Optimization\nAutomate & Grow', { bg: '#ea580c', fontSize: 15 })
      ]}
    },
    {
      id: 'ptask_thankyou',
      title: 'Insert Clean Closing / Thank You & Q&A Slide',
      category: 'Opening & Closing',
      keywords: 'thank you end closing qa questions contact',
      why: 'Leaves a clean contact card on screen while handling audience questions.',
      slide: { bg: '#0f172a', notes: 'Invite questions cleanly.', elements: [
        elText('a1', 10, 30, 80, 18, 'Thank You!', { fontSize: 36, bold: true, color: '#ffffff', align: 'center' }),
        elText('a2', 10, 52, 80, 14, 'Questions & Discussion • team@solmates.in', { fontSize: 16, color: '#cbd5e1', align: 'center' })
      ]}
    }
  ];

  const GENERATORS = [
    {
      id: 'pgen_kpi',
      name: 'Generate Custom 3-KPI Highlight Slide',
      fields: [
        { key: 'title', label: 'Slide Heading', placeholder: 'e.g. Monthly Growth Metrics' },
        { key: 'k1', label: 'Card 1 Value & Label', placeholder: 'e.g. ₹45L Revenue' },
        { key: 'k2', label: 'Card 2 Value & Label', placeholder: 'e.g. +22% Growth' },
        { key: 'k3', label: 'Card 3 Value & Label', placeholder: 'e.g. 96% Retention' }
      ],
      buildSlide: (v) => ({
        bg: '#ffffff',
        notes: 'Custom KPI slide generated via Slide Assistant.',
        elements: [
          elText('g1', 6, 8, 88, 12, v.title || 'KPI Summary', { fontSize: 26, bold: true, color: '#0f172a' }),
          elShape('gs1', 6, 28, 27, 38, v.k1 || '₹45L Revenue', { bg: '#1d4ed8', fontSize: 16 }),
          elShape('gs2', 36, 28, 27, 38, v.k2 || '+22% Growth', { bg: '#059669', fontSize: 16 }),
          elShape('gs3', 66, 28, 28, 38, v.k3 || '96% Retention', { bg: '#ea580c', fontSize: 16 })
        ]
      })
    },
    {
      id: 'pgen_compare',
      name: 'Generate 2-Column Comparison Slide',
      fields: [
        { key: 'title', label: 'Slide Title', placeholder: 'Option A vs Option B' },
        { key: 'leftTitle', label: 'Left Box Heading & Points', placeholder: 'Option A: Fast Launch, Low Cost' },
        { key: 'rightTitle', label: 'Right Box Heading & Points', placeholder: 'Option B: Custom Build, High Control' }
      ],
      buildSlide: (v) => ({
        bg: '#ffffff',
        notes: 'Comparison slide.',
        elements: [
          elText('g1', 6, 8, 88, 12, v.title || 'Comparison', { fontSize: 26, bold: true, color: '#0f172a' }),
          elShape('gs1', 6, 26, 42, 48, v.leftTitle || 'Option A\n• Lower Cost\n• Faster Rollout', { bg: '#eff6ff', color: '#1e3a8a', fontSize: 15 }),
          elShape('gs2', 52, 26, 42, 48, v.rightTitle || 'Option B\n• Full Flexibility\n• Higher Scale', { bg: '#fff7ed', color: '#9a3412', fontSize: 15 })
        ]
      })
    }
  ];

  const LEARN_TOPICS = [
    { level: 'Beginner', title: 'The 16:9 Widescreen Slide Layout Rule', time: '4 min', summary: 'Why modern PowerPoint presentations use 16:9 aspect ratio instead of old 4:3.', points: ['16:9 fills modern laptops, projectors, and mobile screens cleanly without black bars.', 'Keep generous 6–8% whitespace margins around slide edges.', 'Use Presenter Mode (F5 / Present button) to rehearse with Speaker Notes.'] },
    { level: 'Beginner', title: '6x6 Rule: Keep Slides Scannable', time: '5 min', summary: 'Slides support your voice — never paste full 200-word essays on a single slide.', points: ['Aim for max 5–6 bullets per slide, max 6–8 words per bullet.', 'Put detailed explanations in Speaker Notes instead of cluttering the visual canvas.', 'Use large readable fonts: 24–34pt for titles, 14–18pt for body.'] },
    { level: 'Intermediate', title: 'Visual Hierarchy with Cards, Shapes & Tables', time: '6 min', summary: 'Transform boring bullet lists into structured KPI cards and neat comparison tables.', points: ['Group related points inside colored Shape cards.', 'Limit slide palette to 1 background, 1 dark neutral text, and 1 bold accent color.', 'Use Tables for multi-metric comparisons instead of misaligned spaces.'] },
    { level: 'Advanced', title: 'MBA Pitch & Executive Storytelling Framework', time: '7 min', summary: 'Structure winning corporate decks using Action Titles and Pyramid Logic.', points: ['Write Action Titles ("Revenue grew 22% led by North zone") instead of vague labels ("Sales Data").', 'Order slides logically: Context -> Problem -> Evidence -> Recommendation -> Roadmap.', 'Export backup .PPTX + clean PDF before presenting offline.'] }
  ];

  const QUIZ_MCQS = [
    { level: 'Beginner', q: 'What is the modern standard widescreen aspect ratio in PowerPoint?', options: ['16:9', '4:3', '1:1', '9:21'], answer: 0, exp: '16:9 widescreen matches modern monitors, projectors, and video displays.' },
    { level: 'Beginner', q: 'Where should detailed talking points go instead of crowding the slide?', options: ['Speaker Notes', 'Inside tiny 6pt text boxes', 'In the filename', 'Overlapping images'], answer: 0, exp: 'Speaker Notes let you keep slides clean and visual while holding full speaking details.' },
    { level: 'Intermediate', q: 'Which PowerPoint design practice creates an "Action Title"?', options: ['"Q4 Margin Expanded 180 bps via Cost Cuts"', '"Slide 4"', '"Data"', '"Hello"'], answer: 0, exp: 'An Action Title states the key takeaway upfront so executives grasp the point immediately.' },
    { level: 'Intermediate', q: 'What file format exports editable slides compatible with MS PowerPoint & Google Slides?', options: ['.PPTX', '.CSV', '.WAV', '.TXT'], answer: 0, exp: '.PPTX is the standard Office Open XML presentation format.' },
    { level: 'Advanced', q: 'How does SOLMATES PowerPoint build and export your .PPTX deck?', options: ['100% client-side in your browser using PptxGenJS', 'Uploading slides to remote paid servers', 'Converting slides to audio', 'Sending emails'], answer: 0, exp: 'SOLMATES PowerPoint generates real .PPTX files locally in your browser with zero server load.' }
  ];

  const QUIZ_CHALLENGES = [
    {
      id: 'pchal_1',
      title: 'Challenge 1: Build a 3-Slide Pitch Deck with Speaker Notes',
      instruction: 'Add slides until your presentation has at least 3 slides AND add Speaker Notes on the active slide, then check.',
      check: (deck, curSlide) => {
        const nSlides = (deck.slides || []).length;
        const hasNotes = curSlide && (curSlide.notes || '').trim().length >= 5;
        return { passed: nSlides >= 3 && hasNotes, msg: `Slides: ${nSlides}/3, Active Slide Notes >= 5 chars: ${hasNotes ? 'Yes' : 'No'}.` };
      }
    }
  ];

  global.PptData = {
    THEMES,
    TEMPLATES,
    ASSISTANT_TASKS,
    GENERATORS,
    LEARN_TOPICS,
    QUIZ_MCQS,
    QUIZ_CHALLENGES
  };
})(window);
