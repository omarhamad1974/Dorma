/* ================= STUDIO › EDIT ON PAGE =================
   Live preview → "Edit on page": tap any text or picture in the preview and a side panel opens with exactly that box
   (English and Arabic side by side when the site has both), already filled in. Typing updates the preview a moment later.
   - Tap something else and the panel switches to it; the preview keeps listening until the panel is closed.
   - "All words and pictures in this section" lists every other box of that section, for when the tap was near but not on it.
   - Section tools: move up or down, add a section or block below (the quick-add gallery), hide, open the full editor.
   - Linked saved blocks are edited in the block itself (every place that shows it changes), and the panel says so.
   Where the boxes are is found by pagetools.js (editSlots, matchText, matchMedia, locatePick). On a phone the panel is a
   sheet over the lower part of the preview. */
import { h, plain, clone, uid } from './core';
import { Store } from './store';
import { SECTION_TYPES } from './data';
import { panelLevel, wordsOnly } from './roles';
import { F, Admin, IC, toast, touch, openPanel, secTitle, confirmInline } from './admin';
import { editSlots, matchText, matchMedia as matchPicture, locatePick, moveWithin, insertAt } from './pagetools';
import { openQuickAdd, shortName } from './quickadd';

const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const P = (v) => plain(v) || '';
const AREA = { page: 'pages', modal: 'modals', block: 'blockLib' };

/**
 * @param {HTMLElement} root the studio (.adm)
 * @param {{ lp: () => any, goPick: (d: object) => void, flowFields: (item: object) => any[] }} api
 * @returns {{ open(d: object): boolean, close(silent?: boolean): void, isOpen(): boolean }}
 */
