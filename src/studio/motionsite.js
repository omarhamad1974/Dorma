/* ================= SITE: THREE MOVING SECTIONS (motionparts.js) =================
   styleDots: a canvas of small squares that gather into a word, the logo or a picture, and step aside for the pointer.
   styleScreens: a computer, a tablet and a phone drawn in CSS; long pictures roll inside while the page scrolls.
   styleReveal: cards covered in ink dots that shrink away when the card comes into view, or when it is pressed.
   No library. With less motion everything stands finished. */
import './stylebits.css';
import './motionsite.css';
import { h, ui, emphasize, mediaBox, mediaItem, mediaUrl, logoFor, reduce } from './core';
import { styleOf } from './stylekit';
import { paint, head, scrub } from './tablesite';
import { stylePhotos } from './presssite';
import { P, buttons, cards, cl, eyebrow, isFirst, lede, more, reveal, rtl, services, title } from './stylebits';
import { btn } from './tablesite';
import { boxPlaces, dotColour, dotPlaces, dotSource, screenList } from './motionparts';

const skinOf = (page) => (styleOf((page && page.skin) || '') ? page.skin : '');
export function shell(cfg, sec, page, cls, ...kids) {
  const s = h('section', { class: 'sec tb-sec sx ' + cls }, ...kids);
  if (['pop', 'paper', 'deep', 'ground'].includes(sec.tone)) paint(cfg, s, sec.tone, skinOf(page) || 'table'); else s.classList.add('tb-bare');
  return s;
}

