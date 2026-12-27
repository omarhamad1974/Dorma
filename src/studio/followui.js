/* Choosing a service in the studio (rules: followservice.js). serviceBox = "Which service or folder? How deep?" for a
   section, with what it could not fill; pickedCategory runs after any Category box changes (admin.js F), so a card, a
   section, a flow, a page and a pop-up all fill at once; watchServices keeps the parts that follow a service up to date. */
import { h, plain, categoryLabel } from './core';
import { Store, scheduleSave } from './store';
import { Admin, categorySelect, openPanel, toast, touch } from './admin';
import { undoToast } from './sitestylepanel';
import { SECTION_TYPES } from './data';
import { findSection, ownerCategory } from './smartfill';
import { depthChoices, depthOr, isFolder } from './servicesource';
import { takesService, cardsTakeService, fillsItself, followOne, followPage, fillFlow, syncServices, toFill } from './followservice';
import { revealBox } from './reveal';
import './servicepick.css';

/* every card of a list that can follow services gets its own Service box, first */
const CARD_FIELD = ['category', 'category', 'Its own service', { emptyLabel: 'Follows the section', hint: 'Brings the name, short text, picture and page of that service. What you wrote or picked yourself stays.' }];
Object.entries(SECTION_TYPES).forEach(([t, T]) => { if (!cardsTakeService(t)) return; const f = T.fields.find((x) => x[1] === 'list'), inner = f && f[3] && f[3].fields; if (inner && !inner.some((x) => x[0] === 'category')) inner.unshift(CARD_FIELD); });

const name = (id) => plain(categoryLabel(Store.draft, id)) || id;
const step = () => { if (Admin.hist) Admin.hist.commit(); };
/** Draws the open tab again, with the section open and the page where it was. */
export function redrawKeep(sec) {
  const body = document.getElementById('admBody'), y = body ? body.scrollTop : 0, wy = window.scrollY; if (sec && sec.id) Admin.openSec = sec.id;
  openPanel(Admin.panel); requestAnimationFrame(() => { const b = document.getElementById('admBody'); if (b) b.scrollTop = y; window.scrollTo(0, wy); });
}
const holds = (list, x) => Array.isArray(list) && list.includes(x);
/** The section a card belongs to, or null. */
function sectionOf(D, item) {
  const own = (s) => s && cardsTakeService(s.type) && Object.values(s).some((v) => holds(v, item));
  for (const x of [...(D.pages || []), ...(D.modals || [])]) { const s = ((x && x.sections) || []).find(own); if (s) return s; }
  const b = (D.blocks || []).find((x) => x && own(x.section)); return b ? b.section : null;
}
const filled = (id, n, sec) => { const L = sec ? toFill(sec) : [], from = id ? 'Filled from ' + name(id) : 'It follows its page again'; return (n ? from + '. What you changed yourself stayed.' : 'Nothing to change: the words and pictures here are your own.') + (L.length ? ' Still empty: ' + L.join(', ') + '.' : ''); };

/** The box for the top of a section's settings, or null when the section can't come from a service (or this role changes words only). */
export const serviceTop = (sec) => (takesService(sec.type) && !Admin.wordsOnly ? h('div', { class: 'svc-top' }, serviceBox(sec)) : null);

