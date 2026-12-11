/* ================= SMOOTH SCROLLING (Lenis) · SITE =================
   Design → Motion → Smooth scrolling (cfg.motion.smooth, smoothPhones). Off by default. Lenis is loaded only when it is on.
   It drives GSAP's ScrollTrigger from the same clock, pauses while a pop-up, the menu or the photo viewer is open, and
   never takes over scrolling inside those (they scroll on their own). Visitors who ask for less motion never get it.
   Rules: motionlibs.js smoothOptions. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { smoothOptions } from './motionlibs';

const S = { lenis: null, key: '', obs: null, tick: null };
const OWN_SCROLL = '#modalRoot,.lb-box,.pswp,.menu-ov,.shop-drawer,.wish-drawer,.adm,[data-lenis-prevent]';

function stop() {
  if (!S.lenis) return;
  if (S.tick) gsap.ticker.remove(S.tick);
  if (S.obs) S.obs.disconnect();
  try { S.lenis.destroy(); } catch (e) { /* already gone */ }
  document.documentElement.classList.remove('smooth-on');
  S.lenis = null; S.tick = null; S.obs = null; S.key = '';
}

/** Starts, changes or stops smooth scrolling to match the settings. Safe to call on every page render. */
export async function smoothScroll(cfg, { preview = false } = {}) {
  if (typeof window === 'undefined') return;
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const phone = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const o = (window).__DORMA_PRERENDER__ ? null : smoothOptions(cfg, { phone, reduce });
  const key = o ? JSON.stringify(o) + (preview ? 'p' : '') : '';
  if (key === S.key) { if (S.lenis) S.lenis.resize(); return; }
  stop();
  if (!o) return;
  S.key = key;
  let Lenis;
  try { ({ default: Lenis } = await import('lenis')); } catch (e) { console.warn('Smooth scrolling could not load', e); S.key = ''; return; }
  if (S.key !== key) return; // settings changed while loading
  const lenis = new Lenis({ ...o, autoRaf: false, prevent: (node) => !!(node && node.closest && node.closest(OWN_SCROLL)) });
  S.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  S.tick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(S.tick); gsap.ticker.lagSmoothing(0);
  document.documentElement.classList.add('smooth-on');
  // Pause while something sits over the page (pop-up, enlarged photo, full-screen menu).
  const busy = () => { const html = document.documentElement, mr = document.getElementById('modalRoot');
    return html.classList.contains('lb-open') || html.classList.contains('pswp-open') || html.classList.contains('menu-open') || !!(mr && mr.childElementCount); };
  const sync = () => { if (!S.lenis) return; if (busy()) S.lenis.stop(); else S.lenis.start(); };
  S.obs = new MutationObserver(sync);
  S.obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const mr = document.getElementById('modalRoot'); if (mr) S.obs.observe(mr, { childList: true });
  sync();
}

/** Scrolls to the top at once (a new page). */
export function smoothTop() { if (S.lenis) S.lenis.scrollTo(0, { immediate: true, force: true }); }
/** Smooth-scrolls to an element when smooth scrolling is on; returns false when it is off (use the browser's own). */
export function smoothTo(el, offset = 0) { if (!S.lenis || !el) return false; S.lenis.scrollTo(el, { offset }); return true; }
