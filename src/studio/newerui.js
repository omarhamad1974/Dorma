/* ================= STUDIO › NEWER DESIGNS =================
   The "Newer design" mark on a section, the window that compares the look it has with the newer ones (its own words and
   pictures, designpicker.js), and "Update several" for a whole page. Rules: newerdesign.js. Every change is one Undo step. */
import { h, plain } from './core';
import { Store } from './store';
import { Admin, card, openPanel, secTitle, toast, touch } from './admin';
import { SECTION_TYPES } from './data';
import { blockById } from './blocks';
import { askConfirm } from './confirmdlg';
import { openDesignPicker } from './designpicker';
import { SCENE_PAGE } from './designscene';
import { bestFor, designName, keepOld, newerFor, newerOn, waiting, wear } from './newerdesign';
import './newerui.css';

const clone = (o) => JSON.parse(JSON.stringify(o));
const nameOf = (x) => (x.saved ? plain((blockById(Store.draft, x.saved) || {}).name) : '') || plain(secTitle(x.sec)) || (SECTION_TYPES[x.sec.type] || {}).label || 'Section';
const step = () => { if (Admin.hist) Admin.hist.commit(); };

/** A copy of the draft with one page that shows only these sections, in the look of the page they are on. */
function scene(page, secs) {
  const cfg = clone(Store.draft), p = { ...(page ? clone(page) : {}), id: SCENE_PAGE, title: page ? page.title : 'Preview', nav: false, hideCrumbs: true, spot: undefined, tryout: undefined, sections: clone(secs) };
  p.sections.forEach((s) => { s.hidden = false; delete s.previewOnly; });
  cfg.pages = [...cfg.pages.filter((x) => x.id !== SCENE_PAGE), p]; return { cfg, page: SCENE_PAGE, modal: '' };
}

/** Compares the look a section has with its newer designs. x = { sec, saved }; done() after a choice. */
export function compareNewer(x, page, done) {
  const { sec } = x, first = bestFor(sec), list = [...newerFor(sec)].sort((a, b) => (b[0] === first ? 1 : 0) - (a[0] === first ? 1 : 0)).slice(0, 5);
  openDesignPicker({ head: 'Newer design', title: nameOf(x), note: x.saved ? 'A saved section: the design you pick shows everywhere it is used.' : 'Your words, pictures and buttons stay as they are.',
    list: list.map(([, l]) => ({ label: l, sub: '' })), scene: (i) => scene(page, [i < 0 ? sec : { ...sec, fresh: list[i][0] }]),
    onKeep: () => { step(); keepOld(sec); touch(); toast('Kept as it is. The mark comes back when there is a newer one.'); done(); },
    onUse: (i) => { step(); wear(sec, list[i][0]); touch(); toast('Now in “' + list[i][1] + '”. Undo takes it back.'); done(); } });
}

/** The mark on a section's bar, or null. */
export function newerMark(x, page, done) {
  const n = newerFor(x.sec).length; if (!n) return null;
  return h('button', { type: 'button', class: 'nw-mark', text: 'Newer design', 'aria-label': 'Newer design: compare', title: 'See this section in ' + (n === 1 ? 'a newer design' : n + ' newer designs') + ' next to how it looks now', onclick: (e) => { e.stopPropagation(); compareNewer(x, page, done); } });
}