/** After a Category box changed (the value is already on obj). Returns true when something was filled and the tab is drawn again. */
export function pickedCategory(obj) {
  const D = Store.draft; let n = 0, say = '', sec = null, item = null;
  if (holds(D.pages, obj) || holds(D.modals, obj)) { n = followPage(D, obj, holds(D.pages, obj) ? ownerCategory(D, { kind: 'page', owner: obj }) : obj.category || ''); if (!n) return false; say = n + (n === 1 ? ' section follows ' : ' sections follow ') + (obj.category ? name(obj.category) : 'it') + ' now. Sections with their own service, and your own words and pictures, stayed.'; }
  else if (holds(D.flows, obj)) { if (!obj.category) return false; n = fillFlow(D, obj, obj.category); if (n < 0) { toast('Its steps are your own, so they stayed. Use Build it to replace them.'); return false; } if (!n) return false; say = 'The steps come from ' + name(obj.category) + ' now.'; }
  else if (SECTION_TYPES[obj.type] && takesService(obj.type)) { sec = obj; n = followOne(D, obj); say = filled(obj.category, n, obj); }
  else { sec = sectionOf(D, obj); if (!sec) return false; item = obj; n = followOne(D, sec); say = obj.category ? filled(obj.category, n, null) : 'This card follows its section again.'; }
  touch(); step();
  if (n) undoToast(say); else toast(say);
  redrawKeep(sec); if (item) revealBox({ obj: item, key: 'category', owners: [item] }, { focus: false });
  return true;
}

/**
 * The service of one section: which, how deep, and what is still empty.
 * @param {any} sec @param {{ onDone?: (() => void) | null }} o onDone: draw again yourself (Edit on page); else the tab is drawn again
 */
export function serviceBox(sec, { onDone = null } = {}) {
  const D = Store.draft, w = findSection(D, sec.id), page = ownerCategory(D, w), cat = sec.category || page, box = h('div', { class: 'src-pick' });
  const go = (change) => { step(); change(); const n = followOne(D, sec); touch(); step(); const say = sec.category || page ? filled(sec.category, n, sec) : 'No service now. Everything stays as it is.'; if (n) undoToast(say); else toast(say); if (onDone) onDone(); else redrawKeep(sec); };
  const sel = categorySelect(sec.category || '', (v) => go(() => { if (v) sec.category = v; else delete sec.category; delete sec.fillDepth; }), { allLabel: page ? 'Follow the ' + (w && w.kind === 'modal' ? 'pop-up' : 'page') + ' (' + name(page) + ')' : 'No service' });
  sel.setAttribute('aria-label', 'Service or folder'); box.append(h('b', { text: 'Which service or folder?' }), sel);
  const many = (cardsTakeService(sec.type) && !fillsItself(sec)) || (sec.type === 'heroCarousel' && sec.source !== 'tree'), list = many && cat && !isFolder(D, cat) ? depthChoices(D, cat) : [];
  if (list.length > 1) { const now = depthOr(D, cat, sec.fillDepth || '');
    box.append(h('b', { text: 'How deep?' }), h('div', { class: 'chips', role: 'group', 'aria-label': 'How deep' }, ...list.map((x) => h('button', { type: 'button', class: 'chip' + (x.key === now ? ' on' : ''), 'aria-pressed': String(x.key === now), text: x.label + (x.key === 'self' ? '' : ' (' + x.n + ')'), onclick: () => go(() => { sec.fillDepth = x.key; }) })))); }
  const L = toFill(sec); if (L.length) box.append(h('p', { class: 'svc-tofill' }, h('b', { text: 'To fill: ' }), L.join(', ') + '. ' + (cat ? name(cat) + ' has none yet. Add it to the service, or fill it here.' : 'Fill it here.') + ' Visitors don\'t see this note.'));
  box.append(h('span', { class: 'hint', text: 'Its name, text, picture' + (many ? ', cards' : '') + ' and 3D model come in at once. What you wrote or picked yourself stays.' }));
  return box;
}

/* ---------- parts that follow a service change with it ---------- */
let sig = '', seen = null, timer = 0;
/** Called on every change in the studio: when a service itself changed, the parts that follow it are brought up to date. */
export function watchServices() {
  clearTimeout(timer); const D = Store.draft; if (!D) return; if (seen !== D) { seen = D; sig = JSON.stringify(D.categories || []); return; }
  timer = setTimeout(() => { if (Store.draft !== D || Admin.readOnly) return; const now = JSON.stringify(D.categories || []); if (now === sig) return; sig = now;
    if (syncServices(D)) { scheduleSave(); if (Admin.refresh) Admin.refresh(); if (Admin.hist) Admin.hist.commit(); } }, 900);
}
