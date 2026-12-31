/* The two questions of "make it from a service": which one, and how deep. A Library folder can be picked too: then it
   asks how many pictures, and for a few words (a folder can have its own texts and voice too). Rules: servicesource.js. */
import { h, plain } from './core';
import { Store } from './store';
import { categorySelect, openLibraryFolders, Admin } from './admin';
import { PER_SERVICE } from './carouselsets';
import { depthChoices, depthOr, servicesAt, DEPTHS, isFolder, folderChoices, folderCounts, folderCount, folderFiles } from './servicesource';

/**
 * @param {{ id: string, depth: string, n?: number, lines?: string, per?: number }} S the choice, changed in place (depth '' = the one that fits: fallback())
 * @param {{ onChange: () => void, fallback?: () => string, perOn?: () => boolean, words?: boolean }} o words: false = no box for a folder's words; perOn: ask for the pictures per service too
 */
export function servicePick(S, { onChange, fallback = () => '1', perOn = () => false, words: ask = true }) {
  const D = Store.draft, box = h('div', { class: 'src-pick' }), deep = h('div', { class: 'src-deep' });
  const chip = (on, text, pick) => h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text, onclick: () => { pick(); draw(); onChange(); } });
  const folder = () => { const L = folderCounts(D, S.id), now = folderCount(D, S.id, S.n), { models } = folderFiles(D, S.id), what = models ? '3D models' : 'pictures';
    const words = h('textarea', { rows: 3, dir: 'auto', 'aria-label': 'Words for the slides, one line per slide', placeholder: 'One line per slide, for example:\nWhere it starts: our design room\nWhere it is made: the print floor' }); words.value = S.lines || ''; words.addEventListener('input', () => { S.lines = words.value; onChange(); });
    deep.append(h('b', { text: 'How many ' + what + '?' }), h('div', { class: 'chips', role: 'group', 'aria-label': 'How many ' + what }, ...L.map((n, i) => chip(n === now, i === L.length - 1 ? (n < folderFiles(D, S.id).files.length ? 'The newest ' + n : 'All (' + n + ')') : String(n), () => { S.n = n; }))),
      ...(ask ? [h('b', { text: 'Words (optional)' }), words, h('span', { class: 'hint', text: 'A slide you give no line takes the folder’s own texts, or the title and caption of its ' + (models ? 'model' : 'picture') + '. With none of them it stays without words. “Title: short text” fills both.' })] : []),
      h('button', { type: 'button', class: 'btn sm', text: 'Its texts, reference and voice', title: 'Library → Edit Library folders, at this folder', onclick: () => { const id = S.id; openLibraryFolders(); setTimeout(() => { if (Admin.revealFolder) Admin.revealFolder(id); }, 200); } })); };
  const draw = () => { deep.textContent = ''; if (S.id && isFolder(D, S.id)) { folder(); return; } const list = S.id ? depthChoices(D, S.id) : []; if (list.length > 1) depth(list); if (S.id && perOn()) pictures(list.length < 2 || depthOr(D, S.id, S.depth || fallback()) === 'self'); };
  const pictures = (one) => deep.append(h('b', { text: one ? 'How many pictures?' : 'How many pictures for each service?' }), h('div', { class: 'chips', role: 'group', 'aria-label': 'How many pictures' }, ...PER_SERVICE.filter((n) => !one || n > 1).map((n) => chip(n === (S.per || (one ? 5 : 1)), String(n), () => { S.per = n; }))));
  const depth = (list) => {
    const now = depthOr(D, S.id, S.depth || fallback()), names = servicesAt(D, S.id, now).map((c) => plain(c.label) || c.id);
    const base = now.replace('+', ''), plus = now.endsWith('+');
    deep.append(h('b', { text: 'How deep?' }), h('div', { class: 'chips', role: 'group', 'aria-label': 'How deep' }, ...list.map((x) => chip(x.key === base, x.label + (x.key === DEPTHS[0][0] ? '' : ' (' + x.n + ')'), () => { S.depth = x.key === 'self' || !plus ? x.key : x.key + '+'; }))),
      ...(base === 'self' ? [] : [h('div', { class: 'chips', role: 'group', 'aria-label': 'Include the main service' }, chip(!plus, 'Sub-services only', () => { S.depth = base; }), chip(plus, 'Main service + sub-services', () => { S.depth = base + '+'; }))]),
      h('span', { class: 'hint', text: now === 'self' ? 'A slide for each of its pictures, everything under it included.' : names.join(' · ') })); };
  const sel = categorySelect(isFolder(D, S.id) ? '' : S.id, (v) => { S.id = v; S.depth = ''; S.n = 0; S.lines = ''; draw(); onChange(); }, { services: true, allLabel: 'Choose a service or a folder…' });
  const all = [...sel.options].slice(1), folders = folderChoices(D); // two lists in one: services first, then folders
  if (all.length) sel.append(h('optgroup', { label: 'Services' }, ...all));
  if (folders.length) sel.append(h('optgroup', { label: 'Library folders' }, ...folders.map((f) => h('option', { value: f.id, disabled: !f.n, selected: f.id === S.id || null, text: f.label + (f.n ? ' (' + f.n + ')' : ', ' + f.why) }))));
  sel.setAttribute('aria-label', 'Service or folder');
  box.append(h('b', { text: 'Which service or folder?' }), sel, deep);
  draw(); return box;
}