/* ---------- the opening made of dots ---------- */
export const readImage = (src) => new Promise((ok) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
export function styleDots(cfg, sec, page) {
  const kind = dotSource(sec), brand = P(sec.word) || P((cfg.site || {}).brand) || P(sec.title), cv = h('canvas', { class: 'dt-cv', role: 'img', 'aria-label': brand });
  const box = h('div', { class: 'dt-box dt-' + kind }, cv), words = h('div', { class: 'wrap dt-words' }, h('div', {}, eyebrow(sec), title(sec, page, sec.size === 'small' ? 'h2' : 'display')), h('div', { class: 'dt-low' }, lede(sec), buttons(cfg, sec)));
  const s = shell(cfg, sec, page, 'dt' + (isFirst(sec, page) ? ' dt-first' : ''), box, words);
  s._after = () => runDots(cfg, sec, s, box, cv, kind, brand);
  return s;
}
/** Runs the dots. `o` is for a section where they go on to become something else (videoshow.js): o.formed() once they stand as the word, o.fail() when
    there is nothing to draw. Returns after(seconds, fn), a clock that rests while the section is out of sight, and become(box, colours, done). */
export function runDots(cfg, sec, s, box, cv, kind, brand, o = {}) {
  const fail = () => { const f = o.fail; o.fail = null; if (f) f(); }, g = cv.getContext('2d'); if (!g) { fail(); return null; }
  const due = []; let became = false, sizeTo = 0;
  let dots = [], W = 0, H = 0, dpr = 1, raf = 0, seen = false, last = 0, made = 0, pointer = null;
  const css = getComputedStyle(s), fg = css.color, isDark = () => { const m = /(\d+)[^\d]+(\d+)[^\d]+(\d+)/.exec(getComputedStyle(s).color); return !m || (+m[1] + +m[2] + +m[3]) / 3 > 128; };
  const own = sec.colour !== 'one' && kind !== 'word', big = Math.max(1, Math.min(6, +sec.dot || 2.6)) / 2.6; let size = 3;
  /* draw the word, logo or picture once, small, and read where its pixels are */
  const shape = async () => {
    const max = innerWidth < 760 ? 1900 : 4600, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), sw = 760, sh = Math.max(120, Math.round((sw * H) / W)); c.width = sw; c.height = sh; let im = null;
    if (kind === 'picture') { const m = mediaItem(cfg, sec.media), cut = m && m.cutoutId && mediaItem(cfg, m.cutoutId), src = m && (mediaUrl(cut || m) || ''); if (m && m.kind === 'image' && src) im = await readImage(src); }
    if (kind === 'logo') { const l = logoFor(cfg, 'header', isDark() ? 'dark' : 'light'); if (l && l.src) im = await readImage(l.src); }
    if (im && im.naturalWidth) { const k = Math.min((sw * .92) / im.naturalWidth, (sh * .92) / im.naturalHeight), w = im.naturalWidth * k, hh = im.naturalHeight * k; x.drawImage(im, (sw - w) / 2, (sh - hh) / 2, w, hh); }
    else { im = null; const lines = brand.length > 9 && sh > sw * .5 ? brand.split(/\s+/) : [brand], fam = getComputedStyle(s.querySelector('.display,.h2') || s).fontFamily; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.direction = rtl() ? 'rtl' : 'ltr';
      x.font = `800 100px ${fam}`; const wide = Math.max(...lines.map((t) => x.measureText(t).width)) || 1, px = Math.min((100 * sw * .94) / wide, (sh * .86) / (lines.length * 1.12)); x.font = `800 ${px}px ${fam}`; lines.forEach((t, i) => x.fillText(t, sw / 2, sh / 2 + (i - (lines.length - 1) / 2) * px * 1.12)); }
    let px = null; try { px = x.getImageData(0, 0, sw, sh).data; } catch { fail(); return; } // a picture from another site that does not allow reading
    if (became) return;
    const dark = isDark(), pop = getComputedStyle(s).getPropertyValue('--tb-btn').trim() || getComputedStyle(s).getPropertyValue('--accent').trim() || fg, keep = im && own;
    const ink = getComputedStyle(s).color; const places = dotPlaces(px, sw, sh, max); let gap = 1; for (let i = 1; i < places.length; i++) { const st = places[i].x - places[i - 1].x; if (st > 0) gap = Math.min(gap, st); } size = Math.max(1.2, Math.min(9, gap * W * .74)) * big; // dots as large as their spacing asks for
    dots = places.map((d, i) => { const a = Math.random() * 6.28, r = .5 + Math.random() * .7; return { hx: d.x * W, hy: d.y * H, x: reduce || made ? d.x * W : W * (.5 + Math.cos(a) * r), y: reduce || made ? d.y * H : H * (.5 + Math.sin(a) * r), vx: 0, vy: 0, late: Math.random() * .5, c: keep ? dotColour([d.r, d.g, d.b], dark) : i % 9 ? ink : pop }; });
    dots.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : 0)); if (!dots.length) { fail(); return; } if (!made && o.formed) due.push({ t: 1.7, fn: o.formed }); made++; wake();
  };
  const paintAll = () => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); let c = ''; for (const d of dots) { if (d.c !== c) { c = d.c; g.fillStyle = c; } const z = size * (d.k || 1); g.fillRect(d.x - z / 2, d.y - z / 2, z, z); } };
  const tick = (t) => {
    raf = 0; if (!cv.isConnected) return; if (!seen || document.hidden) return; const dt = Math.min(2, last ? (t - last) / 16.7 : 1); last = t; let moving = false; if (sizeTo) size += (sizeTo - size) * Math.min(1, .06 * dt);
    for (let i = due.length - 1; i >= 0; i--) { due[i].t -= dt / 60; if (due[i].t <= 0) due.splice(i, 1)[0].fn(); } const R = Math.min(130, W * .16);
    for (const d of dots) {
      if (d.late > 0) { d.late -= dt / 60; moving = true; continue; }
      d.vx += (d.hx - d.x) * .035 * dt; d.vy += (d.hy - d.y) * .035 * dt;
      if (pointer) { const dx = d.x - pointer.x, dy = d.y - pointer.y, q = dx * dx + dy * dy; if (q < R * R) { const l = Math.sqrt(q) || 1, f = (1 - l / R) * 3.4 * dt; d.vx += (dx / l) * f; d.vy += (dy / l) * f; } }
      const k = Math.pow(.82, dt); d.vx *= k; d.vy *= k; d.x += d.vx * dt; d.y += d.vy * dt; if (Math.abs(d.vx) + Math.abs(d.vy) > .02 || Math.abs(d.hx - d.x) > .3) moving = true;
    }
    paintAll(); if (moving || pointer || due.length) raf = requestAnimationFrame(tick); else last = 0; // nothing moves: the page rests
  };
  const wake = () => { if (reduce) { paintAll(); return; } if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const fit = () => { const w = box.clientWidth, hh = box.clientHeight; if (!w || !hh || (w === W && Math.abs(hh - H) < 90)) return; if (became) dots.forEach((d) => { d.x = d.hx *= w / W; d.y = d.hy *= hh / H; }); W = w; H = hh; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; if (became) wake(); else void shape(); };
  const ro = new ResizeObserver(() => (s.isConnected ? fit() : ro.disconnect())); ro.observe(box);
  const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); if (!s.isConnected) io.disconnect(); }); io.observe(box);
  if (document.fonts && kind === 'word') void document.fonts.ready.then(() => { if (s.isConnected && W) void shape(); });
  if (sec.push !== false && !reduce) { const at = (e) => { const r = cv.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; wake(); }; box.addEventListener('pointermove', at); box.addEventListener('pointerdown', at); ['pointerleave', 'pointerup', 'pointercancel'].forEach((n) => box.addEventListener(n, () => { pointer = null; })); }
  /* most dots fill the box (rows from the top down), a few stay loose around it */
  const become = (to, colours, done) => {
    if (became || !dots.length) { done(); return; } became = true; const loose = Math.round(dots.length * .12); for (let i = dots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [dots[i], dots[j]] = [dots[j], dots[i]]; }
    const p = boxPlaces(dots.length - loose, to); sizeTo = p.gap * .82;
    dots = dots.slice(0, p.at.length + loose); dots.forEach((d, i) => { const q = p.at[i]; if (q) { d.hx = q.x; d.hy = q.y; d.in = true; d.late = ((q.y - to.y) / to.h) * .5 + Math.random() * .15; const c = colours && colours((q.x - to.x) / to.w, (q.y - to.y) / to.h); if (c) d.c = c; }
      else { d.hx = Math.random() * W; d.hy = Math.random() * H; d.k = .3 + Math.random() * .3; d.late = Math.random() * .6; } });
    dots.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : 0)); due.length = 0; due.push({ t: 1.55, fn: done }, { t: 2.6, fn: () => { dots = dots.filter((d) => !d.in); } }); wake();
  };
  return { after: (t, fn) => { due.push({ t, fn }); wake(); }, become };
}

