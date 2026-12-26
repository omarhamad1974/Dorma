/* ================= SEE YOUR LOGO ON THE PRODUCTS: SITE =================
   The bar above a Shop section (and in a product's pop-up) where a visitor adds a logo, and the drawing of it on every
   product photo the team has set up. The logo is kept in this browser only (localStorage "dorma.logo"), background taken
   off and trimmed; nothing is uploaded. Photos are drawn as they come into view, one at a time. The drawing code
   (mockupdraw.js) loads only when a set-up photo is on screen. Rules: logopreview.js. */
import './logopreview.css';
import { h, plain, LANG } from './core';
import { Store } from './store';
import { mockupSettings } from './mockup';
import { LOGO_DEFAULTS, clearBackground, trimBox, logoLight } from './logopreview';

const T = (en, ar) => ({ en, ar });
const W = {
  on: T('Your logo is on the products', 'شعارك الآن على المنتجات'), change: T('Change logo', 'تغيير الشعار'), remove: T('Remove', 'إزالة'), working: T('Preparing your logo…', 'جارٍ تجهيز شعارك…'),
  keepBg: T('Keep its background', 'إبقاء الخلفية'), dropBg: T('Remove its background', 'إزالة الخلفية'), yours: T('Your logo', 'شعارك'),
  bad: T('This file could not be opened. Please use a PNG, JPG, WebP or SVG picture.', 'تعذّر فتح هذا الملف. يرجى استخدام صورة PNG أو JPG أو WebP أو SVG.'),
  empty: T('This picture looks empty. Please try another file.', 'تبدو هذه الصورة فارغة. يرجى تجربة ملف آخر.'), big: T('This file is too large. Please use one under 15 MB.', 'هذا الملف كبير جداً. يرجى استخدام ملف أقل من 15 ميغابايت.')
};
const w = (v) => (v && typeof v === 'object' ? (LANG.cur === 'ar' ? v.ar || v.en : v.en || v.ar) : v) || '';
const KEY = () => 'dorma.logo' + (Store.siteId ? ':' + Store.siteId : ''), SIDE = 900, MAX_BYTES = 15 * 1024 * 1024;

/* ---------- the visitor's logo ---------- */
const V = { logo: null, raw: null, cleared: false, ver: 0, ready: Promise.resolve(), listeners: new Set() };
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('bad')); i.src = src; });
const canvas = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
export const hasLogo = () => !!V.logo;
/** The visitor's logo once it is ready to draw ({ img, w, h, light }), or null. */
export const visitorLogo = async () => { await V.ready; return V.logo && V.logo.img ? V.logo : null; };
/** Runs f whenever the visitor adds, changes or removes a logo. Returns what stops it. */
export const onLogo = (f) => { V.listeners.add(f); return () => V.listeners.delete(f); };

/** The picked file as a trimmed logo ready to draw: { img (canvas), w, h, light }. */
function finish(raw, drop) {
  const g = raw.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, raw.width, raw.height);
  const cleared = drop ? clearBackground(d.data, raw.width, raw.height) : false, b = trimBox(d.data, raw.width, raw.height);
  if (!b) throw new Error('empty');
  const full = canvas(raw.width, raw.height); full.getContext('2d').putImageData(d, 0, 0);
  const c = canvas(b.w, b.h); c.getContext('2d').drawImage(full, -b.x, -b.y);
  return { logo: { img: c, w: b.w, h: b.h, light: logoLight(d.data), src: c.toDataURL('image/png') }, cleared };
}
function setLogo(logo) {
  V.logo = logo; V.ver++;
  try { if (logo) localStorage.setItem(KEY(), JSON.stringify({ src: logo.src, light: logo.light })); else localStorage.removeItem(KEY()); } catch { /* full or blocked: this visit only */ }
  V.listeners.forEach((f) => { try { f(); } catch { /* a closed pop-up */ } });
  repaint();
}
async function takeFile(file) {
  if (file.size > MAX_BYTES) throw new Error('big');
  const url = URL.createObjectURL(file);
  try {
    const i = await loadImg(url), iw = i.naturalWidth || 600, ih = i.naturalHeight || 300, svg = /svg/.test(file.type) || /\.svg$/i.test(file.name);
    const k = svg ? SIDE / Math.max(iw, ih) : Math.min(1, SIDE / Math.max(iw, ih)), raw = canvas(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k)));
    raw.getContext('2d').drawImage(i, 0, 0, raw.width, raw.height);
    const r = finish(raw, true); V.raw = raw; V.cleared = r.cleared; setLogo(r.logo);
  } finally { URL.revokeObjectURL(url); }
}
/* Read once every module is there (Store is not ready while they load), and before anything asks for V.ready. */
V.ready = Promise.resolve().then(() => {
  if (typeof localStorage === 'undefined') return undefined;
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch { /* start empty */ }
  if (!s || typeof s.src !== 'string' || !s.src.startsWith('data:image/png') || V.logo) return undefined;
  V.logo = { img: null, w: 1, h: 1, light: +s.light || 0, src: s.src };
  return loadImg(s.src).then((i) => { if (V.logo && V.logo.src === s.src) V.logo = { ...V.logo, img: i, w: i.naturalWidth, h: i.naturalHeight }; }).catch(() => { V.logo = null; });
});

