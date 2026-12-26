/* ================= SITE STYLES · SHARED PIECES =================
   What the parts of On screen, On show, On the wall and On the cover have in common: the coloured section, titles, buttons,
   a service's button, and "tell me when it comes into view". Colours come from stylekit.js, drawn by tablesite.js paint(). */
import { h, ui, plain, eyebrowEl, emphasize, richText, buttonEl, reduce } from './core';
import { stackItems, isAction } from './tablemodel';
import { styleOfType, styleTone } from './stylekit';
import { paint, btn, go } from './tablesite';

export const P = (v) => plain(v == null ? '' : v);
export const cl = (x) => Math.max(0, Math.min(1, x));
export const rtl = () => document.documentElement.dir === 'rtl';
export const isFirst = (sec, page) => { const f = page && (page.sections || []).find((x) => x && !x.hidden); return !!f && (f === sec || (!!f.id && f.id === sec.id)); }; // by id too: the page's rhythm and motion level hand over copies
/** The section itself, on its own colour, or on the page when it has none. */
export function shell(cfg, sec, cls, ...kids) {
  const s = h('section', { class: 'sec tb-sec sx ' + cls }, ...kids), t = styleTone(sec); paint(cfg, s, t, styleOfType(sec.type)); if (!t) s.classList.add('tb-bare'); return s;
}
export function buttons(cfg, sec) {
  if (sec.hideButtons) return null;
  const a = h('div', { class: 'tb-acts' }, btn(cfg, sec.button), buttonEl(cfg, sec.button2 && P(sec.button2.label) ? sec.button2 : null, 'arrow-link')); return a.childElementCount ? a : null;
}
export const title = (sec, page, cls = 'h2') => (P(sec.title) ? h(isFirst(sec, page) ? 'h1' : 'h2', { class: cls, html: emphasize(P(sec.title)) }) : null);
export const eyebrow = (sec) => eyebrowEl('', P(sec.eyebrow));
export const lede = (sec) => (P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null);
/** The services of a part, and each one's button ("See more"), or null when it opens nothing. */
export const services = stackItems;
export const opens = (sec, it) => !sec.hideButtons && !it.hideButtons && isAction(it.action);
export const more = (cfg, sec, it) => (opens(sec, it) ? go(cfg, P(it.label) || P(sec.moreLabel) || ui('See more'), it.action) : null);
/** The shown cards of a mission, vision and values part. */
export const cards = (sec) => (sec.items || []).filter((x) => x && !x.hidden);
/** Adds the class "in" to each element when it comes into view (at once with less motion). */
export function reveal(root, list, margin = '0px 0px -12% 0px') {
  const L = [...list]; if (reduce || typeof IntersectionObserver !== 'function') { L.forEach((n) => n.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => { if (!root.isConnected) { io.disconnect(); return; } es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: margin }); L.forEach((n) => io.observe(n));
}
