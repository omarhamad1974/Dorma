/* ================= STUDIO › PAGES › SELECT SEVERAL =================
   A list of every page with a tick box, and a bar to delete, duplicate, or put the ticked pages
   in or out of the menu together. Rules are pure in pagebulk.js. The studio's Undo brings deleted pages back. */
import { h, plain, uid } from './core';
import { Store } from './store';
import { IC, Admin, toast, touch } from './admin';
import { askConfirm } from './confirmdlg';
import { deleteImpact, deletePages, duplicatePages, setPagesInMenu } from './pagebulk';

const ST = { on: false, sel: new Set() };
const name = (p) => plain(p.title) || p.id;
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

/** The "Select several pages" switch, for the top of the Pages tab. */
export function pagesBulkButton(redraw) {
  const D = Store.draft;
  if ((D.pages || []).length < 2) return null;
  return h('button', { class: 'btn sm' + (ST.on ? ' primary' : ''), type: 'button', html: IC.check + (ST.on ? 'Selecting pages…' : 'Select several pages'), 'aria-pressed': String(ST.on),
    title: 'Tick several pages to delete, duplicate, or put in or out of the menu together',
    onclick: () => { ST.on = !ST.on; ST.sel.clear(); redraw(); } });
}

/** The list with tick boxes and the bar under it. Empty while "Select several pages" is off. */
export function pagesBulkCard(redraw) {
  if (!ST.on) return null;
  const D = Store.draft, pages = D.pages || [], home = D.site.homePage;
  [...ST.sel].forEach((id) => { if (!pages.some((p) => p.id === id)) ST.sel.delete(id); });
  const n = ST.sel.size;
  const rows = h('div', { class: 'pb-list', role: 'group', 'aria-label': 'Pages' }, ...pages.map((p) => {
    const box = h('input', { type: 'checkbox', checked: ST.sel.has(p.id) || null, 'aria-label': 'Tick ' + name(p) });
    box.addEventListener('change', () => { if (box.checked) ST.sel.add(p.id); else ST.sel.delete(p.id); redraw(); });
    const tags = [p.id === home ? 'Home' : '', p.nav ? 'In the menu' : '', (p.sections || []).length ? plural(p.sections.length, 'section', 'sections') : 'Empty'].filter(Boolean).join(' · ');
    return h('label', { class: 'pb-row' + (ST.sel.has(p.id) ? ' on' : '') }, box,
      h('span', { class: 'grow' }, h('b', { dir: 'auto', text: name(p) }), h('small', { text: '#' + p.id + ' · ' + tags })));
  }));
  const go = (fn, msg) => { const r = fn(); touch(); redraw(); toast(msg(r)); };
  const btn = (label, fn, o = {}) => h('button', { type: 'button', class: 'btn sm' + (o.danger ? ' danger' : ''), disabled: !n || null, title: o.title || null, html: (o.icon || '') + label, onclick: fn });
  const bar = h('div', { class: 'qa-bulk', role: 'toolbar', 'aria-label': 'Picked pages' },
    h('b', { text: n ? n + ' picked' : 'Tick pages' }),
    h('button', { type: 'button', class: 'btn sm', text: n === pages.length ? 'None' : 'All', onclick: () => { if (n === pages.length) ST.sel.clear(); else pages.forEach((p) => ST.sel.add(p.id)); redraw(); } }),
    btn('Duplicate', () => go(() => duplicatePages(D, ST.sel, () => uid('s')), (c) => plural(c.length, 'page', 'pages') + ' copied, each right after its original and out of the menu.'), { icon: IC.copy }),
    btn('Put in the menu', () => go(() => setPagesInMenu(D, ST.sel, true), (k) => k ? plural(k, 'page', 'pages') + ' added to the menu.' : 'They are in the menu already.'), { icon: IC.eye }),
    btn('Take off the menu', () => go(() => setPagesInMenu(D, ST.sel, false), (k) => k ? plural(k, 'page', 'pages') + ' taken off the menu. They still open from buttons.' : 'None of them was in the menu.'), { icon: IC.eyeOff }),
    btn('Delete', () => askDelete(redraw), { danger: true, title: 'Delete the ticked pages. Undo brings them back.' }),
    h('button', { type: 'button', class: 'btn sm primary', text: 'Done', onclick: () => { ST.on = false; ST.sel.clear(); redraw(); } }));
  return h('section', { class: 'card-a pb-card' },
    h('h2', {}, 'Select several pages'),
    h('p', { class: 'hint', style: 'margin:0', text: 'Tick the pages, then use the bar. The home page can’t be deleted. Undo (top of the studio) brings deleted pages back.' }),
    rows, bar);
}

function askDelete(redraw) {
  const D = Store.draft, im = deleteImpact(D, ST.sel);
  if (!im.pages.length) { toast('The home page can’t be deleted. Pick another home page under Brand and languages first.'); return; }
  const lines = ['Delete ' + plural(im.pages.length, 'page', 'pages') + '?', im.pages.slice(0, 8).map(name).join(', ') + (im.pages.length > 8 ? ' and ' + (im.pages.length - 8) + ' more' : '') + '.'];
  if (im.home) lines.push('The home page (' + name(im.home) + ') stays: it can’t be deleted.');
  if (im.menu) lines.push(plural(im.menu, 'of them is', 'of them are') + ' in the menu and will leave it.');
  if (im.children.length) lines.push(plural(im.children.length, 'other page uses', 'other pages use') + ' one of them as the parent in its breadcrumbs; that parent is cleared.');
  let pick = null;
  if (im.links.length) {
    const where = [...new Set(im.links.map((l) => l.where))];
    lines.push(plural(im.links.length, 'button or link elsewhere opens', 'buttons or links elsewhere open') + ' these pages: ' + where.slice(0, 5).join('; ') + (where.length > 5 ? ' and ' + (where.length - 5) + ' more places' : '') + '.');
    pick = h('select', { 'aria-label': 'What happens to those buttons and links' },
      h('option', { value: 'home', text: 'Send them to the home page' }),
      h('option', { value: 'clear', text: 'Clear them (they do nothing until you choose again)' }),
      h('option', { value: 'keep', text: 'Leave them (Health check will list them as broken)' }));
  }
  lines.push('Undo brings everything back.');
  askConfirm({ msg: lines.join('\n'), yesLabel: 'Delete ' + plural(im.pages.length, 'page', 'pages'), extra: pick ? [h('label', { class: 'hint', text: 'Those buttons and links:' }), pick] : null, yes: () => {
    const r = deletePages(D, ST.sel, { links: pick ? pick.value : 'keep' });
    r.removed.forEach((id) => ST.sel.delete(id));
    if (r.removed.includes(Admin.sel.pages)) Admin.sel.pages = D.site.homePage;
    touch(); redraw();
    toast(plural(r.removed.length, 'page', 'pages') + ' deleted' + (r.relinked ? ', ' + plural(r.relinked, 'link', 'links') + (pick && pick.value === 'home' ? ' sent to the home page' : ' cleared') : '') + '. Undo brings them back.');
  } });
}