/** Tick the sections of a page, see the whole page before and after, then update them together. */
export function updateSeveral(page, rows, done) {
  const pick = rows.map((x) => ({ x, on: true, design: bestFor(x.sec) }));
  const count = h('p', { class: 'hint', style: 'margin:0', role: 'status' }), say = () => { const n = pick.filter((r) => r.on).length; count.textContent = n + ' of ' + pick.length + ' ticked'; };
  const list = h('div', { class: 'nw-list' }, ...pick.map((r) => { const cb = h('input', { type: 'checkbox', 'aria-label': 'Update ' + nameOf(r.x) }); cb.checked = true; cb.addEventListener('change', () => { r.on = cb.checked; say(); });
    const sel = h('select', { 'aria-label': 'Design for ' + nameOf(r.x) }, ...newerFor(r.x.sec).map(([k, l]) => h('option', { value: k, text: l }))); sel.value = r.design; sel.addEventListener('change', () => { r.design = sel.value; });
    return h('div', { class: 'nw-row' }, h('label', {}, cb, h('span', {}, h('b', { text: nameOf(r.x) }), h('small', { text: (SECTION_TYPES[r.x.sec.type] || {}).label + (r.x.saved && page ? ' · saved section, changes everywhere' : '') + (r.x.sec.hidden ? ' · hidden' : '') }))), sel); })); say();
  const before = () => (page ? page.sections.map((s) => s) : rows.map((r) => r.sec));
  const look = () => {
    const on = pick.filter((r) => r.on); if (!on.length) { toast('Tick at least one section.'); return; }
    const after = (s) => { const r = on.find((q) => q.x.at === s.id || q.x.sec === s); return r ? { ...r.x.sec, id: s.id, fresh: r.design } : s; };
    openDesignPicker({ head: 'Newer designs', title: page ? plain(page.title) || page.id : 'Saved sections and carousels', note: 'Scroll each picture to see all of it. Your words and pictures stay.', tall: true,
      list: [{ label: on.length + (on.length === 1 ? ' section' : ' sections') + ' updated', sub: [...new Set(on.map((r) => designName(r.x.sec.type, r.design)))].slice(0, 4).join(' · ') }], useLabel: on.length === 1 ? 'Update it' : 'Update these ' + on.length,
      scene: (i) => scene(page, (page ? before().filter((s) => !s.hidden || on.some((r) => r.x.at === s.id)) : on.map((r) => r.x.sec)).map((s) => (i < 0 ? s : after(s)))),
      onUse: () => { step(); on.forEach((r) => wear(r.x.sec, r.design)); touch(); toast(on.length + (on.length === 1 ? ' section' : ' sections') + ' updated. Undo takes it back.'); done(); } });
  };
  askConfirm({ title: 'Update to newer designs', titleAr: 'تحديث التصاميم', msg: 'Tick what to update and pick a design for each. You see the page before and after, then decide.', yesLabel: 'Show me', noLabel: 'Cancel', extra: h('div', { class: 'nw-box' }, count, list), yes: () => { setTimeout(look, 0); } });
}

/** The line over a page's sections, or null. */
export function newerLine(page, done) {
  const rows = newerOn(Store.draft, page); if (!rows.length) return null;
  return h('div', { class: 'nw-line', role: 'status' }, h('span', {}, h('b', { text: String(rows.length) }), rows.length === 1 ? ' section here has a newer design' : ' sections here have a newer design'), h('button', { type: 'button', class: 'btn sm', text: rows.length === 1 ? 'See it' : 'Update several…', onclick: () => (rows.length === 1 ? compareNewer(rows[0], page, done) : updateSeveral(page, rows, done)) }));
}

/** Site check: the whole site, page by page, or null. */
export function newerCard(redraw) {
  const groups = waiting(Store.draft); if (!groups.length) return null;
  const n = groups.reduce((a, g) => a + g.list.length, 0);
  return card(h('span', { class: 'grow' }, 'Newer designs · ' + n), h('p', { class: 'adm-intro', style: 'margin:0', text: 'These still wear an older look, and the studio has a newer design for them. Compare first; words and pictures stay as they are.' }),
    h('div', { class: 'nw-list' }, ...groups.map((g) => h('div', { class: 'nw-row' }, h('span', { class: 'nw-t' }, h('b', { text: g.title }), h('small', { text: g.list.length + (g.list.length === 1 ? ' section' : ' sections') })),
      h('span', { class: 'nw-acts' }, h('button', { type: 'button', class: 'btn sm primary', text: 'See and update…', onclick: () => updateSeveral(g.page, g.list, redraw) }), g.page ? h('button', { type: 'button', class: 'btn sm', text: 'Open', onclick: () => { Admin.sel.pages = g.id; openPanel('pages'); } }) : null)))));
}
