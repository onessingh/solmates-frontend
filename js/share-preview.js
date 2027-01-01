// Solmates share preview (client-side, works even if Pages Functions are off).
// - Floating Share button on database pages.
// - Keeps document title + og/twitter meta in sync with the full hierarchy
//   (Semester > Section > Group > Subject > Item) for JS-rendering crawlers.
// - On share, generates a 1200x630 PNG card with the name + full path and
//   attaches it to the native share sheet when the phone supports files,
//   so the image, name and details travel with the link.
// Server-side OG tags for WhatsApp/Telegram crawlers still come from
// functions/_middleware.js when Pages Functions are deployed.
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

  function wrap(ctx, text, maxWidth, maxLines) {
    var words = String(text).split(' ');
    var lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line); line = words[i];
        if (lines.length === maxLines - 1) {
          line = words.slice(i).join(' ');
          while (ctx.measureText(line + '\u2026').width > maxWidth && line.length > 4) {
            line = line.slice(0, -1);
          }
          lines.push(line + '\u2026');
          return lines;
        }
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function makeCard(c) {
    return new Promise(function (resolve) {
      try {
        var cv = document.createElement('canvas');
        cv.width = 1200; cv.height = 630;
        var x = cv.getContext('2d');
        var g = x.createLinearGradient(0, 0, 1200, 630);
        g.addColorStop(0, '#0f2040'); g.addColorStop(1, '#1d3a6b');
        x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
        x.fillStyle = '#facc15'; x.fillRect(0, 0, 1200, 14);
        x.fillStyle = '#facc15';
        x.font = '700 34px system-ui, sans-serif';
        x.fillText('SOLMATES', 64, 92);
        x.fillStyle = 'rgba(255,255,255,.75)';
        x.font = '500 26px system-ui, sans-serif';
        x.fillText('solmates.in', 64, 132);

        var label = (c[1] || 'Study Material').toUpperCase();
        x.font = '700 26px system-ui, sans-serif';
        var pw = x.measureText(label).width + 44;
        x.fillStyle = '#facc15';
        x.beginPath();
        if (x.roundRect) x.roundRect(64, 176, pw, 52, 26); else x.rect(64, 176, pw, 52);
        x.fill();
        x.fillStyle = '#0f2040';
        x.fillText(label, 86, 211);

        var name = c[c.length - 1] || 'Solmates';
        x.fillStyle = '#ffffff';
        x.font = '800 64px system-ui, sans-serif';
        var lines = wrap(x, name, 1072, 3);
        lines.forEach(function (ln, i) { x.fillText(ln, 64, 320 + i * 76); });

        x.fillStyle = 'rgba(255,255,255,.85)';
        x.font = '500 30px system-ui, sans-serif';
        wrap(x, c.join('  /  '), 1072, 2).forEach(function (ln, i) {
          x.fillText(ln, 64, 540 + i * 40);
        });

        if (cv.toBlob) cv.toBlob(function (b) { resolve(b); }, 'image/png');
        else resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  function shareUrl(c) {
    var u = new URL(location.href);
    if (c.length > 1) u.searchParams.set('path', c.join(' / '));
    if (!u.searchParams.get('name') && c.length) {
      u.searchParams.set('name', c[c.length - 1]);
    }
    return u.href;
  }

  function addButton() {
    if (document.getElementById('solmates-share-btn')) return;
    var b = document.createElement('button');
    b.id = 'solmates-share-btn';
    b.type = 'button';
    b.setAttribute('aria-label', 'Share this page');
    b.style.cssText = 'position:fixed;right:16px;bottom:88px;z-index:9998;display:flex;' +
      'align-items:center;gap:7px;background:#0f2040;color:#fff;' +
      'border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:11px 17px;' +
      'font:600 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);cursor:pointer';
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#facc15" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/>' +
      '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>' +
      '<path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg><span>Share</span>';
    b.addEventListener('click', function () {
      var c = crumbs();
      var label = c.length > 1 ? c.join(' \u2022 ') : document.title;
      var url = shareUrl(c);
      var text = label + '\n' + url;
      makeCard(c).then(function (blob) {
        var data = { title: label, text: text, url: url };
        if (blob && window.File) {
          var file = new File([blob], 'solmates-share.png', { type: 'image/png' });
          var withFile = { title: label, text: text, url: url, files: [file] };
          if (navigator.canShare && navigator.canShare(withFile)) data = withFile;
        }
        if (navigator.share) {
          return navigator.share(data).catch(function (e) {
            if (e && e.name === 'AbortError') return;
            if (data.files) return navigator.share({ title: label, text: text, url: url });
            throw e;
          });
        }
        throw new Error('no-share');
      }).catch(function () {
        var span = b.querySelector('span');
        function done() {
          span.textContent = 'Link copied';
          setTimeout(function () { span.textContent = 'Share'; }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link:', url); });
        } else prompt('Copy this link:', url);
      });
    });
    document.body.appendChild(b);
  }

  function init() {
    addButton();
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
