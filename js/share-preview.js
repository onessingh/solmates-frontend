// Solmates share preview (client-side, client-side companion to /api/dynamic-og).
// - No on-page Share button (removed at the owner's request); sharing is
//   link-paste only, and the preview comes from the meta tags below.
// - Keeps document title + og/twitter meta in sync with the full hierarchy
//   (Semester > Section > Group > Subject > Item) for JS-rendering crawlers,
//   with og:image pointing at the generated /og-image card when it exists.
// Server-side OG tags for WhatsApp/Telegram crawlers come from
// api/dynamic-og.js (Vercel); this script only syncs the live tab title
// and meta for JS-rendering crawlers.
(function () {
  'use strict';
  if (window.__solmatesSharePreview) return;
  window.__solmatesSharePreview = true;

  var CATEGORY = {
    notes: 'Notes', pyqs: 'PYQs', oneshot: 'One-Shot Notes',
    professor: 'Professor Lecture PPTs', youtube: 'YouTube Videos',
    elearning: 'E-Books', 'recorded-class': 'Recorded Classes',
    'hc-notes': 'Healthcare Notes', 'hc-pyqs': 'Healthcare PYQs',
    'hc-elearning': 'Healthcare E-Books', 'hc-recorded-class': 'Healthcare Recorded Classes',
    'hc-professor': 'Healthcare Professor PPTs', 'hc-youtube': 'Healthcare YouTube Videos'
  };

  function clean(s) {
    return String(s || '').replace(/\[(?:TIMER|LOCK)[^\]]*\]/gi, '')
      .replace(/\s+/g, ' ').trim();
  }

  function crumbs() {
    var q = new URLSearchParams(location.search);
    var sem = q.get('semester');
    var semLabel = sem && /^[1-8]$/.test(sem) ? 'Semester ' + sem : '';
    var catLabel = CATEGORY[(q.get('category') || '').toLowerCase()] || '';
    var name = clean(q.get('title') || q.get('name') || '');

    var segs = [];
    var bc = document.querySelectorAll('#breadcrumb span');
    if (bc.length > 1) {
      segs = Array.prototype.map.call(bc, function (e) { return clean(e.textContent); }).filter(Boolean);
    } else {
      segs = (q.get('path') || q.get('folder') || '')
        .split(/\s*(?:\/|>|•|\|)\s*/).map(clean).filter(Boolean);
    }
    var drop = { solmates: 1, database: 1, 'sol database': 1, home: 1 };
    if (semLabel) drop[semLabel.toLowerCase()] = 1;
    if (catLabel) drop[catLabel.toLowerCase()] = 1;
    segs = segs.filter(function (x) {
      return !drop[x.toLowerCase()] && !/^semester\s*\d+$/i.test(x);
    });

    var out = [];
    function push(x) {
      if (x && !out.some(function (c) { return c.toLowerCase() === x.toLowerCase(); })) out.push(x);
    }
    push(semLabel); push(catLabel);
    segs.forEach(push);
    push(name);
    return out;
  }

  function setMeta(attr, key, value) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  }

  var lastTitle = '';
  function syncMeta() {
    var c = crumbs();
    if (c.length < 2) return;
    var name = c[c.length - 1];
    var ctx = c.slice(0, 2).join(', ');
    var title = name + ' - ' + ctx + ' | SOLMATES';
    if (title === lastTitle) return;
    lastTitle = title;
    var desc = c.join(' \u2022 ') + ' - DU SOL MBA study material on Solmates.';
    document.title = title;
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', location.href);
    setMeta('property', 'og:site_name', 'SOLMATES');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    // Only point og:image at the edge generator once it is known to exist;
    // until then keep the static preview.png so previews never 404.
    if (window.__solmatesOgImageOk) {
      var img = location.origin + '/og-image?title=' + encodeURIComponent(name) +
        '&detail=' + encodeURIComponent(c.join(' / ')) + '&type=folder&label=' +
        encodeURIComponent(c[1] || 'Study Material');
      setMeta('property', 'og:image', img);
      setMeta('name', 'twitter:image', img);
    }
  }

  // Probe the edge image endpoint once (HEAD, no backend load).
  try {
    fetch('/og-image?title=Solmates', { method: 'HEAD' }).then(function (r) {
      if (r.ok && (r.headers.get('content-type') || '').indexOf('image') > -1) {
        window.__solmatesOgImageOk = true;
        lastTitle = '';
        syncMeta();
      }
    }).catch(function () {});
  } catch (e) {}

  function init() {
    syncMeta();
    // Breadcrumb renders after data loads and changes as folders open.
    var bc = document.getElementById('breadcrumb');
    if (bc && window.MutationObserver) {
      new MutationObserver(function () { syncMeta(); })
        .observe(bc, { childList: true, subtree: true, characterData: true });
    }
    setInterval(syncMeta, 3000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
