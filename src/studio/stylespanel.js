/* ================= STUDIO › THE THREE SITE STYLES =================
   One place to choose On press, On the street or On the table (stylekit.js):
   - siteStylesCard(): Design → Whole look. A tile per style; its buttons make a page in that style, move a page to it, or
     open its colours and titles.
   - styleTiles(page): the same tiles for one page (Pages → a page → Page theme): one press moves the page.
   Moving a page swaps every part for the matching part and keeps the words, pictures and buttons. One Undo takes it back. */
import { h, plain } from './core';
import { Admin, card, fieldsFor, makePage, openPanel, toast, touch } from './admin';
import { undoToast } from './sitestylepanel';
import { SECTION_BLANK } from './data';
import { TEMPLATES } from './blocks';
import { isSpot } from './spotlight';
import { applyPageTheme } from './pagethemes';
import { STYLES, styleOf, styleFonts, styleColours, switchStyle, pageStyle } from './stylekit';
import { sectionDrawing } from './typepick';
import { Store } from './store';
import './stylespanel.css';

const before = () => { if (Admin.hist) Admin.hist.commit(); };
/** A fresh part with its ready words, for switchStyle. */
export const styleMake = (type) => { const t = TEMPLATES.find((x) => x.type === type); return { ...(SECTION_BLANK[type] ? SECTION_BLANK[type]() : {}), ...(t ? t.make() : {}) }; };
/** Sets a page's style on any copy of the settings: its look and its parts. Returns how many parts changed. */
export function putStyle(page, id) { applyPageTheme(page, id); return switchStyle(page, id, styleMake); }
/** The same, from a button: saved in the draft with one Undo. */
export function useStyle(page, id, after = () => {}) {
  const st = styleOf(id); if (!st) return; before(); const n = putStyle(page, id); touch({ theme: true }); after();
  undoToast((plain(page.title) || 'This page') + ' is now ' + st.label + (n ? '. Its words and pictures moved with it.' : '. Its own parts are under ＋ Add section.'));
}
/** Makes a new page from one of a style's ready pages and opens it. */
export function makeStylePage(kind) {
  before(); const p = makePage(Store.draft, kind); Admin.sel.pages = p.id; touch(); openPanel('pages'); toast('New page made, not in the menu yet. Change its title and words. Undo takes it back.');
}
const DRAW = { press: 'pressHero', street: 'streetGate', table: 'tableAsk' };
const face = (st, on) => [h('span', { class: 'sty-pic', html: sectionDrawing(DRAW[st.id]) || '' }), h('b', { text: st.label + (on ? ' · in use' : '') }), h('small', { text: st.say }), h('small', { class: 'sty-best', text: st.best })];

/** The tiles for one page. */
export function styleTiles(page, after) {
  const now = pageStyle(page);
  return h('div', { class: 'sty-grid' }, STYLES.map((st) => { const on = now === st.id; return h('button', { type: 'button', class: 'sty-t' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => useStyle(page, st.id, after) }, ...face(st, on)); }));
}
/** The style's four colours and its title font, for every page in that style. */
export function styleFields(id, after = () => {}) {
  const T = Store.draft.theme, t = T[id] && typeof T[id] === 'object' ? T[id] : (T[id] = {}), now = styleColours({ ...T, [id]: {} }, id);
  return fieldsFor(t, [['pop', 'color', 'Pop colour', { optional: true, placeholder: 'Site pop colour ' + now.pop }], ['paper', 'color', id === 'press' ? 'Paper' : 'White parts', { optional: true, placeholder: 'White' }],
    ['deep', 'color', 'Dark colour', { optional: true, placeholder: 'Site page colour ' + now.deep }], ['ground', 'color', 'Section colour', { optional: true, placeholder: 'Site section colour ' + now.ground }],
    ['font', 'select', 'Titles', { options: styleFonts(id), preview: false }]], () => { touch({ theme: true }); after(); });
}
/** Design → Whole look → Three site styles. */
export function siteStylesCard() {
  const wrap = h('div', { class: 'sty' });
  const draw = () => {
    const pages = (Store.draft.pages || []).filter((p) => !isSpot(p)); wrap.textContent = '';
    wrap.append(h('p', { class: 'adm-intro', style: 'margin:0', text: 'Three whole looks, each with its own opening, services, pictures, contact and pop-ups. Make a new page in one, or move a page you have: its words, pictures and buttons go with it. Pages can use different styles.' }));
    wrap.append(h('div', { class: 'sty-grid' }, STYLES.map((st) => {
      const used = pages.filter((p) => pageStyle(p) === st.id), sel = h('select', { 'aria-label': 'Page to move to ' + st.label }, h('option', { value: '', text: 'Use it on a page…' }), ...pages.map((p) => h('option', { value: p.id, disabled: pageStyle(p) === st.id || null, text: (plain(p.title) || p.id) + (pageStyle(p) === st.id ? ' (has it)' : '') })));
      sel.addEventListener('change', () => { const p = pages.find((x) => x.id === sel.value); if (p) useStyle(p, st.id, draw); });
      return h('div', { class: 'sty-t' }, ...face(st, false), h('small', { class: 'sty-used', text: used.length ? 'On: ' + used.map((p) => plain(p.title) || p.id).join(', ') : 'Not on any page yet' }),
        h('p', { class: 'sty-l', text: 'New page' }), h('div', { class: 'sty-b' }, st.pages.map(([k, l]) => h('button', { type: 'button', class: 'btn sm', text: l, onclick: () => makeStylePage(k) }))), sel,
        h('details', { class: 'sty-own' }, h('summary', { text: 'Its colours and titles' }), styleFields(st.id)));
    })));
  };
  draw(); return card('Three site styles', wrap);
}
