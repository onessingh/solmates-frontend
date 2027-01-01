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
    type = 'tool'; label = 'Tool';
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
    detail = 'Free Online Tool for Students';
    description = title +
      ' on Solmates - free, works on your phone, no sign-up needed.';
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
    const res = await fetch('https://solmates.in/' + parts.join('/'));
    if (!res.ok) throw e;
    return await res.text();
  }
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const meta = derive(q);
  if (!PAGE_FILES[meta.page]) {
    return res.status(404).send('Not found');
  }
  try {
    const html = await loadHtml(meta.page);

    const host = String(
      req.headers['x-forwarded-host'] || req.headers.host || 'solmates.in'
    ).split(',')[0].trim();
    const origin = 'https://' + host;
    // Rebuild the public URL the student shared (without our page param).
    const pub = new URL(req.url, origin);
    pub.searchParams.delete('page');
    const pageUrl = pub.toString();
    const imageUrl = origin + '/api/og-image?title=' +
      encodeURIComponent(meta.title) +
      '&detail=' + encodeURIComponent(meta.detail) +
      '&type=' + encodeURIComponent(meta.type) +
      '&label=' + encodeURIComponent(meta.label) + '&v=6';

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('X-Solmates-OG', '1');
    res.status(200).send(injectMeta(html, meta, pageUrl, imageUrl));
  } catch (e) {
    console.error('dynamic-og error:', e);
    res.status(500).send('Internal Server Error');
  }
};
