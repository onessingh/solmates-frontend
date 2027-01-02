// Share-preview HTML for Solmates database/tool links (Vercel function).
// WhatsApp/Telegram crawlers read og:title / og:description / og:image from
// the first HTML response (no JS), so the tags are set here from the link
// itself: semester + category + folder path + item name, e.g.
//   Semester 3 • One-Shot Notes • Core Courses •
//   BUSINESS ETHICS AND SUSTAINABILITY • TRINETRA
// The preview image is our own /api/og-image card (no external service).
const fs = require('fs');
const path = require('path');

const CATEGORY = {
  notes: ['Notes', 'notes'], pyqs: ['PYQs', 'pyqs'],
  oneshot: ['One-Shot Notes', 'notes'],
  professor: ['Professor Lecture PPTs', 'notes'],
  youtube: ['YouTube Videos', 'video'], elearning: ['E-Books', 'item'],
  'recorded-class': ['Recorded Classes', 'video'],
  'hc-notes': ['Healthcare Notes', 'notes'],
  'hc-pyqs': ['Healthcare PYQs', 'pyqs'],
  'hc-oneshot': ['Healthcare One-Shot Notes', 'notes'],
  'hc-elearning': ['Healthcare E-Books', 'item'],
  'hc-recorded-class': ['Healthcare Recorded Classes', 'video'],
  'hc-professor': ['Healthcare Professor PPTs', 'notes'],
  'hc-youtube': ['Healthcare YouTube Videos', 'video'],
};

const TOOL = {
  sheets: 'Solmates Sheets', excel: 'Solmates Sheets',
  docs: 'Solmates Docs', word: 'Solmates Docs',
  slides: 'Solmates Slides', powerpoint: 'Solmates Slides',
  design: 'Solmates Design Studio',
};

// Real details for the Office tools, shown in preview + image.
const TOOL_INFO = {
  sheets: 'Spreadsheets with formulas, templates and charts for marks, budgets and MBA assignments.',
  excel: 'Spreadsheets with formulas, templates and charts for marks, budgets and MBA assignments.',
  docs: 'Write assignments, reports and letters with ready templates, then download and submit.',
  word: 'Write assignments, reports and letters with ready templates, then download and submit.',
  slides: 'Make class presentations with student templates, present full screen or download.',
  powerpoint: 'Make class presentations with student templates, present full screen or download.',
  design: 'Posters, social posts, certificates and animated Reels from thousands of free templates.',
};

// page param -> static HTML file served with injected preview tags.
const PAGE_FILES = {
  view: ['database', '_view.html'],
  'pdf-viewer': ['database', '_pdf-viewer.html'],
  player: ['database', 'player.html'],
  'video-viewer': ['database', 'video-viewer.html'],
  'youtube-content': ['database', '_youtube-content.html'],
  'folder-content': ['database', '_folder-content.html'],
  'elearning-subjects': ['database', 'elearning-subjects.html'],
  sheets: ['tools', 'office', 'sheets.html'],
  excel: ['tools', 'office', 'sheets.html'],
  docs: ['tools', 'office', 'docs.html'],
  word: ['tools', 'office', 'docs.html'],
  slides: ['tools', 'office', 'slides.html'],
  powerpoint: ['tools', 'office', 'slides.html'],
  design: ['tools', 'office', 'design', 'index.html'],
};

function first(v) { return Array.isArray(v) ? v[0] : v; }

