/**
 * SOLMATES Word Studio - Templates, Work-Based Assistant, Generators, Learn & Quiz Data
 */
(function (global) {
  // Helper to construct genuine 7-8 Page Modern 2026 Word Document Packs with Page Breaks
  function buildMultiPageWordSuite(s) {
    const pb = '<hr class="wd-page-break">';
    const p1 = `<div style="border-top:6px solid ${s.accent};padding-top:16px;">
  <p style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:${s.accent};text-transform:uppercase;margin-bottom:6px;">${esc(s.tag)}</p>
  <h1 style="font-size:28px;color:#0f172a;margin-bottom:8px;">${esc(s.docTitle)}</h1>
  <p style="font-size:14px;color:#475569;margin-bottom:16px;">${esc(s.subTitle)}</p>
</div>
<table><tbody>
  <tr><th>Prepared By</th><td>${esc(s.author)}</td><th>Document Version</th><td>2026–27 Modern Release (v2.0)</td></tr>
  <tr><th>Category</th><td>${esc(s.category)}</td><th>Total Length</th><td>${s.pages} Ready-to-Edit Pages</td></tr>
</tbody></table>
<div class="wd-callout"><strong>Executive Summary:</strong> ${esc(s.execSummary)}</div>
<h2>Table of Contents</h2>
<ol>
  ${s.sections.map((sec) => `<li><strong>${esc(sec.h)}</strong> — ${esc(sec.brief)}</li>`).join('')}
</ol>`;

    const middlePages = s.sections.map((sec, idx) => {
      const n = idx + 2;
      let extra = '';
      if (sec.table) {
        extra = `<table><thead><tr>${sec.table[0].map((th) => `<th>${esc(th)}</th>`).join('')}</tr></thead><tbody>${sec.table.slice(1).map((row) => `<tr>${row.map((td) => `<td>${esc(td)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      } else if (sec.bullets) {
        extra = `<ul>${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
      }
      return `${pb}
<p style="font-size:11px;color:${s.accent};font-weight:700;text-transform:uppercase;letter-spacing:1px;">Page ${n} of ${s.pages} • ${esc(s.docTitle)}</p>
<h2>${idx + 1}. ${esc(sec.h)}</h2>
<p>${esc(sec.body)}</p>
${extra}
${sec.callout ? `<div class="wd-callout"><strong>Key Highlight:</strong> ${esc(sec.callout)}</div>` : ''}`;
    }).join('');

    return p1 + middlePages;
  }

  const WORD_SUITE_SPECS = [
    {
      id: 'mba_assignment',
      name: 'MBA Capstone & Case Study Pack (8 Pages)',
      category: 'Academic & MBA',
      pages: 8,
      accent: '#4f46e5',
      tag: 'ACADEMIC SUITE • 8 PAGES • 2026–27 EDITION',
      docTitle: 'MBA Strategic Management Case Analysis',
      subTitle: 'Full 8-page university & business school submission pack with cover, SWOT, financial projections, implementation roadmap & APA references.',
      author: 'MBA Candidate / Team • Management Studies',
      desc: 'Complete 8-page structured MBA report: Cover, Context, Industry Forces, SWOT Matrix, Financial Options, Implementation, Risk Matrix & References.',
      execSummary: 'This 8-page report evaluates omnichannel retail transformation, quantifies a 14.2% net margin improvement over 6 quarters, and proposes a low-CapEx Store-Pickup + Private Label strategy.',
      sections: [
        { h: 'Organizational Context & Core Problem', brief: 'Industry backdrop and strategic dilemma', body: 'Over the past 24 months, rising last-mile delivery subsidies and aggressive quick-commerce discounting eroded contribution margins by 340 bps across Tier-2 cities.', bullets: ['Core Pain 1: 22% COD return rate inflating reverse logistics spend.', 'Core Pain 2: Siloed offline and online stock inventories causing cancellations.', 'Strategic Question: How can margin expand cleanly without losing top-line share?'], callout: 'Focusing first on top 15 urban clusters resolves 68% of recurring fulfillment cost leaks.' },
        { h: 'Industry & Competitive Landscape', brief: 'Five forces & market positioning', body: 'Evaluating buyer bargaining power, competitive rivalry, and omni-channel switching costs across urban consumer cohorts.', table: [['Competitive Dimension', 'Legacy Retailers', 'Quick-Commerce', 'Recommended Position'], ['Delivery Speed', '2–4 Days', '15–30 Mins', 'Same-Day / 2h Store Pickup'], ['Private Label Mix', '18%', '8%', '28% High-Margin Share'], ['Customer Acquisition', 'High Store Rent', 'Paid Ad Burn', 'Omnichannel Loyalty']] },
        { h: 'Strategic SWOT Matrix', brief: 'Internal strengths vs external threats', body: 'Structured diagnostic mapping organizational capabilities alongside competitive market risks.', table: [['Strengths', 'Weaknesses'], ['Established Tier-1 brand trust & vendor network', 'High reverse-logistics overhead in remote pin codes'], ['Opportunities', 'Threats'], ['Hyperlocal BOPIS store pickup + subscription bundles', 'Deep-pocketed flash discounting by venture entrants']] },
        { h: 'Financial Modeling & Sensitivity', brief: 'Unit economics, NPV & IRR evaluation', body: 'Comparing conservative, base, and upside cases using a 11.4% WACC hurdle rate over a 5-year cash-flow horizon.', table: [['Scenario', 'Revenue CAGR', 'EBITDA Margin', '5-Yr NPV', 'Project IRR'], ['Conservative Case', '11%', '14.5%', '₹8.4 Cr', '14.8%'], ['Base Case (Recommended)', '16%', '18.2%', '₹14.2 Cr', '18.6%'], ['Upside Scale Case', '22%', '21.0%', '₹21.6 Cr', '24.1%']] },
        { h: 'Phased 90-Day Rollout Roadmap', brief: 'Owners, sprints and pilot milestones', body: 'Execution broken down into measurable 30-day sprints to guarantee cross-functional alignment.', table: [['Phase', 'Primary Deliverable', 'Owner', 'Target Gate'], ['Days 1–30', 'ERP Inventory Sync across 12 flagship stores', 'Supply Chain & IT', '99% Stock Accuracy'], ['Days 31–60', 'Launch Private Label starter bundles + UPI perks', 'Merchandising', '+18% Margin Lift'], ['Days 61–90', 'Scale regional BOPIS hubs & review ROI', 'Store Ops Lead', '14% Operating Margin']] },
        { h: 'Risk Register & Governance Controls', brief: 'Operational guardrails & escalation matrix', body: 'Proactive risk tracking ensures technology integration or vendor delays do not stall quarterly targets.', bullets: ['Weekly steerco dashboard tracking order OTIF >= 97%.', 'Automated COD risk scoring flagging high-RTO pincodes prior to dispatch.', 'Dual-sourcing backup packaging vendors to prevent festive stockouts.'] },
        { h: 'Conclusion & APA References', brief: 'Final verdict & academic citations', body: 'Combining digital convenience with physical store footprints delivers sustainable profitability without burning acquisition capital.', bullets: ['Kotler, P., & Keller, K. L. (2024). Marketing Management (16th ed.). Pearson.', 'Porter, M. E. (2008). The five competitive forces that shape strategy. HBR, 86(1).', 'Sign-Off: Approved for Academic & Executive Submission.'] }
      ]
    },
    {
      id: 'suite_word_business_plan',
      name: 'Complete Startup Business Plan (8 Pages)',
      category: 'Business & Reports',
      pages: 8,
      accent: '#0f2b46',
      tag: 'EXECUTIVE SUITE • 8 PAGES • INVESTOR READY',
      docTitle: 'Comprehensive Startup Business Plan (2026–2028)',
      subTitle: '8-page investor-ready business plan covering Market Opportunity, Product Architecture, GTM Funnel, 3-Year Financials & Funding Ask.',
      author: 'Founding Team • Strategy & Finance',
      desc: 'Full 8-page business plan with cover, problem/solution fit, TAM/SAM/SOM, revenue model, GTM strategy, team & 3-year projections.',
      execSummary: 'Building an ultra-fast, zero-backend productivity suite targeting students, SMBs and analysts — achieving 98% gross margins and 3.4x organic quarterly growth.',
      sections: [
        { h: 'Problem Gap & Market Timing', brief: 'Why now in 2026–27', body: 'Modern professionals and students demand instant browser collaboration without heavy desktop licenses or intrusive subscriptions.', bullets: ['High subscription fatigue across standalone document, spreadsheet and presentation suites.', 'Growing shift toward mobile-capable web tools with strict privacy guarantees.', 'Unmet local-language and task-first guidance for beginners.'] },
        { h: 'Product Suite & Competitive Advantage', brief: 'Core capabilities & moat', body: 'One unified client-side workspace uniting Docs, Sheets, and Slides with zero external API latency.', table: [['Pillar', 'Core Capability', 'User Benefit'], ['SOLMATES Docs', 'Multi-page A4 editing + live .DOCX', 'Zero formatting breakage'], ['SOLMATES Sheets', 'HyperFormula engine + Task Finder', 'No formula memorization'], ['SOLMATES Slides', 'Modern 16:9 themes + .PPTX export', 'Presentation ready in 5 mins']] },
        { h: 'Market Sizing (TAM / SAM / SOM)', brief: 'Addressable target segments', body: 'Bottom-up sizing focuses first on higher-education learners, coaching cohorts, and agile SMB finance teams.', table: [['Tier', 'Segment Description', 'Estimated Size', '3-Year Target'], ['TAM', 'Global Digital Productivity & EdTech', '180M+ Users', 'Broad Awareness'], ['SAM', 'India + APAC Students & SMB Analysts', '42M Active Users', 'Digital Organic'], ['SOM', 'University & Campus Communities', '4.5M Learners', '15% Active Share']] },
        { h: 'Business Model & Unit Economics', brief: 'Monetization tiers & margin profile', body: 'Freemium client-side execution keeps infrastructure near zero while generating high-margin campus and pro packs.', table: [['Revenue Stream', 'Price Point', 'Gross Margin', 'Conversion Target'], ['Freemium Core', '₹0', '98%', 'Organic Viral Loop'], ['Pro Career Pack', '₹499 / Year', '93%', '6.5% Free-to-Paid'], ['Institutional License', '₹1.8L / Year', '90%', '40 Colleges / Yr']] },
        { h: 'Go-To-Market (GTM) Growth Engine', brief: 'SEO, campus ambassadors & creator funnels', body: 'Acquisition prioritizes compounding organic templates, formula guides, and peer-shared documents.', bullets: ['Programmatic 100+ ready-to-edit document and Excel suites ranking for high-intent queries.', 'Campus ambassador demos driving high-trust exam-season adoption.', 'Zero-cost .DOCX / .XLSX / .PPTX watermark-free exports boosting word-of-mouth.'] },
        { h: '3-Year Financial Forecast', brief: 'Revenue, OpEx & break-even roadmap', body: 'Disciplined hiring and zero cloud database bloat enable rapid transition to operating profitability.', table: [['Metric', 'FY 2026', 'FY 2027E', 'FY 2028E'], ['Monthly Active Users', '45,000', '160,000', '420,000'], ['Annual Revenue', '₹68 Lakh', '₹2.8 Cr', '₹7.9 Cr'], ['EBITDA Margin', '-12%', '+14%', '+28%']] },
        { h: 'Leadership, Funding Ask & Sign-Off', brief: 'Use of funds & milestones', body: 'Seeking ₹4.5 Cr seed capital to accelerate engineering velocity, campus partnerships, and offline PWA capabilities.', bullets: ['45% Product & Offline Engine Engineering', '35% Campus Growth & Content Ecosystems', '20% Working Capital & Legal Compliance Reserve'] }
      ]
    },
    {
      id: 'suite_word_client_proposal',
      name: 'Agency Client Proposal & SOW Pack (7 Pages)',
      category: 'Marketing & Proposals',
      pages: 7,
      accent: '#e11d48',
      tag: 'CLIENT PROPOSAL • 7 PAGES • COMMERCIAL SOW',
      docTitle: 'Digital Growth & Brand Retainer Proposal',
      subTitle: 'Complete 7-page client pitch & Statement of Work (SOW) with discovery summary, deliverables scope, SLA, pricing tiers & contract sign-off.',
      author: 'Growth Agency Partner',
      desc: 'Ready-to-send 7-page client proposal & SOW covering discovery audit, channel strategy, sprint timeline, commercial pricing & legal acceptance.',
      execSummary: 'A 90-day integrated creative, paid media, and checkout conversion sprint designed to grow qualified revenue by 2.2x while trimming wasted acquisition spend by 25%.',
      sections: [
        { h: 'Discovery Audit & Client Goals', brief: 'Key observations from account review', body: 'Following our initial audit, three immediate bottlenecks are suppressing blended marketing ROI across paid search and social campaigns.', bullets: ['Creative fatigue setting in every 14 days on Meta static ads.', 'Mobile landing page bounce rate exceeding 58% prior to checkout.', 'Incomplete UTM attribution masking high-converting organic keywords.'] },
        { h: 'Proposed Scope of Services', brief: 'Channel-by-channel weekly cadence', body: 'Structured modular execution owned by a dedicated Strategist, Creative Lead, and Performance Buyer.', table: [['Track', 'Monthly Deliverables', 'Primary KPI'], ['Paid Social & Reels', '16 Creatives + Daily Bid Tuning', 'ROAS >= 4.2x'], ['Search & Shopping', 'Negative Keyword Hygiene + PMax Split', '-25% Blended CPA'], ['Landing Page CRO', '2 Speed & Checkout A/B Tests', '+1.5% CVR Lift']] },
        { h: '90-Day Sprint Delivery Timeline', brief: 'Week-by-week rollout milestones', body: 'Transparent sprint milestones ensure rapid time-to-value within the first 14 days.', table: [['Timeline', 'Milestone Focus', 'Client Approval Gate'], ['Weeks 1–2', 'Pixel, GA4 Server Events & Creative Kickoff', 'Tracking Audit Sign-Off'], ['Weeks 3–6', 'Launch New Hero Hooks + Retargeting Flows', 'Mid-Sprint KPI Review'], ['Weeks 7–12', 'Scale Winning Ad Sets & Q1 Planning', '90-Day QBR Summary']] },
        { h: 'Communication SLA & Governance', brief: 'Reporting cadence & response times', body: 'Dedicated weekly WhatsApp/Slack syncs paired with automated live performance dashboards.', bullets: ['Same-business-day (< 4 hr) response SLA on campaign adjustments.', 'Weekly Friday KPI scorecard summarizing spend, leads & ROAS.', '100% transparent ad account ownership retained directly by client.'] },
        { h: 'Commercial Investment & Packages', brief: 'Flexible retainer pricing options', body: 'Choose between Core Growth Pod or Full-Stack Brand Scale depending on monthly ad budget.', table: [['Package Tier', 'Monthly Fee', 'Scope Included', 'Lock-In'], ['Core Growth Pod', '₹85,000 / mo', 'Meta + Google Ads + Reporting', '3 Months'], ['Full-Stack Scale (Recommended)', '₹1,45,000 / mo', 'Paid + 16 Creatives + CRO Tests', '3 Months']] },
        { h: 'Terms, Payment & Formal Acceptance', brief: 'Invoice cycle & signature block', body: 'Invoices raised on the 1st of each month (Net-7 days). Either party may adjust scope with 30 days written notice. Client Signatory: _______________________  |  Agency Signatory: _______________________', callout: 'Includes complimentary Day-1 Pixel & Checkout Speed Audit upon signature.' }
      ]
    },
    {
      id: 'suite_word_prd_spec',
      name: 'Modern SaaS Product PRD Spec (7 Pages)',
      category: 'Business & Reports',
      pages: 7,
      accent: '#0284c7',
      tag: 'PRODUCT & TECH • 7 PAGES • ENGINEERING SPEC',
      docTitle: 'Product Requirements Document (PRD): V2 Workspace',
      subTitle: 'Modern engineering & product specification covering Problem, User Personas, Functional Specs, Non-Functional SLAs, Analytics & Launch Plan.',
      author: 'Product Management & Engineering',
      desc: 'Complete 7-page PRD covering problem statement, persona journeys, acceptance criteria table, API/local state specs, QA gates & rollout plan.',
      execSummary: 'Define architecture and acceptance criteria to ship 100% client-side multi-page document workspaces with sub-100ms UI responsiveness and zero backend server load.',
      sections: [
        { h: 'Target Personas & User Stories', brief: 'Who we are building for', body: 'Designed to empower both first-time college learners and seasoned analysts without steep learning curves.', table: [['Persona', 'Core Need', 'Acceptance Goal'], ['MBA Student', 'Open clean 8-page report & export DOCX', '< 60s to start editing'], ['Finance Analyst', 'Run multi-sheet Excel formulas offline', 'Zero formula errors'], ['Founder / Lead', 'Present modern 16:9 deck smoothly', '1-click Presenter Mode']] },
        { h: 'Functional Requirements Matrix', brief: 'P0 vs P1 scoped capabilities', body: 'Clear prioritization keeps release velocity high without compromising core editing reliability.', table: [['Req ID', 'Feature Specification', 'Priority', 'Verification'], ['REQ-01', 'Multi-page document breaks & DOCX export', 'P0 Must-Have', 'Automated E2E Pass'], ['REQ-02', 'Multi-sheet Excel engine with HyperFormula', 'P0 Must-Have', 'Cross-Sheet Check'], ['REQ-03', 'Modern 16:9 templates + .PPTX bridge', 'P0 Must-Have', 'Zero Console Errors']] },
        { h: 'Technical & Local-First Architecture', brief: 'IndexedDB, DOM hygiene & performance', body: 'All file parsing and rendering executes inside the user browser thread using sandboxed open libraries.', bullets: ['IndexedDB stores autosaved drafts cleanly with instant reload restoration.', 'XSS HTML sanitizer strips scripts/inline handlers on external import.', 'No paid external API tokens or server queues required.'] },
        { h: 'UI/UX, Accessibility & Mobile Rules', brief: 'Responsive breakpoints & keyboard shortcuts', body: 'Ribbons wrap cleanly across wide desktops and switch to scrollable touch toolbars below 768px.', bullets: ['Support Ctrl+S, Ctrl+Z, Ctrl+B/I/U, Ctrl+F across editors.', 'High-contrast light and dark modes synced with user preference.', 'Zero hidden off-screen buttons on 1280px+ screens.'] },
        { h: 'QA Matrix & Release Sign-Off Gate', brief: 'Test coverage before production deploy', body: 'Every release requires 100% pass across Chromium automated test suites before pushing live.', table: [['Test Layer', 'Scope Verified', 'Target Threshold'], ['Unit / Syntax', 'All data & bridge modules', '0 Syntax Errors'], ['E2E Functional', 'Ribbon buttons, templates, export', '100% Pass'], ['Visual Layout', 'Desktop 1440px & Mobile 390px', 'Zero Overflow']] },
        { h: 'Launch Rollout & Post-Launch Telemetry', brief: 'Cache busting & monitoring plan', body: 'Bump query asset versions (`?v=...`) and verify service worker cache invalidation before notifying users.', callout: 'Post-launch success target: >= 85% template-to-export completion rate.' }
      ]
    },
    {
      id: 'suite_word_employee_handbook',
      name: 'Company Employee Handbook (8 Pages)',
      category: 'HR & Letters',
      pages: 8,
      accent: '#059669',
      tag: 'PEOPLE OPS • 8 PAGES • CULTURE & POLICIES',
      docTitle: 'Employee Handbook & Workplace Culture Guide (2026)',
      subTitle: 'Complete 8-page HR handbook covering Mission, Hybrid Norms, Leave Policies, Compensation & Benefits, Code of Conduct & IT Security.',
      author: 'People Operations & Leadership',
      desc: 'Full 8-page modern HR handbook covering onboarding values, hybrid work norms, leave matrix, IT security, POSH compliance & sign-off.',
      execSummary: 'Welcome to our organization! This guide establishes transparent workplace standards, generous leave and learning benefits, and respectful collaboration across all teams.',
      sections: [
        { h: 'Mission, Values & Ways of Working', brief: 'How we collaborate every day', body: 'We optimize for high ownership, clear written thinking, and mutual respect rather than performative meetings.', bullets: ['Customer Obsession: Build features that genuinely save user hours.', 'Default to Clarity: Summarize decisions cleanly in shared docs.', 'Bias for Action: Ship small verified improvements every week.'] },
        { h: 'Hybrid Work & Core Collaboration Hours', brief: 'Schedule flexibility & async norms', body: 'Employees enjoy flexible mornings and evenings while keeping 11:00 AM – 4:00 PM IST synced for team collaboration.', table: [['Work Mode', 'Recommended Rhythm', 'Approval Process'], ['Hybrid Office (3 Days)', 'Tue / Wed / Thu Core Collaboration', 'Standard Team Norm'], ['Remote Days (2 Days)', 'Mon & Fri Deep-Focus Sprint', 'Calendar Status'], ['Work-From-Anywhere', 'Up to 15 Days / Year', 'Manager 1-Week Notice']] },
        { h: 'Paid Leave & Public Holiday Policy', brief: 'Annual, sick, parental & bereavement leave', body: 'Rested teams perform sustainably. All full-time team members accrue paid time off from Day 1.', table: [['Leave Category', 'Annual Entitlement', 'Carry Forward'], ['Privilege / Earned Leave', '18 Days / Year', 'Max 30 Days'], ['Casual & Wellness Leave', '8 Days / Year', 'No (Use Yearly)'], ['Parental Leave', '26 Weeks Maternity / 4 Weeks Paternity', 'Statutory Policy']] },
        { h: 'Compensation, Payroll & Upskilling', brief: 'Salary cycle, reimbursements & growth stipend', body: 'Salaries disburse on the last working day of each month alongside transparent tax TDS declarations.', bullets: ['₹25,000 annual learning & certification reimbursement budget.', '₹5,00,000 cashless family health insurance covering spouse, children & parents.', 'Annual merit & role review cycle every April.'] },
        { h: 'Information Security & Data Privacy', brief: 'Device hygiene & confidentiality standards', body: 'Protecting customer trust requires strict adherence to company credential and device security baselines.', bullets: ['Enable mandatory 2FA on all company email, GitHub, and cloud portals.', 'Never store customer PII or confidential financials on personal drives.', 'Report suspicious phishing links immediately to #security-help.'] },
        { h: 'Code of Conduct & Safe Workplace (POSH)', brief: 'Zero tolerance & grievance redressal', body: 'We maintain an inclusive, harassment-free environment under strict Internal Complaints Committee (ICC) oversight.', callout: 'Any workplace grievance can be reported confidentially with guaranteed 48-hour initial review.' },
        { h: 'Exit Clearance & Employee Acknowledgement', brief: 'Notice period & handbook sign-off', body: 'Please review and sign below confirming your commitment to these shared workplace principles. Employee Signature: _______________________  |  Date: ____________' }
      ]
    },
    {
      id: 'suite_word_career_kit',
      name: 'Complete 7-Page Career & ATS Resume Kit',
      category: 'Career & Resume',
      pages: 7,
      accent: '#2563eb',
      tag: 'CAREER ACCELERATOR • 7 PAGES • JOB SEEKER PACK',
      docTitle: 'Modern Job Seeker Portfolio, ATS CV & Interview Kit',
      subTitle: 'All-in-one 7-page job hunt kit: ATS Master Resume, Customized Cover Letter, LinkedIn Headline Formulas, Cold Outreach Scripts, STAR Answers & Offer Checklist.',
      author: 'Candidate Name • Career Toolkit 2026',
      desc: '7-page end-to-end job search pack: ATS Resume, Cover Letter, Recruiter Cold Emails, STAR Interview Prep, Thank You Note & Offer Evaluation.',
      execSummary: 'Replace messy scattered files with one structured career workbook engineered to pass ATS screeners and convert interviews into top-quartile offers.',
      sections: [
        { h: 'Page 2: Tailored Hiring Cover Letter', brief: 'High-impact 3-paragraph application letter', body: 'Customize company name and quantified win below before attaching alongside your PDF resume.', bullets: ['Hook: State exact role + why company mission resonates.', 'Proof: Highlight 1 quantified project (+35% efficiency or ₹ impact).', 'Close: Polite call-to-action requesting a 15-minute conversation.'] },
        { h: 'Page 3: Recruiter Cold Email & LinkedIn Scripts', brief: 'Copy-paste outreach templates', body: 'Short 75-word messages consistently generate 3x higher response rates than generic forwards.', table: [['Channel', 'Subject / Hook Line', 'Key Ask'], ['Cold Email to Hiring Lead', 'Quick idea on [Team Goal] + Analyst CV', '10-min intro call'], ['Alumni LinkedIn Note', 'Fellow [College] grad applying for [Role]', '2-min referral check'], ['Post-Apply Follow-Up', 'Following up: [Role Name] — [Your Name]', 'Confirm review']] },
        { h: 'Page 4: Top 5 Behavioral STAR Interview Bank', brief: 'Situation, Task, Action, Result notes', body: 'Prepare concrete numbers for leadership, conflict resolution, failure recovery, and tight deadlines.', table: [['Competency', 'Prompt Question', 'Metrics to Mention'], ['Ownership', 'Describe automating a manual broken workflow', '-40% manual hours'], ['Team Conflict', 'Resolving disagreement on project approach', 'Shipped 3 days early'], ['Failure Lesson', 'A mistake you caught and fixed fast', 'Added QA guardrails']] },
        { h: 'Page 5: Technical & Domain Checklist', brief: 'Role-specific readiness tracker', body: 'Verify hands-on fluency across Excel modeling, SQL queries, presentation storytelling, and case math.', bullets: ['PivotTables, XLOOKUP, SUMIFS & IFERROR mastery in Excel.', 'Clean 5-slide executive case summary storytelling.', 'Crisp 60-second "Tell me about yourself" pitch recorded & timed.'] },
        { h: 'Page 6: Same-Day Post-Interview Thank You Note', brief: 'Polite follow-up reinforcing value', body: 'Dear [Interviewer Name], Thank you for the insightful discussion today regarding the [Role Title] opening. I am excited to bring my analytical experience in [Skill] to help accelerate [Team Priority].', callout: 'Send within 4 hours of completing the interview loop.' },
        { h: 'Page 7: Offer Evaluation & Negotiation Sheet', brief: 'Compare Fixed CTC, Variable & Joining Bonus', body: 'Compare competing job offers objectively on In-Hand Pay, Learning Scope, Brand Value & Location Flexibility.', table: [['Component', 'Offer A', 'Offer B', 'Preference Note'], ['Fixed Base CTC', '₹9,50,000', '₹10,20,000', 'Higher fixed lowers risk'], ['Performance Bonus', '₹1,00,000', '₹80,000', 'Confirm payout history'], ['Location / Hybrid', '3 Days Office', 'Remote Flex', 'Calculate rent delta']] }
      ]
    },
    {
      id: 'suite_word_marketing_plan',
      name: 'Digital Marketing & Launch Playbook (7 Pages)',
      category: 'Marketing & Proposals',
      pages: 7,
      accent: '#db2777',
      tag: 'GROWTH PLAYBOOK • 7 PAGES • CAMPAIGN PLAN',
      docTitle: 'Integrated Digital Marketing & GTM Playbook (2026)',
      subTitle: 'Full 7-page campaign manual covering Buyer Personas, Messaging Pillars, Channel Budget, Content Calendar, Ad Hooks & Attribution KPIs.',
      author: 'Growth & Brand Marketing Team',
      desc: '7-page marketing strategy doc covering target personas, messaging matrix, channel mix, monthly content plan, A/B hooks & ROI benchmarks.',
      execSummary: 'Align SEO, creator demos, performance ads, and CRM email loops to scale qualified conversions by +140% while holding blended CAC under ₹220.',
      sections: [
        { h: 'Ideal Customer Personas (ICP)', brief: 'Demographics, pain points & buying triggers', body: 'Messaging wins when anchored around urgent user bottlenecks rather than generic feature lists.', table: [['Persona', 'Top Pain Point', 'Winning Value Hook'], ['MBA & College Students', 'Slow formatting before submission', '7-Page Templates Ready Now'], ['Working Analysts', 'Forgetting nested Excel syntax', 'Task-Based Formula Finder'], ['Startup Founders', 'Need pitch decks fast', 'Modern 8-Slide Decks']] },
        { h: 'Brand Voice & Messaging Matrix', brief: 'Headlines, tone & proof points', body: 'Maintain consistent clarity, speed, and zero-fluff practical utility across every landing page and ad.', bullets: ['Primary Tagline: Work Smarter. Export Anywhere. Zero Setup.', 'Tone: Crisp, empowering, beginner-friendly yet analyst-grade.', 'Proof Cue: Always pair claims with instant live preview.' ] },
        { h: 'Quarterly Channel Budget Allocation', brief: 'Spend split & target efficiency', body: 'Distribute budget proportionally toward compounding organic channels alongside measurable conversion retargeting.', table: [['Channel', 'Budget %', 'Primary Metric', 'Target Goal'], ['SEO & Resource Hubs', '35%', 'Organic Signups', '+180% YoY'], ['YouTube & Creators', '30%', 'Demo Clicks', '₹95 CPC/CPA'], ['Paid Search & Social', '20%', 'Direct Conversions', '4.2x ROAS'], ['Referral & Campus', '15%', 'Viral K-Factor', '0.35 K-Factor']] },
        { h: '30-Day Content & Social Calendar', brief: 'Reels, carousels & newsletter cadence', body: 'Consistent weekly distribution builds domain authority across LinkedIn, Instagram, and YouTube Shorts.', table: [['Week', 'LinkedIn Focus', 'Short Video Theme', 'Email Hook'], ['Week 1', 'Excel Mistake Fixes', '30s XLOOKUP Trick', 'New 8-Sheet Packs'], ['Week 2', 'ATS CV Myths Busted', 'Clean Resume Makeover', 'Career Kit Download'], ['Week 3', 'Startup Deck Mistakes', 'Bento Slide Design', '2026 PPT Themes']] },
        { h: 'Creative Ad Testing & CRO Rules', brief: 'Hook iteration & landing speed', body: 'Test 3 distinct opening hooks per campaign week and pause bottom-quartile variants every 72 hours.', bullets: ['Keep hero page load under 1.5s on 4G mobile networks.', 'Display real visual template previews above the fold.', 'Use clear single primary CTA button per fold.'] },
        { h: 'Measurement, UTMs & Weekly Review', brief: 'Dashboard governance & attribution', body: 'Review funnel conversion weekly from Impression -> Visit -> Editor Open -> File Export.', callout: 'Track UTM Source + Campaign cleanly across every external creator link.' }
      ]
    },
    {
      id: 'project_report',
      name: 'Summer Internship Project Report (8 Pages)',
      category: 'Academic & MBA',
      pages: 8,
      accent: '#1e3a8a',
      tag: 'UNIVERSITY SUBMISSION • 8 PAGES • SIP REPORT',
      docTitle: 'Summer Internship Project Report (SIP 2026)',
      subTitle: 'Complete 8-page formatted academic internship report with Declaration, Company Profile, Objectives, Research Design, Findings, Suggestions & Bibliography.',
      author: 'Student Name • Roll No: 2026-MBA-042',
      desc: 'Full 8-page university SIP format: Cover, Certificate/Declaration, Org Profile, Literature, Methodology, Data Analysis, Suggestions & References.',
      execSummary: '8-week summer internship study examining digital acquisition ROI, conversion drop-offs, and practical retention levers across 150 sampled customer cohorts.',
      sections: [
        { h: 'Declaration & Internship Certificate', brief: 'Authenticity & faculty guide sign-off', body: 'I hereby declare that this Summer Internship Project Report is an original piece of work carried out under the supervision of my Faculty Guide and Industry Mentor during the 8-week training period.', bullets: ['Organization: Horizon Solutions Pvt. Ltd.', 'Duration: May 15, 2026 – July 15, 2026', 'Signature of Student: _______________  |  Faculty Guide: _______________'] },
        { h: 'Organization Profile & Industry Overview', brief: 'Company business model & products', body: 'Overview of company market presence, core product verticals, target customer segments, and competitive positioning in India.', table: [['Parameter', 'Organization Particulars'], ['Registered Name', 'Horizon Solutions Pvt. Ltd.'], ['Core Vertical', 'B2B Analytics & Digital SaaS'], ['Key Markets', 'Delhi NCR, Mumbai, Bengaluru']] },
        { h: 'Research Objectives & Problem Scope', brief: 'Primary & secondary study objectives', body: 'Narrow focus on actionable commercial metrics ensured findings remained directly usable by the host team.', bullets: ['Measure cost per qualified lead across organic, referral & paid channels.', 'Identify top 3 friction points causing checkout or form abandonment.', 'Recommend practical workflow optimizations backed by cohort data.'] },
        { h: 'Research Methodology & Sample Design', brief: 'Primary survey + CRM data analysis', body: 'Descriptive research combining structured questionnaire responses (n = 150) with internal 90-day funnel logs.', table: [['Design Element', 'Specification'], ['Research Approach', 'Descriptive & Quantitative'], ['Sample Size', 'n = 150 Respondents (Random Stratified)'], ['Analytical Tools', 'Excel PivotTables, Correlation & Regression']] },
        { h: 'Data Analysis & Empirical Findings', brief: 'Key observations & quantitative insights', body: 'Quantified patterns clearly demonstrated higher repeat engagement from guided onboarding vs cold paid traffic.', table: [['Acquisition Source', 'Share of Leads', '30-Day Retention', 'Cost Index'], ['Organic & Search', '42%', '68%', 'Low (1.0x)'], ['Peer Referral', '28%', '74%', 'Lowest (0.7x)'], ['Paid Social Ads', '30%', '41%', 'High (2.8x)']] },
        { h: 'Practical Recommendations to Organization', brief: 'Actionable improvements suggested', body: 'Three phased initiatives presented to the Industry Mentor during final internship evaluation.', bullets: ['Introduce interactive product walkthroughs within the first 60 seconds.', 'Launch campus/peer referral incentives to lower blended CAC by 22%.', 'Automate weekly cohort drop-off alerts in Excel MIS tracker.'] },
        { h: 'Conclusion & Bibliography', brief: 'Key takeaways & reference list', body: 'The 8-week internship bridged classroom management frameworks with real-world operational analytics.', bullets: ['Malhotra, N. K. (2020). Marketing Research: An Applied Orientation. Pearson.', 'Company Internal MIS & Cohort Dashboards (May–July 2026).'] }
      ]
    },
    {
      id: 'suite_word_legal_pack',
      name: 'Freelance & SaaS Legal Contract Pack (7 Pages)',
      category: 'Legal & Compliance',
      pages: 7,
      accent: '#7c3aed',
      tag: 'LEGAL SUITE • 7 PAGES • CONTRACT & NDA',
      docTitle: 'Master Service Agreement (MSA), Scope & Mutual NDA Pack',
      subTitle: 'Structured 7-page legal template bundle covering MSA Parties, Deliverables SLA, Payment & Late Fee, IP Assignment, Mutual Confidentiality, Termination & Execution.',
      author: 'Legal & Commercial Operations',
      desc: '7-page professional commercial contract bundle: Definitions, Scope & SLA, Fees & Milestones, IP Ownership, Confidentiality NDA, Liability & Signatures.',
      execSummary: 'Clean, plain-English 7-page Master Service Agreement + Confidentiality clauses ready to customize for consulting, agency, software, and freelance engagements.',
      sections: [
        { h: 'Scope of Services & Change Orders', brief: 'Deliverables & revision limits', body: 'Provider shall perform the consulting or software deliverables specified in Schedule A. Any material additions outside original scope require a written Change Order signed by both parties.', bullets: ['Includes up to 2 consolidated revision rounds per milestone.', 'Client feedback window: within 5 business days of submission.', 'Source files delivered upon final milestone settlement.'] },
        { h: 'Fees, Invoicing & Payment Terms', brief: 'Milestones, taxes & overdue interest', body: 'Transparent payment schedule linking project progression to timely invoice settlement.', table: [['Milestone', 'Share Due', 'Trigger Event'], ['Project Kickoff Deposit', '40%', 'Upon Agreement Signing'], ['Mid-Sprint UAT Build', '30%', 'Demo & Staging Sign-Off'], ['Final Handover', '30%', 'Final Asset Delivery']] },
        { h: 'Intellectual Property & License Rights', brief: 'Work-for-hire assignment upon payment', body: 'Upon full receipt of all undisputed fees, all custom project deliverables created exclusively under this Agreement shall vest in Client. Provider retains rights to pre-existing generic libraries and tooling.', callout: 'IP transfer becomes effective strictly upon settlement of 100% of invoiced fees.' },
        { h: 'Mutual Confidentiality & Non-Disclosure (NDA)', brief: '3-year confidentiality covenant', body: 'Both Parties agree to hold proprietary business plans, pricing, source code, and customer records in strict confidence using reasonable security standards.', bullets: ['Confidentiality obligation survives termination for three (3) years.', 'Excludes publicly available information or legally mandated disclosures.'] },
        { h: 'Warranties, Liability Cap & Termination', brief: 'Notice period & dispute resolution', body: 'Either Party may terminate for convenience upon 14 days written notice, settling fees for work completed pro-rata. Aggregate liability under this Agreement shall not exceed total fees paid in the preceding 3 months.', bullets: ['Governing Law & Jurisdiction: New Delhi / Home State Courts, India.'] },
        { h: 'Execution & Formal Signature Block', brief: 'Schedule A summary & dual signatures', body: 'IN WITNESS WHEREOF, the Parties have executed this Agreement as of the Effective Date set forth above.', table: [['Party', 'For Client Organization', 'For Service Provider'], ['Authorized Name', '_______________________', '_______________________'], ['Designation', '_______________________', '_______________________'], ['Signature & Date', '_______________________', '_______________________']] }
      ]
    },
    {
      id: 'business_report',
      name: 'Annual Company Impact & Financial Report (7 Pages)',
      category: 'Business & Reports',
      pages: 7,
      accent: '#0f766e',
      tag: 'ANNUAL REPORT • 7 PAGES • EXECUTIVE REVIEW',
      docTitle: 'Annual Performance, Financial & ESG Impact Report',
      subTitle: 'Full 7-page executive report covering CEO Letter, Highlights Scorecard, Revenue & Margin Breakdown, Product Milestones, Sustainability & FY27 Outlook.',
      author: 'Executive Leadership & Finance',
      desc: '7-page corporate annual review: CEO Briefing, Headline KPIs, Segment Revenue Table, Product Releases, ESG Impact, Risk Controls & Outlook.',
      execSummary: 'Delivered +38% year-over-year revenue expansion alongside 20.4% operating margins, zero external debt, and 94% net enterprise customer retention.',
      sections: [
        { h: 'Leadership Briefing & Strategic Wins', brief: 'CEO review of fiscal highlights', body: 'This year marked a decisive inflection point as disciplined unit economics and self-serve product adoption drove record organic growth across all four regions.', bullets: ['Expanded active organizational accounts from 265 to 362 (+36.6%).', 'Reduced cloud hosting spend per user by 58% via browser-native tooling.', 'Achieved 94% annual renewal rate across core subscription cohorts.'] },
        { h: 'Financial Performance Scorecard', brief: 'Q-o-Q revenue, gross margin & EBITDA', body: 'Consistent top-line acceleration paired with disciplined operating leverage improved net cash generation every quarter.', table: [['Metric', 'FY25 Actual', 'FY26 Actual', 'YoY Change'], ['Gross Revenue', '₹1.42 Cr', '₹1.96 Cr', '+38.0%'], ['Gross Margin %', '76.4%', '82.1%', '+570 bps'], ['Operating Margin', '15.8%', '20.4%', '+460 bps']] },
        { h: 'Segment & Regional Growth Analysis', brief: 'North, West, South & Digital split', body: 'Strong adoption in university hubs and mid-market enterprises fueled balanced geographic diversification.', table: [['Cluster / Segment', 'FY26 Revenue', 'Share %', 'YoY Growth'], ['North & NCR Cluster', '₹68.5 L', '35%', '+41%'], ['West (Mumbai/Pune)', '₹54.8 L', '28%', '+34%'], ['South (BLR/Hyd/Chn)', '₹49.0 L', '25%', '+39%'], ['East & Online Direct', '₹23.7 L', '12%', '+32%']] },
        { h: 'Product Innovation & Customer Trust', brief: 'Shipped capabilities & NPS score', body: 'Launched unified Docs, Sheets, and Slides studios running completely in-browser with real native Office export fidelity.', callout: 'Customer Net Promoter Score (NPS) rose +14 points year-over-year to +58.' },
        { h: 'Sustainability, Community & Governance', brief: 'CSR scholarships & green compute', body: 'Client-side computing inherently lowers data-center energy draw while institutional partnerships unlocked free access for 5,000+ students.', bullets: ['Zero critical data security incidents or statutory audit penalties.', '100% vendor compliance and digital invoice reconciliation.'] },
        { h: 'FY 2027 Strategic Priorities & Outlook', brief: '3 bold bets for upcoming year', body: 'Entering the next fiscal year with strong liquidity to expand multi-page industry templates, mobile offline support, and institutional partnerships.', table: [['FY27 Pillar', 'Target Objective', 'Executive Owner'], ['Self-Serve Velocity', '250K+ Monthly Active Users', 'Growth & Product'], ['Enterprise Readiness', '50 Campus & SME Partners', 'Enterprise Sales'], ['Operational Excellence', 'Maintain >= 22% EBITDA', 'Finance & Ops']] }
      ]
    }
  ];

  const TEMPLATES = WORD_SUITE_SPECS.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    pages: s.pages,
    isMultiPagePack: true,
    desc: s.desc,
    html: buildMultiPageWordSuite(s)
  })).concat([
    {
      id: 'ats_resume',
      name: 'ATS-Friendly Single-Page Resume',
      category: 'Career & Resume',
      desc: 'Clean single-column ATS format with Skills, Experience, Projects, and Education.',
      html: `<h1 style="text-align:center;">AARAV SHARMA</h1>
<p style="text-align:center;">New Delhi, India &nbsp;•&nbsp; +91-98XXXXXX10 &nbsp;•&nbsp; aarav.sharma@email.com &nbsp;•&nbsp; linkedin.com/in/aarav</p>
<h2>Career Summary</h2>
<p>Results-driven MBA (Finance &amp; Analytics) candidate with hands-on experience in financial modeling, Excel MIS automation, and market research.</p>
<h2>Core Competencies</h2>
<p><strong>Skills:</strong> Financial Analysis, Advanced Excel, PowerPoint Presentations, SQL, Market Research, Stakeholder Reporting</p>
<h2>Work &amp; Internship Experience</h2>
<h3>Business Analyst Intern — Apex Consulting Pvt. Ltd. (May 2026 – Jul 2026)</h3>
<ul>
  <li>Automated weekly MIS sales trackers in Excel, reducing manual reporting effort by 35%.</li>
  <li>Built KPI dashboards tracking regional conversion rates and gross margins across 4 zones.</li>
</ul>
<h2>Education</h2>
<table>
  <thead><tr><th>Degree / Program</th><th>Institution</th><th>Year</th><th>Score</th></tr></thead>
  <tbody>
    <tr><td>MBA (General / Finance)</td><td>University Business School</td><td>2025–2027</td><td>8.6 CGPA</td></tr>
    <tr><td>B.Com (Honours)</td><td>Delhi University (SOL)</td><td>2022–2025</td><td>74%</td></tr>
  </tbody>
</table>`
    },
    {
      id: 'cover_letter',
      name: 'Professional Cover Letter',
      category: 'Career & Resume',
      desc: 'Ready-to-send job application letter with quantified impact paragraphs.',
      html: `<p><strong>Aarav Sharma</strong><br>New Delhi, India<br>aarav.sharma@email.com &nbsp;|&nbsp; +91-98XXXXXX10</p>
<p><strong>Date:</strong> December 15, 2026</p>
<p><strong>To:</strong> The Hiring Manager<br><strong>Company Name:</strong> Horizon Analytics India Pvt. Ltd.</p>
<h2>Application for Business Analyst Role</h2>
<p>Dear Hiring Manager,</p>
<p>I am writing to express my keen interest in the Business Analyst position at Horizon Analytics. With my MBA specialization in analytics and proven track record building automated MIS dashboards and business case decks, I am confident I can contribute immediately to your operations team.</p>
<p>During my recent internship, I analyzed customer churn cohorts across 12,000 accounts and identified pricing leaks that helped improve retention by 9%.</p>
<p>Thank you for considering my application. I welcome the opportunity to discuss how my analytical skills align with your goals.</p>
<p>Sincerely,<br><strong>Aarav Sharma</strong></p>`
    },
    {
      id: 'meeting_minutes',
      name: 'Meeting Minutes (MoM)',
      category: 'Office & Operations',
      desc: 'Attendees, agenda decisions, and owner-wise Action Items tracker table.',
      html: `<h1>Minutes of Meeting (MoM)</h1>
<p><strong>Meeting Title:</strong> Product &amp; Semester Launch Sync &nbsp;|&nbsp; <strong>Date:</strong> December 15, 2026</p>
<p><strong>Attendees:</strong> Operations Lead, Content Team, Design Lead, QA Lead</p>
<h2>Key Decisions Taken</h2>
<ul>
  <li>Finalized client-side Office tools roll-out schedule without adding backend server load.</li>
  <li>Approved unified mobile navigation standards across all studio tools.</li>
</ul>
<h2>Action Items &amp; Ownership</h2>
<table>
  <thead><tr><th>Task</th><th>Owner</th><th>Deadline</th><th>Status</th></tr></thead>
  <tbody>
    <tr><td>Complete UAT testing on mobile</td><td>QA Team</td><td>Dec 18, 2026</td><td>In Progress</td></tr>
    <tr><td>Publish quick-start user guides</td><td>Content Team</td><td>Dec 20, 2026</td><td>Scheduled</td></tr>
  </tbody>
</table>`
    },
    {
      id: 'formal_letter',
      name: 'Formal Official Letter',
      category: 'Office & Operations',
      desc: 'Standard official application / request letter for college or workplace.',
      html: `<p>From,<br><strong>Student / Employee Name</strong><br>Roll No / Employee ID: 2026-0412</p>
<p>Date: December 15, 2026</p>
<p>To,<br><strong>The Head of Department / HR Manager</strong><br>Organization / Institution Name</p>
<h3>Subject: Request for Official Bonafide / Experience Certificate</h3>
<p>Respected Sir/Madam,</p>
<p>With due respect, I wish to request an official certificate confirming my enrollment/tenure for the academic session 2026–2027, required for verification purposes.</p>
<p>I shall remain grateful for your kind assistance at your earliest convenience.</p>
<p>Yours faithfully,<br><strong>(Signature)</strong></p>`
    },
    {
      id: 'research_apa',
      name: 'Research Paper Outline (APA)',
      category: 'Academic & MBA',
      desc: 'Abstract, Literature Review, Hypothesis, Data Analysis & APA References.',
      html: `<h1 style="text-align:center;">Impact of AI Productivity Tools on Student Learning Outcomes</h1>
<p style="text-align:center;"><em>Department of Management Studies</em></p>
<h2>Abstract</h2>
<p>Concise 150-word overview covering study purpose, sample demographics, empirical tests, and primary findings.</p>
<h2>1. Literature Review</h2>
<p>Synthesize prior empirical studies (2020–2026) examining classroom adoption of browser-based digital workspaces.</p>
<h2>2. Hypotheses</h2>
<ul>
  <li><strong>H1:</strong> Structured template workflows significantly reduce formatting time.</li>
  <li><strong>H2:</strong> Guided formula/document assistants improve assignment quality scores.</li>
</ul>
<h2>References (APA Format)</h2>
<p>Author, A. A. (2025). Digital workspaces in higher education. <em>Journal of Educational Technology</em>, 18(2), 45–62.</p>`
    },
    {
      id: 'study_notes',
      name: 'Exam Study & Revision Notes',
      category: 'Academic & MBA',
      desc: 'Clean exam summary layout with definitions, formulas, comparison table & takeaways.',
      html: `<h1>Unit 3 Revision Notes: Financial &amp; Cost Accounting</h1>
<div class="wd-callout"><strong>Exam Quick Tip:</strong> Focus heavily on Break-Even Point, Contribution Margin, and Variance formulas for 15-mark case questions.</div>
<h2>1. Key Definitions &amp; Formulas</h2>
<ul>
  <li><strong>Contribution Margin:</strong> Selling Price per Unit − Variable Cost per Unit</li>
  <li><strong>Break-Even Point (Units):</strong> Fixed Costs ÷ Contribution per Unit</li>
</ul>
<h2>2. Marginal vs. Absorption Costing</h2>
<table>
  <thead><tr><th>Basis</th><th>Marginal Costing</th><th>Absorption Costing</th></tr></thead>
  <tbody>
    <tr><td>Fixed Overheads</td><td>Treated as Period Cost</td><td>Charged to Product Units</td></tr>
    <tr><td>Decision Making</td><td>Ideal for short-term pricing</td><td>Used for statutory reporting</td></tr>
  </tbody>
</table>`
    },
    {
      id: 'business_proposal',
      name: 'Quick Client Project Quote',
      category: 'Business & Reports',
      desc: 'Scope of work, deliverables timeline, commercial pricing table & sign-off.',
      html: `<h1>Project Scope &amp; Commercial Proposal</h1>
<p><strong>Client:</strong> Acme Retail Solutions &nbsp;|&nbsp; <strong>Valid Until:</strong> January 15, 2027</p>
<h2>1. Scope of Deliverables</h2>
<ul>
  <li>End-to-end spreadsheet automation, standardized reporting templates, and staff training.</li>
</ul>
<h2>2. Commercial Estimate</h2>
<table>
  <thead><tr><th>Deliverable Item</th><th>Timeline</th><th>Fee (INR)</th></tr></thead>
  <tbody>
    <tr><td>Phase 1: Audit &amp; Template Design</td><td>Week 1</td><td>₹15,000</td></tr>
    <tr><td>Phase 2: Dashboard Setup &amp; Handover</td><td>Week 2</td><td>₹12,000</td></tr>
    <tr><th>Total Project Investment</th><th>2 Weeks</th><th>₹27,000</th></tr>
  </tbody>
</table>`
    }
  ]);

  // Expand to 100 distinct ready-to-edit Word templates across 7 categories
  const WORD_EXTRA_SPECS = [
    // Academic & MBA (15)
    ['mba_finance_case', 'MBA Corporate Finance Case', 'Academic & MBA', 'WACC, Capital Budgeting NPV/IRR decision analysis report.', 'report', ['Executive Objective', 'Capital Structure & WACC', 'NPV Sensitivity & Decision']],
    ['mba_marketing_plan', 'MBA Marketing STP Plan', 'Academic & MBA', 'Segmentation, Targeting, Positioning & 4Ps Go-To-Market brief.', 'report', ['Segmentation & Persona', 'Positioning Matrix', '4Ps Execution Plan']],
    ['mba_ob_case', 'OB & HRM Case Analysis', 'Academic & MBA', 'Organizational behavior conflict resolution & leadership framework.', 'report', ['Behavioral Root Cause', 'Motivation Theories Applied', 'HR Action Plan']],
    ['mba_supply_chain', 'Supply Chain Audit Report', 'Academic & MBA', 'Lead time reduction, EOQ policy & logistics bottleneck memo.', 'report', ['Current Bottlenecks', 'EOQ & Safety Stock', 'Supplier SLA Roadmap']],
    ['lit_review_matrix', 'Literature Review Paper', 'Academic & MBA', 'Compare 10 journal papers by methodology, gap & citation.', 'table_doc', ['Author & Year', 'Research Focus', 'Key Finding']],
    ['synopsis_proposal', 'M.Phil / MBA Dissertation Synopsis', 'Academic & MBA', 'Title, problem statement, hypothesis, sample & chapter plan.', 'report', ['Introduction & Gap', 'Objectives & Hypothesis', 'Sampling & Methodology']],
    ['lab_practical', 'Technical Lab Practical Record', 'Academic & MBA', 'Aim, Apparatus/Software, Procedure Steps, Output & Viva notes.', 'checklist', ['Objective & Tools', 'Execution Steps', 'Conclusion & Observation']],
    ['assignment_econ', 'Managerial Economics Assignment', 'Academic & MBA', 'Demand elasticity, market structure & pricing equilibrium writeup.', 'report', ['Market Structure Overview', 'Elasticity Findings', 'Pricing Recommendation']],
    ['assignment_blaw', 'Business Law Case Brief', 'Academic & MBA', 'Facts, Legal Issues, Statutory Provisions & Court Holding.', 'report', ['Material Facts', 'Applicable Act & Sections', 'Judgment & Precedent']],
    ['seminar_abstract', 'Conference / Seminar Abstract', 'Academic & MBA', '300-word academic abstract, keywords & JEL classifications.', 'report', ['Research Background', 'Empirical Approach', 'Key Takeaways']],
    ['internship_log', 'Weekly Internship Diary Log', 'Academic & MBA', 'Week-by-week task log, mentor feedback & skill learnings.', 'table_doc', ['Week', 'Assigned Task', 'Learning Outcome']],
    ['viva_qa_notes', 'Comprehensive Viva Q&A Sheet', 'Academic & MBA', 'Prepare 10 structured viva defense answers for project review.', 'checklist', ['Topic Justification', 'Methodology Defense', 'Limitations & Scope']],
    ['book_review', 'Business Book Critical Review', 'Academic & MBA', 'Author thesis, key frameworks, strengths & practical relevance.', 'report', ['Core Thesis Summary', 'Strengths & Examples', 'Critical Assessment']],
    ['scholarship_sop', 'Statement of Purpose (SOP)', 'Academic & MBA', 'Structured academic journey, goals & university fit essay.', 'letter', ['The Admissions Committee', 'Statement of Purpose for Graduate Program', 'Academic passion and long-term impact goals']],
    ['lor_academic', 'Faculty Recommendation Letter', 'Academic & MBA', 'Formal academic letter of recommendation praising research.', 'letter', ['To Whom It May Concern', 'Letter of Recommendation for Student', 'Strong endorsement of academic rigor and leadership']],

    // Career & Resume (15)
    ['resume_fresher_tech', 'B.Tech / MCA Fresher Resume', 'Career & Resume', 'Projects-first clean ATS resume for software & data roles.', 'resume', ['PRIYA NAIR', 'B.Tech CS • Full-Stack & Python • Bengaluru']],
    ['resume_finance', 'Chartered / Finance Analyst CV', 'Career & Resume', 'Financial modeling, Tally, GST & Valuation focused ATS resume.', 'resume', ['ROHAN MEHTA', 'MBA Finance • Valuation, Excel Modeling & Audit']],
    ['resume_marketing', 'Digital Marketing Specialist CV', 'Career & Resume', 'Performance marketing, SEO, ROAS & content campaign resume.', 'resume', ['ANANYA ROY', 'Performance Marketer • Meta Ads, Google Analytics & SEO']],
    ['resume_hr', 'HR Generalist & Talent CV', 'Career & Resume', 'Recruitment, onboarding, payroll compliance & HRBP resume.', 'resume', ['SIMRAN KAUR', 'HR Specialist • Talent Acquisition, HRIS & Compliance']],
    ['resume_ops', 'Operations & Supply Chain CV', 'Career & Resume', 'Six Sigma, inventory KPIs & vendor logistics resume.', 'resume', ['VIKRAM JOSHI', 'Operations Lead • Six Sigma, ERP & Logistics']],
    ['resume_sales', 'B2B Enterprise Sales Resume', 'Career & Resume', 'Quota attainment, pipeline growth & key account closing CV.', 'resume', ['KABIR DAS', 'Account Executive • 125% Quota Attainment & B2B SaaS']],
    ['biodata_indian', 'Standard Job Bio-Data Format', 'Career & Resume', 'Traditional personal, educational & experience bio-data sheet.', 'table_doc', ['Field', 'Details', 'Remarks']],
    ['cover_internship', 'Summer Internship Cover Letter', 'Career & Resume', 'Concise student cover letter highlighting coursework & projects.', 'letter', ['Campus Hiring Team', 'Application for Summer Analyst Internship', 'Enthusiastic student bringing analytical Excel & presentation skills']],
    ['cold_email_hr', 'Recruiter Cold Outreach Message', 'Career & Resume', 'Short value-driven LinkedIn / Email pitch for open roles.', 'letter', ['Hiring Lead', 'Quick Question Regarding Open Analyst Role', '3-line quantified pitch requesting a 10-minute chat']],
    ['thankyou_interview', 'Post-Interview Thank You Note', 'Career & Resume', 'Polite same-day follow-up reinforcing role fit.', 'letter', ['Interview Panel', 'Thank You — Analyst Interview Today', 'Reiterating enthusiasm and thanking the team for their time']],
    ['resignation_letter', 'Formal Resignation Letter', 'Career & Resume', 'Professional 2-week / 60-day notice resignation with handover.', 'letter', ['Reporting Manager & HR', 'Notice of Resignation & Last Working Day', 'Grateful reflection and commitment to smooth transition']],
    ['offer_accept', 'Job Offer Acceptance Letter', 'Career & Resume', 'Formal confirmation of joining date and compensation terms.', 'letter', ['HR Manager', 'Formal Acceptance of Employment Offer', 'Confirming acceptance and joining readiness']],
    ['promotion_req', 'Annual Appraisal & Role Pitch', 'Career & Resume', 'Self-review achievements justifying compensation/role upgrade.', 'report', ['Key Year Wins', 'Quantified Impact', 'Next Role Readiness']],
    ['portfolio_bio', 'Speaker & Consultant Bio Sheet', 'Career & Resume', '150-word third-person professional profile for events.', 'report', ['Executive Biography', 'Advisory Focus Areas', 'Speaking Highlights']],
    ['reference_list', 'Professional References Sheet', 'Career & Resume', 'Clean contact list of 3 academic/workplace referees.', 'table_doc', ['Referee Name', 'Designation & Org', 'Email / Phone']],

    // Business & Reports (16)
    ['annual_report', 'Annual Company Impact Report', 'Business & Reports', 'Yearly revenue milestones, customer wins & strategic outlook.', 'report', ['CEO Message', 'Financial Highlights', 'FY27 Outlook']],
    ['brd_doc', 'Business Requirements Doc (BRD)', 'Business & Reports', 'Scope, functional requirements, stakeholders & acceptance.', 'report', ['Project Scope', 'Functional Requirements', 'Sign-Off Criteria']],
    ['prd_spec', 'Product Requirements Doc (PRD)', 'Business & Reports', 'Problem, user stories, KPIs, UX wireframes & rollout plan.', 'report', ['Problem Statement', 'User Stories & Acceptance', 'Launch Metrics']],
    ['feasibility_study', 'New Venture Feasibility Study', 'Business & Reports', 'Market demand, technical feasibility, capex & ROI payback.', 'report', ['Market Demand Analysis', 'Technical & Ops Plan', 'Break-Even Verdict']],
    ['competitor_audit', 'Competitor Benchmarking Memo', 'Business & Reports', 'Feature-by-feature pricing & positioning comparison.', 'table_doc', ['Competitor', 'Pricing Tier', 'Core Differentiator']],
    ['quarterly_okr', 'Quarterly OKR Planning Sheet', 'Business & Reports', 'Company Objectives & measurable Key Results tracker.', 'table_doc', ['Objective', 'Key Result Target', 'Owner']],
    ['board_memo', 'Board of Directors Briefing', 'Business & Reports', 'Confidential strategic decision memo for board vote.', 'report', ['Decision Requested', 'Financial Options', 'Risk Mitigation']],
    ['due_diligence', 'Startup Due Diligence Checklist', 'Business & Reports', 'Corporate, IP, Tax, HR & Financial audit document tracker.', 'checklist', ['Corporate & MCA Filings', 'Financial Statements Audit', 'IP & Contracts Verification']],
    ['risk_register', 'Enterprise Risk Assessment Doc', 'Business & Reports', 'Identify probability, impact severity & mitigation owner.', 'table_doc', ['Risk Event', 'Severity', 'Mitigation Action']],
    ['sales_playbook', 'B2B Sales Discovery Playbook', 'Business & Reports', 'Discovery questions, objection handling & closing scripts.', 'checklist', ['Discovery Call Questions', 'Common Pricing Objections', 'Next-Step Close']],
    ['client_qbr', 'Client Success Quarterly Review', 'Business & Reports', 'Usage ROI delivered, tickets resolved & Q+1 growth plan.', 'report', ['Value Delivered This Quarter', 'Adoption Health Score', 'Next Quarter Roadmap']],
    ['press_release', 'Official Product Press Release', 'Business & Reports', 'Headline, Dateline, Quote, Product Value & Media Contact.', 'report', ['Headline Announcement', 'Executive Quote', 'About the Company & Contact']],
    ['case_study_b2b', 'Customer Success Case Study', 'Business & Reports', 'Challenge -> Solution -> Quantified Business Outcome story.', 'report', ['Customer Challenge', 'Implemented Solution', 'Measurable ROI Results']],
    ['crisis_comms', 'Incident & Crisis Response Memo', 'Business & Reports', 'Transparent customer apology, root cause & preventive fix.', 'report', ['What Happened', 'Immediate Customer Action', 'Long-Term Safeguards']],
    ['merger_memo', 'Post-Merger Integration Plan', 'Business & Reports', 'Day-1 IT, HR, Brand & Finance unification priorities.', 'checklist', ['Day-1 Communications', 'Systems & Payroll Sync', '30-Day Culture Integration']],
    ['franchise_pitch', 'Franchise Opportunity Prospectus', 'Business & Reports', 'Investment outlay, space norms, royalty & payback timeline.', 'table_doc', ['Capital Component', 'Estimated Cost', 'Payback Note']],

    // HR & Letters (15)
    ['offer_letter', 'Standard Employee Offer Letter', 'HR & Letters', 'Formal appointment offer detailing CTC, role, probation & start.', 'letter', ['Candidate Name', 'Offer of Employment — Full-Time Role', 'Compensation breakup, reporting date and terms attached']],
    ['experience_cert', 'Employee Experience Certificate', 'HR & Letters', 'Official relieving & tenure verification letter on letterhead.', 'letter', ['To Whom It May Concern', 'Service & Experience Certificate', 'Confirming dates of employment and exemplary conduct']],
    ['warning_letter', 'HR Performance Warning Memo', 'HR & Letters', 'Formal PIP / attendance notice documenting improvement plan.', 'letter', ['Employee Name', 'Formal Performance Improvement Notice', '30-day review milestones and support expectations']],
    ['internship_cert', 'Internship Completion Certificate', 'HR & Letters', 'Verify project contribution and 8-week summer training.', 'letter', ['To Whom It May Concern', 'Certificate of Internship Completion', 'Acknowledging successful project delivery']],
    ['leave_app', 'Official Leave Request Letter', 'HR & Letters', 'Request casual/medical leave with interim coverage owner.', 'letter', ['Reporting Manager', 'Application for 3 Days Leave', 'Handover completed cleanly prior to leave dates']],
    ['wfh_policy', 'Hybrid & Remote Work Policy', 'HR & Letters', 'Core overlap hours, SLA response & security norms.', 'checklist', ['Core Collaboration Hours', 'Data Security Requirements', 'Expense & Equipment Policy']],
    ['posh_policy', 'Workplace Code of Conduct & POSH', 'HR & Letters', 'Zero-tolerance harassment policy & grievance committee steps.', 'report', ['Policy Scope', 'Reporting Channels', 'Committee Review SLA']],
    ['appraisal_letter', 'Annual Increment & Promotion Letter', 'HR & Letters', 'Recognize top ratings and communicate revised CTC.', 'letter', ['Team Member', 'Annual Compensation Revision & Promotion', 'Commending achievements and detailing updated pay']],
    ['termination_notice', 'Formal Termination / Severance Doc', 'HR & Letters', 'Compliant notice detailing final settlement & asset return.', 'letter', ['Employee Name', 'Notice of Separation & Full & Final Settlement', 'Company asset return checklist and F&F timeline']],
    ['relieving_letter', 'Official Relieving Acceptance', 'HR & Letters', 'Confirm exit clearance completion & last working date.', 'letter', ['Outgoing Employee', 'Relieving & Clearance Confirmation', 'Acknowledging smooth handover and clearance']],
    ['bonus_memo', 'Festive Bonus Announcement Memo', 'HR & Letters', 'Internal HR circular announcing Diwali / annual bonus.', 'letter', ['All Team Members', 'Annual Festive Bonus Circular', 'Eligibility schedule and disbursement date']],
    ['shift_notice', 'Office Timing / Holiday Circular', 'HR & Letters', 'Inform employees of upcoming holiday calendar & shifts.', 'table_doc', ['Occasion / Holiday', 'Date', 'Office Status']],
    ['job_desc_analyst', 'Job Description (Business Analyst)', 'HR & Letters', 'Responsibilities, must-have SQL/Excel skills & perks.', 'report', ['Role Overview', 'Key Responsibilities', 'Required Skills']],
    ['exit_interview', 'Employee Exit Interview Form', 'HR & Letters', 'Structured feedback prompts covering role, manager & culture.', 'table_doc', ['Dimension', 'Rating (1-5)', 'Open Feedback']],
    ['attendance_memo', 'Punctuality & Leave Policy Notice', 'HR & Letters', 'Remind staff of biometric check-in & half-day grace rules.', 'letter', ['All Employees', 'Updated Attendance & Leave Guidelines', 'Grace window and regularisation workflow']],

    // Legal & Compliance (12)
    ['nda_mutual', 'Mutual Non-Disclosure Agreement', 'Legal & Compliance', 'Standard mutual confidentiality clauses & 3-year survival.', 'report', ['Confidential Information Definition', 'Permitted Use & Exclusions', 'Term & Jurisdiction']],
    ['service_contract', 'Freelance Service Agreement', 'Legal & Compliance', 'Scope, payment milestones, IP ownership & termination.', 'report', ['Scope & Deliverables', 'Payment Terms & Late Fee', 'Intellectual Property Assignment']],
    ['rent_agreement', 'Residential Rental Draft Notice', 'Legal & Compliance', '11-month lease essentials: rent, deposit, lock-in & notice.', 'report', ['Premises & Monthly Rent', 'Security Deposit Rules', 'Notice Period & Maintenance']],
    ['mou_college', 'Institutional / College MoU Draft', 'Legal & Compliance', 'Memorandum of Understanding for training/campus drives.', 'report', ['Purpose of Partnership', 'Mutual Responsibilities', 'Duration & Signatories']],
    ['vendor_sla', 'Vendor Master Service SLA', 'Legal & Compliance', 'Uptime guarantees, penalty credits & support escalation.', 'table_doc', ['SLA Metric', 'Guaranteed Target', 'Penalty / Credit']],
    ['privacy_notice', 'Website Privacy Policy Draft', 'Legal & Compliance', 'Data collected, local processing disclosure & user rights.', 'report', ['Information Handling', 'Browser Local Storage', 'Contact & Grievance Officer']],
    ['terms_service', 'SaaS Terms & Conditions Draft', 'Legal & Compliance', 'User license, acceptable use, liability cap & governing law.', 'report', ['License Grant', 'Limitation of Liability', 'Governing Law']],
    ['ip_assignment', 'IP Assignment & Invention Deed', 'Legal & Compliance', 'Assign work-for-hire deliverables cleanly to client.', 'report', ['Assigned Works', 'Consideration & Waiver', 'Execution Block']],
    ['refund_policy', 'Digital Course Refund Policy', 'Legal & Compliance', 'Clear eligibility window, processing SLA & exceptions.', 'checklist', ['7-Day Eligibility Rule', 'Non-Refundable Downloads', 'Support Email Escalation']],
    ['affidavit_self', 'General Self-Declaration Format', 'Legal & Compliance', 'Clean sworn declaration template for college/govt forms.', 'letter', ['Concerned Authority', 'Self-Declaration Certificate', 'Solemnly affirming accuracy of submitted records']],
    ['consent_letter', 'Parent / Guardian Consent Form', 'Legal & Compliance', 'Official trip, industrial visit or event permission slip.', 'letter', ['The Principal / Coordinator', 'Guardian Consent for Industrial Visit', 'Granting full permission and emergency contact details']],
    ['grievance_letter', 'Formal Consumer Complaint Letter', 'Legal & Compliance', 'Demand resolution/refund citing order ID & 14-day timeline.', 'letter', ['Grievance Officer', 'Formal Complaint — Order Resolution Required', 'Detailing defect timeline and requesting replacement']],

    // Marketing & Proposals (9)
    ['social_calendar', 'Monthly Social Content Calendar', 'Marketing & Proposals', 'Plan Instagram, LinkedIn & YouTube posts with CTA goals.', 'table_doc', ['Week / Platform', 'Topic Hook', 'Target CTA']],
    ['brand_brief', 'Creative & Brand Design Brief', 'Marketing & Proposals', 'Target audience, tone of voice, colors & deliverables.', 'report', ['Campaign Objective', 'Brand Tone & Visuals', 'Deliverables & Dates']],
    ['seo_audit_doc', 'On-Page SEO Audit Report', 'Marketing & Proposals', 'Title tags, Core Web Vitals, internal links & keyword gaps.', 'table_doc', ['URL / Section', 'Issue Found', 'Recommended Fix']],
    ['sponsorship_deck', 'College Fest Sponsorship Pitch', 'Marketing & Proposals', 'Title, Gold & Silver sponsor deliverables for brand partners.', 'table_doc', ['Sponsor Tier', 'Contribution', 'Brand Benefits']],
    ['email_newsletter', 'Monthly Community Newsletter', 'Marketing & Proposals', 'Top updates, featured student win & upcoming webinars.', 'report', ['Month Headline', 'Featured Resource', 'Upcoming Dates']],
    ['webinar_invite', 'Corporate Webinar Invite Memo', 'Marketing & Proposals', 'Speaker bio, 3 takeaways, date/time & registration link.', 'report', ['Why Attend', 'Speaker Spotlight', 'Agenda & Registration']],
    ['ad_copy_sheet', 'Ad Copy & Hook Variations Doc', 'Marketing & Proposals', 'Primary text, headline & CTA options for A/B split testing.', 'table_doc', ['Variant', 'Headline Hook', 'Call To Action']],
    ['partner_pitch', 'B2B Co-Marketing Proposal', 'Marketing & Proposals', 'Joint webinar, newsletter swap & shared lead goals.', 'report', ['Mutual Value Proposition', 'Campaign Timeline', 'Lead Sharing Terms']],
    ['event_runsheet', 'Live Event Minute-by-Minute Sheet', 'Marketing & Proposals', 'Track speaker slots, AV cues & emcee announcements.', 'table_doc', ['Time Slot', 'Segment', 'Lead Owner']],

    // Personal & Productivity (8)
    ['weekly_planner', 'Weekly Time-Block Study Plan', 'Personal & Productivity', 'Organize Monday–Sunday deep work, classes & revision goals.', 'table_doc', ['Day', 'Morning Priority', 'Evening Review']],
    ['exam_checklist', 'Final Exam Day Master Checklist', 'Personal & Productivity', 'Admit card, stationery, formula sheet & sleep schedule.', 'checklist', ['Documents & ID Verification', 'High-Yield Formula Revision', 'Stationery & Logistics']],
    ['travel_itinerary', '5-Day Trip & Travel Itinerary', 'Personal & Productivity', 'Day-wise flights, hotel check-in, sights & emergency contacts.', 'table_doc', ['Day', 'Transport & Stay', 'Planned Activities']],
    ['habit_journal', '30-Day Habit & Reflection Log', 'Personal & Productivity', 'Weekly gratitude, wins, bottlenecks & next-week focus.', 'report', ['Biggest Win This Week', 'Key Bottleneck to Fix', 'Top 3 Priorities Next Week']],
    ['reading_notes', 'Non-Fiction Book Summary Notes', 'Personal & Productivity', 'Capture top 5 quotes, core chapters & action items.', 'report', ['Author Central Idea', 'Top Actionable Habits', 'Favorite Quotes']],
    ['diet_meal_plan', '7-Day Balanced Meal Planner', 'Personal & Productivity', 'Breakfast, lunch, snack & high-protein dinner plan.', 'table_doc', ['Day', 'Breakfast / Lunch', 'Dinner']],
    ['home_checklist', 'Apartment Move-In Checklist', 'Personal & Productivity', 'Verify utilities, Wi-Fi, meter reading & inventory photos.', 'checklist', ['Electricity & Water Check', 'Rent Deed & Inventory', 'Broadband & Keys']],
    ['project_retro', 'Sprint Retrospective Notes Doc', 'Personal & Productivity', 'What went well, what slowed us down & action owners.', 'report', ['What Worked Well', 'Friction Points', 'Next Sprint Experiments']]
  ];

  function buildGeneratedWordHtml(spec) {
    const [, name, category, desc, kind, parts] = spec;
    if (kind === 'resume') {
      return `<h1 style="text-align:center;">${esc(parts[0])}</h1>
<p style="text-align:center;">${esc(parts[1])} &nbsp;|&nbsp; +91-98XXXXXX10 &nbsp;|&nbsp; email@example.com</p>
<h2>Career Profile</h2><p>${esc(desc)} Ready to contribute measurable impact from Day 1.</p>
<h2>Core Skills</h2><p><strong>Key Tools:</strong> Domain Execution, Excel Analytics, Stakeholder Reporting, Documentation</p>
<h2>Experience &amp; Highlights</h2><ul><li>Delivered quantified results across cross-functional projects and KPI reviews.</li><li>Automated recurring reporting tasks and improved accuracy across key deliverables.</li></ul>`;
    }
    if (kind === 'letter') {
      return `<p><strong>Date:</strong> December 15, 2026</p>
<p><strong>To:</strong> ${esc(parts[0])}</p>
<h3>Subject: ${esc(parts[1])}</h3>
<p>Dear Sir/Madam,</p>
<p>${esc(parts[2])}. Please find all relevant particulars summarized below for your kind review and approval.</p>
<p>Thank you for your time and consideration.</p>
<p>Sincerely,<br><strong>Authorized Name / Signature</strong></p>`;
    }
    if (kind === 'table_doc') {
      return `<h1>${esc(name)}</h1>
<p><strong>Category:</strong> ${esc(category)} &nbsp;|&nbsp; <strong>Date:</strong> December 2026</p>
<div class="wd-callout"><strong>Purpose:</strong> ${esc(desc)}</div>
<table><thead><tr><th>${esc(parts[0])}</th><th>${esc(parts[1])}</th><th>${esc(parts[2])}</th></tr></thead>
<tbody>
  <tr><td>Item / Entry 01</td><td>Primary Record Details</td><td>Verified</td></tr>
  <tr><td>Item / Entry 02</td><td>Secondary Deliverable</td><td>In Progress</td></tr>
  <tr><td>Item / Entry 03</td><td>Final Review &amp; Closure</td><td>Scheduled</td></tr>
</tbody></table>`;
    }
    if (kind === 'checklist') {
      return `<h1>${esc(name)}</h1>
<p><strong>Department / Track:</strong> ${esc(category)}</p>
<div class="wd-callout"><strong>Overview:</strong> ${esc(desc)}</div>
<h2>Action Checklist</h2>
<ul>
  <li>[ ] <strong>Phase 1:</strong> ${esc(parts[0])}</li>
  <li>[ ] <strong>Phase 2:</strong> ${esc(parts[1])}</li>
  <li>[ ] <strong>Phase 3:</strong> ${esc(parts[2])}</li>
</ul>`;
    }
    return `<div style="border-top:5px solid #1d4ed8;padding-top:12px;">
<p style="font-size:11px;font-weight:700;letter-spacing:1.2px;color:#1d4ed8;text-transform:uppercase;">${esc(category)} • 2026–27 STANDARD FORMAT</p>
<h1>${esc(name)}</h1>
</div>
<p><strong>Category:</strong> ${esc(category)} &nbsp;|&nbsp; <strong>Prepared With:</strong> SOLMATES Docs</p>
<div class="wd-callout"><strong>Executive Summary:</strong> ${esc(desc)}</div>
<h2>1. ${esc(parts[0])}</h2><p>Document core background, baseline context, and primary drivers clearly for stakeholders.</p>
<h2>2. ${esc(parts[1])}</h2><p>Present structured findings, quantitative benchmarks, and comparative analysis.</p>
<h2>3. ${esc(parts[2])}</h2><ol><li>Actionable recommendation with measurable target outcome.</li><li>Clear timeline owner and review checkpoint.</li></ol>
<h2>4. Action Plan &amp; Milestone Matrix</h2>
<table><thead><tr><th>Workstream</th><th>Owner</th><th>Timeline</th><th>Status</th></tr></thead><tbody>
  <tr><td>${esc(parts[0])}</td><td>Project Lead</td><td>Week 1</td><td>Completed</td></tr>
  <tr><td>${esc(parts[1])}</td><td>Analysis Team</td><td>Week 2</td><td>In Progress</td></tr>
  <tr><td>${esc(parts[2])}</td><td>Decision Sign-Off</td><td>Week 3</td><td>Scheduled</td></tr>
</tbody></table>`;
  }

  WORD_EXTRA_SPECS.forEach((spec) => {
    TEMPLATES.push({
      id: spec[0],
      name: spec[1],
      category: spec[2],
      desc: spec[3],
      html: buildGeneratedWordHtml(spec)
    });
  });

  const ASSISTANT_TASKS = [
    {
      id: 'task_resume_summary',
      title: 'Write an ATS-Friendly Resume Summary',
      category: 'Career & Resume',
      keywords: 'resume cv summary fresher job ats biodata',
      why: 'Recruiters scan the top 5 lines in 6 seconds. A tight 2-sentence summary highlighting domain + quantifiable skill beats generic objectives.',
      tip: 'Use action verbs + tools + measurable outcome. Avoid tables or photos in ATS resumes.',
      insertHtml: '<h2>Professional Summary</h2><p>Detail-oriented MBA graduate with practical expertise in Excel modeling, business reporting, and cross-functional coordination. Proven ability to turn raw data into clear executive insights.</p>'
    },
    {
      id: 'task_exec_summary',
      title: 'Add Executive Summary Box for MBA Report',
      category: 'Academic & MBA',
      keywords: 'executive summary mba assignment report intro callout hinglish',
      why: 'Case reports and assignments always score higher when an evaluator sees the core conclusion upfront inside a clean callout box.',
      tip: 'Keep it under 80 words: Context + Core Finding + Recommendation.',
      insertHtml: '<div class="wd-callout"><strong>Executive Summary:</strong> This analysis evaluates operational bottlenecks, quantifies cost-saving opportunities (~15%), and recommends a phased 90-day implementation roadmap.</div>'
    },
    {
      id: 'task_swot_table',
      title: 'Insert Clean 2x2 SWOT Analysis Table',
      category: 'Business & Strategy',
      keywords: 'swot strengths weaknesses opportunities threats matrix table',
      why: 'A 2x2 bordered table presents strategic analysis cleanly in both DOCX exports and PDF printouts.',
      tip: 'Keep 2–3 crisp bullet points inside each quadrant instead of long paragraphs.',
      insertHtml: '<h2>SWOT Analysis</h2><table><thead><tr><th>Strengths</th><th>Weaknesses</th></tr></thead><tbody><tr><td>• Strong customer trust<br>• Lean cost structure</td><td>• Limited regional brand recall<br>• Manual reporting gaps</td></tr><tr><th>Opportunities</th><th>Threats</th></tr><tr><td>• Growing digital adoption<br>• B2B institutional tie-ups</td><td>• Price wars from competitors<br>• Regulatory compliance shifts</td></tr></tbody></table>'
    },
    {
      id: 'task_formal_letter',
      title: 'Format Formal Application / Request Letter',
      category: 'Letters & Office',
      keywords: 'letter application leave certificate request official patra',
      why: 'Follows classic Indian corporate and university standard formatting with From, Date, To, bold Subject line, and Sign-off.',
      tip: 'Bold the Subject line so administrative officers can route your request quickly.',
      insertHtml: '<p><strong>Date:</strong> December 15, 2026</p><p><strong>To,</strong><br>The Head / HR Manager</p><p><strong>Subject:</strong> Request for Official Approval / Documentation</p><p>Respected Sir/Madam,</p><p>I am writing to formally request your consideration regarding the subject mentioned above. Kindly grant approval at your earliest convenience.</p><p>Yours sincerely,<br><strong>Your Name</strong></p>'
    },
    {
      id: 'task_apa_citation',
      title: 'Insert APA 7th Edition References Section',
      category: 'Academic & MBA',
      keywords: 'reference bibliography apa citation research paper assignment',
      why: 'Academic submissions require consistent Author (Year) ordering with italicized journal/book titles.',
      tip: 'Always sort reference entries alphabetically by the first author’s surname.',
      insertHtml: '<h2>References</h2><p>Kotler, P., &amp; Keller, K. L. (2022). <em>Marketing Management</em> (16th ed.). Pearson Education.</p><p>Porter, M. E. (2008). The five competitive forces that shape strategy. <em>Harvard Business Review</em>, 86(1), 78–93.</p>'
    },
    {
      id: 'task_mom_table',
      title: 'Add Meeting Action Items & Owners Table',
      category: 'Letters & Office',
      keywords: 'meeting minutes mom action items tracker office',
      why: 'Turns unstructured meeting notes into clear accountability with Task, Owner, Due Date, and Status columns.',
      tip: 'Assign exactly one owner name per row for zero ambiguity.',
      insertHtml: '<h2>Action Items Tracker</h2><table><thead><tr><th>Action Item</th><th>Owner</th><th>Target Date</th><th>Status</th></tr></thead><tbody><tr><td>Finalize quarterly report draft</td><td>Finance Lead</td><td>Dec 20, 2026</td><td>Pending</td></tr><tr><td>Share client onboarding deck</td><td>Account Manager</td><td>Dec 22, 2026</td><td>In Progress</td></tr></tbody></table>'
    },
    {
      id: 'task_comparison_table',
      title: 'Compare Options (Pros vs Cons / Feature Matrix)',
      category: 'Business & Strategy',
      keywords: 'compare difference between table pros cons distinction',
      why: 'Exam answers and business memos read much faster when comparisons sit side-by-side in a structured table.',
      tip: 'Put the comparison parameter in column 1 for instant readability.',
      insertHtml: '<h2>Comparative Analysis</h2><table><thead><tr><th>Parameter</th><th>Option A</th><th>Option B</th></tr></thead><tbody><tr><td>Initial Cost</td><td>Low</td><td>Medium</td></tr><tr><td>Scalability</td><td>Moderate</td><td>High</td></tr><tr><td>Recommendation</td><td>Short-term pilot</td><td>Long-term scale</td></tr></tbody></table>'
    },
    {
      id: 'task_cover_block',
      title: 'Create Assignment Cover Header Block',
      category: 'Academic & MBA',
      keywords: 'cover page front page assignment title student roll number',
      why: 'Cleanly centers title, course code, roll number, and submission date before a Page Break.',
      tip: 'Insert a Page Break right after this block so Section 1 starts cleanly on Page 2.',
      insertHtml: '<h1 style="text-align:center;">ASSIGNMENT SUBMISSION</h1><p style="text-align:center;"><strong>Subject:</strong> ______________________<br><strong>Submitted By:</strong> Student Name &nbsp;|&nbsp; <strong>Roll No:</strong> ________<br><strong>Semester:</strong> ________ &nbsp;|&nbsp; <strong>Date:</strong> December 2026</p><hr class="wd-page-break">'
    },
    {
      id: 'task_signature_block',
      title: 'Insert Official Signature & Date Sign-Off',
      category: 'Letters & Office',
      keywords: 'signature declaration sign off approval stamp',
      why: 'Provides a clean dual-column or aligned sign-off area for declarations, contracts, and letters.',
      tip: 'Keep Name and Designation clearly labeled under the signature line.',
      insertHtml: '<p><strong>Declaration:</strong> I hereby declare that the information stated above is true and accurate to the best of my knowledge.</p><table><tbody><tr><td><strong>Place:</strong> ____________<br><strong>Date:</strong> ____________</td><td style="text-align:right;"><br><br>_________________________<br><strong>Authorized Signatory</strong></td></tr></tbody></table>'
    },
    {
      id: 'task_invoice_table',
      title: 'Insert Fee / Invoice Billing Breakdown Table',
      category: 'Business & Strategy',
      keywords: 'bill invoice gst price quote payment table',
      why: 'Useful for quick freelance invoices, student event budgets, or vendor quotes inside Word.',
      tip: 'Always clearly mention tax/GST status in the summary row.',
      insertHtml: '<h2>Billing Summary</h2><table><thead><tr><th>Description</th><th>Qty</th><th>Rate (₹)</th><th>Amount (₹)</th></tr></thead><tbody><tr><td>Consulting / Design Service</td><td>1</td><td>10,000</td><td>10,000</td></tr><tr><td>Documentation &amp; Training</td><td>1</td><td>5,000</td><td>5,000</td></tr><tr><th colspan="3" style="text-align:right;">Total Payable</th><th>₹15,000</th></tr></tbody></table>'
    }
  ];

  const GENERATORS = [
    {
      id: 'gen_letterhead',
      name: 'Custom Organization Letterhead',
      fields: [
        { key: 'org', label: 'Company / College Name', placeholder: 'e.g. SOLMATES Consulting Group' },
        { key: 'sub', label: 'Department / Address / Email', placeholder: 'e.g. New Delhi | contact@example.com' },
        { key: 'subject', label: 'Document Subject Line', placeholder: 'e.g. Project Approval Memo' }
      ],
      buildHtml: (v) => `<h1 style="text-align:center; margin-bottom:4px;">${esc(v.org || 'Organization Name')}</h1><p style="text-align:center; color:#475569; margin-bottom:14px;">${esc(v.sub || 'City • Phone • Email')}</p><hr><p><strong>Subject:</strong> ${esc(v.subject || 'Official Communication')}</p>`
    },
    {
      id: 'gen_table',
      name: 'Custom Table Builder (Rows × Columns)',
      fields: [
        { key: 'rows', label: 'Number of Data Rows', placeholder: '3' },
        { key: 'cols', label: 'Number of Columns', placeholder: '3' },
        { key: 'headers', label: 'Comma-separated Headers', placeholder: 'Item, Owner, Status' }
      ],
      buildHtml: (v) => {
        const r = Math.min(15, Math.max(1, parseInt(v.rows, 10) || 3));
        const headers = (v.headers || 'Column 1, Column 2, Column 3').split(',').map((s) => s.trim()).filter(Boolean);
        const c = Math.min(8, Math.max(1, parseInt(v.cols, 10) || headers.length || 3));
        let thead = '<thead><tr>';
        for (let j = 0; j < c; j++) thead += '<th>' + esc(headers[j] || ('Col ' + (j + 1))) + '</th>';
        thead += '</tr></thead>';
        let tbody = '<tbody>';
        for (let i = 0; i < r; i++) {
          tbody += '<tr>';
          for (let j = 0; j < c; j++) tbody += '<td>Data ' + (i + 1) + '.' + (j + 1) + '</td>';
          tbody += '</tr>';
        }
        return '<table>' + thead + tbody + '</tbody></table>';
      }
    },
    {
      id: 'gen_apa',
      name: 'APA Citation Generator',
      fields: [
        { key: 'author', label: 'Author (Last, F. M.)', placeholder: 'Sharma, R.' },
        { key: 'year', label: 'Publication Year', placeholder: '2026' },
        { key: 'title', label: 'Article / Book Title', placeholder: 'Modern Financial Strategy' },
        { key: 'source', label: 'Journal / Publisher', placeholder: 'Pearson / HBR' }
      ],
      buildHtml: (v) => `<p>${esc(v.author || 'Author, A.')} (${esc(v.year || '2026')}). <em>${esc(v.title || 'Title of Work')}</em>. ${esc(v.source || 'Publisher')}.</p>`
    },
    {
      id: 'gen_callout',
      name: 'Highlighted Callout / Key Takeaway Box',
      fields: [
        { key: 'label', label: 'Box Title', placeholder: 'Key Takeaway' },
        { key: 'body', label: 'Message Text', placeholder: 'Write important point or summary here...' }
      ],
      buildHtml: (v) => `<div class="wd-callout"><strong>${esc(v.label || 'Note')}:</strong> ${esc(v.body || 'Important insight goes here.')}</div>`
    }
  ];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  const LEARN_TOPICS = [
    { level: 'Beginner', title: 'Word Workspace & Formatting Essentials', time: '5 min', summary: 'Using Headings (H1/H2/H3), Bold/Italic/Underline, alignment, and line spacing properly instead of spamming Enter/Spacebar.', points: ['Always use H1/H2 headings instead of just making normal text bigger — it converts cleanly into Word Outline & PDF bookmarks.', 'Avoid multiple spaces for alignment; use alignment buttons or borderless layout tables.', 'Use Ctrl+B (Bold), Ctrl+I (Italic), Ctrl+U (Underline), Ctrl+Z (Undo).'] },
    { level: 'Beginner', title: 'Bullet Lists vs Numbered Lists', time: '4 min', summary: 'When to use bullets (unordered ideas) versus numbered steps (processes, rankings, timelines).', points: ['Use numbered lists for sequential instructions or ranked recommendations.', 'Use concise bullets (1–2 lines max) for executive reports.', 'Press Tab/Shift+Tab or click List icons cleanly.'] },
    { level: 'Intermediate', title: 'Tables & Structured Layouts', time: '6 min', summary: 'Present financial figures, comparisons, and schedules in clean responsive tables.', points: ['Keep column headers bold and concise.', 'Right-align numbers/currency if possible for fast vertical scanning.', 'Use Add Row / Add Column tools to expand existing tables smoothly.'] },
    { level: 'Intermediate', title: 'ATS-Compliant Resume Formatting', time: '7 min', summary: 'Why single-column Word documents pass Applicant Tracking Systems better than heavy graphic PDFs.', points: ['Use standard headings: Experience, Education, Skills.', 'Export cleanly to .DOCX or text-selectable PDF (Print to PDF).', 'Avoid putting critical job titles inside images.'] },
    { level: 'Intermediate', title: 'Page Breaks, Find & Replace & Print/PDF', time: '5 min', summary: 'Control where new chapters begin without hitting Enter 15 times.', points: ['Insert a true Page Break before major new sections.', 'Use Find & Replace before submission to update company names, dates, or fix typos globally.', 'Preview A4 output with Zoom and Export PDF via clean print layout.'] },
    { level: 'Advanced', title: 'MBA Report & Academic Citation Standards', time: '8 min', summary: 'Structure executive reports cleanly using Executive Summary callouts, SWOT matrices, and APA references.', points: ['Start with an Executive Summary callout box summarizing findings.', 'Support claims with comparison tables and clean APA references.', 'Always save a backup .DOCX file locally via Download .DOCX.'] }
  ];

  const QUIZ_MCQS = [
    { level: 'Beginner', q: 'Which shortcut undoes your most recent edit in SOLMATES Docs?', options: ['Ctrl + Z', 'Ctrl + X', 'Ctrl + P', 'Ctrl + F'], answer: 0, exp: 'Ctrl + Z (Cmd + Z on Mac) undoes the last editing action immediately.' },
    { level: 'Beginner', q: 'What is the cleanest way to start Chapter 2 on a brand-new page?', options: ['Press Enter 25 times', 'Insert a Page Break', 'Change font size to 1', 'Use spaces'], answer: 1, exp: 'Inserting a Page Break forces the next section onto a new page regardless of earlier edits.' },
    { level: 'Intermediate', q: 'Why are Heading tags (H1, H2, H3) better than only increasing font size on plain paragraphs?', options: ['They create structured document hierarchy for DOCX export & readability', 'They delete tables', 'They lower file size only', 'They disable printing'], answer: 0, exp: 'H1/H2/H3 export as standard document Heading styles in .DOCX files.' },
    { level: 'Intermediate', q: 'Which open standard file format allows editing your document directly across desktop & web document tools?', options: ['.DOCX', '.JPG', '.MP3', '.EXE'], answer: 0, exp: '.DOCX is the open Office Open XML standard for editable documents.' },
    { level: 'Intermediate', q: 'For an ATS (Applicant Tracking System) resume, which practice is BEST?', options: ['Using clear section headings and selectable text', 'Putting your entire resume inside one JPEG image', 'Using 6 decorative fonts', 'Hiding white invisible keywords'], answer: 0, exp: 'ATS software parses selectable headings and text reliably.' },
    { level: 'Advanced', q: 'Where are documents auto-saved when you click Save in SOLMATES Docs?', options: ['Locally in your browser IndexedDB', 'On an external public server', 'Inside browser cookies only', 'On email servers'], answer: 0, exp: 'SOLMATES Docs runs 100% client-side using browser IndexedDB with zero server upload.' }
  ];

  const QUIZ_CHALLENGES = [
    {
      id: 'wchal_1',
      title: 'Challenge 1: Create an Executive Report Heading + Table',
      instruction: 'Switch to Document Editor, ensure there is at least one Heading 1 (H1) AND at least one Table in the document, then click Check Answer.',
      check: (el) => {
        const hasH1 = !!el.querySelector('h1') && el.querySelector('h1').innerText.trim().length > 2;
        const hasTable = !!el.querySelector('table tr');
        return { passed: hasH1 && hasTable, msg: hasH1 && hasTable ? 'Great! Found both H1 heading and structured table.' : 'Make sure the document contains an H1 heading and at least one Table.' };
      }
    },
    {
      id: 'wchal_2',
      title: 'Challenge 2: Write at least 30 Words with Bold Emphasis',
      instruction: 'Type or insert content so the document has at least 30 words and includes bold text (<strong> / <b>), then check.',
      check: (el) => {
        const words = (el.innerText || '').trim().split(/\s+/).filter(Boolean).length;
        const hasBold = !!el.querySelector('strong, b');
        return { passed: words >= 30 && hasBold, msg: `Words: ${words}/30, Bold present: ${hasBold ? 'Yes' : 'No'}.` };
      }
    }
  ];

  global.WordData = {
    TEMPLATES,
    ASSISTANT_TASKS,
    GENERATORS,
    LEARN_TOPICS,
    QUIZ_MCQS,
    QUIZ_CHALLENGES
  };
})(window);
