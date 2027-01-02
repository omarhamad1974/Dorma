/* ================= STUDIO › SITE CARE › OTHER SITES › DORMA X =================
   The card above the list of sites: sets Dorma X up from Dorma (choose the Library folders, see what comes and what stays,
   then make it), opens its studio, and later brings in what is new. Rules in dormax.js; nothing on Dorma changes. */
import './dormax.css';
import { h, plain } from './core';
import { Store, SystemSite, createSite, updateSystem, readSystem, normalize } from './store';
import { SYSTEM_ID, SYSTEM_NAME, COMPANY, bringIn, contents, emptySystem, folderPlan, isSystem } from './dormax';
import { siteAddress } from './sitekits';
import { rootUrl } from '../config';
import { card, toast } from './admin';

const studio = () => siteAddress(rootUrl(), SYSTEM_ID) + '#admin';
/** Its own short address (made by scripts/sites.mjs on GitHub Pages). */
const address = () => rootUrl().replace(/\/?$/, '/') + SYSTEM_ID + '/';
const many = (n, one, more = one + 's') => n + ' ' + (n === 1 ? one : more);
const V = { open: false, sys: null, on: null, busy: false, error: '' };

const holds = (c) => [many(c.services, 'service'), many(c.sentences, 'short sentence'), many(c.files, 'file'), many(c.words, 'approved word')].join(', ');

/** Choosing what comes over. */
function chooser(redraw, first) {
  const D = Store.draft, plan = folderPlan(D).filter((f) => f.files || f.stay);
  if (!V.on) V.on = new Set(plan.filter((f) => f.on).map((f) => f.id));
  const sum = h('div', { class: 'dx-sum', role: 'status' });
  const work = () => bringIn(V.sys, D, { folders: [...V.on] });
  const say = () => {
    const r = work(), a = r.added, none = !a.services && !a.files && !a.words && !a.folders && !a.icons;
    go.disabled = V.busy || (none && !first);
    sum.replaceChildren(
      h('p', {}, h('b', { text: 'Comes in: ' }), none ? 'nothing new, Dorma X has all of it already.' : [many(a.services, 'service') + ' (' + many(a.sentences, 'short sentence') + ', facts for ' + a.facts + ')', many(a.files, 'file'), many(a.words, 'approved word'), many(a.icons, 'icon')].join(', ') + '.'),
      r.stayed.length ? h('p', {}, h('b', { text: 'Stays with Dorma only: ' }), r.stayed.map((s) => s.n + ' ' + s.why).join(', ') + ' (files). Also its pages, pop-ups, articles, saved sections, numbers, branches, clients and Social.') : null,
      r.named ? h('p', {}, h('b', { text: 'The name: ' }), many(r.named, 'text') + ' name Dorma. In Dorma X they say ' + COMPANY + ', and each site puts its own name there.') : null);
  };
  const go = h('button', { type: 'button', class: 'btn primary', text: V.busy ? 'Working…' : first ? 'Make Dorma X' : 'Bring them in', onclick: async () => {
    V.busy = true; V.error = ''; redraw(); const folders = [...V.on];
    const err = first ? await createSite(SYSTEM_ID, SYSTEM_NAME, 'system', '', normalize(bringIn(V.sys, D, { folders }).config)) : await updateSystem((d) => bringIn(d, D, { folders }).config);
    V.busy = false; V.error = err || ''; if (!err) { V.open = false; V.on = null; toast(first ? 'Dorma X is ready.' : 'Brought in.'); } redraw(true);
  } });
  say();
  return [h('p', { class: 'adm-intro', text: 'All services come with their texts, sentences and facts. Tick the Library folders that are useful to any company. Files are not copied, so they take no extra space.' }),
    h('ul', { class: 'dx-folders' }, ...plan.map((f) => { const i = h('input', { type: 'checkbox' }); i.checked = V.on.has(f.id); i.disabled = !f.files;
      i.addEventListener('change', () => { if (i.checked) V.on.add(f.id); else V.on.delete(f.id); say(); });
      return h('li', {}, h('label', {}, i, h('span', { dir: 'auto', text: plain(f.label) || f.id }), h('small', { text: [f.files ? many(f.files, 'file') : 'all of it stays', f.why].filter(Boolean).join(' · ') }))); })),
    sum, V.error ? h('p', { class: 'dx-err', role: 'alert', text: V.error }) : null,
    h('div', { class: 'row' }, go, h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: () => { V.open = false; V.on = null; V.error = ''; redraw(); } }))];
}

/** @param {(again?: boolean) => void} redraw  again = read the list of sites anew first */
export function dormaXCard(redraw) {
  const row = SystemSite.row, here = isSystem(Store.siteId), may = Store.isOwner || Store.mode === 'local';
  const start = async (e) => { e.currentTarget.disabled = true; V.sys = row ? await readSystem() : emptySystem(normalize(null)); if (!V.sys) { toast('Dorma X could not be read now.'); redraw(); return; } V.open = true; redraw(); };
  const body = V.open && !Store.siteId ? chooser(redraw, !row) : [
    h('p', { class: 'adm-intro', text: 'The shared system behind your sites: services with their texts, sentences and facts, a general Library, approved wording and icons. It is not a website and is never published. Dorma, The Wayout and every other site stay as they are.' }),
    here ? h('p', { class: 'hint', text: 'You are in Dorma X now. It holds ' + holds(contents(Store.draft)) + '.' }) : row ? h('p', { class: 'hint' }, 'Its address: ', h('a', { href: address(), text: address().replace(/^https?:\/\//, '') })) : null,
    h('div', { class: 'row' },
      row && !here ? h('a', { class: 'btn primary', href: studio(), text: 'Open Dorma X' }) : null,
      !Store.siteId && may ? h('button', { type: 'button', class: 'btn' + (row ? '' : ' primary'), text: row ? 'Bring in what is new from Dorma…' : 'Set up Dorma X…', onclick: start }) : null),
    !row && !here && !may ? h('p', { class: 'hint', text: 'Only the owner can set it up.' }) : null,
    !row && !here && may && Store.siteId ? h('p', { class: 'hint', text: 'Open the studio of Dorma to set it up.' }) : null];
  return card('Dorma X', ...body.filter(Boolean));
}
