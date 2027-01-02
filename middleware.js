// Vercel Edge Middleware: force share-preview HTML on routes where a
// static file exists (database/view.html, pdf-viewer.html, tool pages).
// vercel.json rewrites run after the filesystem check, so those routes
// would serve the static file with generic og tags and /api/dynamic-og
// would never run. Section routes without a static file
// (/database/oneshot, /database/pyqs, ...) already reach dynamic-og
// through vercel.json rewrites and are not matched here.
// Fail-open: any error returns undefined and the normal page is served.
const ROUTES = {
  '/database/view': 'view',
  '/database/view.html': 'view',
  '/database/pdf-viewer': 'pdf-viewer',
  '/database/pdf-viewer.html': 'pdf-viewer',
  '/database/player': 'player',
  '/database/player.html': 'player',
  '/database/video-viewer': 'video-viewer',
  '/database/video-viewer.html': 'video-viewer',
  '/database/youtube-content': 'youtube-content',
  '/database/youtube-content.html': 'youtube-content',
  '/database/folder-content': 'folder-content',
  '/database/folder-content.html': 'folder-content',
  '/database/elearning-subjects': 'elearning-subjects',
  '/database/elearning-subjects.html': 'elearning-subjects',
  '/tools/office/sheets': 'sheets',
  '/tools/office/sheets.html': 'sheets',
  '/tools/office/excel': 'sheets',
  '/tools/office/excel.html': 'sheets',
  '/tools/office/docs': 'docs',
  '/tools/office/docs.html': 'docs',
  '/tools/office/word': 'docs',
  '/tools/office/word.html': 'docs',
  '/tools/office/slides': 'slides',
  '/tools/office/slides.html': 'slides',
  '/tools/office/powerpoint': 'slides',
  '/tools/office/powerpoint.html': 'slides',
  '/tools/office/design': 'design',
  '/tools/office/design/index.html': 'design',
};

// Every other tool / game / skill page (hubs included) also gets a
// share preview with its real name + details: middleware sends the
// path to dynamic-og (page=site), which reads that page's own
// <title> and meta description. Assets are never rewritten.
const SITE_RE = /^\/(tools|games|skills)(\/|$)/;
const ASSET_RE = /\.(?:js|css|png|jpe?g|gif|svg|ico|json|txt|xml|map|woff2?|ttf|mp4|webm|apk|pdf)$/i;
const ASSET_DIR_RE = /\/(?:assets|src|js|css|templates|questions)\//;

export default function middleware(request) {
  try {
    if (request.headers.get('x-solmates-og-internal')) return undefined;
    const url = new URL(request.url);
    const cleanPath = url.pathname.replace(/\/$/, '') || url.pathname;
    let page = ROUTES[cleanPath];
    const isSitePage = !page &&
      (SITE_RE.test(url.pathname) ||
        cleanPath === '/pdf-tools' || cleanPath === '/resume-builder') &&
      !ASSET_RE.test(url.pathname) && !ASSET_DIR_RE.test(url.pathname);
    if (!page && !isSitePage) return undefined;
    const dest = new URL('/api/dynamic-og', url.origin);
    url.searchParams.forEach((v, k) => dest.searchParams.set(k, v));
    if (isSitePage) {
      dest.searchParams.set('page', 'site');
      dest.searchParams.set('sp', url.pathname);
    } else {
      dest.searchParams.set('page', page);
    }
    return new Response(null, {
      headers: { 'x-middleware-rewrite': dest.toString() },
    });
  } catch (e) {
    return undefined;
  }
}

export const config = {
  matcher: [
    '/database/view', '/database/view.html',
    '/database/pdf-viewer', '/database/pdf-viewer.html',
    '/database/player', '/database/player.html',
    '/database/video-viewer', '/database/video-viewer.html',
    '/database/youtube-content', '/database/youtube-content.html',
    '/database/folder-content', '/database/folder-content.html',
    '/database/elearning-subjects', '/database/elearning-subjects.html',
    '/tools/office/sheets', '/tools/office/sheets.html',
    '/tools/office/excel', '/tools/office/excel.html',
    '/tools/office/docs', '/tools/office/docs.html',
    '/tools/office/word', '/tools/office/word.html',
    '/tools/office/slides', '/tools/office/slides.html',
    '/tools/office/powerpoint', '/tools/office/powerpoint.html',
    '/tools/office/design', '/tools/office/design/index.html',
    '/tools', '/tools/:path*',
    '/games', '/games/:path*',
    '/skills', '/skills/:path*',
    '/pdf-tools', '/resume-builder',
  ],
};
