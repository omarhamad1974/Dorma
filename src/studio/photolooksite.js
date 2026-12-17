/* ================= PHOTO LOOKS ON THE SITE =================
   Draws a resolved look (photolook.js) on a picture box: a CSS filter for the tone (duotone through one small SVG filter
   per colour pair), the photo blended with a colour, glow layers, a frosted glass frame, and for a cut-out the subject
   PNG over a new backdrop. Called for every section (site.js decorateSection), every pop-up and each carousel slide.
   Everything is drawn by the browser; nothing is uploaded or sent anywhere. */
import { h, LANG, mediaItem } from './core';
import { photoLookFor, lookActive, toneFilter, duotoneMatrix, duotoneId, glowBackground, glowShadow, glassWidth, ringsSvg, hexOk } from './photolook';
import './photolook.css';

const NS = 'http://www.w3.org/2000/svg';
const rootVar = (n) => (typeof document !== 'undefined' ? document.documentElement.style.getPropertyValue(n).trim() : '');
const cssColour = (v, varName) => (hexOk(v) ? v : `var(${varName})`);
const realHex = (v, varName, d) => { if (hexOk(v)) return v; const r = rootVar(varName); return hexOk(r) ? r : d; };

/** One hidden SVG filter per duotone pair, shared by the whole page. */
function duoFilter(dark, light) {
  const id = duotoneId(dark, light);
  if (document.getElementById(id)) return id;
  let defs = document.getElementById('pl-defs');
  if (!defs) {
    defs = document.createElementNS(NS, 'svg'); defs.id = 'pl-defs'; defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
    document.body.append(defs);
  }
  const f = document.createElementNS(NS, 'filter'); f.id = id; f.setAttribute('color-interpolation-filters', 'sRGB');
  const m = document.createElementNS(NS, 'feColorMatrix'); m.setAttribute('type', 'matrix'); m.setAttribute('values', duotoneMatrix(dark, light));
  f.append(m); defs.append(f);
  return id;
}

const isMedia = (n) => n && (/^(IMG|CANVAS|VIDEO)$/.test(n.tagName) || (n.classList && (n.classList.contains('embed-v') || n.classList.contains('lottie-box'))));

/** Takes a box back to the plain photo (so a studio preview can be redrawn). */
export function clearLook(box) {
  if (!box || !box.classList) return;
  box.querySelectorAll(':scope > .pl-glow').forEach((n) => n.remove());
  const stack = box.querySelector(':scope > .pl-stack');
  if (stack) { const back = stack.querySelector('.pl-back'); if (back) { back.classList.remove('pl-back'); back.style.filter = ''; back.style.opacity = ''; back.style.transform = ''; box.insertBefore(back, stack); } stack.remove(); }
  [...box.classList].filter((c) => c === 'pl' || c.startsWith('pl-')).forEach((c) => box.classList.remove(c));
  ['--pl-filter', '--pl-bg', '--pl-blend', '--pl-fw'].forEach((k) => box.style.removeProperty(k));
  box.style.boxShadow = '';
}

/** Draws a resolved look on a box (.ph, or a carousel slide's .par). bleed = full-screen background.
    Returns the element that now holds the picture (the cut-out stack or the photo itself). */
export function paintLook(box, L, { bleed = false, mid = '', cfg = null } = {}) {
  clearLook(box);
  const media = [...box.children].find(isMedia) || null;
  if (!media || !lookActive(L)) return media;
  const rtl = LANG.cur === 'ar', ink = bleed ? '--dk-ink' : '--ink';
  box.classList.add('pl');
  const filter = L.tone === 'duotone'
    ? toneFilter('duotone', duoFilter(realHex(L.duoDark, ink, '#101225'), realHex(L.duoLight, '--accent', '#ffcb08')))
    : toneFilter(L.tone);
  const a = cssColour(L.glowA, '--accent'), b = cssColour(L.glowB, '--hover');
  const m = mid && cfg ? mediaItem(cfg, mid) : null;
  let holder = media;
  const cut = L.cutout !== 'off' && media.tagName === 'IMG' && m && m.cutout;
  if (cut) {
    const stack = h('span', { class: 'pl-stack pl-cut-' + L.cutout });
    box.insertBefore(stack, media); media.classList.add('pl-back'); stack.append(media);
    if (L.cutout === 'blur') { media.style.filter = `blur(14px) brightness(.78) ${filter}`.trim(); media.style.transform = 'scale(1.08)'; }
    else if (L.cutout === 'bwBack') media.style.filter = 'grayscale(1) contrast(1.1) brightness(.82)';
    else { media.style.opacity = '0'; stack.style.background = cssColour(L.blendColor, ink); }
    if (L.cutout === 'glow' || L.cutout === 'rings') stack.append(h('span', { class: 'pl-glow pl-glow-back', style: 'background:' + glowBackground(a, b, L.glowSize, { rtl }) }));
    if (L.cutout === 'rings') { const r = h('span', { class: 'pl-rings', html: ringsSvg(a, b) }); if (rtl) r.style.transform = 'scaleX(-1)'; stack.append(r); }
    const sub = h('img', { class: 'pl-subject', src: m.cutout, alt: '', 'aria-hidden': 'true', loading: 'lazy', decoding: 'async' });
    if (L.cutout !== 'bwBack' && filter) sub.style.filter = filter;
    stack.append(sub); holder = stack;
  } else if (filter) box.style.setProperty('--pl-filter', filter);
  if (L.blend !== 'none') { box.classList.add('pl-blend'); box.style.setProperty('--pl-bg', cssColour(L.blendColor, ink)); box.style.setProperty('--pl-blend', L.blend); }
  if (L.glow === 'inside' && !(cut && (L.cutout === 'glow' || L.cutout === 'rings'))) {
    const g = h('span', { class: 'pl-glow', 'aria-hidden': 'true', style: 'background:' + glowBackground(a, b, L.glowSize, { rtl }) });
    holder.after(g);
  }
  if (L.glow === 'around' && !bleed) { box.classList.add('pl-around'); box.style.boxShadow = glowShadow(a, b, L.glowSize, { rtl }); }
  if (L.glass !== 'none' && !bleed) { box.classList.add('pl-glass'); box.style.setProperty('--pl-fw', glassWidth(L.glass) + 'px'); }
  return holder;
}

/** Every picture in a section or pop-up (heroes and banners count as full-screen backgrounds). */
export function applyPhotoLooks(cfg, sec, el, { ownOnly = false } = {}) {
  if (!el || !el.querySelectorAll) return;
  el.querySelectorAll('.ph').forEach((box) => {
    if (box.closest('.hc')) return; // carousel slides are drawn by the carousel (lookForSlide)
    if (ownOnly) { const s = box.closest('[data-type]'); if (s && s !== el && el.contains(s)) return; } // a pop-up's sections keep their own look
    const bleed = box.classList.contains('bleed');
    const mid = box.dataset.mid || '';
    try { paintLook(box, photoLookFor(cfg, sec, mid, { bleed }), { bleed, mid, cfg }); } catch (e) { console.error('photo look', e); }
  });
}

/** A carousel slide's picture holder: returns the node that now carries the picture (for the slow zoom). */
export function lookForSlide(cfg, sec, mid, par) {
  try { return paintLook(par, photoLookFor(cfg, sec, mid, { bleed: true }), { bleed: true, mid, cfg }); }
  catch (e) { console.error('photo look', e); return par.firstElementChild; }
}