function clean(s) {
  return String(s || '')
    .replace(/\[(?:TIMER|LOCK)[^\]]*\]/gi, '')
    .replace(/\s+/g, ' ').trim();
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Semester • Section • Group • Subject • Item, de-duplicated.
// Sources: ?path= (database view), ?folder= (pdf viewer), then the
// semester/category/name the link itself carries (older links).
function hierarchy(q, semLabel, catLabel, title) {
  const raw = first(q.path) || first(q.folder) || '';
  let segs = String(raw).split(/\s*(?:\/|>|•|\|)\s*/)
    .map(clean).filter(Boolean);
  const drop = new Set(['solmates', 'database', 'sol database', 'home']);
  if (semLabel) drop.add(semLabel.toLowerCase());
  if (catLabel) drop.add(catLabel.toLowerCase());
  segs = segs.filter(x =>
    !drop.has(x.toLowerCase()) && !/^semester\s*\d+$/i.test(x));
  segs = segs.filter((x, i) =>
    i === 0 || x.toLowerCase() !== segs[i - 1].toLowerCase());

  const crumbs = [];
  const push = x => {
    if (x && !crumbs.some(c => c.toLowerCase() === x.toLowerCase())) {
      crumbs.push(x);
    }
  };
  push(semLabel); push(catLabel);
  segs.forEach(push);
  push(title);
  return crumbs;
}

// ---- Tools / Games / Skills pages (page=site, sp=<pathname>) ----
// The preview name + details come from the page itself: its <title>
// and meta description, with the section from the path. That covers
// every current and future tool/game/skill page, hubs included, so
// no link ever previews with a generic site title.
const SITE_ALIASES = {
  '/pdf-tools': ['tools', 'pdf-tools', 'index.html'],
  '/resume-builder': ['tools', 'resumebuilder', 'index.html'],
  '/tools/resume': ['tools', 'resumebuilder', 'index.html'],
  '/tools/career-test': ['tools', 'careertest.html'],
  '/tools/background': ['tools', 'background-remover', 'background-remover.html'],
  '/tools/office': ['tools', 'index.html'],
};

function siteCandidates(sp) {
  const cleanPath = String(sp || '').replace(/\/+$/, '') || '/tools';
  if (SITE_ALIASES[cleanPath]) return [SITE_ALIASES[cleanPath]];
  const segs = cleanPath.split('/').filter(Boolean)
    .map(x => decodeURIComponent(x));
  if (!['tools', 'games', 'skills'].includes(segs[0]) ||
      segs.some(x => x === '..' || x.includes('\\'))) return [];
  if (segs.length === 1) return [[segs[0], 'index.html']];
  const last = segs[segs.length - 1];
  if (/\.html$/i.test(last)) return [segs];
  return [[...segs.slice(0, -1), last + '.html'], [...segs, 'index.html']];
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'").replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>').replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));
}

function metaContent(html, key) {
  const re = new RegExp(
    '<meta\\s+[^>]*(?:property|name)\\s*=\\s*["\']' + key +
    '["\'][^>]*content\\s*=\\s*["\']([^"\']*)["\']', 'i');
  const re2 = new RegExp(
    '<meta\\s+[^>]*content\\s*=\\s*["\']([^"\']*)["\'][^>]*(?:property|name)\\s*=\\s*["\']' +
    key + '["\']', 'i');
  const m = html.match(re) || html.match(re2);
  return m ? clean(decodeEntities(m[1])) : '';
}

const ACRONYMS = {
  pdf: 'PDF', ai: 'AI', cgpa: 'CGPA', sgpa: 'SGPA', gst: 'GST',
  ats: 'ATS', mba: 'MBA', mcq: 'MCQ', swot: 'SWOT', pestle: 'PESTLE',
  ocr: 'OCR', jpg: 'JPG', ppt: 'PPT', emi: 'EMI', hr: 'HR',
};
const SLUG_NAMES = {
  resumebuilder: 'Resume Builder', careertest: 'Career Test',
  coverpage: 'Cover Page Generator', 'index': '',
};

