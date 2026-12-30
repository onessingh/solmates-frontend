// Regenerate data/youtube-search-index.json (frontend-only YouTube search).
//
// Run:  node scripts/generate-youtube-search-index.mjs
// The index is served by Cloudflare Pages with a long cache (see _headers),
// so student searches run fully in the browser with zero backend requests.
//
// When to run: after adding/removing many YouTube videos. Nothing breaks if
// you forget — search falls back to a scoped, session-cached backend fetch
// when the index is missing, and background-merges fresh videos when the
// index is older than 7 days. Re-running this script + pushing is only
// needed to bake new videos into the static index itself.
//
// API base can be overridden: SOLMATES_API_BASE=https://api.solmates.in/api

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = process.env.SOLMATES_API_BASE || 'https://api.solmates.in/api';
const CATEGORIES = ['youtube', 'hc-youtube'];
const SEMESTERS = [1, 2, 3, 4];
const OUT = fileURLToPath(new URL('../data/youtube-search-index.json', import.meta.url));

const headers = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',
  'Origin': 'https://solmates.in',
  'Referer': 'https://solmates.in/database/youtube-content',
  'Accept': 'application/json',
};

async function get(path) {
  const res = await fetch(API + path, { headers });
  if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
  return res.json();
}

const clean = n => String(n || '').replace(/\[(FOLDER|TOPIC_FOLDER|HIDDEN|LOCKED)\]/gi, '').trim();

const folders = []; // [id, name, parentId, category, semester]
const videos = [];  // [id, title, url, location, category, semester, folderId, subject]
const seenVideo = new Set();

for (const category of CATEGORIES) {
  for (const semester of SEMESTERS) {
    let allFolders = [];
    try {
      const r = await get(`/sol/folders/${category}/${semester}?all=true`);
      allFolders = (r && r.data) || [];
    } catch (e) {
      console.warn(`folders ${category}/${semester}: ${e.message} (skipped)`);
      continue;
    }
    const usable = allFolders.filter(f => f && f.id && !String(f.name || '').includes('LOCKED'));
    usable.forEach(f => folders.push([f.id, clean(f.name), f.parentId || '', category, semester]));

    const addVideos = (items, location, folderId) => {
      (items || []).forEach(v => {
        const url = v.videoUrl || v.link || v.url || '';
        const k = `${v.id || ''}|${url}|${location}|${category}|${semester}`;
        if (seenVideo.has(k)) return;
        seenVideo.add(k);
        videos.push([v.id || '', v.title || v.subject || '', url, location, category, semester, folderId || '', v.subject || '']);
      });
    };

    const jobs = usable.map(f => () =>
      get(`/sol/${category}/${semester}?folderId=${encodeURIComponent(f.id)}`)
        .then(r => addVideos(r && r.data, clean(f.name), f.id))
        .catch(e => console.warn(`content ${category}/${semester}/${f.id}: ${e.message}`)));
    jobs.unshift(() =>
      get(`/sol/${category}/${semester}`)
        .then(r => addVideos(r && r.data, '', ''))
        .catch(e => console.warn(`root ${category}/${semester}: ${e.message}`)));

    for (let i = 0; i < jobs.length; i += 10) {
      await Promise.all(jobs.slice(i, i + 10).map(fn => fn()));
    }
    console.log(`${category} sem ${semester}: ${usable.length} folders, ${videos.length} videos so far`);
  }
}

const index = { v: 1044, generatedAt: new Date().toISOString(), folders, videos };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(index));
console.log(`Wrote ${OUT}: ${folders.length} folders, ${videos.length} videos, ${(JSON.stringify(index).length / 1024).toFixed(1)} KB`);
