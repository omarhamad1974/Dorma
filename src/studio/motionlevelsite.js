/* ================= CONTENT NEVER WAITS (site) =================
   Entrances hide words and pictures until they play. If an animation does not start (a slow phone, a tab in the
   background, a scroll trigger that never fires), the part could stay hidden. contentFirst watches each section: once it
   has been on screen for maxWait seconds (Design → Motion → Longest wait for an animation), anything in it still hidden
   by an animation is shown. Parts hidden on purpose (closed tabs, other slides, closed menus, a print effect or a
   digital scene, which end by themselves) are left alone. */
import { gsap } from 'gsap';

const SKIP = '[hidden],[aria-hidden="true"],.hc-slide,.sfx,.sfx-host,dialog,details:not([open]) *,[data-fxbox]';
const hiddenByFx = (el) => {
  const st = el.style;
  return st.opacity === '0' || st.visibility === 'hidden' || /clip-path/.test(st.cssText) && /inset\(\s*(100|50)%/.test(st.clipPath || '');
};
/** Shows anything still hidden by an animation inside el. Returns how many parts it showed. */
export function showWaiting(el) {
  let n = 0;
  el.querySelectorAll('*').forEach((x) => {
    if (!(x instanceof HTMLElement) || x.closest(SKIP) || !hiddenByFx(x)) return;
    if (x.closest('.hc, .hs, .tabs-panel:not(.on), .nw-slide:not(.on)')) return; // carousels and tabs show one part at a time
    gsap.set(x, { autoAlpha: 1, clipPath: 'none', clearProps: 'transform,filter' }); n++;
  });
  return n;
}
/** Watches the sections of main; returns a stop function. */
export function contentFirst(main, seconds = 1.5) {
  if (!main || typeof IntersectionObserver === 'undefined') return () => {};
  const timers = new Map();
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    const t = e.target;
    if (e.isIntersecting) { if (!timers.has(t)) timers.set(t, setTimeout(() => { showWaiting(t); io.unobserve(t); timers.delete(t); }, seconds * 1000)); }
    else if (timers.has(t)) { clearTimeout(timers.get(t)); timers.delete(t); }
  }), { threshold: 0.15 });
  requestAnimationFrame(() => main.querySelectorAll(':scope > section, :scope > div > section, :scope .console-main > section').forEach((s) => io.observe(s)));
  return () => { io.disconnect(); timers.forEach((t) => clearTimeout(t)); timers.clear(); };
}
