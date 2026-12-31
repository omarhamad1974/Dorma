/* ================= LIBRARY › DORMA'S FOLDERS (other sites only) =================
   The card where a site chooses which folders of Dorma's Library it uses, and what the pickers need to show them.
   Rules in sharedlib.js; the files are read by store.ts loadDormaLib. Nothing is copied and nothing changes in Dorma. */
import { h, plain } from './core';
import { Store, DormaLib, loadDormaLib } from './store';
import { childCategories, topCategories, catChain } from './libcats';
import { linksOf, isLinked, folderState, setFolder, filesIn, linkedView, refreshLinked, takenFrom } from './sharedlib';
import { askConfirm } from './confirmdlg';
import { card, libBrowser, toast, touch, IC } from './admin';
import './sharedlib.css';

/** Does this site use Dorma's folders? (never on Dorma itself) */
export const sharing = () => !!Store.siteId && isLinked(Store.draft);
/** Dorma's files this site may pick, in the shape of a Library, or null while they are not here. */
export const dormaView = () => (sharing() && DormaLib.src ? linkedView(DormaLib.src, linksOf(Store.draft)) : null);
/** Reads Dorma's Library and follows renamed files. */
export async function readDorma(force = false) {
  const ok = await loadDormaLib(force);
  if (ok && Store.draft && refreshLinked(Store.draft, DormaLib.src)) touch();
  return ok;
}
/** The whole path of a folder, so one chosen on its own still says where it sits. */
export const folderPath = (src, id) => catChain(src, id).reverse().map((c) => plain(c.label)).join(' › ');

const V = { open: false, look: false, q: '', links: null, shown: new Set() };
const count = (n) => n + (n === 1 ? ' file' : ' files');

