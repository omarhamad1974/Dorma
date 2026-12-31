/* ================= STUDIO › SITE STYLES =================
   One place to choose a site style (STYLES in stylekit.js):
   - siteStylesCard(): Design → Whole look. A tile per style; its buttons make a page in that style, move a page to it, or
     open its colours and titles.
   - styleTiles(page): the same tiles for one page (Pages → a page → Page theme): one press moves the page.
   - allPages(): Use one style on all pages (styleall.js): pages to tick, parts to turn, one Undo, and the way back.
   Moving a page swaps every part for the matching part and keeps the words, pictures and buttons. One Undo takes it back. */
import { oneRow } from './shortphone';
import { h, plain } from './core';
import { Admin, card, fieldsFor, makePage, openPanel, toast, touch } from './admin';
import { undoToast } from './sitestylepanel';
import { SECTION_BLANK } from './data';
import { TEMPLATES } from './blocks';
import { isSpot } from './spotlight';
import { STYLES, styleOf, styleFonts, styleColours, pageStyle, siteDefaultFor, isSiteDefault } from './stylekit';
import { PARTS, stylePage, styleMany, planPages, backToStandard, canGoBack } from './styleall';
import { sectionDrawing } from './typepick';
import { Store } from './store';
import './stylespanel.css';

const before = () => { if (Admin.hist) Admin.hist.commit(); };
/** A fresh part with its ready words, for switchStyle. */
export const styleMake = (type) => { const t = TEMPLATES.find((x) => x.type === type); return { ...(SECTION_BLANK[type] ? SECTION_BLANK[type]() : {}), ...(t ? t.make() : {}) }; };
export const blank = (type) => (SECTION_BLANK[type] ? SECTION_BLANK[type]() : {});
const HOW = { make: styleMake, blank };
const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
/** Puts a page in a style, from a button: its look and its parts, saved in the draft with one Undo. */
export function useStyle(page, id, after = () => {}) {
  const st = styleOf(id); if (!st) return; before(); const n = stylePage(Store.draft, page, id, HOW); touch({ theme: true }); after();
  undoToast((plain(page.title) || 'This page') + ' is now ' + st.label + (n ? '. ' + count(n, 'part', 'parts') + ' changed; the words and pictures moved along.' : '. Its own parts are under ＋ Add section.'));
}
/** Back to the standard look: the page and the parts that were standard ones. */
export function leaveStyle(page, after = () => {}) {
  before(); backToStandard(page); touch({ theme: true }); after(); undoToast((plain(page.title) || 'This page') + ' has its standard look again.');
}
/** Makes a new page from one of a style's ready pages and opens it. */
export function makeStylePage(kind) {
  before(); const p = makePage(Store.draft, kind); Admin.sel.pages = p.id; touch(); openPanel('pages'); toast('New page made, not in the menu yet. Change its title and words. Undo takes it back.');
}
const DRAW = { press: 'pressHero', street: 'streetGate', table: 'tableAsk', screen: 'screenOpen', show: 'showOpen', wall: 'wallOpen', cover: 'coverOpen' };
/** What a style looks like, in a tile. */
export const face = (st, on) => [h('span', { class: 'sty-pic', html: sectionDrawing(DRAW[st.id]) || '' }), h('b', { text: st.label + (on ? ' · in use' : '') }), h('small', { text: st.say }), h('small', { class: 'sty-best', text: st.best })];

