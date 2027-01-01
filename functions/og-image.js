// Dynamic share-preview image (1200x630 PNG) generated on Cloudflare's edge.
// No backend call, no external service: the title/details come from the URL,
// so every tool / folder / item link gets its own named preview image.
// WhatsApp/Telegram only render raster previews reliably, hence real PNG.

const W = 1200, H = 630;
// Palette-indexed PNG: flat colours compress to a small file.
const PALETTE = [
  [11, 18, 38],    // 0 deep navy
  [17, 32, 64],    // 1 navy
  [23, 48, 92],    // 2 blue
  [250, 204, 21],  // 3 gold
  [245, 158, 11],  // 4 amber
  [255, 255, 255], // 5 white
  [191, 219, 254], // 6 light blue
  [30, 64, 120],   // 7 card blue
  [148, 197, 255], // 8 sky
  [16, 185, 129],  // 9 green
  [244, 114, 182], // 10 pink
  [167, 139, 250], // 11 violet
];
const TYPE_COLOR = { tool: 9, folder: 3, item: 10, video: 10, page: 8, notes: 11, pyqs: 4 };

// Compact 5x7 pixel font (uppercase). Rows top->bottom, '#' = pixel.
const FONT = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '..#..', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '#####'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '|': ['..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};

function clean(s, max) {
  return String(s || '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, max || 140);
}

function textWidth(text, scale) { return text.length * 6 * scale - scale; }

function wrap(text, scale, maxWidth, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (textWidth(next, scale) <= maxWidth || !line) line = next;
    else { lines.push(line); line = word; if (lines.length === maxLines) break; }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    // Ellipsis if we dropped words.
    const used = lines.join(' ').split(' ').length;
    if (used < words.length) lines[maxLines - 1] = lines[maxLines - 1].replace(/\.+$/, '') + '...';
  }
  return lines;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const title = clean(url.searchParams.get('title') || 'Solmates', 110).toUpperCase();
  const detail = clean(url.searchParams.get('detail') || 'DU SOL MBA Study Material', 160).toUpperCase();
  const type = clean(url.searchParams.get('type') || 'page', 16).toLowerCase();
  const typeLabel = clean(url.searchParams.get('label') || type, 24).toUpperCase();
  const accent = TYPE_COLOR[type] !== undefined ? TYPE_COLOR[type] : 3;

  const px = new Uint8Array(W * H);
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
  const rect = (x, y, w, h, c) => {
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) px[j * W + i] = c;
  };
  const circle = (cx, cy, r, c) => {
    for (let j = cy - r; j <= cy + r; j++)
      for (let i = cx - r; i <= cx + r; i++)
        if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) set(i, j, c);
  };
  function drawText(text, x, y, scale, color) {
    let cx = x;
    for (const ch of text) {
      const glyph = FONT[ch] || FONT[' '];
      for (let r = 0; r < 7; r++)
        for (let col = 0; col < 5; col++)
          if (glyph[r][col] === '#') rect(cx + col * scale, y + r * scale, scale, scale, color);
      cx += 6 * scale;
    }
    return cx - x;
  }

  // Background: navy bands + soft circles + gold base line.
  for (let y = 0; y < H; y++) rect(0, y, W, 1, y < 210 ? 1 : (y < 470 ? 0 : 1));
  circle(1085, 70, 190, 2); circle(1085, 70, 130, 7); circle(90, 590, 150, 2);
  rect(0, H - 14, W, 14, accent);
  rect(64, 64, 1072, 502, 7);
  rect(64, 64, 1072, 6, accent);

  // Brand row.
  circle(118, 128, 30, accent);
  drawText('S', 103, 107, 6, 0);
  drawText('SOLMATES', 168, 108, 7, 5);
  drawText('SOLMATES.IN', 168, 162, 3, 6);

  // Type pill (right aligned).
  const pillScale = 4;
  const pillW = textWidth(typeLabel, pillScale) + 44;
  rect(W - 104 - pillW, 100, pillW, 56, accent);
  drawText(typeLabel, W - 104 - pillW + 22, 112, pillScale, 0);

  // Title: pick the largest scale that fits in <=3 lines.
  let scale = 11, lines = [];
  for (const s of [10, 9, 8, 7, 6, 5]) {
    scale = s; lines = wrap(title, s, 980, 3);
    if (lines.every(l => textWidth(l, s) <= 980)) break;
  }
  const lineH = 7 * scale + 20;
  let ty = 348 - Math.floor((lines.length * lineH) / 2);
  for (const line of lines) { drawText(line, 104, ty, scale, 5); ty += lineH; }

  // Detail + footer.
  rect(104, 462, 120, 7, accent);
  // Detail is the full path (Semester / Section / Group / Subject / Item):
  // wrap it over up to two lines so the whole hierarchy stays readable.
  let dScale = 4, dLines = wrap(detail, 4, 980, 2);
  if (dLines.some(l => textWidth(l, 4) > 980) || dLines.length > 1) {
    dScale = 3; dLines = wrap(detail, 3, 980, 2);
  }
  let dy = dLines.length > 1 ? 486 : 502;
  for (const line of dLines) { drawText(line, 104, dy, dScale, 6); dy += 7 * dScale + 12; }

  const png = await encodePng(px);
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=604800, immutable',
    },
  });
}

async function encodePng(px) {
  // Raw scanlines with filter byte 0.
  const raw = new Uint8Array(H * (W + 1));
  for (let y = 0; y < H; y++) raw.set(px.subarray(y * W, (y + 1) * W), y * (W + 1) + 1);
  const compressed = await deflate(raw);

  const chunks = [];
  const chunk = (type, data) => {
    const len = new Uint8Array(4);
    new DataView(len.buffer).setUint32(0, data.length);
    const typeBytes = new TextEncoder().encode(type);
    const crcData = new Uint8Array(4 + data.length);
    crcData.set(typeBytes); crcData.set(data, 4);
    const crc = new Uint8Array(4);
    new DataView(crc.buffer).setUint32(0, crc32(crcData));
    chunks.push(len, typeBytes, data, crc);
  };
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 3;  // colour type: indexed
  chunk('IHDR', ihdr);
  chunk('PLTE', new Uint8Array(PALETTE.flat()));
  chunk('IDAT', compressed);
  chunk('IEND', new Uint8Array(0));

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const total = sig.length + chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0; out.set(sig, off); off += sig.length;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

async function deflate(data) {
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(data) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