export function dormaFoldersCard(redraw) {
  const D = Store.draft, body = h('div', { class: 'shl' }), may = Store.isOwner || Store.mode === 'local';
  const again = () => { draw(); redraw(); };
  const save = (links) => { if (links.folders.length) D.libLinks = links; else delete D.libLinks; touch(); };

  /* ---- choosing ---- */
  function tree() {
    const src = DormaLib.src, box = h('ul', { class: 'shl-tree' }), sum = h('p', { class: 'hint', role: 'status' });
    const q = h('input', { type: 'search', class: 'shl-q', placeholder: 'Find a folder', 'aria-label': 'Find a folder' }); q.value = V.q;
    const row = (c, depth, flat) => {
      const st = folderState(src, V.links, c.id), kids = childCategories(src, c.id).filter((k) => filesIn(src, k.id)), open = V.shown.has(c.id);
      const tick = h('input', { type: 'checkbox' }); tick.checked = st === 'on'; tick.indeterminate = st === 'some';
      tick.addEventListener('change', () => { V.links = setFolder(src, V.links, c.id, st !== 'on'); list(); });
      const li = h('li', { style: '--d:' + depth }, h('div', { class: 'shl-row' },
        kids.length && !flat ? h('button', { type: 'button', class: 'shl-fold' + (open ? ' on' : ''), 'aria-expanded': String(open), 'aria-label': (open ? 'Close ' : 'Open ') + plain(c.label), text: '›', onclick: () => { if (open) V.shown.delete(c.id); else V.shown.add(c.id); list(); } }) : h('span', { class: 'shl-fold' }),
        h('label', {}, tick, h('span', { dir: 'auto', text: flat ? folderPath(src, c.id) : plain(c.label) }), h('small', { text: count(filesIn(src, c.id)) }))));
      return [li, ...(open && !flat ? kids.flatMap((k) => row(k, depth + 1)) : [])];
    };
    const list = () => {
      const w = V.q.trim().toLowerCase(), has = (c) => filesIn(src, c.id);
      const found = w ? src.categories.filter((c) => c && has(c) && [c.label && c.label.en, c.label && c.label.ar, plain(c.label)].join(' ').toLowerCase().includes(w)) : null;
      box.replaceChildren(...(found ? found.flatMap((c) => row(c, 0, true)) : topCategories(src).filter(has).flatMap((c) => row(c, 0))));
      if (!box.firstChild) box.append(h('li', { class: 'hint', text: 'No folder with that name.' }));
      const n = linkedView(src, V.links).media.length; sum.textContent = n ? count(n) + ' chosen. New files and new folders inside them show here too.' : 'Nothing chosen yet.';
    };
    q.addEventListener('input', () => { V.q = q.value; list(); }); list();
    return [h('p', { class: 'adm-intro', text: 'Tick the folders this site may use. Files stay in Dorma’s Library and are never copied, so they take no extra space.' }), q, box, sum,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm primary', text: 'Use these folders', onclick: () => { save(V.links); V.open = false; toast(isLinked(D) ? 'Dorma’s folders now show in the picture pickers.' : 'No folders chosen.'); again(); } }),
        h('button', { type: 'button', class: 'btn sm', text: 'Cancel', onclick: () => { V.open = false; draw(); } }))];
  }

  const draw = () => {
    const src = DormaLib.src, on = isLinked(D), view = on && src ? dormaView() : null, used = takenFrom(D).size;
    const start = async (e) => { e.currentTarget.disabled = true; await readDorma(true); if (DormaLib.src) { V.links = linksOf(D); V.q = ''; V.open = true; } draw(); };
    const refresh = async (e) => { e.currentTarget.disabled = true; const ok = await readDorma(true); toast(ok ? 'Up to date with Dorma.' : DormaLib.error); again(); };
    if (V.open && src) { body.replaceChildren(...tree()); return; }
    const tops = view ? topCategories(view) : [];
    body.replaceChildren(...[
      on ? null : h('p', { class: 'adm-intro', text: 'This site can use pictures, videos and other files from Dorma’s Library without copying them. You choose the folders.' }),
      DormaLib.error ? h('p', { class: 'shl-err', role: 'status', text: DormaLib.error + ' This site’s own files, and Dorma’s files already in use here, still work.' }) : null,
      on && view ? h('p', { class: 'hint', text: count(view.media.length) + ' to pick from' + (used ? ', ' + used + ' in use here (in the folder “From Dorma”)' : '') + '.' }) : on && !DormaLib.error ? h('p', { class: 'hint', text: 'Reading Dorma’s Library…' }) : null,
      tops.length ? h('ul', { class: 'shl-chips' }, ...tops.map((c) => h('li', { dir: 'auto', text: folderPath(src, c.id) + (folderState(src, linksOf(D), c.id) === 'some' ? ' (part of it)' : '') }))) : null,
      h('div', { class: 'row' },
        may ? h('button', { type: 'button', class: 'btn sm' + (on ? '' : ' primary'), text: on ? 'Change folders' : 'Use Dorma’s folders', onclick: start }) : h('span', { class: 'hint', text: 'Only the owner can choose the folders.' }),
        view ? h('button', { type: 'button', class: 'btn sm', 'aria-expanded': String(V.look), text: V.look ? 'Close' : 'Look inside', onclick: () => { V.look = !V.look; draw(); } }) : null,
        on ? h('button', { type: 'button', class: 'btn sm', text: 'Refresh', onclick: refresh }) : null,
        on && may ? h('button', { type: 'button', class: 'btn sm', text: 'Stop using them', onclick: () => askConfirm({ msg: 'Stop using Dorma’s folders? They leave the pickers of this site.' + (used ? ' The ' + count(used) + ' already in use here stay and keep working.' : ''), yesLabel: 'Stop using them', yes: () => { save({ folders: [], except: [] }); V.look = false; again(); } }) }) : null),
      V.look && view ? h('div', { class: 'shl-look' }, h('p', { class: 'hint', text: 'View only. Tick files to add them to this site’s Library, in “From Dorma”.' }),
        libBrowser({ multi: true, only: 'dorma', kinds: ['image', 'video', 'audio', 'pdf', 'lottie', 'model'], noun: 'files', addLabel: 'Add to this site', upload: false, onClose: () => { V.look = false; draw(); }, onAdd: (ids) => { touch(); toast(count(ids.length) + ' added from Dorma.'); again(); } })) : null,
    ].filter(Boolean));
  };
  draw();
  if (isLinked(D)) void readDorma().then(() => { if (body.isConnected && !V.open) draw(); });
  const c = card(h('span', { class: 'grow' }, 'Dorma’s folders'), body); c.classList.add('shl-card'); return c;
}

/** Making a new site: use Dorma's stored files, or give it its own copies. */
export function filesChoice(value, set, off = false) {
  const one = (v, label, hint) => { const i = h('input', { type: 'radio', name: 'shlFiles', disabled: off || null }); i.checked = value === v; i.addEventListener('change', () => set(v)); return h('label', { class: 'shl-opt' }, i, h('span', {}, h('b', { text: label }), h('small', { text: hint }))); };
  return h('fieldset', { class: 'shl-files' }, h('legend', { text: 'Its pictures and files' }),
    one(true, 'Use Dorma’s files', 'Takes no extra space. You can give the site its own copies later, in its Library.'),
    one(false, 'Make own copies', 'The new site stands on its own from the start. Every file is stored twice.'));
}
/** "This site" and "Dorma" on top of a picker. */
export function sourceSwitch(value, counts, pick) {
  const b = (v, label, n) => h('button', { type: 'button', class: value === v ? 'on' : '', 'aria-pressed': String(value === v), onclick: () => pick(v) }, label, n == null ? null : [' ', h('b', { text: String(n) })]);
  return h('div', { class: 'media-pick-use shl-src', role: 'group', 'aria-label': 'Whose files' }, b('', 'This site', counts.site), b('dorma', 'Dorma', counts.dorma));
}
/** What a picker says in place of Dorma's files. */
export const dormaWait = (again) => h('p', { class: 'media-pick-empty' }, DormaLib.error ? DormaLib.error + ' ' : 'Reading Dorma’s Library…', DormaLib.error ? h('button', { type: 'button', class: 'btn sm', html: IC.link + 'Try again', onclick: again }) : null);
