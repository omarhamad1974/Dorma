/* ================= THE PAGE, PAINTED ON A CANVAS =================
   Paints a part of the page exactly as it stands into a canvas, so a carousel can be filmed frame by frame
   (carouselfilm.js). Big pictures, videos and canvases are painted directly, with their place, crop, clip, filter and
   opacity. Everything else (words, buttons, shades) is copied with its computed styles into an SVG picture and kept
   until it changes, so a still moment costs almost nothing. Fonts and small pictures travel inside the copy.
   Not carried over: blur behind glass (backdrop-filter) and ::before / ::after with counters. */

/* Styles that are worth copying. Inherited ones are written when they differ from the parent, the rest when they differ from a bare tag. */
const INHERITED = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-numeric', 'font-feature-settings', 'font-variation-settings', 'font-kerning', 'letter-spacing', 'line-height', 'word-spacing', 'text-align', 'text-transform', 'text-indent', 'text-shadow', 'text-wrap', 'white-space', 'word-break', 'overflow-wrap', 'direction', 'visibility', 'list-style-type', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-opacity', 'stroke-opacity', '-webkit-text-fill-color', '-webkit-text-stroke-width', '-webkit-text-stroke-color'];
const OWN = ['display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'float', 'box-sizing', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius',
  'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat', 'background-clip', '-webkit-background-clip', 'background-origin', 'background-blend-mode', 'mix-blend-mode', 'box-shadow', 'opacity', 'transform', 'transform-origin', 'translate', 'scale', 'rotate', 'filter', 'clip-path', 'mask-image', 'mask-size', 'mask-position', 'mask-repeat',
  'overflow-x', 'overflow-y', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'justify-content', 'align-items', 'align-content', 'align-self', 'justify-self', 'order', 'row-gap', 'column-gap', 'grid-template-columns', 'grid-template-rows', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end', 'object-fit', 'object-position', 'vertical-align', 'text-decoration-line', 'text-decoration-color', 'text-overflow', 'aspect-ratio', 'isolation', 'stroke-dasharray', 'stroke-dashoffset', 'writing-mode', 'appearance'];

const bare = new Map(); // tag → its computed styles with nothing set
function bareOf(el) {
  const k = el.namespaceURI + el.localName; let v = bare.get(k); if (v) return v;
  const x = document.createElementNS(el.namespaceURI, el.localName), box = document.createElement('div'); box.style.cssText = 'all:initial;position:absolute;visibility:hidden'; x.style.setProperty('all', 'initial'); x.style.removeProperty('all');
  const host = document.createElement('iframe'); host.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden'; document.documentElement.append(host);
  host.contentDocument.body.append(x); const cs = host.contentWindow.getComputedStyle(x); v = {}; OWN.forEach((p) => { v[p] = cs.getPropertyValue(p); }); host.remove(); bare.set(k, v); return v;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const small = new Map(); // address → data URL of a small picture

/** Styles of one element as text. top: the element that starts a copy (its place is set by hand). */
function styleText(cs, up, base, over = '') {
  let s = '';
  for (const p of INHERITED) { const v = cs.getPropertyValue(p); if (v && (!up || v !== up.getPropertyValue(p))) s += p + ':' + v + ';'; }
  for (const p of OWN) { const v = cs.getPropertyValue(p); if (v && v !== base[p]) s += p + ':' + (p.startsWith('overflow') && v !== 'visible' ? 'hidden' : v) + ';'; } // no scroll bars in a picture
  return s + 'transition:none;animation:none;' + over;
}
function pseudo(el, which, cs0) {
  const cs = getComputedStyle(el, which), c = cs.content; if (!c || c === 'none' || c === 'normal' || cs.display === 'none') return '';
  const t = /^"(.*)"$/.exec(c); return `<span style="${esc(styleText(cs, cs0, bareOf(document.createElement('span'))))}">${t ? esc(t[1].replace(/\\"/g, '"')) : ''}</span>`;
}
function copy(el, up, over) {
  const cs = getComputedStyle(el); if (cs.display === 'none') return '';
  const svg = el.namespaceURI === 'http://www.w3.org/2000/svg', tag = el.localName; if (tag === 'style' || tag === 'script') return '';
  const name = svg ? tag : ['button', 'a', 'input', 'select', 'textarea'].includes(tag) ? 'div' : tag; // plain boxes: no control behaviour in a picture
  const st = esc(styleText(cs, up, bareOf(name === tag ? el : document.createElement(name)), over));
  if (tag === 'img') { const src = small.get(el.currentSrc || el.src); return src ? `<img src="${src}" style="${st}"/>` : `<span style="${st}"></span>`; }
  let at = ''; if (svg) for (const a of el.attributes) if (a.name !== 'style' && a.name !== 'class') at += ` ${a.name}="${esc(a.value)}"`;
  if (tag === 'svg' && !/ xmlns=/.test(at)) at += ' xmlns="http://www.w3.org/2000/svg"';
  let inner = svg ? '' : pseudo(el, '::before', cs);
  el.childNodes.forEach((n) => { if (n.nodeType === 3) inner += esc(n.nodeValue); else if (n.nodeType === 1) inner += copy(n, cs); });
  if (!svg) inner += pseudo(el, '::after', cs);
  return `<${name}${at} style="${st}">${inner}</${name}>`;
}

const toData = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob); });
/** The @font-face rules this part needs (its families, and only the files with its letters), with the files inside. */
export async function fontCss(root, extra = '') {
  const fams = new Set(), letters = new Set([...(root.textContent + extra + '0123456789')].map((c) => c.codePointAt(0)));
  [root, ...root.querySelectorAll('*')].forEach((el) => getComputedStyle(el).fontFamily.split(',').forEach((f) => fams.add(f.trim().replace(/^["']|["']$/g, '').toLowerCase())));
  let css = '';
  for (const sh of [...document.styleSheets]) {
    try { [...sh.cssRules].forEach((r) => { if (r.constructor.name === 'CSSFontFaceRule') css += r.cssText + '\n'; }); }
    catch { try { css += await (await fetch(sh.href)).text(); } catch { /* that sheet can't be read: its font falls back */ } }
  }
  const inRange = (r) => !r || r.split(',').some((x) => { const m = /U\+([\da-f?]+)(?:-([\da-f]+))?/i.exec(x); if (!m) return false; const a = parseInt(m[1].replace(/\?/g, '0'), 16), b = parseInt(m[2] || m[1].replace(/\?/g, 'F'), 16); for (const c of letters) if (c >= a && c <= b) return true; return false; });
  const files = new Map(), out = [];
  for (const m of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const b = m[1], fam = (/font-family:\s*["']?([^;"']+)/i.exec(b) || [])[1], url = (/url\(["']?([^)"']+)/.exec(b) || [])[1], range = (/unicode-range:\s*([^;]+)/i.exec(b) || [])[1];
    if (!fam || !url || !fams.has(fam.trim().toLowerCase()) || !inRange(range)) continue;
    if (!files.has(url)) files.set(url, url.startsWith('data:') ? Promise.resolve(url) : fetch(new URL(url, document.baseURI)).then((r) => r.blob()).then(toData).catch(() => ''));
    out.push([b, url]);
  }
  const got = await Promise.all(out.map(async ([b, u]) => { const d = await files.get(u); return d ? `@font-face{${b.replace(/src:[^;]+;?/i, '')};src:url(${d})}` : ''; }));
  return got.join('');
}
/** Reads the small pictures of this part ahead of time (thumbnails, logos). */
export async function smallPictures(root) {
  await Promise.all([...root.querySelectorAll('img')].map(async (im) => {
    const src = im.currentSrc || im.src; if (!src || small.has(src)) return;
    try { const x = new Image(); x.crossOrigin = 'anonymous'; x.src = src; await x.decode();
      const w = Math.max(1, Math.round(im.clientWidth || 200)) * 3, k = Math.min(1, w / (x.naturalWidth || w)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((x.naturalWidth || 200) * k)); c.height = Math.max(1, Math.round((x.naturalHeight || 200) * k));
      c.getContext('2d').drawImage(x, 0, 0, c.width, c.height); small.set(src, c.toDataURL('image/webp', 0.92)); } catch { /* left out */ }
  }));
}

/** A painter for one element at w × h (CSS pixels) into a canvas `scale` times as big. */
export function painter(root, { scale, fonts = '' }) {
  const W = root.clientWidth, H = root.clientHeight, kept = new Map(); let count = { made: 0, used: 0 };
  const big = (el) => el.matches('video,canvas') || (el.matches('img') && !!el.closest('.stage'));
  const hasBig = (el) => big(el) || [...el.querySelectorAll('video,canvas,.stage img')].length > 0;
  /* a picture from another address that was not read openly would lock the whole canvas */
  const allowed = (el) => el.localName === 'canvas' || /^(data|blob):/.test(el.currentSrc || el.src) || !!el.crossOrigin || new URL(el.currentSrc || el.src, location.href).origin === location.origin;
  const px = (v) => parseFloat(v) || 0;
  const place = (el) => { let x = 0, y = 0, e = el; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };

  /* pass 1: a list of things to paint, and the copies still to be made */
  function plan(el, up, list) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || el.localName === 'style') return;
    const hid = cs.visibility === 'hidden', op = px(cs.opacity); if (op < 0.004) return;
    if (!hasBig(el)) {
      if (hid && ![...el.querySelectorAll('*')].some((x) => getComputedStyle(x).visibility === 'visible')) return;
      const P = place(el), str = copy(el, null, `position:absolute;left:${P.x}px;top:${P.y}px;right:auto;bottom:auto;margin:0;width:${cs.width};height:${cs.height};mix-blend-mode:normal;`); if (str) list.push({ str, blend: cs.mixBlendMode }); return;
    }
    if (big(el)) { if (!hid) list.push({ el, cs, box: place(el) }); return; }
    const kids = [...el.children].map((k, i) => ({ k, i, z: parseInt(getComputedStyle(k).zIndex, 10) || 0 })).sort((a, b) => a.z - b.z || a.i - b.i), own = [];
    const bg = !hid && (cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor));
    const P = place(el), extra = (which) => { const x = pseudo(el, which, null); if (x) own.push({ str: `<div style="position:absolute;left:${P.x}px;top:${P.y}px;width:${P.w}px;height:${P.h}px">${x}</div>` }); }; // its own ::before and ::after (a dimmed picture)
    extra('::before'); kids.forEach(({ k }) => plan(k, cs, own)); extra('::after');
    list.push({ group: own, cs, box: P, bg: bg ? cs.backgroundColor : '' });
  }
  async function picture(str) {
    const hit = kept.get(str); if (hit) { count.used++; kept.delete(str); kept.set(str, hit); return hit; } // the ones in use stay longest
    count.made++; const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" viewBox="0 0 ${W} ${H}"><style>${fonts}</style><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${W}px;height:${H}px;overflow:hidden">${str}</div></foreignObject></svg>`);
    await im.decode(); const b = document.createElement('canvas'); b.width = im.naturalWidth; b.height = im.naturalHeight; b.getContext('2d').drawImage(im, 0, 0); kept.set(str, b); // a canvas, not an ImageBitmap: that one counts as closed to reading
    if (kept.size > 12) { kept.delete(kept.keys().next().value); }
    return b;
  }
  const need = (list, out = []) => { list.forEach((x) => { if (x.group) need(x.group, out); else if (x.str) out.push(x); }); return out; };
  const matrix = (g, cs, B) => { if (cs.transform === 'none') return; const m = new DOMMatrix(cs.transform), [ox, oy] = cs.transformOrigin.split(' ').map(px); g.translate(B.x + ox, B.y + oy); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.translate(-B.x - ox, -B.y - oy); };
  function clip(g, cs, B) {
    const m = /^inset\(([^)]*)\)/.exec(cs.clipPath || '');
    if (m) { const v = m[1].split(/\s+round\s+/)[0].trim().split(/\s+/), a = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]].map((x, i) => (/%$/.test(x) ? px(x) / 100 * (i % 2 ? B.w : B.h) : px(x))); g.beginPath(); g.rect(B.x + a[3], B.y + a[0], Math.max(0, B.w - a[1] - a[3]), Math.max(0, B.h - a[0] - a[2])); g.clip(); }
    if (cs.overflowX !== 'visible') { const r = Math.min(/%/.test(cs.borderTopLeftRadius) ? px(cs.borderTopLeftRadius) / 100 * B.w : px(cs.borderTopLeftRadius), B.w / 2, B.h / 2); g.beginPath(); if (r) g.roundRect(B.x, B.y, B.w, B.h, r); else g.rect(B.x, B.y, B.w, B.h); g.clip(); }
  }
  function draw(g, list) {
    list.forEach((x) => {
      if (x.bmp) { g.globalCompositeOperation = x.blend && x.blend !== 'normal' ? x.blend : 'source-over'; g.drawImage(x.bmp, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; return; }
      if (!x.group && !x.el) return;
      const { cs, box: B } = x; g.save(); g.globalAlpha *= px(cs.opacity); matrix(g, cs, B); clip(g, cs, B);
      if (x.group) { if (x.bg) { g.fillStyle = x.bg; g.fillRect(B.x, B.y, B.w, B.h); } draw(g, x.group); }
      else { const el = x.el, iw = el.naturalWidth || el.videoWidth || el.width, ih = el.naturalHeight || el.videoHeight || el.height;
        if (iw && ih && allowed(el)) { if (cs.filter !== 'none') g.filter = cs.filter;
          const fit = cs.objectFit, k = fit === 'cover' ? Math.max(B.w / iw, B.h / ih) : fit === 'contain' ? Math.min(B.w / iw, B.h / ih) : 0, dw = k ? iw * k : B.w, dh = k ? ih * k : B.h, [fx, fy] = cs.objectPosition.split(' ').map((v, i) => (/%$/.test(v) ? px(v) / 100 * (i ? B.h - dh : B.w - dw) : px(v)));
          g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip(); try { g.drawImage(el, B.x + fx, B.y + fy, dw, dh); } catch { /* not loaded */ } } }
      g.restore();
    });
  }
  /** Paints this moment. again(): called right before painting, for canvases that must be drawn in the same breath. */
  async function paint(g, again) {
    let list = []; plan(root, null, list); const want = need(list); await Promise.all(want.map(async (x) => { x.bmp = await picture(x.str); }));
    if (again) again();
    g.save(); g.setTransform(scale, 0, 0, scale, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); draw(g, list); g.restore();
  }
  return { paint, count, W, H };
}