/** The tiles for one page. */
export function styleTiles(page, after) {
  const now = pageStyle(page);
  return h('div', { class: 'sty-grid' }, STYLES.map((st) => { const on = now === st.id; return h('button', { type: 'button', class: 'sty-t' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => useStyle(page, st.id, after) }, ...face(st, on)); }));
}
/** The style's four colours and its title font, for every page in that style. */
export function styleFields(id, after = () => {}) {
  const wrap = h('div', { class: 'sty-fields' }), draw = () => wrap.replaceChildren(styleFieldRows(id, () => { after(); }), siteDefaultButton(id, () => { before(); siteDefaultFor(Store.draft.theme, id); touch({ theme: true }); after(); draw(); }));
  draw(); return wrap;
}
/** One press: this style uses the site's own colours and title font. */
function siteDefaultButton(id, go) {
  const on = isSiteDefault(Store.draft.theme, id);
  return h('button', { type: 'button', class: 'btn sm', disabled: on || null, text: on ? 'Using the site default colours and title font' : 'Use the site default colours and title font', onclick: go });
}
function styleFieldRows(id, after) {
  const T = Store.draft.theme, t = T[id] && typeof T[id] === 'object' ? T[id] : (T[id] = {}), now = styleColours({ ...T, [id]: {} }, id), own = (o) => !o.site;
  return fieldsFor(t, [['site', 'toggle', 'Site default colours (turn off to choose this style’s own)', { hint: 'Off: this style may bring a paper, dark or fourth colour of its own, and you can choose others here. On every page with this style.' }], ['pop', 'color', 'Pop colour', { optional: true, placeholder: 'Site pop colour ' + now.pop, when: own }], ['paper', 'color', ['press', 'show', 'wall', 'cover'].includes(id) ? 'Paper (the page)' : 'White parts', { optional: true, placeholder: now.paper, when: own }],
    ['deep', 'color', 'Dark colour', { optional: true, placeholder: (id === 'screen' || id === 'cover' ? '' : 'Site page colour ') + now.deep, when: own }], ['ground', 'color', 'Section colour', { optional: true, placeholder: 'Site section colour ' + now.ground, when: own }],
    ...(now.extra ? [['extra', 'color', 'Fourth colour (blocks and shapes)', { optional: true, placeholder: now.extra, when: own }]] : []),
    ['font', 'select', 'Titles font', { options: styleFonts(id), preview: false }]], () => { touch({ theme: true }); after(); });
}
const ALL = { open: false, id: '', off: new Set(), parts: new Set(PARTS.map(([k]) => k)) };
/** Use one style on all pages: which style, which pages, which parts; one press, one Undo. */
function allPages(redraw) {
  const D = Store.draft, box = h('details', { class: 'sty-all', open: ALL.open || null });
  box.addEventListener('toggle', () => { ALL.open = box.open; });
  const body = h('div', { class: 'sty-all-b' }); box.append(h('summary', { text: 'Use one style on all pages' }), body);
  const draw = () => {
    body.textContent = '';
    body.append(h('p', { class: 'sty-l', text: '1. The style' }), h('div', { class: 'chips', role: 'group', 'aria-label': 'Style' }, STYLES.map((st) => h('button', { type: 'button', class: 'btn sm' + (ALL.id === st.id ? ' primary' : ''), 'aria-pressed': String(ALL.id === st.id), text: st.label, onclick: () => { ALL.id = st.id; draw(); } }))));
    const back = (D.pages || []).filter((p) => canGoBack(p));
    if (ALL.id) {
      const st = styleOf(ALL.id), plan = planPages(D, ALL.id), free = plan.filter((p) => !p.has), on = free.filter((p) => !ALL.off.has(p.id));
      body.append(h('p', { class: 'sty-l', text: '2. Standard parts that become ' + st.label + ' parts' }),
        ...PARTS.map(([k, l, say]) => { const b = h('input', { type: 'checkbox', checked: ALL.parts.has(k) || null }); b.addEventListener('change', () => { if (b.checked) ALL.parts.add(k); else ALL.parts.delete(k); draw(); }); return h('label', { class: 'pb-row' }, b, h('span', { class: 'grow' }, h('b', { text: l }), h('small', { text: say }))); }),
        h('p', { class: 'hint', style: 'margin:0', text: 'Every other section keeps its layout and takes the style\'s colours and titles.' }),
        h('div', { class: 'sty-row' }, h('p', { class: 'sty-l', text: '3. The pages' }), h('button', { type: 'button', class: 'btn sm', disabled: !free.length || null, text: on.length === free.length ? 'Untick all' : 'Tick all', onclick: () => { if (on.length === free.length) free.forEach((p) => ALL.off.add(p.id)); else ALL.off.clear(); draw(); } })),
        h('div', { class: 'pb-list', role: 'group', 'aria-label': 'Pages' }, plan.map((p) => {
          const names = PARTS.filter(([k]) => p.parts.includes(k) && ALL.parts.has(k)).map(([, l]) => l.toLowerCase()), b = h('input', { type: 'checkbox', checked: (p.has || !ALL.off.has(p.id)) || null, disabled: p.has || null });
          b.addEventListener('change', () => { if (b.checked) ALL.off.delete(p.id); else ALL.off.add(p.id); draw(); });
          return h('label', { class: 'pb-row' }, b, h('span', { class: 'grow' }, h('b', { dir: 'auto', text: plain(p.title) || p.id }), h('small', { text: (p.home ? 'Home · ' : '') + (p.has ? 'Has it already' : p.now ? 'Moves from ' + styleOf(p.now).label : names.length ? 'Look, ' + names.join(', ') : 'Look only') })));
        })),
        h('button', { type: 'button', class: 'btn primary sty-go', disabled: !on.length || null, text: on.length ? 'Use ' + st.label + ' on ' + count(on.length, 'page', 'pages') : free.length ? 'Tick a page first' : 'Every page has ' + st.label + ' already', onclick: () => {
          before(); const r = styleMany(D, on.map((p) => p.id), st.id, { ...HOW, parts: [...ALL.parts] }); touch({ theme: true }); redraw();
          undoToast(count(r.pages, 'page is', 'pages are') + ' now ' + st.label + ', ' + count(r.parts, 'part', 'parts') + ' changed. Visitors see it after Publish.');
        } }));
    }
    if (back.length) body.append(h('p', { class: 'hint', style: 'margin:0', text: count(back.length, 'page has', 'pages have') + ' a standard look to go back to. The old parts come back with the words you have now.' }),
      h('button', { type: 'button', class: 'btn', text: 'Back to the standard look on ' + count(back.length, 'page', 'pages'), onclick: () => { before(); back.forEach((p) => backToStandard(p)); touch({ theme: true }); redraw(); undoToast(count(back.length, 'page has its', 'pages have their') + ' standard look again.'); } }));
  };
  draw(); return box;
}
/** Design → Whole look → Site styles. */
export function siteStylesCard() {
  const wrap = h('div', { class: 'sty' });
  const draw = () => {
    const pages = (Store.draft.pages || []).filter((p) => !isSpot(p)); wrap.textContent = '';
    wrap.append(h('p', { class: 'adm-intro', style: 'margin:0', text: 'Seven whole looks, each with its own opening, services, cards, carousel, pictures, contact and pop-ups. Make a new page in one, or move a page you have: its words, pictures and buttons go with it. Pages can use different styles.' }), allPages(draw));
    wrap.append(oneRow(h('div', { class: 'sty-grid' }, STYLES.map((st) => {
      const used = pages.filter((p) => pageStyle(p) === st.id), sel = h('select', { 'aria-label': 'Page to move to ' + st.label }, h('option', { value: '', text: 'Use it on a page…' }), ...pages.map((p) => h('option', { value: p.id, disabled: pageStyle(p) === st.id || null, text: (plain(p.title) || p.id) + (pageStyle(p) === st.id ? ' (has it)' : '') })));
      sel.addEventListener('change', () => { const p = pages.find((x) => x.id === sel.value); if (p) useStyle(p, st.id, draw); });
      return h('div', { class: 'sty-t' }, ...face(st, false), h('small', { class: 'sty-used', text: used.length ? 'On: ' + used.map((p) => plain(p.title) || p.id).join(', ') : 'Not on any page yet' }),
        h('p', { class: 'sty-l', text: 'New page' }), h('div', { class: 'sty-b' }, st.pages.map(([k, l]) => h('button', { type: 'button', class: 'btn sm', text: l, onclick: () => makeStylePage(k) }))), sel,
        h('details', { class: 'sty-own' }, h('summary', { text: 'Its colours and titles' }), styleFields(st.id)));
    })), 'site-styles'));
  };
  draw(); return card('Site styles', wrap);
}
