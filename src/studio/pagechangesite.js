/* ================= PAGE CHANGES · SITE =================
   Plays the cover between two pages (rules and outlines: pagechange.js). goPage() is asked every time the address
   changes: when the site moves to another of its pages it closes the cover, draws the page behind it, waits a moment for
   the first picture and opens the cover. Anything else (a section of the same page, the studio, a client's page, a
   visitor who asks for less motion) is drawn straight away. */
import { gsap } from 'gsap';
import './pagechange.css';
import { h, svgEl, deviceReduce, logoNode, txt } from './core';
import { changeFor, coverPath, pageAt } from './pagechange';
import { levelFor } from './motionlevel';
import { luminance } from './palettes';

const NOW = { el: null, tween: null, guard: 0, phase: '' };
const LAST = { x: null, y: null, at: 0 };
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => { LAST.x = e.clientX; LAST.y = e.clientY; LAST.at = Date.now(); }, { capture: true, passive: true });
const address = () => { const a = (location.hash || '').slice(1); try { return decodeURIComponent(a); } catch { return a; } };
const isPhone = () => matchMedia('(max-width: 767px)').matches;

/** Takes the cover away at once. */
export function clearCover() {
  if (NOW.tween) NOW.tween.kill();
  clearTimeout(NOW.guard);
  if (NOW.el) NOW.el.remove();
  NOW.el = null; NOW.tween = null; NOW.phase = '';
}

/** The first pictures on the screen, or 0.7 s, whichever comes first: the cover should not open on an empty box. */
function firstPicture() {
  const pics = [...document.querySelectorAll('#main img')].filter((im) => { const r = im.getBoundingClientRect(); return r.width > 40 && r.top < innerHeight && r.bottom > 0 && !im.complete; }).slice(0, 3);
  if (!pics.length) return Promise.resolve();
  return Promise.race([Promise.all(pics.map((im) => new Promise((ok) => { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }))), new Promise((ok) => setTimeout(ok, 700))]);
}

/** Plays one change: closes, calls draw(), opens. */
export function playChange(cfg, C, page, draw) {
  clearCover();
  const w = innerWidth, hh = innerHeight, count = C.colors.length, rtl = document.documentElement.dir === 'rtl';
  const from = Date.now() - LAST.at < 1500 && LAST.x != null ? { x: LAST.x, y: LAST.y } : {};
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${hh}`); svg.setAttribute('preserveAspectRatio', 'none');
  const paths = C.colors.map((c) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', c); p.setAttribute('fill-rule', 'evenodd'); svg.append(p); return p; });
  const light = luminance(C.color) > 0.4;
  let mark = null;
  if (C.show === 'logo') mark = logoNode(cfg, 'loader', light ? 'light' : 'dark', { alt: '' });
  else if (C.show === 'title' && page && txt(page.title)) mark = h('p', { class: 'pc-title display', text: txt(page.title) });
  const inner = mark ? h('div', { class: 'pc-mark' }, mark) : null;
  const el = h('div', { class: 'pc-cover', 'aria-hidden': 'true', style: `color:${light ? '#0b1630' : '#ffffff'}` }, svg, inner);
  document.body.append(el);
  NOW.el = el; NOW.phase = 'in';
  let drawn = false;
  const drawOnce = () => { if (!drawn) { drawn = true; draw(); } };
  const show = (phase, p) => { if (C.style === 'fade') svg.style.opacity = String(phase === 'in' ? p : 1 - p); paths.forEach((n, i) => n.setAttribute('d', C.style === 'fade' ? coverPath('fade', 'in', 1, { w, h: hh }) : coverPath(C.style, phase, p, { w, h: hh, ...from, i, count, rtl, shape: C.shape }))); };
  /* the browser can stop animations in a hidden tab: the page is still drawn and the cover still goes */
  NOW.guard = setTimeout(() => { if (NOW.el === el) { try { drawOnce(); } finally { clearCover(); } } }, C.time * 1000 + 2500);
  /* its own clock: Design → Motion → Overall speed changes the global one */
  const scale = gsap.globalTimeline.timeScale() || 1, half = (C.time / 2) * scale, s = { p: 0 };
  show('in', 0);
  if (inner) gsap.fromTo(inner, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: half * 0.5, delay: half * 0.6, ease: 'power2.out' });
  NOW.tween = gsap.to(s, { p: 1, duration: half, ease: 'power3.inOut', onUpdate: () => show('in', s.p), onComplete: () => {
    if (NOW.el !== el) return;
    show('in', 1); NOW.phase = 'covered';
    try { drawOnce(); } catch (e) { clearCover(); throw e; }
    firstPicture().then(() => requestAnimationFrame(() => {
      if (NOW.el !== el) return;
      NOW.phase = 'out'; s.p = 0;
      el.classList.add('pc-out');
      if (inner) gsap.to(inner, { autoAlpha: 0, y: -18, duration: half * 0.35, ease: 'power2.in' });
      NOW.tween = gsap.to(s, { p: 1, duration: half, ease: 'power3.inOut', onUpdate: () => show('out', s.p), onComplete: () => { if (NOW.el === el) clearCover(); } });
    }));
  } });
}

/**
 * Goes to the page in the address.
 * @param {{ cfg: any, now: any, draw: () => void }} o  now: the page on the screen; draw: draws the page in the address (read when the cover is closed)
 */
export function goPage({ cfg, now, draw }) {
  const next = cfg && now ? pageAt(cfg, address()) : null;
  const usual = next && !next.spot && !now.spot && next.id !== now.id && pageAt(cfg, now.id) && !document.querySelector('.adm');
  const C = usual ? changeFor(cfg, next, { phone: isPhone(), still: deviceReduce || levelFor(cfg, next) === 'static' }) : null;
  if (!C) { clearCover(); draw(); return; }
  if (NOW.phase === 'in') return; // still closing: the page drawn behind it is read from the address then
  playChange(cfg, C, next, draw);
}
