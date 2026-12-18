/**
 * SOLMATES PowerPoint Studio - Client-Side PPTX Import (JSZip OOXML) & Export (PptxGenJS) Bridge
 */
(function (global) {
  const EMU_PER_PT = 12700;

  function localName(el) {
    return el && (el.localName || (el.nodeName ? el.nodeName.split(':').pop() : '')) || '';
  }

  function findChild(parent, name) {
    if (!parent || !parent.childNodes) return null;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const ch = parent.childNodes[i];
      if (ch.nodeType === 1 && localName(ch) === name) return ch;
    }
    return null;
  }

  function findChildren(parent, name) {
    const out = [];
    if (!parent || !parent.childNodes) return out;
    for (let i = 0; i < parent.childNodes.length; i++) {
      const ch = parent.childNodes[i];
      if (ch.nodeType === 1 && localName(ch) === name) out.push(ch);
    }
    return out;
  }

  function findFirstDesc(parent, name) {
    if (!parent) return null;
    const list = parent.getElementsByTagNameNS('*', name);
    return list && list.length ? list[0] : null;
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function resolveZipPath(baseFile, relTarget) {
    if (!relTarget) return '';
    if (relTarget.startsWith('/')) return relTarget.replace(/^\/+/, '');
    const parts = baseFile.split('/').slice(0, -1);
    relTarget.split('/').forEach((seg) => {
      if (!seg || seg === '.') return;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    });
    return parts.join('/');
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 0, g: 0, b: 0 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h, s, l };
  }

  function hslToHex(h, s, l) {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('');
  }

  const PRESET_COLORS = {
    black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff',
    yellow: '#ffff00', cyan: '#00ffff', magenta: '#ff00ff', gray: '#808080', dkGray: '#404040',
    ltGray: '#c0c0c0', silver: '#c0c0c0', navy: '#000080', teal: '#008080', orange: '#ffa500',
    purple: '#800080', brown: '#a52a2a', pink: '#ffc0cb', gold: '#ffd700'
  };

  function applyColorTransforms(baseHex, colorNode) {
    if (!baseHex || !colorNode) return baseHex;
    const { r, g, b } = hexToRgb(baseHex);
    let { h, s, l } = rgbToHsl(r, g, b);
    let alpha = 1;
    let touchedHsl = false;

    for (let i = 0; i < colorNode.childNodes.length; i++) {
      const mod = colorNode.childNodes[i];
      if (mod.nodeType !== 1) continue;
      const name = localName(mod);
      const val = parseInt(mod.getAttribute('val') || '0', 10) / 100000;
      if (name === 'tint') { l = l * val + (1 - val); touchedHsl = true; }
      else if (name === 'shade') { l = l * val; touchedHsl = true; }
      else if (name === 'lumMod') { l = l * val; touchedHsl = true; }
      else if (name === 'lumOff') { l = l + val; touchedHsl = true; }
      else if (name === 'satMod') { s = Math.max(0, Math.min(1, s * val)); touchedHsl = true; }
      else if (name === 'satOff') { s = Math.max(0, Math.min(1, s + val)); touchedHsl = true; }
      else if (name === 'alpha') { alpha = Math.max(0, Math.min(1, val)); }
    }
    l = Math.max(0, Math.min(1, l));
    const hex = touchedHsl ? hslToHex(h, s, l) : baseHex;
    if (alpha < 0.99) {
      const rgb = hexToRgb(hex);
      return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha.toFixed(2)})`;
    }
    return hex;
  }

  function resolveColorNode(colorParent, themeMap, clrMap) {
    if (!colorParent) return null;
    const solidWrap = findChild(colorParent, 'solidFill');
    if (solidWrap) colorParent = solidWrap;
    const srgb = findChild(colorParent, 'srgbClr');
    if (srgb) {
      const v = (srgb.getAttribute('val') || '').trim();
      if (/^[0-9a-f]{6}$/i.test(v)) return applyColorTransforms('#' + v.toLowerCase(), srgb);
    }
    const scrgb = findChild(colorParent, 'scrgbClr');
    if (scrgb) {
      const pct = (attr) => Math.max(0, Math.min(255, Math.round((parseInt(scrgb.getAttribute(attr) || '0', 10) / 100000) * 255)));
      const hx = '#' + [pct('r'), pct('g'), pct('b')].map((n) => n.toString(16).padStart(2, '0')).join('');
      return applyColorTransforms(hx, scrgb);
    }
    const scheme = findChild(colorParent, 'schemeClr');
    if (scheme) {
      const rawKey = (scheme.getAttribute('val') || '').trim();
      if (rawKey === 'phClr' && themeMap.__phClr) return applyColorTransforms(themeMap.__phClr, scheme);
      const mapped = (clrMap && clrMap[rawKey]) || rawKey;
      const base = (themeMap && (themeMap[mapped] || themeMap[rawKey])) || '#0f172a';
      return applyColorTransforms(base, scheme);
    }
    const sys = findChild(colorParent, 'sysClr');
    if (sys) {
      const last = (sys.getAttribute('lastClr') || '').trim();
      const base = /^[0-9a-f]{6}$/i.test(last) ? ('#' + last.toLowerCase()) : '#000000';
      return applyColorTransforms(base, sys);
    }
    const prst = findChild(colorParent, 'prstClr');
    if (prst) {
      const nm = prst.getAttribute('val') || '';
      if (PRESET_COLORS[nm]) return applyColorTransforms(PRESET_COLORS[nm], prst);
    }
    return null;
  }

  async function parseRels(zip, partPath, parser) {
    const idx = partPath.lastIndexOf('/');
    const relsPath = (idx >= 0 ? partPath.slice(0, idx + 1) : '') + '_rels/' + (idx >= 0 ? partPath.slice(idx + 1) : partPath) + '.rels';
    const map = {};
    const entry = zip.file(relsPath);
    if (!entry) return map;
    const str = await entry.async('string');
    const xml = parser.parseFromString(str, 'application/xml');
    Array.from(xml.getElementsByTagNameNS('*', 'Relationship')).forEach((r) => {
      const id = r.getAttribute('Id');
      const target = r.getAttribute('Target') || '';
      const type = r.getAttribute('Type') || '';
      if (id) map[id] = { target: resolveZipPath(partPath, target), rawTarget: target, type };
    });
    return map;
  }

  async function loadMediaDataUri(zip, mediaPath, cache) {
    if (!mediaPath) return null;
    if (cache[mediaPath] !== undefined) return cache[mediaPath];
    const ext = (mediaPath.split('.').pop() || '').toLowerCase();
    if (!['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
      cache[mediaPath] = null;
      return null;
    }
    const file = zip.file(mediaPath);
    if (!file) {
      cache[mediaPath] = null;
      return null;
    }
    const mime = ext === 'svg' ? 'image/svg+xml' : (ext === 'jpg' ? 'image/jpeg' : `image/${ext}`);
    const b64 = await file.async('base64');
    cache[mediaPath] = `data:${mime};base64,${b64}`;
    return cache[mediaPath];
  }

  function parseThemeColors(themeXml) {
    const map = {
      dk1: '#000000', lt1: '#ffffff', dk2: '#1f497d', lt2: '#eeece1',
      accent1: '#4472c4', accent2: '#ed7d31', accent3: '#a5a5a5', accent4: '#ffc000',
      accent5: '#5b9bd5', accent6: '#70ad47', hlink: '#0563c1', folHlink: '#954f72'
    };
    if (!themeXml) return map;
    const clrScheme = findFirstDesc(themeXml, 'clrScheme');
    if (!clrScheme) return map;
    for (let i = 0; i < clrScheme.childNodes.length; i++) {
      const ch = clrScheme.childNodes[i];
      if (ch.nodeType !== 1) continue;
      const key = localName(ch);
      const col = resolveColorNode(ch, map, {});
      if (col && col.startsWith('#')) map[key] = col;
    }
    return map;
  }

  function parseColorMap(rootXml) {
    const cmap = { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2', accent1: 'accent1', accent2: 'accent2', accent3: 'accent3', accent4: 'accent4', accent5: 'accent5', accent6: 'accent6', hlink: 'hlink', folHlink: 'folHlink' };
    if (!rootXml) return cmap;
    const node = findFirstDesc(rootXml, 'clrMap') || findFirstDesc(rootXml, 'overrideClrMapping');
    if (node) {
      Array.from(node.attributes || []).forEach((attr) => {
        if (attr.name) cmap[attr.name] = attr.value;
      });
    }
    return cmap;
  }

  async function resolveFillCss(container, styleEl, themeMap, clrMap, relsMap, zip, mediaCache) {
    if (!container && !styleEl) return { fill: null, bgImage: null };
    if (container) {
      if (findChild(container, 'noFill')) return { fill: 'transparent', bgImage: null };
      const solid = findChild(container, 'solidFill');
      if (solid) {
        const col = resolveColorNode(container, themeMap, clrMap);
        if (col) return { fill: col, bgImage: null };
      }
      const grad = findChild(container, 'gradFill');
      if (grad) {
        const gsLst = findChild(grad, 'gsLst');
        const gsNodes = gsLst ? findChildren(gsLst, 'gs') : [];
        if (gsNodes.length >= 2) {
          const stops = gsNodes.map((gs) => {
            const pos = Math.round((parseInt(gs.getAttribute('pos') || '0', 10) / 1000));
            const col = resolveColorNode(gs, themeMap, clrMap) || '#ffffff';
            return `${col} ${pos}%`;
          });
          const lin = findChild(grad, 'lin');
          const rawAng = lin ? parseInt(lin.getAttribute('ang') || '0', 10) / 60000 : 90;
          const cssDeg = Math.round((rawAng + 90) % 360);
          return { fill: `linear-gradient(${cssDeg}deg, ${stops.join(', ')})`, bgImage: null };
        }
        if (gsNodes.length === 1) {
          const col = resolveColorNode(gsNodes[0], themeMap, clrMap);
          if (col) return { fill: col, bgImage: null };
        }
      }
      const blipFill = findChild(container, 'blipFill');
      if (blipFill) {
        const blip = findFirstDesc(blipFill, 'blip');
        const rId = blip && (blip.getAttribute('r:embed') || blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed'));
        if (rId && relsMap && relsMap[rId]) {
          const uri = await loadMediaDataUri(zip, relsMap[rId].target, mediaCache);
          if (uri) return { fill: null, bgImage: uri };
        }
      }
    }
    if (styleEl) {
      const fillRef = findChild(styleEl, 'fillRef');
      if (fillRef && parseInt(fillRef.getAttribute('idx') || '0', 10) > 0) {
        const col = resolveColorNode(fillRef, themeMap, clrMap);
        if (col) return { fill: col, bgImage: null };
      }
    }
    return { fill: null, bgImage: null };
  }

  function resolveBorderInfo(spPr, styleEl, themeMap, clrMap) {
    const ln = spPr ? findChild(spPr, 'ln') : null;
    if (ln) {
      if (findChild(ln, 'noFill')) return null;
      const wEmu = parseInt(ln.getAttribute('w') || '12700', 10);
      const col = resolveColorNode(ln, themeMap, clrMap);
      if (col) {
        const px = Math.max(1, Math.min(6, Math.round((wEmu / EMU_PER_PT) * 1.2 * 10) / 10));
        return { borderColor: col, borderWidth: px };
      }
    }
    if (styleEl) {
      const lnRef = findChild(styleEl, 'lnRef');
      if (lnRef && parseInt(lnRef.getAttribute('idx') || '0', 10) > 0) {
        const col = resolveColorNode(lnRef, themeMap, clrMap);
        if (col) return { borderColor: col, borderWidth: 1.5 };
      }
    }
    return null;
  }

  function mapShapePreset(prst) {
    if (!prst) return null;
    if (prst === 'rect') return 'rect';
    if (prst === 'ellipse') return 'ellipse';
    if (prst === 'triangle' || prst === 'rtTriangle') return 'triangle';
    if (prst === 'diamond') return 'diamond';
    if (prst === 'pentagon') return 'pentagon';
    if (prst === 'hexagon') return 'hexagon';
    if (prst === 'rightArrow') return 'rightArrow';
    if (prst === 'leftArrow') return 'leftArrow';
    if (prst === 'leftRightArrow') return 'doubleArrow';
    if (prst === 'chevron') return 'chevron';
    if (prst === 'star5') return 'star5';
    return 'roundRect';
  }

  function extractXfrm(xfrmNode) {
    if (!xfrmNode) return null;
    const off = findChild(xfrmNode, 'off');
    const ext = findChild(xfrmNode, 'ext');
    if (!off || !ext) return null;
    const x = parseInt(off.getAttribute('x') || '0', 10);
    const y = parseInt(off.getAttribute('y') || '0', 10);
    const cx = parseInt(ext.getAttribute('cx') || '0', 10);
    const cy = parseInt(ext.getAttribute('cy') || '0', 10);
    const rot = parseInt(xfrmNode.getAttribute('rot') || '0', 10) / 60000;
    const chOff = findChild(xfrmNode, 'chOff');
    const chExt = findChild(xfrmNode, 'chExt');
    return {
      x, y, cx, cy, rot: Math.round(rot),
      chX: chOff ? parseInt(chOff.getAttribute('x') || '0', 10) : x,
      chY: chOff ? parseInt(chOff.getAttribute('y') || '0', 10) : y,
      chCx: chExt ? (parseInt(chExt.getAttribute('cx') || '1', 10) || 1) : (cx || 1),
      chCy: chExt ? (parseInt(chExt.getAttribute('cy') || '1', 10) || 1) : (cy || 1)
    };
  }

  function mapToSlideCoords(box, ctx, slideW, slideH) {
    let { x, y, cx, cy, rot } = box;
    if (ctx) {
      x = ctx.offX + ((x - ctx.chX) / ctx.chCx) * ctx.extX;
      y = ctx.offY + ((y - ctx.chY) / ctx.chCy) * ctx.extY;
      cx = (cx / ctx.chCx) * ctx.extX;
      cy = (cy / ctx.chCy) * ctx.extY;
    }
    return {
      x: Math.round(((x / slideW) * 100) * 100) / 100,
      y: Math.round(((y / slideH) * 100) * 100) / 100,
      w: Math.round(((cx / slideW) * 100) * 100) / 100,
      h: Math.round(((cy / slideH) * 100) * 100) / 100,
      rotate: rot || 0
    };
  }

  function mapAlignAttr(algn) {
    if (algn === 'ctr') return 'center';
    if (algn === 'r') return 'right';
    if (algn === 'just') return 'justify';
    if (algn === 'l') return 'left';
    return null;
  }

  function buildPlaceholderDefaults(xml, themeMap, clrMap, fontScale) {
    const phMap = {};
    const spNodes = Array.from(xml.getElementsByTagNameNS('*', 'sp'));
    spNodes.forEach((sp) => {
      const nv = findChild(sp, 'nvSpPr');
      const ph = nv ? findFirstDesc(nv, 'ph') : null;
      if (!ph) return;
      const type = ph.getAttribute('type') || 'body';
      const idx = ph.getAttribute('idx') || '';
      const spPr = findChild(sp, 'spPr');
      const xfrm = extractXfrm(spPr ? findChild(spPr, 'xfrm') : null);
      const txBody = findChild(sp, 'txBody');
      const lst = txBody ? findChild(txBody, 'lstStyle') : null;
      const lvl1 = lst ? findChild(lst, 'lvl1pPr') : null;
      const defRPr = lvl1 ? findChild(lvl1, 'defRPr') : null;
      const info = { xfrm };
      if (lvl1 && lvl1.getAttribute('algn')) info.align = mapAlignAttr(lvl1.getAttribute('algn'));
      if (defRPr) {
        if (defRPr.getAttribute('sz')) info.fontSize = Math.round((parseInt(defRPr.getAttribute('sz'), 10) / 100) * fontScale);
        if (defRPr.getAttribute('b') === '1') info.bold = true;
        const col = resolveColorNode(defRPr, themeMap, clrMap);
        if (col) info.color = col;
        const lat = findChild(defRPr, 'latin');
        if (lat && lat.getAttribute('typeface') && !lat.getAttribute('typeface').startsWith('+')) info.fontFamily = lat.getAttribute('typeface');
      }
      if (idx) phMap[type + ':' + idx] = info;
      if (!phMap[type]) phMap[type] = info;
    });
    return phMap;
  }

  function parseMasterTxStyles(masterXml, themeMap, clrMap, fontScale) {
    const out = {};
    if (!masterXml) return out;
    const txStyles = findFirstDesc(masterXml, 'txStyles');
    if (!txStyles) return out;
    [['titleStyle', 'title'], ['titleStyle', 'ctrTitle'], ['bodyStyle', 'body'], ['bodyStyle', 'subTitle'], ['otherStyle', 'other']].forEach(([nodeName, phType]) => {
      const styleNode = findChild(txStyles, nodeName);
      if (!styleNode) return;
      const lvl1 = findChild(styleNode, 'lvl1pPr');
      const defRPr = lvl1 ? findChild(lvl1, 'defRPr') : null;
      const info = {};
      if (lvl1 && lvl1.getAttribute('algn')) info.align = mapAlignAttr(lvl1.getAttribute('algn'));
      if (defRPr) {
        if (defRPr.getAttribute('sz')) info.fontSize = Math.round((parseInt(defRPr.getAttribute('sz'), 10) / 100) * fontScale);
        if (defRPr.getAttribute('b') === '1') info.bold = true;
        const col = resolveColorNode(defRPr, themeMap, clrMap);
        if (col) info.color = col;
        const lat = findChild(defRPr, 'latin');
        if (lat && lat.getAttribute('typeface') && !lat.getAttribute('typeface').startsWith('+')) info.fontFamily = lat.getAttribute('typeface');
      }
      out[phType] = info;
    });
    return out;
  }

  function extractParagraphsAndStyle(txBody, themeMap, clrMap, fontScale, inheritDefaults) {
    if (!txBody) return { text: '', richHtml: null, fontSize: 14, bold: false, italic: false, underline: false, strike: false, color: '#0f172a', align: 'left', fontFamily: null, valign: null };
    const bodyPr = findChild(txBody, 'bodyPr');
    let valign = null;
    if (bodyPr) {
      const anc = bodyPr.getAttribute('anchor');
      if (anc === 'ctr') valign = 'middle';
      else if (anc === 'b') valign = 'bottom';
      else if (anc === 't') valign = 'top';
    }

    const lstStyle = findChild(txBody, 'lstStyle');
    const paras = findChildren(txBody, 'p');
    const def = inheritDefaults || {};
    const plainLines = [];
    const htmlParas = [];
    let firstSize = null, firstColor = null, firstFont = null, firstAlign = null;
    let allBold = true, hasAnyText = false, anyMixedStyle = false;
    const seenStyles = new Set();

    paras.forEach((p, pIdx) => {
      const pPr = findChild(p, 'pPr');
      const lvl = pPr ? (parseInt(pPr.getAttribute('lvl') || '0', 10) + 1) : 1;
      const lvlStyle = lstStyle ? findChild(lstStyle, `lvl${lvl}pPr`) : null;
      const pDefRPr = (pPr && findChild(pPr, 'defRPr')) || (lvlStyle && findChild(lvlStyle, 'defRPr')) || null;
      const pAlign = mapAlignAttr((pPr && pPr.getAttribute('algn')) || (lvlStyle && lvlStyle.getAttribute('algn'))) || def.align || 'left';
      if (firstAlign === null) firstAlign = pAlign;
      else if (pAlign !== firstAlign) anyMixedStyle = true;

      let bulletPrefix = '';
      if (pPr) {
        const buNone = findChild(pPr, 'buNone');
        const buChar = !buNone && findChild(pPr, 'buChar');
        const buAuto = !buNone && findChild(pPr, 'buAutoNum');
        if (buChar) bulletPrefix = (buChar.getAttribute('char') || '•') + ' ';
        else if (buAuto) bulletPrefix = `${pIdx + 1}. `;
      }

      const runsHtml = [];
      let lineText = '';
      for (let i = 0; i < p.childNodes.length; i++) {
        const ch = p.childNodes[i];
        if (ch.nodeType !== 1) continue;
        const name = localName(ch);
        if (name === 'r' || name === 'fld') {
          const tNode = findChild(ch, 't');
          const txt = tNode ? (tNode.textContent || '') : '';
          if (!txt) continue;
          hasAnyText = true;
          const rPr = findChild(ch, 'rPr') || pDefRPr;
          const szAttr = (rPr && rPr.getAttribute('sz')) || (pDefRPr && pDefRPr.getAttribute('sz'));
          const ptSz = szAttr ? Math.max(8, Math.min(96, Math.round((parseInt(szAttr, 10) / 100) * fontScale))) : (def.fontSize || 14);
          const bAttr = rPr ? rPr.getAttribute('b') : null;
          const isBold = bAttr !== null ? bAttr === '1' : !!def.bold;
          if (!isBold && txt.trim()) allBold = false;
          const isItalic = rPr ? rPr.getAttribute('i') === '1' : false;
          const isUnder = rPr && rPr.getAttribute('u') && rPr.getAttribute('u') !== 'none';
          const isStrike = rPr && rPr.getAttribute('strike') && rPr.getAttribute('strike') !== 'noStrike';
          const rCol = (rPr && resolveColorNode(rPr, themeMap, clrMap)) || (pDefRPr && resolveColorNode(pDefRPr, themeMap, clrMap)) || def.color || '#0f172a';
          const lat = (rPr && findChild(rPr, 'latin')) || (pDefRPr && findChild(pDefRPr, 'latin'));
          const tf = (lat && lat.getAttribute('typeface') && !lat.getAttribute('typeface').startsWith('+')) ? lat.getAttribute('typeface') : (def.fontFamily || null);

          if (firstSize === null && txt.trim()) firstSize = ptSz;
          if (firstColor === null && txt.trim()) firstColor = rCol;
          if (firstFont === null && tf) firstFont = tf;

          seenStyles.add(`${ptSz}|${isBold}|${isItalic}|${rCol}`);
          if (seenStyles.size > 1) anyMixedStyle = true;

          lineText += txt;
          const styleBits = [
            `font-size:calc(${ptSz} * 0.104cqw)`,
            `color:${rCol}`,
            isBold ? 'font-weight:700' : 'font-weight:400'
          ];
          if (isItalic) styleBits.push('font-style:italic');
          if (isUnder || isStrike) styleBits.push(`text-decoration:${[isUnder ? 'underline' : '', isStrike ? 'line-through' : ''].filter(Boolean).join(' ')}`);
          if (tf) styleBits.push(`font-family:${tf.replace(/["']/g, '')},sans-serif`);
          runsHtml.push(`<span style="${styleBits.join(';')}">${escHtml(txt)}</span>`);
        } else if (name === 'br') {
          lineText += '\n';
          runsHtml.push('<br>');
        }
      }

      if (lineText.length > 0) {
        plainLines.push(bulletPrefix + lineText);
        const bulSpan = bulletPrefix ? `<span style="font-size:calc(${firstSize || def.fontSize || 14} * 0.104cqw);color:${firstColor || def.color || '#0f172a'};">${escHtml(bulletPrefix)}</span>` : '';
        htmlParas.push(`<p style="text-align:${pAlign};">${bulSpan}${runsHtml.join('')}</p>`);
      }
    });

    const text = plainLines.join('\n').trim();
    return {
      text,
      richHtml: (hasAnyText && (anyMixedStyle || htmlParas.some((h) => h.includes('<br>')))) ? htmlParas.join('') : null,
      fontSize: firstSize || def.fontSize || 14,
      bold: hasAnyText ? allBold : !!def.bold,
      italic: false,
      underline: false,
      strike: false,
      color: firstColor || def.color || '#0f172a',
      align: firstAlign || def.align || 'left',
      fontFamily: firstFont || def.fontFamily || null,
      valign
    };
  }

  async function parseChartXml(zip, chartPath, parser) {
    const entry = zip.file(chartPath);
    if (!entry) return null;
    const str = await entry.async('string');
    const xml = parser.parseFromString(str, 'application/xml');
    let chartType = 'column';
    if (findFirstDesc(xml, 'pieChart') || findFirstDesc(xml, 'pie3DChart')) chartType = 'pie';
    else if (findFirstDesc(xml, 'doughnutChart')) chartType = 'doughnut';
    else if (findFirstDesc(xml, 'lineChart') || findFirstDesc(xml, 'areaChart')) chartType = 'line';
    else if (findFirstDesc(xml, 'barChart')) {
      const barDir = findFirstDesc(xml, 'barDir');
      chartType = (barDir && barDir.getAttribute('val') === 'bar') ? 'bar' : 'column';
    }
    const titleNode = findFirstDesc(xml, 'title');
    const title = titleNode ? Array.from(titleNode.getElementsByTagNameNS('*', 't')).map((t) => t.textContent).join('').trim() : 'Chart';
    const ser = findFirstDesc(xml, 'ser');
    const catNode = ser && findFirstDesc(ser, 'cat');
    const valNode = ser && findFirstDesc(ser, 'val');
    const labels = catNode ? Array.from(catNode.getElementsByTagNameNS('*', 'v')).map((v) => (v.textContent || '').trim()) : ['A', 'B', 'C', 'D'];
    const values = valNode ? Array.from(valNode.getElementsByTagNameNS('*', 'v')).map((v) => Number(v.textContent) || 0) : [25, 40, 35, 50];
    return { chartType, title: title || 'Chart', labels, values };
  }

  function sortSlideEntries(names) {
    return names.sort((a, b) => {
      const na = parseInt((a.match(/slide(\d+)\.xml$/i) || [])[1] || '0', 10);
      const nb = parseInt((b.match(/slide(\d+)\.xml$/i) || [])[1] || '0', 10);
      return na - nb;
    });
  }

  async function importPptx(file) {
    if (!file) throw new Error('No file selected.');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext === 'ppt') throw new Error('Legacy binary .PPT files are not supported in browser-only mode. Please save as .PPTX first.');
    if (ext !== 'pptx') throw new Error('Please upload a .PPTX PowerPoint presentation.');
    if (!global.JSZip) throw new Error('JSZip library failed to load.');

    const zip = await global.JSZip.loadAsync(await file.arrayBuffer());
    const parser = new DOMParser();
    const mediaCache = {};
    const warnings = [];

    // 1. Parse presentation.xml (slide dimensions + exact slide order)
    let slideW = 12192000;
    let slideH = 6858000;
    let orderedSlides = [];
    const presEntry = zip.file('ppt/presentation.xml');
    if (presEntry) {
      const presXml = parser.parseFromString(await presEntry.async('string'), 'application/xml');
      const sldSz = findFirstDesc(presXml, 'sldSz');
      if (sldSz) {
        slideW = parseInt(sldSz.getAttribute('cx') || '12192000', 10) || 12192000;
        slideH = parseInt(sldSz.getAttribute('cy') || '6858000', 10) || 6858000;
      }
      const presRels = await parseRels(zip, 'ppt/presentation.xml', parser);
      const sldIds = Array.from(presXml.getElementsByTagNameNS('*', 'sldId'));
      orderedSlides = sldIds.map((node) => {
        const rid = node.getAttribute('r:id') || node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        return rid && presRels[rid] ? presRels[rid].target : null;
      }).filter((p) => p && zip.file(p));
    }
    if (!orderedSlides.length) {
      orderedSlides = sortSlideEntries(Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k)));
    }
    if (!orderedSlides.length) throw new Error('No readable slides found inside this .PPTX archive.');

    const slideWidthPt = slideW / EMU_PER_PT;
    const fontScale = 960 / slideWidthPt;
    const slideSize = (slideW / slideH) < 1.5 ? '4:3' : '16:9';

    // Default theme fallback from theme1.xml
    let defaultThemeMap = parseThemeColors(null);
    const theme1Entry = zip.file('ppt/theme/theme1.xml');
    if (theme1Entry) {
      defaultThemeMap = parseThemeColors(parser.parseFromString(await theme1Entry.async('string'), 'application/xml'));
    }

    const parsedXmlCache = {};
    const getXml = async (p) => {
      if (!p) return null;
      if (parsedXmlCache[p]) return parsedXmlCache[p];
      const f = zip.file(p);
      if (!f) return null;
      parsedXmlCache[p] = parser.parseFromString(await f.async('string'), 'application/xml');
      return parsedXmlCache[p];
    };

    const slides = [];
    let skippedEmf = false;

    async function collectTreeElements(spTree, grpCtx, ctxInfo, outList, isMasterOrLayout) {
      if (!spTree) return;
      const { themeMap, clrMap, relsMap, phDefaults, masterTxStyles, slideIdx } = ctxInfo;

      for (let i = 0; i < spTree.childNodes.length; i++) {
        const node = spTree.childNodes[i];
        if (node.nodeType !== 1) continue;
        const name = localName(node);

        if (name === 'grpSp') {
          const grpPr = findChild(node, 'grpSpPr');
          const box = extractXfrm(grpPr ? findChild(grpPr, 'xfrm') : null);
          let nextCtx = grpCtx;
          if (box && box.cx > 0 && box.cy > 0) {
            const worldOffX = grpCtx ? grpCtx.offX + ((box.x - grpCtx.chX) / grpCtx.chCx) * grpCtx.extX : box.x;
            const worldOffY = grpCtx ? grpCtx.offY + ((box.y - grpCtx.chY) / grpCtx.chCy) * grpCtx.extY : box.y;
            const worldExtX = grpCtx ? (box.cx / grpCtx.chCx) * grpCtx.extX : box.cx;
            const worldExtY = grpCtx ? (box.cy / grpCtx.chCy) * grpCtx.extY : box.cy;
            nextCtx = { offX: worldOffX, offY: worldOffY, extX: worldExtX, extY: worldExtY, chX: box.chX, chY: box.chY, chCx: box.chCx, chCy: box.chCy };
          }
          await collectTreeElements(node, nextCtx, ctxInfo, outList, isMasterOrLayout);
        } else if (name === 'pic') {
          const spPr = findChild(node, 'spPr');
          const blipFill = findChild(node, 'blipFill');
          const box = extractXfrm(spPr ? findChild(spPr, 'xfrm') : null);
          const blip = blipFill ? findFirstDesc(blipFill, 'blip') : null;
          const rId = blip && (blip.getAttribute('r:embed') || blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed'));
          if (box && box.cx > 0 && box.cy > 0 && rId && relsMap[rId]) {
            const uri = await loadMediaDataUri(zip, relsMap[rId].target, mediaCache);
            if (uri) {
              const c = mapToSlideCoords(box, grpCtx, slideW, slideH);
              outList.push({
                id: 'img_' + slideIdx + '_' + outList.length + '_' + Date.now(),
                type: 'image',
                src: uri,
                x: c.x, y: c.y, w: c.w, h: c.h, rotate: c.rotate
              });
            } else {
              skippedEmf = true;
            }
          }
        } else if (name === 'cxnSp') {
          const spPr = findChild(node, 'spPr');
          const styleEl = findChild(node, 'style');
          const box = extractXfrm(spPr ? findChild(spPr, 'xfrm') : null);
          const bInfo = resolveBorderInfo(spPr, styleEl, themeMap, clrMap);
          if (box && (box.cx > 0 || box.cy > 0) && bInfo) {
            const c = mapToSlideCoords(box, grpCtx, slideW, slideH);
            const isHoriz = c.h < 0.8;
            const isVert = c.w < 0.8;
            outList.push({
              id: 'ln_' + slideIdx + '_' + outList.length + '_' + Date.now(),
              type: 'shape',
              shape: 'rect',
              x: c.x,
              y: c.y,
              w: Math.max(isVert ? 0.35 : 0.4, c.w),
              h: Math.max(isHoriz ? 0.35 : 0.4, c.h),
              rotate: c.rotate,
              pad: 0,
              text: '',
              bg: bInfo.borderColor,
              radius: '0px',
              fontSize: 10,
              color: bInfo.borderColor
            });
          }
        } else if (name === 'sp') {
          const nv = findChild(node, 'nvSpPr');
          const ph = nv ? findFirstDesc(nv, 'ph') : null;
          if (isMasterOrLayout && ph) continue; // skip master/layout template prompt boxes
          const phType = ph ? (ph.getAttribute('type') || 'body') : null;
          const phIdx = ph ? (ph.getAttribute('idx') || '') : '';
          const phDef = ph ? (phDefaults[phType + ':' + phIdx] || phDefaults[phType] || masterTxStyles[phType] || {}) : {};

          const spPr = findChild(node, 'spPr');
          const styleEl = findChild(node, 'style');
          let box = extractXfrm(spPr ? findChild(spPr, 'xfrm') : null);
          if ((!box || (box.cx === 0 && box.cy === 0)) && phDef.xfrm) box = phDef.xfrm;
          if (!box || (box.cx <= 0 && box.cy <= 0)) continue;

          const prstGeom = spPr ? findChild(spPr, 'prstGeom') : null;
          const prst = prstGeom ? prstGeom.getAttribute('prst') : null;
          const fillInfo = await resolveFillCss(spPr, styleEl, themeMap, clrMap, relsMap, zip, mediaCache);
          const bInfo = resolveBorderInfo(spPr, styleEl, themeMap, clrMap);
          const txBody = findChild(node, 'txBody');
          const txtInfo = extractParagraphsAndStyle(txBody, themeMap, clrMap, fontScale, phDef);

          // Skip invisible empty placeholders like slide numbers/date/footer
          const hasVisibleFill = (fillInfo.fill && fillInfo.fill !== 'transparent') || !!fillInfo.bgImage;
          const hasVisibleBorder = !!bInfo;
          if (!txtInfo.text && !hasVisibleFill && !hasVisibleBorder) continue;
          if (ph && (phType === 'sldNum' || phType === 'dt' || phType === 'ftr') && !hasVisibleFill && !hasVisibleBorder && txtInfo.text.length < 15) continue;

          const c = mapToSlideCoords(box, grpCtx, slideW, slideH);
          const mappedShape = mapShapePreset(prst);
          const isShapeBox = hasVisibleFill || hasVisibleBorder || (mappedShape && mappedShape !== 'rect' && mappedShape !== 'roundRect');

          // Compute corner radius from roundRect avLst adj if present
          let radius;
          if (prst === 'roundRect') {
            const gd = prstGeom ? findFirstDesc(prstGeom, 'gd') : null;
            const adjMatch = gd && (gd.getAttribute('fmla') || '').match(/val\s+(\d+)/);
            if (adjMatch) {
              const frac = parseInt(adjMatch[1], 10) / 100000;
              radius = frac >= 0.45 ? '999px' : `${Math.max(4, Math.min(28, Math.round(frac * 90)))}px`;
            } else {
              radius = '10px';
            }
          } else if (prst === 'ellipse') {
            radius = '50%';
          } else if (prst === 'rect') {
            radius = '0px';
          }

          const elObj = {
            id: 'sp_' + slideIdx + '_' + outList.length + '_' + Date.now(),
            type: isShapeBox ? 'shape' : 'text',
            shape: isShapeBox ? (mappedShape || 'rect') : undefined,
            x: c.x,
            y: c.y,
            w: Math.max(0.5, c.w),
            h: Math.max(0.5, c.h),
            rotate: c.rotate,
            text: txtInfo.text,
            richHtml: txtInfo.richHtml || undefined,
            fontSize: txtInfo.fontSize,
            bold: txtInfo.bold,
            italic: txtInfo.italic,
            underline: txtInfo.underline,
            strike: txtInfo.strike,
            fontFamily: txtInfo.fontFamily || undefined,
            color: txtInfo.color,
            bg: fillInfo.fill || 'transparent',
            bgImage: fillInfo.bgImage || undefined,
            borderColor: bInfo ? bInfo.borderColor : undefined,
            borderWidth: bInfo ? bInfo.borderWidth : undefined,
            radius: radius,
            valign: txtInfo.valign || (isShapeBox ? 'middle' : 'top'),
            align: txtInfo.align || (isShapeBox ? 'center' : 'left')
          };
          if (!hasVisibleFill && hasVisibleBorder && isShapeBox) {
            elObj.bg = 'transparent';
          }
          if (c.h < 1.8 || c.w < 1.5 || hasVisibleFill) {
            elObj.pad = c.h < 4 ? '2px 6px' : undefined;
          }
          outList.push(elObj);
        } else if (name === 'graphicFrame') {
          const box = extractXfrm(findChild(node, 'xfrm'));
          const c = box && box.cx > 0 ? mapToSlideCoords(box, grpCtx, slideW, slideH) : { x: 6, y: 20, w: 88, h: 40, rotate: 0 };

          const tbl = findFirstDesc(node, 'tbl');
          if (tbl) {
            const cellStyles = {};
            const rows = findChildren(tbl, 'tr').map((tr, rIdx) => {
              return findChildren(tr, 'tc').map((tc, cIdx) => {
                const txBody = findChild(tc, 'txBody');
                const tcPr = findChild(tc, 'tcPr');
                const tStyle = extractParagraphsAndStyle(txBody, themeMap, clrMap, fontScale, {});
                let cellBg = null;
                if (tcPr) {
                  const sf = findChild(tcPr, 'solidFill');
                  if (sf) cellBg = resolveColorNode(tcPr, themeMap, clrMap);
                }
                if (cellBg || tStyle.color !== '#0f172a' || tStyle.bold || tStyle.align !== 'left') {
                  cellStyles[rIdx + ':' + cIdx] = {
                    bg: cellBg || undefined,
                    color: tStyle.color,
                    bold: tStyle.bold,
                    align: tStyle.align
                  };
                }
                return tStyle.text;
              });
            }).filter((r) => r.length > 0);
            if (rows.length) {
              outList.push({
                id: 'tbl_' + slideIdx + '_' + outList.length + '_' + Date.now(),
                type: 'table',
                x: c.x, y: c.y, w: c.w, h: c.h,
                rows,
                cellStyles: Object.keys(cellStyles).length ? cellStyles : undefined
              });
            }
          } else {
            const chartRef = findFirstDesc(node, 'chart');
            const cRid = chartRef && (chartRef.getAttribute('r:id') || chartRef.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
            if (cRid && relsMap[cRid]) {
              const chData = await parseChartXml(zip, relsMap[cRid].target, parser);
              if (chData) {
                outList.push({
                  id: 'cht_' + slideIdx + '_' + outList.length + '_' + Date.now(),
                  type: 'chart',
                  x: c.x, y: c.y, w: c.w, h: c.h,
                  chartType: chData.chartType,
                  title: chData.title,
                  labels: chData.labels,
                  values: chData.values
                });
              }
            }
          }
        }
      }
    }

    for (let i = 0; i < orderedSlides.length; i++) {
      const slidePath = orderedSlides[i];
      const slideXml = await getXml(slidePath);
      if (!slideXml) continue;
      const slideRels = await parseRels(zip, slidePath, parser);

      const layoutRel = Object.values(slideRels).find((r) => r.type.endsWith('/slideLayout'));
      const layoutPath = layoutRel ? layoutRel.target : null;
      const layoutXml = await getXml(layoutPath);
      const layoutRels = layoutPath ? await parseRels(zip, layoutPath, parser) : {};

      const masterRel = Object.values(layoutRels).find((r) => r.type.endsWith('/slideMaster'));
      const masterPath = masterRel ? masterRel.target : null;
      const masterXml = await getXml(masterPath);
      const masterRels = masterPath ? await parseRels(zip, masterPath, parser) : {};

      const themeRel = Object.values(masterRels).find((r) => r.type.endsWith('/theme'));
      const themeXml = themeRel ? await getXml(themeRel.target) : null;
      const themeMap = themeXml ? parseThemeColors(themeXml) : defaultThemeMap;
      const clrMap = Object.assign({}, parseColorMap(masterXml), parseColorMap(layoutXml), parseColorMap(slideXml));

      const sldNode = findFirstDesc(slideXml, 'sld');
      const showMasterSp = !sldNode || sldNode.getAttribute('showMasterSp') !== '0';
      const layoutNode = layoutXml ? findFirstDesc(layoutXml, 'sldLayout') : null;
      const showMasterOnLayout = !layoutNode || layoutNode.getAttribute('showMasterSp') !== '0';

      const masterTxStyles = parseMasterTxStyles(masterXml, themeMap, clrMap, fontScale);
      const phDefaults = Object.assign({},
        masterXml ? buildPlaceholderDefaults(masterXml, themeMap, clrMap, fontScale) : {},
        layoutXml ? buildPlaceholderDefaults(layoutXml, themeMap, clrMap, fontScale) : {}
      );

      // Slide Background cascade: Slide -> Layout -> Master
      let slideBg = '#ffffff';
      let slideBgImage = null;
      const bgSources = [
        { xml: slideXml, rels: slideRels },
        { xml: layoutXml, rels: layoutRels },
        { xml: masterXml, rels: masterRels }
      ];
      for (const src of bgSources) {
        if (!src.xml) continue;
        const cSld = findFirstDesc(src.xml, 'cSld');
        const bgNode = cSld ? findChild(cSld, 'bg') : null;
        if (!bgNode) continue;
        const bgPr = findChild(bgNode, 'bgPr');
        const bgRef = findChild(bgNode, 'bgRef');
        if (bgPr) {
          const bFill = await resolveFillCss(bgPr, null, themeMap, clrMap, src.rels, zip, mediaCache);
          if (bFill.fill && bFill.fill !== 'transparent') slideBg = bFill.fill;
          if (bFill.bgImage) slideBgImage = bFill.bgImage;
          break;
        } else if (bgRef) {
          const col = resolveColorNode(bgRef, themeMap, clrMap);
          if (col) { slideBg = col; break; }
        }
      }

      const elements = [];
      if (showMasterSp && showMasterOnLayout && masterXml) {
        const mTree = findFirstDesc(masterXml, 'spTree');
        await collectTreeElements(mTree, null, { themeMap, clrMap, relsMap: masterRels, phDefaults, masterTxStyles, slideIdx: i }, elements, true);
      }
      if (showMasterSp && layoutXml) {
        const lTree = findFirstDesc(layoutXml, 'spTree');
        await collectTreeElements(lTree, null, { themeMap, clrMap, relsMap: layoutRels, phDefaults, masterTxStyles, slideIdx: i }, elements, true);
      }
      const spTree = findFirstDesc(slideXml, 'spTree');
      await collectTreeElements(spTree, null, { themeMap, clrMap, relsMap: slideRels, phDefaults, masterTxStyles, slideIdx: i }, elements, false);

      // Extract Speaker Notes
      let notes = '';
      const notesRel = Object.values(slideRels).find((r) => r.type.endsWith('/notesSlide'));
      if (notesRel) {
        const notesXml = await getXml(notesRel.target);
        if (notesXml) {
          const nSpNodes = Array.from(notesXml.getElementsByTagNameNS('*', 'sp'));
          notes = nSpNodes.map((sp) => {
            const ph = findFirstDesc(sp, 'ph');
            if (ph && ph.getAttribute('type') === 'sldNum') return '';
            return extractParagraphsAndStyle(findChild(sp, 'txBody'), themeMap, clrMap, 1, {}).text;
          }).filter(Boolean).join('\n').trim();
        }
      }

      if (!elements.length) {
        elements.push({
          id: 'el_empty_' + i,
          type: 'text',
          x: 8, y: 12, w: 84, h: 18,
          text: 'Imported Slide ' + (i + 1),
          fontSize: 24, bold: true, color: '#0f172a', bg: 'transparent', align: 'left'
        });
      }

      slides.push({
        id: 'sl_' + i + '_' + Date.now(),
        bg: slideBg,
        bgImage: slideBgImage || undefined,
        notes,
        elements
      });
    }

    if (skippedEmf) {
      warnings.push('Some legacy Windows EMF/WMF vector icons could not be rasterized natively by the browser; standard PNG/JPG/SVG images, shapes, colors, fonts, tables, charts, and speaker notes were imported cleanly.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'Imported Deck';
    return { name: baseName, slideSize, slides, warnings };
  }

  function hexClean(col, fallback) {
    if (!col || col === 'transparent') return fallback || 'FFFFFF';
    if (/^#[0-9a-f]{6}$/i.test(col.trim())) return col.trim().slice(1).toUpperCase();
    const m = col.match(/#[0-9a-f]{6}/i);
    if (m) return m[0].slice(1).toUpperCase();
    const rgb = col.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (rgb) return [rgb[1], rgb[2], rgb[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
    return fallback || 'FFFFFF';
  }

  function richHtmlToPptxRuns(el) {
    if (!el.richHtml) return String(el.text || '');
    const doc = new DOMParser().parseFromString(el.richHtml, 'text/html');
    const paras = Array.from(doc.body.querySelectorAll('p'));
    if (!paras.length) return String(el.text || '');
    const runs = [];
    paras.forEach((p, pIdx) => {
      const pAlign = p.style.textAlign || el.align || 'left';
      const spans = Array.from(p.childNodes);
      const lineItems = [];
      spans.forEach((node) => {
        if (node.nodeType === 3 && node.nodeValue) {
          lineItems.push({ text: node.nodeValue, options: { fontSize: Number(el.fontSize || 16), bold: !!el.bold, color: hexClean(el.color, '0F172A'), align: pAlign } });
        } else if (node.nodeType === 1) {
          if (node.tagName === 'BR') {
            lineItems.push({ text: '\n', options: {} });
          } else {
            const st = node.style || {};
            const szMatch = (st.fontSize || '').match(/([\d.]+)/);
            const sz = szMatch ? Number(szMatch[1]) : Number(el.fontSize || 16);
            lineItems.push({
              text: node.textContent || '',
              options: {
                fontSize: Math.max(8, Math.min(96, Math.round(sz))),
                bold: st.fontWeight === '700' || st.fontWeight === 'bold',
                italic: st.fontStyle === 'italic',
                color: st.color ? hexClean(st.color, '0F172A') : hexClean(el.color, '0F172A'),
                align: pAlign
              }
            });
          }
        }
      });
      if (lineItems.length && pIdx < paras.length - 1) {
        lineItems[lineItems.length - 1].options.breakLine = true;
      }
      runs.push(...lineItems);
    });
    return runs.length ? runs : String(el.text || '');
  }

  async function buildPptxInstance(deck) {
    if (!global.PptxGenJS) throw new Error('PptxGenJS library failed to load.');
    const pptx = new global.PptxGenJS();
    pptx.layout = (deck && deck.slideSize === '4:3') ? 'LAYOUT_4x3' : 'LAYOUT_16x9';
    pptx.title = deck.name || 'SOLMATES PowerPoint Deck';
    pptx.author = 'SOLMATES PowerPoint Studio';

    const W = 10;
    const H = (deck && deck.slideSize === '4:3') ? 7.5 : 5.625;
    const warnings = [];

    (deck.slides || []).forEach((slide) => {
      const s = pptx.addSlide();
      if (slide.bgImage) s.background = { data: slide.bgImage };
      else s.background = { color: hexClean(slide.bg, 'FFFFFF') };

      if (slide.notes && slide.notes.trim()) {
        s.addNotes(slide.notes.trim());
      }

      (slide.elements || []).forEach((el) => {
        const x = (Number(el.x || 0) / 100) * W;
        const y = (Number(el.y || 0) / 100) * H;
        const w = (Number(el.w || 30) / 100) * W;
        const h = (Number(el.h || 15) / 100) * H;

        if (el.type === 'text') {
          const opts = {
            x, y, w, h,
            fontFace: el.fontFamily ? el.fontFamily.split(',')[0].replace(/['"]/g, '').trim() : 'Calibri',
            fontSize: Number(el.fontSize || 16),
            bold: !!el.bold,
            italic: !!el.italic,
            underline: el.underline ? { style: 'sng' } : undefined,
            strike: !!el.strike,
            shadow: el.shadow ? { type: 'outer', blur: 4, offset: 2, angle: 45, color: '000000', opacity: 0.3 } : undefined,
            line: el.borderColor ? { color: hexClean(el.borderColor, '0F2B46'), width: Number(el.borderWidth || 1.5) } : (el.border ? { color: '0F2B46', width: 1.5 } : undefined),
            rotate: el.rotate ? Number(el.rotate) : undefined,
            color: hexClean(el.color, '0F172A'),
            align: el.align || 'left',
            valign: el.valign === 'middle' ? 'middle' : (el.valign === 'bottom' ? 'bottom' : 'top'),
            margin: 4
          };
          if (el.bg && el.bg !== 'transparent') opts.fill = { color: hexClean(el.bg, 'EFF6FF') };
          s.addText(richHtmlToPptxRuns(el), opts);
        } else if (el.type === 'shape') {
          const shapeMap = {
            ellipse: pptx.ShapeType.ellipse,
            rect: pptx.ShapeType.rect,
            triangle: pptx.ShapeType.triangle,
            diamond: pptx.ShapeType.diamond,
            pentagon: pptx.ShapeType.pentagon,
            hexagon: pptx.ShapeType.hexagon,
            rightArrow: pptx.ShapeType.rightArrow,
            leftArrow: pptx.ShapeType.leftArrow,
            doubleArrow: pptx.ShapeType.leftRightArrow,
            chevron: pptx.ShapeType.chevron,
            star5: pptx.ShapeType.star5,
            badgeSeal: pptx.ShapeType.star16,
            ribbon: pptx.ShapeType.ribbon2,
            shield: pptx.ShapeType.homePlate
          };
          const shapeType = shapeMap[el.shape] || pptx.ShapeType.roundRect;
          const shapeOpts = {
            shape: shapeType,
            x, y, w, h,
            rotate: el.rotate ? Number(el.rotate) : undefined,
            color: hexClean(el.color, 'FFFFFF'),
            fontFace: el.fontFamily ? el.fontFamily.split(',')[0].replace(/['"]/g, '').trim() : 'Calibri',
            fontSize: Number(el.fontSize || 15),
            bold: !!el.bold,
            italic: !!el.italic,
            strike: !!el.strike,
            line: el.borderColor ? { color: hexClean(el.borderColor, '0F2B46'), width: Number(el.borderWidth || 1.5) } : (el.border ? { color: '0F2B46', width: 1.5 } : undefined),
            align: el.align || 'center',
            valign: el.valign === 'top' ? 'top' : (el.valign === 'bottom' ? 'bottom' : 'middle')
          };
          if (el.bg !== 'transparent') shapeOpts.fill = { color: hexClean(el.bg, 'EA580C') };
          s.addText(richHtmlToPptxRuns(el), shapeOpts);
        } else if (el.type === 'chart') {
          const labels = el.labels || ['Q1', 'Q2', 'Q3', 'Q4'];
          const values = (el.values || [24, 38, 31, 49]).map(Number);
          const cTypeKey = String(el.chartType || 'column').toLowerCase();
          const cType = cTypeKey === 'line' ? pptx.ChartType.line
            : (cTypeKey === 'pie' ? pptx.ChartType.pie
              : (cTypeKey === 'doughnut' ? pptx.ChartType.doughnut : pptx.ChartType.bar));
          try {
            s.addChart(cType, [{ name: el.title || 'Series 1', labels, values }], {
              x, y, w, h, showTitle: true, title: el.title || 'Chart', showValue: true,
              barDir: cTypeKey === 'bar' ? 'bar' : 'col',
              chartColors: ['0F2B46', '1D4ED8', '059669', 'EA580C', '7C3AED']
            });
          } catch (_) {
            s.addTable([[el.title || 'Category', 'Value']].concat(labels.map((l, idx) => [l, String(values[idx] || 0)])), { x, y, w });
          }
        } else if (el.type === 'table') {
          const rows = Array.isArray(el.rows) && el.rows.length ? el.rows : [['Header 1', 'Header 2'], ['Row 1', 'Row 2']];
          const tblRows = rows.map((r, rIdx) => r.map((cellVal, cIdx) => {
            const cm = el.cellStyles && el.cellStyles[rIdx + ':' + cIdx];
            return {
              text: String(cellVal || ''),
              options: {
                bold: cm && cm.bold !== undefined ? cm.bold : (rIdx === 0),
                fill: { color: (cm && cm.bg) ? hexClean(cm.bg, 'FFFFFF') : (rIdx === 0 ? 'FFF7ED' : 'FFFFFF') },
                color: (cm && cm.color) ? hexClean(cm.color, '0F172A') : '0F172A',
                fontSize: 12
              }
            };
          }));
          s.addTable(tblRows, {
            x, y, w,
            border: { pt: 1, color: 'CBD5E1' }
          });
        } else if (el.type === 'image' && el.src) {
          try {
            s.addImage({ data: el.src, x, y, w, h });
          } catch (err) {
            warnings.push('One image element could not be embedded cleanly into PPTX.');
          }
        }
      });
    });

    return { pptx, warnings };
  }

  async function exportPptx(deck) {
    const { pptx, warnings } = await buildPptxInstance(deck);
    const safeName = String((deck && deck.name) || 'SOLMATES_Presentation').replace(/[^a-z0-9_\- ]/gi, '_').trim() || 'SOLMATES_Presentation';
    await pptx.writeFile({ fileName: safeName + '.pptx' });
    return { ok: true, fileName: safeName + '.pptx', warnings };
  }

  async function exportPptxBlob(deck) {
    const { pptx, warnings } = await buildPptxInstance(deck);
    const blob = await pptx.write({ outputType: 'blob' });
    return { blob, warnings };
  }

  global.PptBridge = {
    importPptx,
    exportPptx,
    exportPptxBlob
  };
})(window);