/* ---------- drawing on the photos ---------- */
const ENTRIES = new Set(), MADE = new Map();
let eye = null, chain = Promise.resolve();
const byImg = new WeakMap();
/** Shows the logo on this product photo (an <img>) and keeps it up to date when the visitor's logo changes. */
export function paintLogo(img, cfg, mediaId, size = 800) {
  if (typeof window === 'undefined' || window.__DORMA_PRERENDER__) return; // the ready-made pages keep the plain photo
  const setup = mockupSettings(cfg).photos.find((x) => x.media === mediaId); if (!setup) return;
  const e = { img, cfg, setup, size, src0: img.getAttribute('src'), seen: false, near: false, shown: '' };
  ENTRIES.add(e); byImg.set(img, e);
  if (!eye && 'IntersectionObserver' in window) eye = new IntersectionObserver((list) => list.forEach((x) => { const en = byImg.get(x.target); if (!en) return; en.near = x.isIntersecting; if (en.near) { en.seen = true; queue(en); } }), { rootMargin: '300px' });
  if (eye) eye.observe(img); else { e.near = true; setTimeout(() => { e.seen = true; queue(e); }, 0); }
}
/** Photos left the page (another page opened): forget them. */
const tidy = () => ENTRIES.forEach((e) => { if (e.seen && !e.img.isConnected) { ENTRIES.delete(e); if (eye) eye.unobserve(e.img); } });
function repaint() {
  tidy();
  MADE.forEach((p, k) => { if (k.startsWith('u')) { MADE.delete(k); void p.then((u) => u && setTimeout(() => URL.revokeObjectURL(u), 4000)); } });
  ENTRIES.forEach((e) => { if (e.near) queue(e); });
}
function queue(e) { chain = chain.then(() => paint(e)).catch(() => { /* this photo stays plain */ }); }
async function paint(e) {
  if (!e.img.isConnected || !e.near) return;
  await V.ready;
  const l = (e.cfg.shop && e.cfg.shop.logo) || {}, mode = V.logo ? 'u' + V.ver : l.example === 'plain' ? '' : 'd';
  if (e.shown === (mode || 'p')) return;
  if (!mode) { e.shown = 'p'; e.img.src = e.src0; return; }
  const key = mode + '|' + e.size + '|' + e.src0 + '|' + JSON.stringify(e.setup);
  if (!MADE.has(key)) MADE.set(key, make(e, V.logo));
  const url = await MADE.get(key);
  if (!url) { MADE.delete(key); return; }
  if (V.logo ? mode !== 'u' + V.ver : mode !== 'd') { queue(e); return; } // changed while drawing
  e.shown = mode; e.img.src = url;
}
async function make(e, given) {
  try {
    const { renderMockup } = await import('./mockupdraw');
    const s = { ...mockupSettings(e.cfg), design: 'logo' }, r = await renderMockup(e.cfg, s, e.setup, { maxSide: e.size, mesh: e.size > 1000 ? 14 : 10, given });
    const blob = await new Promise((ok) => r.canvas.toBlob(ok, 'image/webp', 0.9));
    return blob ? URL.createObjectURL(blob) : '';
  } catch { return ''; }
}

/* ---------- the bar ---------- */
const UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>';
/** "See your logo on these products": add, change or remove the logo. compact = inside a product's pop-up; words = other { title, text, note } (3D models, modelsite.js). */
export function logoBar(cfg, { compact = false, words = {} } = {}) {
  const l = { ...LOGO_DEFAULTS(), ...((cfg.shop && cfg.shop.logo) || {}), ...words };
  const bar = h('div', { class: 'lp-bar' + (compact ? ' compact' : ''), role: 'group', 'aria-label': w(l.title), 'data-rv': compact ? null : '' });
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml,.svg', class: 'lp-file', tabindex: '-1', 'aria-hidden': 'true' });
  const status = h('p', { class: 'lp-status', role: 'status', 'aria-live': 'polite' }), body = h('div', { class: 'lp-in' });
  const say = (v) => { status.textContent = w(v); };
  const oops = (e) => say(e && e.message === 'empty' ? W.empty : e && e.message === 'big' ? W.big : W.bad);
  file.addEventListener('change', async () => { const f = file.files && file.files[0]; file.value = ''; if (!f) return; say(W.working);
    try { await takeFile(f); status.textContent = ''; } catch (e) { oops(e); } });
  const btn = (text, cls, fn) => h('button', { type: 'button', class: cls, onclick: fn }, text);
  const draw = () => {
    body.textContent = '';
    const g = V.logo;
    const chip = g ? h('span', { class: 'lp-chip' + (g.light > 0.7 ? ' dark' : '') }, h('img', { src: g.src, alt: w(W.yours) })) : h('span', { class: 'lp-chip up', html: UP });
    const small = plain(g ? l.note : l.text);
    body.append(chip, h('div', { class: 'lp-txt' }, h('b', { text: g ? w(W.on) : plain(l.title) }), small ? h('small', { text: small }) : null));
    const add = btn(g ? w(W.change) : plain(l.add) || w(LOGO_DEFAULTS().add), g ? 'lp-link' : 'sh-add lp-add', () => file.click());
    const bg = g && V.raw && (V.cleared || V.kept) ? btn(w(V.cleared ? W.keepBg : W.dropBg), 'lp-link', () => { try { const r = finish(V.raw, !V.cleared); V.kept = V.cleared; V.cleared = r.cleared; setLogo(r.logo); } catch (e) { oops(e); } }) : null;
    body.append(h('div', { class: 'lp-btns' }, add, bg, g ? btn(w(W.remove), 'lp-link', () => { V.raw = null; V.cleared = V.kept = false; setLogo(null); }) : null));
  };
  draw();
  let was = false;
  const follow = () => { if (bar.isConnected) was = true; else if (was) { V.listeners.delete(follow); return; } draw(); };
  V.listeners.add(follow); setTimeout(() => { was = was || bar.isConnected; }, 0);
  void V.ready.then(draw);
  bar.append(body, file, status);
  return bar;
}
