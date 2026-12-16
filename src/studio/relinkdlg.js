/* ================= STUDIO › "REPLACE WITH ANOTHER…" FOR A PAGE OR POP-UP =================
   The window for relink.js: pick the new page or pop-up, see how many buttons and links will follow, tick what the
   new one takes over, and confirm. Opened from the "Replace with another…" button next to Delete. */
import { h, plain } from './core';
import { Store } from './store';
import { Admin, toast, touch, openPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { replaceWith, countOpeners } from './relink';

const nameOf = (kind, x) => (kind === 'page' ? plain(x.title) : plain(x.name) || plain(x.title)) || x.id;
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

export function openReplace(kind, id) {
  const D = Store.draft, list = kind === 'page' ? D.pages : D.modals, old = list.find((x) => x.id === id);
  if (!old) return;
  const n = countOpeners(D, kind, id);
  const choices = [['page', D.pages || []], ['modal', D.modals || []]];
  const sel = h('select', { 'aria-label': 'The new page or pop-up', style: 'width:100%' }, h('option', { value: '', text: 'Choose the new one…' }));
  choices.forEach(([k, arr]) => {
    const og = h('optgroup', { label: k === 'page' ? 'Pages' : 'Pop-ups' });
    arr.filter((x) => x && !(k === kind && x.id === id)).forEach((x) => og.append(h('option', { value: k + ':' + x.id, text: nameOf(k, x) })));
    if (og.children.length) sel.append(og);
  });
  const tick = (label, on, hint) => { const i = h('input', { type: 'checkbox', checked: on }); return [i, h('label', { class: 'toggle', style: 'display:block;margin-top:8px' }, i, label, hint ? h('span', { class: 'hint', style: 'display:block', text: hint }) : null)]; };
  const [delI, delL] = tick('Delete the old ' + (kind === 'page' ? 'page' : 'pop-up') + ' afterwards', true);
  const [menuI, menuL] = tick('The new page takes its place in the menu and breadcrumb', true);
  const [addrI, addrL] = tick('The new one takes the old web address', false, 'Links and bookmarks from outside the site keep working. Same kind only; the old one is deleted.');
  const note = h('p', { class: 'hint', style: 'margin:8px 0 0' });
  const sync = () => {
    const [k] = (sel.value || '').split(':'), same = k === kind;
    menuL.style.display = kind === 'page' && k === 'page' ? '' : 'none';
    addrL.style.display = same ? '' : 'none'; if (!same) addrI.checked = false;
    if (addrI.checked) { delI.checked = true; delI.disabled = true; } else delI.disabled = false;
    note.textContent = sel.value ? plural(n, 'button or link follows', 'buttons and links follow') + ' to the new one.' : '';
  };
  sel.addEventListener('change', sync); addrI.addEventListener('change', sync); sync();
  askConfirm({
    title: 'Replace ' + nameOf(kind, old),
    msg: n ? plural(n, 'button or link opens', 'buttons and links open') + ' it now. Choose what should open instead. Undo brings everything back.' : 'Nothing opens it now. Choose the new one to put in its place. Undo brings everything back.',
    yesLabel: 'Replace', noLabel: 'Cancel',
    extra: [h('label', { class: 'hint', text: 'Replace with:' }), sel, note, delL, menuL, addrL],
    yes: () => {
      if (!sel.value) { sel.focus(); return false; }
      const [k, nid] = sel.value.split(':');
      const r = replaceWith(D, { kind, id }, { kind: k, id: nid }, { deleteOld: delI.checked, takeMenu: menuI.checked, takeAddress: addrI.checked });
      if (!r.ok) { toast('Could not replace it.'); return false; }
      const finalId = addrI.checked ? id : nid;
      if (k === 'page') Admin.sel.pages = finalId; else if (k === 'modal') Admin.sel.modals = finalId;
      touch(); openPanel(k === 'page' ? 'pages' : 'modals');
      toast(plural(r.relinked, 'button or link', 'buttons and links') + ' now open the new one' + (delI.checked ? '; the old one is deleted' : '') + '. Undo brings it back.');
    },
  });
}