function humanizeSlug(sp) {
  const segs = String(sp || '').split('/').filter(Boolean);
  let slug = (segs[segs.length - 1] || '').replace(/\.html$/i, '');
  if (slug === 'index' || segs.length <= 1) {
    return { tools: 'Student Tools', games: 'Multiplayer Study Games',
      skills: 'Skills & Development' }[segs[0]] || 'Solmates';
  }
  if (SLUG_NAMES[slug]) return SLUG_NAMES[slug];
  return slug.split('-').map(w =>
    ACRONYMS[w.toLowerCase()] ||
    w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function siteSection(sp) {
  const p = String(sp || '');
  if (p.startsWith('/tools/pdf-tools') || p === '/pdf-tools') {
    return ['PDF Tools Suite', 'PDF Tool'];
  }
  if (p.startsWith('/tools/office')) return ['Office Tools', 'Office Tool'];
  if (p.startsWith('/tools') || p === '/resume-builder') {
    return ['Student Tools', 'Tool'];
  }
  if (p.startsWith('/games')) return ['Multiplayer Study Games', 'Game'];
  return ['Skills & Development', 'Skills'];
}

function deriveSite(q, html) {
  const sp = String(first(q.sp) || '/tools');
  const [section, label] = siteSection(sp);
  const rawTitle = clean(decodeEntities(
    (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || ''));
  let title = rawTitle.split('|').map(clean).filter(Boolean)
    .find(x => !/^solmates(\s+skills)?$/i.test(x)) || '';
  title = title.replace(/\s*[-–—]\s*solmates.*$/i, '').trim();
  if (!title || /^solmates$/i.test(title) || title.length < 3) {
    title = humanizeSlug(sp);
  }
  if (sp.replace(/\/+$/, '') === '/tools/office') title = 'Solmates Office Tools';
  title = title.slice(0, 90);

  let description = metaContent(html, 'description');
  if (!description || description.length < 25 ||
      /^access the .*solmates/i.test(description)) {
    description = title + ' - free on Solmates for DU SOL MBA students, ' +
      'works on your phone, no sign-up needed.';
  }
  description = description.slice(0, 200);
  const detail = section + ' • ' + description.slice(0, 130);
  const ogTitle = title.toLowerCase().includes(section.toLowerCase())
    ? title : title + ' - ' + section;
  return { page: 'site', title, ogTitle, description, detail,
    type: label.toLowerCase().replace(/\s+/g, '-'), label };
}


function derive(q) {
  const page = String(first(q.page) || 'view').toLowerCase();
  const category = String(first(q.category) || '').toLowerCase();
  const sem = first(q.semester);
  const semLabel = sem && /^[1-8]$/.test(String(sem))
    ? 'Semester ' + sem : '';
  const cat = CATEGORY[category];

  let title = clean(first(q.title) || first(q.name) || '');
  let type = 'folder';
  let label = cat ? cat[0] : 'Study Material';

  if (TOOL[page]) {
    title = TOOL[page];
    type = 'tool'; label = 'Office Tool';
  } else if (page === 'pdf-viewer') {
    type = 'item'; label = cat ? cat[0] : 'PDF';
    if (!title) title = 'Study Material PDF';
  } else if (page === 'player' || page === 'video-viewer') {
    // Video link carries title/semester/category/folder from the view
    // page; never fall back to the static "Video Viewer" page title.
    type = 'video'; label = cat ? cat[0] : 'YouTube Videos';
    if (!title || /^video viewer$/i.test(title)) title = label;
  } else if (page === 'youtube-content' || category.includes('youtube')) {
    type = 'video'; label = 'YouTube Videos';
    if (!title) title = cat ? cat[0] : 'YouTube Videos';
  } else if (page === 'elearning-subjects') {
    type = 'item'; label = 'E-Books';
    if (!title) title = 'E-Books';
  } else if (!title) {
    title = cat ? cat[0] : 'SOL Database';
    type = cat ? cat[1] : 'folder';
  }
  title = title.slice(0, 110);

  let ogTitle = title;
  let description;
  let detail;
  if (type === 'tool') {
    detail = 'Office Tools • ' + (TOOL_INFO[page] || 'Free online tool for students.');
    description = title + ' - ' + (TOOL_INFO[page] ||
      'free on Solmates, works on your phone, no sign-up needed.');
  } else {
    const crumbs = hierarchy(q, semLabel, cat ? cat[0] : '', title);
    detail = crumbs.join(' / ');
    description = crumbs.join(' • ') +
      ' - DU SOL MBA study material on Solmates.';
    const ctx = [cat ? cat[0] : '', semLabel].filter(Boolean).join(', ');
    if (ctx && !title.toLowerCase().includes(ctx.toLowerCase())) {
      ogTitle = title + ' - ' + ctx;
    }
  }
  return { page, title, ogTitle, description, detail, type, label };
}

function injectMeta(html, meta, pageUrl, imageUrl) {
  // Strip every existing title/description/og/twitter tag (any attribute
  // order) so crawlers never see the generic static preview first.
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '');
  html = html.replace(
    /<meta\s+[^>]*(?:property|name)\s*=\s*"(?:og:[^"]*|twitter:[^"]*|description)"[^>]*>/gi,
    '');
  const tags = [
    '<title>' + esc(meta.ogTitle) + ' | SOLMATES</title>',
    '<meta name="description" content="' + esc(meta.description) + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="SOLMATES">',
    '<meta property="og:title" content="' + esc(meta.ogTitle) + ' | SOLMATES">',
    '<meta property="og:description" content="' + esc(meta.description) + '">',
    '<meta property="og:url" content="' + esc(pageUrl) + '">',
    '<meta property="og:image" content="' + esc(imageUrl) + '">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(meta.ogTitle) + ' | SOLMATES">',
    '<meta name="twitter:description" content="' + esc(meta.description) + '">',
    '<meta name="twitter:image" content="' + esc(imageUrl) + '">',
  ].join('\n    ');
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, () => '    ' + tags + '\n</head>');
  }
  return tags + '\n' + html;
}

