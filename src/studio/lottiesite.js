/* ================= LOTTIE ANIMATIONS (lottie-web) · SITE =================
   Light animated pictures and icons made with After Effects or downloaded free from LottieFiles (the "Lottie JSON" file).
   - Library: upload a .json Lottie file (kind "lottie"). It can then go anywhere a picture goes (mediaNode in core.js).
   - Section type lottie: one animation with an optional heading, text and button beside or above it, and how it plays
     (on a loop, once when seen, while the pointer is on it, or following the scrolling).
   The player (lottie-web, light build) loads only when an animation is on the page, and an animation only plays while it
   is on screen. Visitors who ask for less motion see its first frame.
   Settings: data.js SECTION_TYPES.lottie; rules: motionlibs.js lottieSettings. */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lottieSettings } from './motionlibs';
import './lottie.css';

let lib = null;
const load = () => lib || (lib = import('lottie-web/build/player/esm/lottie_light.min.js').then((m) => m.default || m));
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ALL = new Set();

/** A box that plays the Lottie file at url. opts: play ('loop' | 'once' | 'hover' | 'scroll'), speed, label, still (studio thumbnail: first frames only). */
export function lottieHolder(url, { play = 'loop', speed = 1, label = '', still = false, mid = '' } = {}) {
  const box = document.createElement('span');
  box.className = 'lottie-box';
  box.setAttribute('role', 'img'); if (label) box.setAttribute('aria-label', label);
  if (mid) box.dataset.mid = mid;
  let anim = null, seen = false, hover = false;
  const want = () => !still && !reduced() && seen && (play === 'loop' || (play === 'hover' && hover));
  const sync = () => { if (!anim || play === 'scroll' || play === 'once') return; if (want()) anim.play(); else anim.pause(); };
  const start = () => load().then((lottie) => {
    if (anim || !box.isConnected) return;
    anim = lottie.loadAnimation({ container: box, renderer: 'svg', loop: play === 'loop' || play === 'hover', autoplay: false, path: url, rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true } });
    anim.setSpeed(Math.max(0.1, Math.min(4, +speed || 1)));
    ALL.add(box); box._anim = anim;
    anim.addEventListener('DOMLoaded', () => {
      if (still || reduced()) { anim.goToAndStop(still ? Math.min(30, anim.totalFrames - 1) : 0, true); return; }
      if (play === 'once') anim.goToAndPlay(0, true);
      else if (play === 'scroll' && box.isConnected) {
        const st = ScrollTrigger.create({ trigger: box, start: 'top 90%', end: 'bottom 20%', scrub: true, onUpdate: (s) => anim.goToAndStop(Math.round(s.progress * (anim.totalFrames - 1)), true) });
        box._st = st; anim.goToAndStop(0, true);
      } else sync();
    });
    anim.addEventListener('data_failed', () => { box.classList.add('lottie-bad'); });
  }).catch((e) => console.warn('Animation player could not load', e));
  if (play === 'hover') { box.addEventListener('pointerenter', () => { hover = true; sync(); }); box.addEventListener('pointerleave', () => { hover = false; sync(); }); }
  // Load when near the screen; play only while it is on screen.
  if (typeof IntersectionObserver === 'undefined') { seen = true; requestAnimationFrame(start); }
  else { const io = new IntersectionObserver((es) => { const on = es.some((e) => e.isIntersecting); if (on && !anim) start(); seen = on; sync(); if (!box.isConnected) io.disconnect(); }, { rootMargin: '200px 0px' }); requestAnimationFrame(() => io.observe(box)); box._io = io; }
  return box;
}

/** Stops every animation that is no longer on the page (called when a page is left). */
export function lottieCleanup() {
  ALL.forEach((box) => { if (box.isConnected) return; try { box._st && box._st.kill(); box._io && box._io.disconnect(); box._anim && box._anim.destroy(); } catch (e) { /* gone */ } ALL.delete(box); });
}

/** The Lottie section: an animation with optional words and a button beside or above it. */
export function lottieSection(cfg, sec, core) {
  const { h, eyebrowEl, emphasize, buttonEl, mediaItem, mediaUrl, plain } = core;
  const S = lottieSettings(sec), m = sec.media ? mediaItem(cfg, sec.media) : null;
  const url = m && m.kind === 'lottie' ? mediaUrl(m) : /^https:\/\/\S+$/i.test(String(sec.url || '').trim()) ? String(sec.url).trim() : '';
  const art = h('div', { class: 'lt-art' });
  art.style.setProperty('--lt-size', S.size + 'px'); if (S.phone) art.style.setProperty('--lt-phone', S.phone + 'px');
  if (url) art.append(lottieHolder(url, { play: S.play, speed: S.speed, label: plain(sec.title) || (m && plain(m.alt)) || '' }));
  else art.append(h('span', { class: 'lt-empty', text: '' }));
  const words = h('div', { class: 'lt-words', 'data-rv': '' });
  const eb = eyebrowEl('', sec.eyebrow); if (eb) words.append(eb);
  if (sec.title) words.append(h('h2', { class: 'h2', text: sec.title }));
  if (sec.text) words.append(h('p', { class: 'lede', html: emphasize(sec.text) }));
  const b = buttonEl(cfg, sec.button); if (b) words.append(h('div', { class: 'lt-btn' }, b));
  const hasWords = words.children.length > 0;
  const inner = h('div', { class: 'wrap lt-wrap lt-' + (hasWords && S.side !== 'none' ? 'side lt-art-' + S.side : 'stack') + ' al-' + S.align }, hasWords ? words : null, art);
  return h('section', { class: 'sec lt-sec' }, inner);
}
