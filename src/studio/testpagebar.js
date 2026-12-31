/* ================= STUDIO › THE TEST PAGE =================
   tryIt(section) puts something new on the Test page (testpage.js) and opens it full screen, on the phone too. The bar at the
   bottom of that page is about the section on screen: Edit, Put it on a page, Save for later, Throw it away.
   site.js calls Site.testBar while the full page preview shows the Test page; visitors never get here. */
import { h, plain } from './core';
import { Store, route } from './store';
import { Admin, openPanel, secTitle, toast, touch } from './admin';
import { askConfirm } from './confirmdlg';
import { askName } from './askname';
import { goodName } from './names';
import { addBlock, blockById, placement } from './blocks';
import { canBeBlock } from './blockpanel';
import { addCarousel } from './adcarousels';
import { isTest, placesOn, putOnPage, testPage, throwAway, tryOn } from './testpage';
import './askname.css';

const nameOf = (s) => (s && s.type === 'block' ? plain((blockById(Store.draft, s.blockId) || {}).name) || 'Saved section' : plain(secTitle(s)) || 'Section');
/** Opens the Test page full screen, at a section of it. */
export function openTest(sec = '') {
  const had = Store.draft.pages.some(isTest), p = testPage(Store.draft); if (!had) touch();
  if (Admin.preview) Admin.preview({ page: p.id, sec });
}
/** Puts a new section (or several) on the Test page and shows it. */
export function tryIt(what, name = '') {
  const r = tryOn(Store.draft, what); if (name && r.section.type !== 'block') r.section.name = name;
  touch(); openTest(r.section.id);
}
/** Opens the Test page in the studio, at one of its sections. */
function editIt(id) { const p = testPage(Store.draft); Admin.sel.pages = p.id; Admin.openSec = id; Admin.backAt = null; toStudio('pages'); }
/** Back to the studio, on a tab. */
function toStudio(tab) { if (document.querySelector('.adm')) { openPanel(tab); return; } Admin.panel = tab; location.hash = 'admin'; }
const again = () => route();

function putIt(sec) {
  const D = Store.draft, pages = D.pages.filter((p) => p && !isTest(p) && !p.spot);
  const where = h('select', { 'aria-label': 'Page' }, ...pages.map((p) => h('option', { value: p.id, text: plain(p.title) || p.id }))), spot = h('select', { 'aria-label': 'Place on the page' });
  if (D.site.homePage) where.value = D.site.homePage;
  const spots = () => spot.replaceChildren(...placesOn(pages.find((p) => p.id === where.value), nameOf).map(([v, l]) => h('option', { value: v, text: l }))); where.addEventListener('change', spots); spots();
  askConfirm({ title: 'Put it on a page', titleAr: 'ضعه في صفحة', msg: '“' + nameOf(sec) + '” moves from the Test page to the page you choose. Visitors see it after Publish.', yesLabel: 'Put it there', noLabel: 'Not now',
    extra: h('div', { class: 'tp-pick' }, h('label', {}, 'Page', where), h('label', {}, 'Where', spot)),
    yes: () => { const id = where.value, p = pages.find((x) => x.id === id);
      const go = () => { if (!putOnPage(D, sec.id, id, spot.value)) { toast('That didn’t work: the page may have changed.'); return; } touch(); toast('Now on “' + (plain(p.title) || id) + '”. Publish when you are ready.'); if (Admin.preview) Admin.preview({ page: id, sec: sec.id }); };
      setTimeout(() => named(sec, 'section', go), 0); } });
}
/** Runs next() once the section has a real name; asks when it has none. */
function named(sec, what, next) {
  if (sec.type === 'block' || goodName(secTitle(sec)) && (plain(sec.name) || plain(sec.title))) { next(plain(sec.name) || plain(secTitle(sec))); return; }
  askName({ what, suggest: plain(secTitle(sec)), yesLabel: 'Use this name', yes: (n) => { sec.name = n; next(n); } });
}
function saveIt(sec) {
  const D = Store.draft, car = sec.type === 'heroCarousel';
  askName({ what: car ? 'carousel' : 'saved section', suggest: plain(sec.name) || plain(secTitle(sec)), taken: (car ? D.adCarousels || [] : D.blocks || []).map((x) => x && x.name), yesLabel: 'Save it',
    note: car ? 'It goes to My carousels, to use on any page later.' : 'It goes to Saved sections, to use on any page later.',
    yes: (name) => { const c = JSON.parse(JSON.stringify(sec)); if (car) addCarousel(D, c, { name }); else if (!addBlock(D, { section: c, name })) { toast('This kind of section can’t be saved. Put it on a page instead.'); return; }
      throwAway(D, sec.id); touch(); toast('Saved as “' + name + '” in ' + (car ? 'My carousels.' : 'Saved sections.')); again(); } });
}
function dropIt(sec) {
  askConfirm({ msg: 'Throw “' + nameOf(sec) + '” away?' + (sec.type === 'block' ? '\nThe saved one stays; only this trial goes.' : ''), yesLabel: 'Remove', yes: () => { throwAway(Store.draft, sec.id); touch(); toast('Thrown away. Undo in the studio brings it back.'); again(); } });
}

