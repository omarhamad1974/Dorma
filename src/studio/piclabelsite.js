/* Carousel picture labels on the site (rules and who sees them: piclabels.js). The labels are drawn whenever an editor
   is looking and shown by a class on <html>, so the studio's switch works at once in every open preview and tab. */
import './piclabels.css';
import { h } from './core';
import { Store } from './store';
import { debugOn } from './debugswitch';
import { isPicLabelKey, picLabelsOn, pictureSource } from './piclabels';

const inFrame = () => { try { return window.self !== window.top; } catch { return true; } };
/* debug mode shows them too, on the site itself: never in the studio's preview frames, where videos are filmed */
const show = () => document.documentElement.classList.toggle('pic-labels', picLabelsOn() || (debugOn() && !inFrame()));
let watching = false;
function watch() {
  show(); if (watching) return; watching = true;
  addEventListener('storage', (e) => { if (isPicLabelKey(e.key)) show(); }); // switched in the studio: another tab, or the page around this preview
}

/** The label for one picture, or null for visitors. phone: the slide's own picture for phones, when it has one. */
export function picLabel(cfg, mid, { preview = false, phone = '' } = {}) {
  if (cfg.__proposal || !(preview || Store.canEdit)) return null;
  const line = (id, cls) => { const s = pictureSource(cfg, id); return s ? h('span', { class: 'pic-src-in' + cls }, h('b', { text: s.category }), s.name ? h('span', { text: s.name }) : null,
    h('span', { class: 'pic-src-mark' + (s.marked ? ' yes' : ''), text: s.marked ? '✓ For the website' : '✕ Not marked For the website' })) : null; };
  const own = phone && phone !== mid ? line(phone, ' on-phone') : null, main = line(mid, own ? ' on-desk' : '');
  if (!main && !own) return null;
  watch();
  return h('div', { class: 'pic-src', 'aria-hidden': 'true' }, main, own);
}