async function loadHtml(page) {
  const parts = PAGE_FILES[page];
  if (!parts) return null;
  try {
    return fs.readFileSync(path.join(process.cwd(), ...parts), 'utf8');
  } catch (e) {
    // Fallback if the file was not traced into the function bundle:
    // fetch the same static file from the live site (underscore files
    // are never rewritten, so this cannot loop back into this function).
    const res = await fetch('https://solmates.in/' + parts.join('/'), {
      headers: { 'x-solmates-og-internal': '1' },
    });
    if (!res.ok) throw e;
    return await res.text();
  }
}

async function loadSiteHtml(sp) {
  for (const parts of siteCandidates(sp)) {
    try {
      return fs.readFileSync(path.join(process.cwd(), ...parts), 'utf8');
    } catch (e) { /* try next candidate / live fetch */ }
  }
  // Not traced into the bundle: fetch the live static page. The
  // internal header makes middleware serve it as-is (no OG loop).
  const res = await fetch('https://solmates.in' + sp, {
    headers: { 'x-solmates-og-internal': '1' },
  });
  if (!res.ok) throw new Error('site page fetch ' + res.status);
  return await res.text();
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const isSite = String(first(q.page) || '').toLowerCase() === 'site';
  if (!isSite && !PAGE_FILES[String(first(q.page) || 'view').toLowerCase()]) {
    return res.status(404).send('Not found');
  }
  try {
    const html = isSite
      ? await loadSiteHtml(String(first(q.sp) || '/tools'))
      : await loadHtml(String(first(q.page) || 'view').toLowerCase());
    const meta = isSite ? deriveSite(q, html) : derive(q);

    const host = String(
      req.headers['x-forwarded-host'] || req.headers.host || 'solmates.in'
    ).split(',')[0].trim();
    const origin = 'https://' + host;
    // Rebuild the public URL the student shared (without our page param).
    const pub = new URL(req.url, origin);
    pub.searchParams.delete('page');
    pub.searchParams.delete('sp');
    const pageUrl = pub.toString();
    const imageUrl = origin + '/api/og-image?title=' +
      encodeURIComponent(meta.title) +
      '&detail=' + encodeURIComponent(meta.detail) +
      '&type=' + encodeURIComponent(meta.type) +
      '&label=' + encodeURIComponent(meta.label) + '&v=7';

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('X-Solmates-OG', '1');
    res.status(200).send(injectMeta(html, meta, pageUrl, imageUrl));
  } catch (e) {
    console.error('dynamic-og error:', e);
    res.status(500).send('Internal Server Error');
  }
};