/** The bar over the Test page. app = the page as drawn. Returns what takes it away. */
export function testBar(app) {
  const p = Store.draft && Store.draft.pages.find(isTest); if (!p) return () => {};
  document.documentElement.classList.add('on-test');
  const list = p.sections.filter((s) => s && !s.hidden && document.getElementById('sec-' + s.id)); let at = null;
  const name = h('span', { class: 'tp-name' }), acts = h('div', { class: 'tp-acts' }), btn = (text, fn, cls = '') => h('button', { type: 'button', class: cls, text, onclick: fn });
  const fold = h('button', { type: 'button', class: 'tp-fold', 'aria-label': 'Fold the bar', text: '▾', onclick: () => { const s = bar.classList.toggle('small'); fold.textContent = s ? '▴' : '▾'; fold.setAttribute('aria-label', s ? 'Open the bar' : 'Fold the bar'); } });
  const bar = h('div', { class: 'tp-bar', role: 'region', 'aria-label': 'Test page', dir: 'ltr', lang: 'en' }, h('div', { class: 'tp-top' }, name, btn('Studio', () => { location.hash = 'admin'; }), fold), acts);
  const show = (s) => { if (at === s && acts.childElementCount) return; at = s;
    name.replaceChildren(h('small', { text: 'Test page · only you see it' }), s ? nameOf(s) : 'Nothing here yet');
    acts.replaceChildren(...(s ? [btn('Put it on a page…', () => putIt(s), 'main'), btn('Edit', () => (s.type === 'block' ? editSaved(s) : editIt(s.id))), s.type !== 'block' && (s.type === 'heroCarousel' || canBeBlock(s)) ? btn('Save for later…', () => saveIt(s)) : null, btn('Throw it away', () => dropIt(s))]
      : [btn('Pick something to try…', () => { location.hash = 'admin'; setTimeout(() => Admin.tryNew && Admin.tryNew(), 350); }, 'main')]).filter(Boolean)); };
  const look = () => { const mid = innerHeight * 0.4; show(list.find((s) => { const r = document.getElementById('sec-' + s.id).getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) || at || list[0] || null); };
  if (!list.length) app.querySelector('#main')?.append(h('div', { class: 'tp-empty', dir: 'ltr' }, h('h2', { text: 'Your Test page is empty' }), h('p', { text: 'Pick a new section or carousel and see it here full screen before it goes on a real page.' })));
  app.append(bar); show(list[0] || null); addEventListener('scroll', look, { passive: true });
  return () => { removeEventListener('scroll', look); document.documentElement.classList.remove('on-test'); };
}
function editSaved(s) { const b = blockById(Store.draft, s.blockId); if (!b) return; const k = b.carousel ? 'carouselLib' : 'blockLib'; Admin.sel[k] = b.id; toStudio(k); }
/** Shows a saved section, or one of My carousels, on the Test page, linked: changes made to it show there. */
export function trySaved(id) {
  const there = testPage(Store.draft).sections.find((s) => s && s.type === 'block' && s.blockId === id);
  if (there) openTest(there.id); else if (blockById(Store.draft, id)) tryIt(placement(id));
}
