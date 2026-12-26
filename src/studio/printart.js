/* ================= CHOOSE PRINT IN 3D · WHAT IS PRINTED ON IT =================
   Draws a simple design (the visitor's logo or the site's name, two colours, a circle) for the object in print3d.js, so
   finishes have something to shine on. Every picture leaves the paper see-through where nothing is printed: the paper
   itself comes from print3d.js. The mask says where special finishes go: red = spot UV, green = foil, blue = raised. */

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w)); c.height = Math.max(8, Math.round(h)); return c; };
const px = (w, h, max = 1024) => { const k = max / Math.max(w, h); return [w * k, h * k]; };
const font = () => getComputedStyle(document.documentElement).getPropertyValue('--display').trim() || 'sans-serif';
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(String(hex).slice(i, i + 2), 16) || 0);
const mix = (a, b, k) => { const A = rgbOf(a), B = rgbOf(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const light = (hex) => { const [r, g, b] = rgbOf(hex); return (r * 0.299 + g * 0.587 + b * 0.114) / 255; };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const ring = (g, x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
const cover = (g, p, x, y, w, h) => { const k = Math.max(w / p.ratio, h), iw = p.ratio * k, ih = k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(p.image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore(); };
/** A shape filled with one colour, from a picture's own outline. */
const tint = (img, w, h, color) => { const c = canvas(w, h), g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; };
/** Text as large as fits, on up to two lines. → height used */
function name(g, text, x, y, w, h, align, weight = 700) {
  const words = String(text).trim().split(/\s+/), lines = words.length > 1 && text.length > 9 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [text];
  let fs = h / lines.length; g.textAlign = align; g.textBaseline = 'top';
  const set = () => { g.font = weight + ' ' + fs.toFixed(1) + 'px ' + font(); }; set();
  const wide = Math.max(...lines.map((l) => g.measureText(l).width)); if (wide > w) { fs *= w / wide; set(); }
  lines.forEach((l, i) => g.fillText(l, x, y + i * fs * 1.08)); return lines.length * fs * 1.08;
}
const grey = (c) => { const g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; g.putImageData(d, 0, 0); return c; };

/**
 * The front. o = { color, pop, name, logo:{img,w,h,light}, media:{image,ratio}, rtl, bw }
 * @returns {{ art: HTMLCanvasElement, mask: HTMLCanvasElement }}
 */
export function frontArt(w, h, o, max = 1024) {
  const [W, H] = px(w, h, max), art = canvas(W, H), mask = canvas(W, H), g = art.getContext('2d'), m = mask.getContext('2d'), S = Math.min(W, H), pad = S * 0.09, wide = W > H * 1.15, L = o.logo;
  const white = L && !(L.light > 0.7), ink = white ? o.color : o.color, start = o.rtl ? W - pad : pad, align = o.rtl ? 'right' : 'left', X = (x) => (o.rtl ? W - x : x);
  m.fillStyle = '#000'; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'lighter';
  if (o.centre && !o.media) { // stickers: everything in the middle, clear of a round or cut edge
    g.fillStyle = white ? '#ffffff' : o.color; g.fillRect(0, 0, W, H); g.fillStyle = o.pop; disc(g, W / 2, H * 0.74, S * 0.1); m.fillStyle = '#ff0000'; disc(m, W / 2, H * 0.74, S * 0.1);
    const each = (f) => ['#00ff00', '#ff0000', '#0000ff'].forEach((c) => { m.fillStyle = c; f(c); });
    if (L) { const k = Math.min((W * 0.6) / L.w, (H * 0.36) / L.h), lw = L.w * k, lh = L.h * k, x = (W - lw) / 2, y = H * 0.4 - lh / 2; g.drawImage(L.img, x, y, lw, lh); each((c) => m.drawImage(tint(L.img, lw, lh, c), x, y)); if (white) { g.strokeStyle = o.color; g.lineWidth = S * 0.03; } }
    else { g.save(); if (light(o.color) < 0.62) g.globalCompositeOperation = 'destination-out'; else g.fillStyle = '#15181d'; name(g, o.name || '', W / 2, H * 0.3, W * 0.58, H * 0.3, 'center'); g.restore(); each(() => name(m, o.name || '', W / 2, H * 0.3, W * 0.58, H * 0.3, 'center')); }
    return { art: o.bw ? grey(art) : art, mask };
  }
  if (o.media) cover(g, o.media, 0, 0, W, H); else if (!white) { g.fillStyle = ink; g.fillRect(0, 0, W, H); }
  /* the circle: low on a tall sheet, to the far side on a wide one */
  const cx = X(wide ? W - S * 0.42 : W * 0.7), cy = wide ? H * 0.52 : H * 0.7, r = S * (wide ? 0.4 : 0.46);
  if (!o.media) {
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.fillStyle = white ? o.color : mix(o.color, '#000000', 0.22); if (wide) { g.beginPath(); g.moveTo(X(W * 0.62), 0); g.lineTo(X(W), 0); g.lineTo(X(W), H); g.lineTo(X(W * 0.42), H); g.fill(); } else { g.beginPath(); g.moveTo(0, H * (o.rtl ? 0.78 : 0.52)); g.lineTo(W, H * (o.rtl ? 0.52 : 0.78)); g.lineTo(W, H); g.lineTo(0, H); g.fill(); }
    g.fillStyle = o.pop; disc(g, cx, cy, r * 0.72); g.strokeStyle = light(o.color) > 0.6 ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.75)'; ring(g, cx, cy, r * 0.9, Math.max(1.5, S * 0.006)); g.restore();
  }
  m.fillStyle = '#ff0000'; disc(m, cx, cy, r * 0.72); m.strokeStyle = '#00ff00'; ring(m, cx, cy, r * 0.9, S * 0.018); m.strokeStyle = '#0000ff'; ring(m, cx, cy, r * 0.9, S * 0.024);
  /* the logo, else the name */
  if (L) { const bw = wide ? W * 0.44 : W * 0.66, bh = H * (wide ? 0.5 : 0.24), k = Math.min(bw / L.w, bh / L.h), lw = L.w * k, lh = L.h * k, x = wide ? X(pad) - (o.rtl ? lw : 0) : (W - lw) / 2, y = wide ? (H - lh) / 2 : H * 0.12;
    if (o.media) { g.fillStyle = white ? '#ffffff' : o.color; g.fillRect(x - pad * 0.5, y - pad * 0.5, lw + pad, lh + pad); }
    g.drawImage(L.img, x, y, lw, lh); [['#00ff00'], ['#ff0000'], ['#0000ff']].forEach(([c]) => m.drawImage(tint(L.img, lw, lh, c), x, y));
  } else if (o.name && !o.plain) {
    const bw = wide ? W * 0.5 : W - pad * 2, bh = wide ? H * 0.42 : H * 0.26, y = wide ? H * 0.14 : pad;
    g.save(); if (!o.media && light(o.color) < 0.62) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; } else g.fillStyle = o.media ? '#ffffff' : '#15181d'; const used = name(g, o.name, start, y, bw, bh, align);
    g.globalAlpha = 0.8; [0.46, 0.34].forEach((k, i) => g.fillRect(o.rtl ? start - W * k * (wide ? 0.7 : 1) : start, y + used + S * (0.05 + i * 0.045), W * k * (wide ? 0.7 : 1), S * 0.013)); g.restore();
    ['#00ff00', '#ff0000', '#0000ff'].forEach((c) => { m.fillStyle = c; name(m, o.name, start, y, bw, bh, align); });
  }
  if (o.bw) grey(art);
  /* the raised parts need soft edges: blurred by drawing it small and large again */
  const s = canvas(W / 5, H / 5), sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(mask, 0, 0, s.width, s.height);
  const soft = canvas(W, H), f = soft.getContext('2d'); f.imageSmoothingQuality = 'high'; f.drawImage(s, 0, 0, W, H); f.globalCompositeOperation = 'multiply'; f.fillStyle = '#0000ff'; f.fillRect(0, 0, W, H);
  m.globalCompositeOperation = 'multiply'; m.fillStyle = '#ffff00'; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'lighter'; m.drawImage(soft, 0, 0);
  return { art, mask };
}
/** The other side: one colour with a small mark. */
export function backArt(w, h, o, max = 768) {
  const [W, H] = px(w, h, max), c = canvas(W, H), g = c.getContext('2d'), S = Math.min(W, H); g.fillStyle = o.color; g.fillRect(0, 0, W, H);
  g.fillStyle = o.pop; disc(g, W / 2, H * 0.46, S * 0.13); g.globalCompositeOperation = 'destination-out'; g.fillRect(W / 2 - S * 0.17, H * 0.46 + S * 0.2, S * 0.34, S * 0.016); g.fillRect(W / 2 - S * 0.11, H * 0.46 + S * 0.25, S * 0.22, S * 0.016);
  return o.bw ? grey(c) : c;
}
const textLines = (g, x, y, w, n, gap, rtl) => { g.fillStyle = 'rgba(40,44,52,.55)'; for (let i = 0; i < n; i++) { const k = i === n - 1 ? 0.55 : 0.92 + 0.08 * Math.sin(i * 7.3); g.fillRect(rtl ? x + w * (1 - k) : x, y + i * gap, w * k, gap * 0.26); } };
/** An inside page. which 0 = a picture page, 1 = a text page, 2 = a letter (words only). */
export function pageArt(w, h, which, o, max = 900) {
  const [W, H] = px(w, h, max), c = canvas(W, H), g = c.getContext('2d'), p = W * 0.1, iw = W - p * 2, gap = H * 0.026;
  const shot = (x, y, bw, bh) => { if (o.inside) { cover(g, o.inside, x, y, bw, bh); return; } const l = g.createLinearGradient(x, y, x + bw, y + bh); l.addColorStop(0, o.color); l.addColorStop(1, mix(o.color, '#ffffff', 0.35)); g.fillStyle = l; g.fillRect(x, y, bw, bh); g.save(); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); g.fillStyle = o.pop; disc(g, x + bw * 0.7, y + bh * 0.62, Math.min(bw, bh) * 0.32); g.strokeStyle = 'rgba(255,255,255,.7)'; ring(g, x + bw * 0.7, y + bh * 0.62, Math.min(bw, bh) * 0.41, W * 0.004); g.restore(); };
  if (which === 2) textLines(g, p, H * 0.08, iw, 14, H * 0.062, o.rtl);
  else if (!which) { shot(0, 0, W, H * 0.6); g.fillStyle = '#15181d'; const hw = iw * 0.62; g.fillRect(o.rtl ? W - p - hw : p, H * 0.665, hw, H * 0.026); textLines(g, p, H * 0.73, iw, 6, gap, o.rtl); }
  else { g.fillStyle = o.color; const hw = iw * 0.46; g.fillRect(o.rtl ? W - p - hw : p, H * 0.09, hw, H * 0.034); textLines(g, p, H * 0.17, iw, 9, gap, o.rtl); const cw = iw * 0.47; shot(p, H * 0.46, cw, H * 0.24); shot(p + iw - cw, H * 0.46, cw, H * 0.24); textLines(g, p, H * 0.75, cw, 5, gap, o.rtl); textLines(g, p + iw - cw, H * 0.75, cw, 5, gap, o.rtl); }
  return o.bw ? grey(c) : c;
}
/** Both sides of a folded sheet, flat. shares = the width of each panel from the reading side. The front is the last panel of the outside. */
export function foldArt(w, h, shares, o) {
  const [W, H] = px(w, h, 1400), out = canvas(W, H), inn = canvas(W, H), mask = canvas(W, H), g = out.getContext('2d'), k = inn.getContext('2d'), m = mask.getContext('2d'); m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
  const side = (g2, order) => { let x = 0; order.forEach(([s, draw]) => { const pw = s * W; draw(o.rtl ? W - x - pw : x, pw); x += pw; }); };
  const gate = shares.length === 3 && shares[1] > shares[0] * 1.5, back = backArt(gate ? w * shares[1] : w * shares[shares.length - 1], h, o);
  if (gate) { const f = frontArt(w * shares[1], h, o), half = f.art.width / 2; // the design runs across both doors
    side(g, [[shares[2], (x, pw) => { const from = o.rtl ? 0 : half; g.drawImage(f.art, from, 0, half, f.art.height, x, 0, pw, H); m.drawImage(f.mask, from, 0, half, f.art.height, x, 0, pw, H); }], [shares[1], (x, pw) => g.drawImage(back, x, 0, pw, H)], [shares[0], (x, pw) => { const from = o.rtl ? half : 0; g.drawImage(f.art, from, 0, half, f.art.height, x, 0, pw, H); m.drawImage(f.mask, from, 0, half, f.art.height, x, 0, pw, H); }]]);
  } else { const f = frontArt(w * shares[0], h, o), flap = pageArt(w * shares[shares.length - 1], h, 1, o);
    side(g, shares.length === 2 ? [[shares[1], (x, pw) => g.drawImage(back, x, 0, pw, H)], [shares[0], (x, pw) => { g.drawImage(f.art, x, 0, pw, H); m.drawImage(f.mask, x, 0, pw, H); }]]
      : [[shares[2], (x, pw) => g.drawImage(flap, x, 0, pw, H)], [shares[1], (x, pw) => g.drawImage(back, x, 0, pw, H)], [shares[0], (x, pw) => { g.drawImage(f.art, x, 0, pw, H); m.drawImage(f.mask, x, 0, pw, H); }]]); }
  side(k, shares.map((s, i) => [s, (x, pw) => k.drawImage(pageArt(w * s, h, i % 2, o), x, 0, pw, H)]));
  return { out, inn, mask };
}
/** Letter paper or an envelope: a small mark at the top and the address. */
export function letterArt(w, h, o, envelope = false) {
  const [W, H] = px(w, h), c = canvas(W, H), mask = canvas(W, H), g = c.getContext('2d'), m = mask.getContext('2d'), S = Math.min(W, H), p = S * 0.09, L = o.logo; m.fillStyle = '#000'; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'lighter';
  const bw = W * (envelope ? 0.28 : 0.3), bh = H * (envelope ? 0.2 : 0.07);
  if (L && !(L.light > 0.7)) { const k = Math.min(bw / L.w, bh / L.h), x = o.rtl ? W - p - L.w * k : p; g.drawImage(L.img, x, p, L.w * k, L.h * k); m.drawImage(tint(L.img, L.w * k, L.h * k, '#ffff00'), x, p); m.drawImage(tint(L.img, L.w * k, L.h * k, '#0000ff'), x, p); }
  else { const r = bh * 0.42; g.fillStyle = o.pop; disc(g, o.rtl ? W - p - r : p + r, p + r, r); g.fillStyle = o.color; name(g, o.name || '', o.rtl ? W - p - r * 2.6 : p + r * 2.6, p + r * 0.45, bw, r * 1.2, o.rtl ? 'right' : 'left'); m.fillStyle = '#ffff00'; disc(m, o.rtl ? W - p - r : p + r, p + r, r); }
  if (envelope) { if (!o.window) textLines(g, o.rtl ? W * 0.12 : W * 0.55, H * 0.56, W * 0.33, 4, H * 0.08, o.rtl); g.fillStyle = o.color; g.fillRect(0, H * 0.955, W, H * 0.045); }
  else { textLines(g, p, H * 0.27, W - p * 2, 12, H * 0.028, o.rtl); g.fillStyle = o.color; g.fillRect(0, H * 0.975, W, H * 0.025); textLines(g, p, H * 0.93, W * 0.4, 1, H * 0.02, false); }
  return { art: o.bw ? grey(c) : c, mask };
}
/** A person standing, for scale (1.7 m tall, the picture is 0.72 m wide). */
export function personArt(color = '#8a94a3') {
  const c = canvas(434, 1024), g = c.getContext('2d'), k = 1024 / 170; g.scale(k, k); g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  const x = 36, limb = (w, pts) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach((q) => g.lineTo(...q)); g.stroke(); };
  g.beginPath(); g.ellipse(x, 11.5, 8.2, 10.6, 0, 0, Math.PI * 2); g.fill(); limb(8, [[x, 20], [x, 28]]);
  g.beginPath(); g.moveTo(x - 7, 27); g.bezierCurveTo(x - 20, 29, x - 22, 34, x - 21, 44); g.lineTo(x - 15.5, 92); g.lineTo(x + 15.5, 92); g.lineTo(x + 21, 44); g.bezierCurveTo(x + 22, 34, x + 20, 29, x + 7, 27); g.fill();
  limb(7.5, [[x - 18.5, 37], [x - 22.5, 62], [x - 20.5, 85]]); limb(7.5, [[x + 18.5, 37], [x + 22.5, 62], [x + 20.5, 85]]);
  limb(12.5, [[x - 8.5, 90], [x - 8.8, 126], [x - 9, 160]]); limb(12.5, [[x + 8.5, 90], [x + 8.8, 126], [x + 9, 160]]); limb(7, [[x - 9, 165.5], [x - 14, 166]]); limb(7, [[x + 9, 165.5], [x + 14, 166]]);
  return c;
}