export function mountPageEdit(root, api) {
  let panel = null, dirty = false, last = null, closing = false, acts = null;
  const phone = () => matchMedia('(max-width:900px)').matches;

  function close(silent = false) {
    if (!panel || closing) return;
    closing = true;
    panel.remove(); panel = null; removeEventListener('resize', place);
    const lp = api.lp(); if (lp && lp.isPicking && lp.isPicking()) lp.stopPick();
    /* the studio screen behind may show the same boxes: draw it again so it has the new words */
    if (dirty && !silent && root.isConnected && ['pages', 'modals', 'blockLib', 'flows', 'carousels'].includes(Admin.panel)) {
      const y = scrollY, b = document.getElementById('admBody'), by = b ? b.scrollTop : 0;
      openPanel(Admin.panel);
      requestAnimationFrame(() => { scrollTo(0, y); const nb = document.getElementById('admBody'); if (nb) nb.scrollTop = by; });
    }
    dirty = false; closing = false;
  }
  /* Beside the preview: left of a docked or floating window on a computer, a sheet at the bottom on a phone */
  function place() {
    if (!panel) return;
    const lp = api.lp(), box = lp && lp.box ? lp.box() : null, L = lp && lp.layout ? lp.layout() : 'float';
    Object.assign(panel.style, { left: '', right: '', top: '', bottom: '', width: '', maxHeight: '' });
    panel.classList.toggle('pe-sheet', phone());
    if (phone()) return;
    const W = Math.min(400, innerWidth - 32);
    panel.style.width = W + 'px';
    if (box && L === 'split') { panel.style.right = (innerWidth - box.left + 12) + 'px'; panel.style.top = '76px'; return; }
    if (box && box.height > 60) {
      if (box.left - W - 24 >= 0) panel.style.left = (box.left - W - 12) + 'px';
      else if (innerWidth - box.right - W - 24 >= 0) panel.style.left = (box.right + 12) + 'px';
      else panel.style.right = '16px';
      panel.style.top = Math.max(76, Math.min(box.top, innerHeight - 420)) + 'px';
      return;
    }
    panel.style.right = '16px'; panel.style.top = '76px';
  }

  /** Boxes for a field list, each labelled with where it is ("Card 2 · Title"). */
  function fieldBox(slot, { picked = false } = {}) {
    const label = slot.path.length > 1 ? slot.path.slice(-2).join(' · ') : slot.label;
    const f = F(slot.obj, slot.key, slot.kind, label, { ...slot.opts, wide: true }, () => { dirty = true; });
    const w = h('div', { class: 'pe-field' + (picked ? ' picked' : '') + (slot.hidden ? ' is-hidden' : '') }, f);
    if (slot.hidden) w.prepend(h('span', { class: 'pe-tag', text: 'Hidden on the site' }));
    return w;
  }
  function allBoxes(slots, open) {
    const det = h('details', { class: 'pe-more' }, h('summary', {}, h('b', { text: 'All words and pictures in this ' + (slots.kind || 'section') }), h('span', { text: ' · ' + slots.length })));
    let built = false;
    const build = () => {
      if (built) return; built = true;
      let group = null, wrap = null;
      slots.forEach((s) => {
        const g = s.path.slice(0, -1).join(' · ');
        if (g !== group || !wrap) { group = g; if (g) det.append(h('p', { class: 'pe-g', text: g })); wrap = h('div', { class: 'pe-list' }); det.append(wrap); }
        wrap.append(fieldBox({ ...s, path: [s.label] }));
      });
    };
    det.addEventListener('toggle', () => { if (det.open) build(); });
    if (open) { det.open = true; build(); }
    return det;
  }

  function render(d, loc) {
    const D = Store.draft;
    let title = '', where = '', slots = [], structure = false, note = null, sec = null, kind = 'section', partsOk = false;
    acts = null;
    if (loc.kind === 'flow') {
      const f = loc.flow, it = loc.item;
      title = it ? P(it.label) || 'Flow item ' + (loc.index + 1) : f.name || 'Flow';
      where = 'Flow · ' + (f.name || f.id); kind = 'flow item';
      slots = it ? editSlots(it, api.flowFields(it), [], false, { list: f.items, entry: it, name: 'item', blank: null }) : [];
      { const lv = panelLevel(Store.perms, 'flows'); partsOk = (lv === 'edit' || lv === 'publish') && !wordsOnly(Store.perms, 'flows'); }
      note = h('p', { class: 'pe-note', text: 'This flow can show in more than one place; the change shows everywhere it does.' });
    } else {
      sec = loc.sec; const edit = loc.edit, T = SECTION_TYPES[edit.type] || { fields: [] };
      title = secTitle(sec) || T.label || 'Section';
      if (loc.host === 'page') { const p = D.pages.find((x) => x.id === loc.hostId); where = 'Page · ' + (p ? P(p.title) || p.id : loc.hostId) + ' · section ' + (loc.index + 1) + ' of ' + loc.list.length; }
      else if (loc.host === 'modal') { const m = D.modals.find((x) => x.id === loc.hostId); where = 'Modal · ' + (m ? m.name || P(m.title) || m.id : loc.hostId) + ' · section ' + (loc.index + 1) + ' of ' + loc.list.length; }
      else where = 'Saved block · ' + P(loc.block && loc.block.name);
      slots = editSlots(edit, T.fields);
      if (loc.linked) note = h('p', { class: 'pe-note', text: 'This is a linked saved block. Changes here change the block itself, on every page that shows it.' });
      const lv = panelLevel(Store.perms, AREA[loc.host] || 'pages');
      structure = loc.host !== 'block' && (lv === 'edit' || lv === 'publish') && !wordsOnly(Store.perms, AREA[loc.host] || 'pages');
    }
    if (structure) partsOk = true;
    slots.kind = kind;
    let hit = d.part === 'image' ? matchPicture(slots, d.mid) : d.part === 'section' ? null : matchText(slots, d.text);
    if (!hit && d.part === 'image') { const ms = slots.filter((s) => s.media); if (ms.length === 1) hit = ms[0]; }

    const main = h('div', { class: 'pe-main' });
    if (hit) main.append(fieldBox(hit, { picked: true }));
    /* the picked part belongs to a list (a card, a slide, a row): add another, copy it or take it out, right here */
    if (hit && hit.item && partsOk) {
      const it = hit.item, nm = String(it.name || 'item'), at = () => it.list.indexOf(it.entry);
      const after = (ne, msg) => { it.list.splice(at() + 1, 0, ne); touch(); dirty = true; toast(msg); render(last || d, loc); };
      const bar = h('div', { class: 'pe-parts' },
        it.blank ? h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add another ' + nm, title: 'A new empty ' + nm + ' right after this one', onclick: () => after(it.blank(), 'New ' + nm + ' added after this one. Tap it in the preview to fill it.') }) : null,
        h('button', { type: 'button', class: 'btn sm', text: 'Duplicate', title: 'Copy this ' + nm + ' right after it', onclick: () => { const c = clone(it.entry); if (c && c.id) c.id = uid('i'); after(c, 'Copied. The copy is right after this ' + nm + '.'); } }),
        h('button', { type: 'button', class: 'btn sm danger', text: 'Remove this ' + nm, title: 'Take this ' + nm + ' out of the list',
          onclick: () => confirmInline(bar, 'Remove this ' + nm + '?', () => { const i = at(); if (i < 0) return; it.list.splice(i, 1); touch(); dirty = true; toast('Removed.'); render({ ...(last || d), part: 'section', text: '', mid: '' }, loc); }) }));
      main.append(bar);
    }
    else main.append(h('p', { class: 'pe-miss', text: d.part === 'section' ? 'You tapped the section itself. Its words and pictures are below.' : d.part === 'image' ? 'This picture is set somewhere else (the section\'s look or the Library). Its other pictures and words are below.' : 'This text comes from somewhere else (a flow, a label or a global setting), or it was changed by the site. The section\'s words are below.' }));

    const head = h('div', { class: 'pe-head' },
      h('div', { class: 'pe-ttl' }, h('span', { class: 'pe-k', text: 'Edit on page' }), h('b', { text: title }), h('small', { text: where })),
      h('button', { type: 'button', class: 'pe-x', title: 'Close (Esc). Stops Edit on page', 'aria-label': 'Close', html: X, onclick: () => close() }));
    const body = h('div', { class: 'pe-body' }, note, main, slots.length ? allBoxes(slots, !hit) : null,
      h('p', { class: 'pe-tip', text: phone() ? 'Tap something else in the preview to change it.' : 'Tap something else in the preview to change it. The preview updates as you type.' }));

    const foot = h('div', { class: 'pe-foot' });
    if (structure && loc.list) {
      const list = loc.list, idx = () => list.indexOf(sec);
      const mv = (to) => { const t = moveWithin(list, idx(), to); if (t < 0) return; touch(); dirty = true; Admin.focusSec && Admin.focusSec(sec.id); toast('Moved to position ' + (t + 1) + ' of ' + list.length + '.'); render(d, { ...loc, index: t }); };
      const i = idx();
      foot.append(
        h('button', { type: 'button', class: 'btn sm', title: 'Move this section up', 'aria-label': 'Move this section up', html: UP, disabled: i <= 0 || null, onclick: () => mv('up') }),
        h('button', { type: 'button', class: 'btn sm', title: 'Move this section down', 'aria-label': 'Move this section down', html: DOWN, disabled: i >= list.length - 1 || null, onclick: () => mv('down') }),
        h('button', { type: 'button', class: 'btn sm primary', html: IC.plus + 'Add below', title: 'Add a section or block right below this one', onclick: () => acts.below() }),
        h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Above', title: 'Add a section or block right above this one', onclick: () => acts.above() }),
        h('button', { type: 'button', class: 'btn sm', text: 'Hide', title: 'Hide this section from visitors (show it again under Pages → Sections)',
          onclick: () => { sec.hidden = true; touch(); dirty = true; toast('Section hidden. Show it again with its Shown / Hidden switch in the section list.'); close(); } }),
        h('button', { type: 'button', class: 'btn sm danger', text: 'Remove', title: 'Remove this section from the page', onclick: () => acts.remove() }));
      /* the same three actions are used by the toolbar on the page itself (see act below) */
      const addNear = (off) => openQuickAdd({ inModal: loc.host === 'modal', where: (off ? 'Below “' : 'Above “') + shortName(sec, secTitle) + '”', onAdd: (ns, entry) => {
        const at = insertAt(list, list.indexOf(sec) + off, ns); ns = Array.isArray(ns) ? ns[0] : ns; touch(); dirty = true; Admin.focusSec && Admin.focusSec(ns.id);
        toast('Added “' + entry.label + '” ' + (off ? 'below' : 'above') + '. Its words are open in the panel.');
        const nl = locatePick(Store.draft, { page: d.page, modal: d.modal, sec: ns.id, part: 'section' });
        if (nl) { last = { ...d, sec: ns.id, part: 'section', text: '' }; render(last, nl); } else render(d, { ...loc, index: at - (off ? 1 : 0) });
      } });
      acts = {
        above: () => addNear(0), below: () => addNear(1),
        remove: () => { if (foot.nextElementSibling && foot.nextElementSibling.classList.contains('confirm')) return;
          confirmInline(foot, 'Remove “' + shortName(sec, secTitle) + '” from the page?', () => { const i = list.indexOf(sec); if (i < 0) return; list.splice(i, 1); touch(); dirty = true; toast('Section removed.'); close(); const lp = api.lp(); if (lp && lp.pick) lp.pick(); }); },
      };
    }
    foot.append(h('button', { type: 'button', class: 'btn sm', html: IC.edit + 'Full editor', title: 'Every setting of this ' + kind + ' in the studio', onclick: () => { const dd = last; close(true); dirty = false; api.goPick(dd); } }));

    const p = h('aside', { class: 'pe', role: 'dialog', 'aria-label': 'Edit on page: ' + title }, head, body, foot);
    p.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.target.closest('.tp-pop')) { e.stopPropagation(); close(); } });
    if (panel) panel.replaceWith(p); else { root.append(p); addEventListener('resize', place); }
    panel = p; place();
    const first = main.querySelector('input,textarea');
    if (first && !phone()) setTimeout(() => { first.focus({ preventScroll: true }); if (first.select && first.value && first.value.length < 200) first.select(); }, 30);
  }

  return {
    /** A tap in the preview. true keeps Edit on page listening; false hands over to the full editor. */
    open(d) {
      const D = Store.draft; if (!D || !d) return false;
      const loc = locatePick(D, d);
      const area = !loc ? '' : loc.kind === 'flow' ? 'flows' : loc.kind === 'section' ? AREA[loc.host] : '';
      if (!loc || loc.kind === 'modal' || !area || panelLevel(Store.perms, area) === 'view' || panelLevel(Store.perms, area) === 'none') { close(true); api.goPick(d); return false; }
      last = d; render(d, loc);
      return true;
    },
    /** A button on the page itself (add above, add below, remove): open that section here, then do it. */
    act(action, d) {
      const D = Store.draft; if (!D || !d) return false;
      const loc = locatePick(D, d); if (!loc || loc.kind !== 'section') return false;
      const lv = panelLevel(Store.perms, AREA[loc.host] || 'pages');
      if (!loc.list || !(lv === 'edit' || lv === 'publish') || wordsOnly(Store.perms, AREA[loc.host] || 'pages')) { toast('Your access lets you change words and pictures here, not add or remove sections.'); return false; }
      last = { ...d, part: 'section', text: '', mid: '' }; render(last, loc);
      if (acts && acts[action]) acts[action]();
      return true;
    },
    close,
    isOpen: () => !!panel,
  };
}
