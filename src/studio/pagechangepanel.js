/* ================= STUDIO › PAGE CHANGES =================
   Design → Motion → Page changes: a tile per style (pointing at one plays it small), its settings, and Play it, which
   plays the real thing over the studio. Rules: pagechange.js; the site plays it from pagechangesite.js. */
import { gsap } from 'gsap';
import { h, uid } from './core';
import { fieldsFor, touch } from './admin';
import { Store } from './store';
import { CHANGE_SHAPES, CHANGE_SHOW, PAGE_CHANGES, PAGE_CHANGE_DEFAULTS, changeFor, coverPath } from './pagechange';
import { playChange } from './pagechangesite';

const W = 160, H = 100;
/** A small drawing of a style, half way through opening. Pointing at it plays it. */
function tile(style, label, P, on, use) {
  const C = changeFor({ motion: { pageChange: { ...P, style } }, theme: Store.draft.theme }, null) || { colors: [], shape: 'circle' };
  const id = uid('pc'), t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><clipPath id="${id}"><rect width="${W}" height="${H}"/></clipPath><g clip-path="url(#${id})"><rect x="16" y="20" width="60" height="9" rx="2" fill="currentColor" opacity=".55"/><rect x="16" y="36" width="40" height="5" rx="2" fill="currentColor" opacity=".3"/><rect x="16" y="54" width="128" height="34" rx="3" fill="currentColor" opacity=".16"/></g></svg>`;
  const svg = t.content.firstElementChild, g = svg.querySelector('g');
  const paths = C.colors.map((c) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('fill', c); p.setAttribute('fill-rule', 'evenodd'); g.append(p); return p; });
  const show = (phase, p) => paths.forEach((n, i) => { if (style === 'fade') n.setAttribute('opacity', String(phase === 'in' ? p : 1 - p)); n.setAttribute('d', style === 'fade' ? coverPath('fade', 'in', 1, { w: W, h: H }) : coverPath(style, phase, p, { w: W, h: H, i, count: paths.length, shape: C.shape })); });
  show('in', 0.55);
  const s = { p: 0 }; let tl = null;
  const play = () => { if (!paths.length) return; if (tl) tl.kill(); s.p = 0; tl = gsap.timeline({ onComplete: () => show('in', 0.55) }).to(s, { p: 1, duration: 0.6, ease: 'power3.inOut', onUpdate: () => show('in', s.p) }).set(s, { p: 0 }).to(s, { p: 1, duration: 0.6, ease: 'power3.inOut', onUpdate: () => show('out', s.p) }); };
  return h('button', { type: 'button', class: 'pc-tile' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onpointerenter: play, onfocus: play, onclick: use }, svg, h('span', { text: label }));
}

export function pageChangeCard(M, card) {
  const body = h('div', { style: 'display:grid;gap:14px' });
  const draw = () => {
    body.textContent = '';
    if (!M.pageChange || typeof M.pageChange !== 'object') M.pageChange = { ...PAGE_CHANGE_DEFAULTS };
    const P = M.pageChange, D = Store.draft;
    const play = () => { const C = changeFor(D, null); if (C) playChange(D, C, (D.pages || [])[0], () => {}); };
    body.append(
      h('p', { class: 'adm-intro', style: 'margin:0', text: 'What visitors see on the way from one page to another: a cover closes, the page changes behind it, and it opens on the new page. A page can have its own (Page theme → Motion on this page). Visitors who ask for less motion, and pages set to Static, never get it.' }),
      h('div', { class: 'pc-tiles' }, PAGE_CHANGES.map(([k, l]) => tile(k, l, P, P.style === k, () => { P.style = k; touch(); draw(); play(); }))));
    const F = [];
    const some = P.style !== 'none' || (D.pages || []).some((p) => p.pageChange && p.pageChange !== 'none');
    const has = (k) => P.style === k || (D.pages || []).some((p) => p.pageChange === k);
    if (some) {
      F.push(['color', 'color', 'Colour of the cover', { optional: true, placeholder: 'Accent', globalLabel: 'Use the accent', fallback: () => D.theme.accent }]);
      if (has('plates')) F.push(['plate1', 'color', 'First sheet'], ['plate2', 'color', 'Second sheet']);
      if (has('shape')) F.push(['shape', 'select', 'Shape', { options: CHANGE_SHAPES, preview: false }]);
      F.push(['show', 'select', 'On the cover', { options: CHANGE_SHOW, preview: false }], ['time', 'range', 'How long it takes (seconds)', { min: 0.5, max: 3, step: 0.1 }], ['phones', 'toggle', 'Also on phones']);
      body.append(fieldsFor(P, F, () => touch()));
      if (P.style !== 'none') body.append(h('button', { type: 'button', class: 'btn sm', style: 'justify-self:start', text: '▶ Play it', onclick: play }));
    }
  };
  draw();
  return card('Page changes', body);
}
