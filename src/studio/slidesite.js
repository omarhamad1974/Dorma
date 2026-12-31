/* ================= SITE: THE CAROUSEL THAT FOLLOWS THE PAGE'S STYLE =================
   One section, styleSlides: your services, Library pictures or slides of your own, in one row visitors swipe, drag, or move
   with the arrows. Its look comes from the page's site style (LOOK_OF) or from its own Look setting:
   film, shelf, posters, spread, strip, or one with a chosen slide (panels, reel, window: stagesite.js). In the first five everything is ordinary scrolling, so it works by touch, wheel and keyboard. */
import './slidesite.css';
import { h, ui, emphasize, richText, mediaBox, reduce } from './core';
import { styleOf } from './stylekit';
import { paint, head, btn } from './tablesite';
import { stylePhotos } from './presssite';
import { P, cards, more, rtl, services } from './stylebits';
import { STAGE_LOOKS } from './stagemodel';
import { stage, moveAlone } from './stagesite';

/** The look each site style gives it; an ordinary page gets the row of cards. */
export const LOOK_OF = { press: 'posters', street: 'strip', table: 'shelf', screen: 'film', show: 'shelf', wall: 'posters', cover: 'spread' };
const LOOKS = ['film', 'shelf', 'posters', 'spread', 'strip', ...STAGE_LOOKS], RATIO = { film: 16 / 9, shelf: 4 / 3, posters: 3 / 4, spread: 1, strip: 16 / 9 }, TURN = ['ground', 'pop', 'deep'];

export function styleSlides(cfg, sec, page) {
  const skin = styleOf((page && page.skin) || '') ? page.skin : '', look = LOOKS.includes(sec.look) ? sec.look : LOOK_OF[skin] || 'shelf';
  const list = sec.source === 'library' ? stylePhotos(cfg, sec, 8).map((p) => ({ media: p.media, title: sec.names === true ? p.caption : '' })) : sec.source === 'pick' ? cards(sec) : services({ ...sec, source: 'tree' });
  if (!list.length) return null;
  const wordsOf = (it) => [P(it.title) ? h('h3', { class: 'h3', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.source === 'pick' ? (sec.hideButtons ? null : btn(cfg, it.button)) : more(cfg, sec, it)].filter(Boolean);
  const colour = (s) => { if (['pop', 'paper', 'deep', 'ground'].includes(sec.tone)) paint(cfg, s, sec.tone, skin || 'table'); else s.classList.add('tb-bare'); return s; };
  if (STAGE_LOOKS.includes(look)) {
    const st = stage(cfg, look, list, wordsOf, P(sec.title), sec), top = head(sec), el = colour(h('section', { class: `sec tb-sec sl sl-stage${skin ? ' sl-in' : ''}${look === 'dealer' && sec.felt !== false ? ' sl-felt' : ''}` }, top ? h('div', { class: 'wrap' }, top) : null, st.el));
    if (look === 'dealer') el.style.setProperty('--fan-r', Math.max(0, Math.min(60, +(sec.fanRound ?? 28))) + 'px');
    el._after = () => { st.ready(); if (st.count > 1) moveAlone(el, sec.auto, () => st.go(1)); }; return el;
  }
  const slides = list.map((it, i) => { const words = wordsOf(it);
    const t = words.length ? h('div', { class: 'sl-t' }, words) : null; if (t && look === 'posters') paint(cfg, t, TURN[i % 3], skin || 'press');
    return h('li', { class: 'sl-s' + (it.media ? '' : ' no-pic') + (t ? '' : ' no-say'), 'data-svc': it._cat || null }, it.media ? mediaBox(cfg, it.media, { ratio: RATIO[look], res: look === 'strip' || look === 'film' ? 1700 : 1000 }) : null, t); });
  const track = h('ul', { class: 'sl-row', tabindex: '0', 'aria-label': P(sec.title) || ui('Slides') }, slides); let at = 0;
  const far = (n) => { const a = track.getBoundingClientRect(), b = slides[n].getBoundingClientRect(); return look === 'shelf' || look === 'posters' ? (rtl() ? b.right - a.right + pad() : b.left - a.left - pad()) : b.left + b.width / 2 - a.left - a.width / 2; };
  const pad = () => parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
  const to = (n) => { const i = (n + slides.length) % slides.length; track.scrollBy({ left: far(i), behavior: reduce ? 'auto' : 'smooth' }); };
  const step = (d, label, path) => h('button', { type: 'button', class: 'sl-b', 'aria-label': ui(label), onclick: () => { const end = track.scrollWidth - track.clientWidth - Math.abs(track.scrollLeft) < 4; to(d > 0 && end ? 0 : at + d); }, html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>` });
  const bar = h('div', { class: 'sl-bar', 'aria-hidden': 'true' }, h('i')), nav = slides.length > 1 ? h('div', { class: 'wrap sl-nav' }, bar, step(-1, 'Previous', 'M15 5l-7 7 7 7'), step(1, 'Next', 'M9 5l7 7-7 7')) : null, t = head(sec);
  const s = h('section', { class: `sec tb-sec sl sl-${look}${skin ? ' sl-in' : ''}` }, t ? h('div', { class: 'wrap' }, t) : null, track, nav);
  colour(s);
  const place = () => { let best = 1e9; const vis = slides.map((el, i) => { const d = far(i); if (Math.abs(d) < best) { best = Math.abs(d); at = i; } return d / Math.max(1, el.offsetWidth); });
    slides.forEach((el, i) => { el.classList.toggle('on', i === at); if (look === 'film') el.style.setProperty('--d', Math.max(-1.5, Math.min(1.5, vis[i])).toFixed(3)); });
    const room = track.scrollWidth - track.clientWidth; bar.firstChild.style.width = 100 / slides.length + '%'; bar.firstChild.style.insetInlineStart = (room > 0 ? Math.abs(track.scrollLeft) / room : 0) * (100 - 100 / slides.length) + '%'; if (nav) nav.hidden = room < 4 && look !== 'spread'; };
  let wait = 0; track.addEventListener('scroll', () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; place(); }); }, { passive: true });
  /* drag with the mouse; a press that moved is not a press on a button */
  let drag = null; track.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, from: track.scrollLeft, moved: false }; });
  track.addEventListener('pointermove', (e) => { if (!drag) return; const d = e.clientX - drag.x; if (!drag.moved && Math.abs(d) < 6) return; if (!drag.moved) { drag.moved = true; track.setPointerCapture(e.pointerId); track.classList.add('drag'); } track.scrollLeft = drag.from - d; });
  let dragged = 0; const drop = () => { if (!drag) return; const m = drag.moved; drag = null; track.classList.remove('drag'); if (m) { dragged = Date.now(); to(at); } };
  track.addEventListener('click', (e) => { if (Date.now() - dragged < 80) { e.stopPropagation(); e.preventDefault(); } }, true);
  ['pointerup', 'pointercancel'].forEach((n) => track.addEventListener(n, drop)); track.addEventListener('dragstart', (e) => e.preventDefault());
  s._after = () => { place(); const ro = new ResizeObserver(() => (s.isConnected ? place() : ro.disconnect())); ro.observe(track);
    if (slides.length > 1) moveAlone(s, sec.auto, () => { const end = track.scrollWidth - track.clientWidth - Math.abs(track.scrollLeft) < 4; to(end ? 0 : at + 1); }); };
  return s;
}