/* ---------- a computer, a tablet and a phone ---------- */
export function styleScreens(cfg, sec, page) {
  const pics = stylePhotos(cfg, { ...sec, source: 'library', limit: 3 }, 3).map((p) => p.media), list = screenList(sec, pics); if (!list.length) return null;
  const devs = list.map(({ kind, media }) => h('div', { class: 'dv dv-' + kind + (media ? '' : ' no-pic') }, h('div', { class: 'dv-body' }, h('div', { class: 'dv-scr' }, media ? mediaBox(cfg, media, { ratio: kind === 'computer' ? 1.6 : kind === 'tablet' ? .75 : .47, res: kind === 'computer' ? 1500 : 900 }) : null)), kind === 'computer' ? h('div', { class: 'dv-foot', 'aria-hidden': 'true' }) : null));
  const words = [eyebrow(sec), title(sec, page), lede(sec), buttons(cfg, sec)].filter(Boolean), side = sec.layout === 'side' && words.length;
  const stage = h('div', { class: 'dv-stage n' + list.length }, devs), s = shell(cfg, sec, page, 'dv-sec' + (side ? ' dv-side' : '') + (sec.flip ? ' dv-flip' : ''), h('div', { class: 'wrap' }, words.length ? h('div', { class: 'dv-words' }, words) : null, stage));
  /* a picture taller than its screen rolls inside it */
  const roll = devs.map((d) => { const im = d.querySelector('img'); return im ? { d, im } : null; }).filter(Boolean);
  s._after = () => {
    reveal(s, [stage]); if (sec.roll === false) return;
    const tall = ({ d, im }) => { const b = im.parentElement; if (!b || !im.naturalWidth) return; const over = (b.clientWidth * im.naturalHeight) / im.naturalWidth - b.clientHeight; d.classList.toggle('roll', over > b.clientHeight * .12); d._over = over; };
    roll.forEach((r) => { if (r.im.complete) tall(r); r.im.addEventListener('load', () => tall(r)); });
    const ro = new ResizeObserver(() => (s.isConnected ? roll.forEach(tall) : ro.disconnect())); ro.observe(stage); if (reduce) return;
    scrub(s, () => { const r = stage.getBoundingClientRect(), k = cl((innerHeight * .75 - r.top) / (innerHeight * .75 + r.height * .5)); roll.forEach(({ d, im }) => { im.style.transform = d.classList.contains('roll') ? `translateY(${(-d._over * k).toFixed(1)}px)` : ''; }); });
  };
  return s;
}

/* ---------- printed cards ---------- */
export function styleReveal(cfg, sec, page) {
  const pick = sec.source === 'pick', list = pick ? cards(sec) : services({ ...sec, source: 'tree' }); if (!list.length) return null;
  const press = sec.how === 'press', skin = skinOf(page) || 'press', turn = ['ground', 'pop', 'deep'];
  const els = list.map((it, i) => {
    const name = P(it.title), cover = h('div', { class: 'rv-ink', 'aria-hidden': 'true' }, h('span', { html: emphasize(name) })); paint(cfg, cover, turn[i % 3], skin);
    const go = sec.hideButtons ? null : pick ? btn(cfg, it.button) : more(cfg, sec, it);
    const c = h('article', { class: 'rv-c' + (it.media ? '' : ' no-pic'), 'data-svc': it._cat || null }, it.media ? mediaBox(cfg, it.media, { ratio: .8, res: 900 }) : null, h('div', { class: 'rv-t' }, name ? h('h3', { class: 'h3', html: emphasize(name) }) : null, P(it.text) ? h('p', { text: P(it.text) }) : null, go), cover);
    if (press) { const b = h('button', { type: 'button', class: 'rv-b', 'aria-label': name || ui('Show'), 'aria-expanded': 'false', onclick: () => { const on = c.classList.toggle('in'); b.setAttribute('aria-expanded', String(on)); } }); c.append(b); c.classList.add('rv-press'); }
    c.style.setProperty('--i', String(i % 4)); return c;
  });
  const t = head(sec), s = shell(cfg, sec, page, 'rv-sec', h('div', { class: 'wrap' }, t, h('div', { class: 'rv-grid', style: '--n:' + Math.min(4, Math.max(2, list.length)) }, els)));
  s._after = () => { if (!press) reveal(s, els, '0px 0px -22% 0px'); };
  return s;
}
export const MOTION_SECTIONS = { styleDots, styleScreens, styleReveal };
