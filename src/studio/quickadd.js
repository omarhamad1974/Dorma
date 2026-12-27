/* ================= STUDIO › QUICK ADD AND REORDER =================
   Pages → Sections and modals → Sections:
   - A "+" line between any two sections (and above the first) opens one gallery: my saved sections, ready-made
     templates and plain section types, each with a drawing, searchable. A pick goes in at exactly that spot.
   - Each section gets a Move menu (up, down, top, bottom, to another page or modal) and keyboard moves on its handle
     (arrow up / down), next to drag and drop.
   The gallery also serves Edit on page ("Add a section below"). The model is pagetools.js. */
import { asTemplate, fillNew } from './followservice';
import { h, plain } from './core';
import { Store } from './store';
import { SECTION_BLANK, SECTION_TYPES } from './data';
import { previewHtml } from './typepick';
import { galleryEntries, galleryTopics, searchGallery, groupGallery, pushRecentKey, sectionForEntry, GALLERY_FILTERS, RECIPES, moveWithin, moveTargets, moveToHost } from './pagetools';
import { MODAL_TEMPLATES } from './blocks';
import { designById, specDrawing } from './davinci';
import { mixById } from './davincikeep';
import './pagetools.css';

const RECENT_KEY = 'dorma.quickAddRecent';
const readRecent = () => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const saveRecent = (l) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(l)); } catch { /* storage blocked */ } };
const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

let OPEN = null;
/**
 * Opens the gallery.
 * @param {{ inModal?: boolean, newModal?: boolean, filter?: string, where?: string, onAdd: (section: object, entry: object) => void, root?: HTMLElement }} o
 *   where: a short line saying where the pick goes ("Between Hero and Services").
 *   newModal: also offers ready-made modals (a whole pop-up); filter: the chip to start on ("modal", "template"…).
 */
export function openQuickAdd({ inModal = false, newModal = false, filter: startFilter = 'all', where = '', category = '', siblings = [], onAdd, root = null }) {
  if (OPEN) OPEN();
  const D = Store.draft, all = galleryEntries(D, SECTION_TYPES, { inModal, newModal });
  let filter = startFilter, q = '', topic = 'all';
  const back = document.activeElement;
  const search = h('input', { type: 'search', class: 'qa-q', placeholder: 'Search ' + all.length + ' sections (e.g. photos, cards, questions)', 'aria-label': 'Search sections' });
  const chips = h('div', { class: 'qa-chips', role: 'tablist', 'aria-label': 'Show' });
  const grid = h('div', { class: 'qa-grid' });
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey, true); OPEN = null; if (back && back.isConnected && back.focus) back.focus({ preventScroll: true }); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const pick = (entry, mode) => {
    const sec = sectionForEntry(D, entry, SECTION_BLANK, mode, category); if (!sec) return;
    if (mode !== 'linked' || entry.kind !== 'block') fillNew(D, sec, category, siblings); // the page has a service: the new part comes with it
    if (entry.kind === 'template' && !sec.fill) asTemplate(sec); // no service yet: all of it is sample, ready to be swapped
    saveRecent(pushRecentKey(readRecent(), entry.key));
    close(); onAdd(sec, entry, mode);
  };
  const tile = (e) => {
    const pv = e.kind === 'davinci' && mixById(D, e.id) ? previewHtml('section', e.type) : e.kind === 'davinci' ? specDrawing((designById(D, e.id) || {}).spec, D.theme) : e.kind === 'recipe' ? recipeThumb(e.id) : e.kind === 'modal' ? modalThumb(e.id) : previewHtml(e.kind === 'template' ? 'template' : 'section', e.kind === 'template' ? e.id : e.type);
    const t = h('div', { class: 'qa-tile k-' + e.kind },
      h('span', { class: 'qa-th' + (e.kind === 'recipe' ? ' qa-stack' : e.kind === 'modal' ? ' qa-stack qa-modal' : ''), html: pv || '<span class="tp-sc tp-plain"><b>' + (e.label || '?').charAt(0) + '</b></span>' }),
      h('span', { class: 'qa-lab', text: e.label }),
      e.hint ? h('span', { class: 'qa-hint', text: e.hint }) : null);
    if (e.kind === 'block') {
      t.append(h('span', { class: 'qa-two' },
        h('button', { type: 'button', class: 'btn sm primary', html: LINK + 'Linked', title: 'Shows the saved section. Edit it once under Saved sections and every place changes', onclick: () => pick(e, 'linked') }),
        h('button', { type: 'button', class: 'btn sm', html: COPY + 'Copy', title: 'A copy to change here only', onclick: () => pick(e, 'copy') })));
    } else {
      t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', 'Add ' + e.label);
      t.addEventListener('click', () => pick(e));
      t.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(e); } });
    }
    return t;
  };
  const draw = () => {
    grid.textContent = '';
    const found = searchGallery(all, q, filter, topic);
    if (!found.length) { grid.append(h('p', { class: 'qa-empty', text: 'Nothing matches. Try another word, or show All.' })); return; }
    const groups = q || topic !== 'all' ? [['found', found.length + (found.length === 1 ? ' match' : ' matches'), found]] : groupGallery(found, filter === 'all' ? readRecent() : []);
    groups.forEach(([g, l, list]) => grid.append(h('h3', { class: 'qa-g', text: l }), h('div', { class: 'qa-row' + (g === 'recent' ? ' recent' : '') }, ...list.map(tile))));
  };
  GALLERY_FILTERS.forEach(([v, l]) => {
    const n = v === 'all' ? all.length : all.filter((e) => e.kind === v).length; if (!n) return;
    const b = h('button', { type: 'button', role: 'tab', class: 'qa-chip' + (v === filter ? ' on' : ''), 'aria-selected': String(v === filter), text: l + ' · ' + n,
      onclick: () => { filter = v; chips.querySelectorAll('.qa-chip').forEach((c) => { c.classList.toggle('on', c === b); c.setAttribute('aria-selected', String(c === b)); }); draw(); } });
    chips.append(b);
  });
  /* topic chips: Intros, Photos, Services… (only topics with something under the chosen filter) */
  const topics = h('div', { class: 'qa-chips qa-topics', role: 'tablist', 'aria-label': 'Topic' });
  const drawTopics = () => {
    topics.textContent = '';
    const pool = filter === 'all' ? all : all.filter((e) => e.kind === filter), list = galleryTopics(pool);
    if (topic !== 'all' && !list.some((t) => t[0] === topic)) topic = 'all';
    if (list.length < 2) return;
    [['all', 'Every topic'], ...list].forEach(([v, l]) => {
      const b = h('button', { type: 'button', role: 'tab', class: 'qa-chip sm' + (v === topic ? ' on' : ''), 'aria-selected': String(v === topic), text: l,
        onclick: () => { topic = v; drawTopics(); draw(); } });
      topics.append(b);
    });
  };
  chips.addEventListener('click', () => { drawTopics(); draw(); });
  drawTopics();
  search.addEventListener('input', () => { q = search.value; draw(); });
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const f = grid.querySelector('.qa-tile[role=button]'); if (f) f.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); const f = grid.querySelector('.qa-tile[tabindex], .qa-tile button'); if (f) f.focus(); } });
  const panel = h('div', { class: 'qa-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Add a section' },
    h('div', { class: 'qa-head' },
      h('div', { class: 'qa-ttl' }, h('h2', { text: 'Add a section' }), where ? h('p', { class: 'qa-where', text: where }) : null),
      h('button', { type: 'button', class: 'qa-x', 'aria-label': 'Close', title: 'Close (Esc)', html: X, onclick: close })),
    h('div', { class: 'qa-tools' }, search, chips, topics), grid,
    h('p', { class: 'qa-foot', text: (Store.draft.blocks || []).length ? 'Saved sections: Linked shows the saved section itself (edit it once, every place changes). Copy gives this page its own.' : 'Tip: you can keep any section (open it → Save to use later) and then added from here on other pages.' }));
  const scrim = h('div', { class: 'qa-scrim', onclick: (e) => { if (e.target === scrim) close(); } }, panel);
  (root || document.querySelector('.adm') || document.body).append(scrim);
  document.addEventListener('keydown', onKey, true);
  draw();
  if (!matchMedia('(max-width:640px)').matches) search.focus(); // on a phone the keyboard would cover the gallery
  OPEN = close;
  return close;
}

/** A recipe's picture: the drawings of its first parts, stacked like a page. */
function recipeThumb(id) {
  const r = RECIPES.find((x) => x.id === id); if (!r) return '';
  return r.parts.slice(0, 3).map((p) => '<span class="qa-st">' + (p[0] === '@' ? previewHtml('section', p.slice(1)) : previewHtml('template', p)) + '</span>').join('');
}
/** A ready-made modal's picture: its first parts stacked inside a pop-up frame. */
function modalThumb(id) {
  const m = MODAL_TEMPLATES.find((x) => x.id === id); if (!m) return '';
  return m.parts.slice(0, 3).map((p) => '<span class="qa-st">' + previewHtml('template', p) + '</span>').join('');
}
/** The thin "+" line between two sections. */
export function gapButton(label, onclick) {
  return h('div', { class: 'qa-gap' }, h('button', { type: 'button', class: 'qa-plus', title: label, 'aria-label': label, html: PLUS + '<span>Add here</span>', onclick }));
}

/* ---------- moving a section ---------- */
let MENU = null;
const closeMenu = () => { if (MENU) { MENU.remove(); MENU = null; document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', escMenu, true); } };
const outside = (e) => { if (MENU && !MENU.contains(e.target) && !e.target.closest('.qa-move')) closeMenu(); };
const escMenu = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } };
const MOVE_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="19" r="1.7" fill="currentColor"/></svg>';
/**
 * The Move button for a section's head row.
 * @param {{ list: object[], index: () => number, here: string, onMoved: (newIndex: number, info: { to?: string, label?: string }) => void,
 *   extra?: () => Array<{ label: string, disabled?: boolean, hint?: string, run: () => void } | 'line'> }} o
 *   here: "page:<id>" or "modal:<id>" (left out of "Move to"); onMoved gets -1 when the section left this list.
 *   extra: more items under a line (copy and paste look, earlier versions).
 */
export function moveButton({ list, index, here, onMoved, extra = null }) {
  const b = h('button', { type: 'button', class: 'x qa-move', title: 'Move, copy look, earlier versions', 'aria-label': 'Section menu: move, copy look, earlier versions', 'aria-haspopup': 'menu', html: MOVE_IC });
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (MENU && MENU._for === b) { closeMenu(); return; }
    closeMenu();
    const i = index(), n = list.length, s = list[i];
    const item = (label, dis, fn, hint) => h('button', { type: 'button', role: 'menuitem', disabled: dis || null, title: hint || null, text: label, onclick: () => { closeMenu(); fn(); } });
    const go = (to) => { const t = moveWithin(list, index(), to); if (t >= 0) onMoved(t, {}); };
    const targets = moveTargets(Store.draft, s).filter((t) => t.key !== here);
    const sel = h('select', { 'aria-label': 'Move to another page or pop-up' }, h('option', { value: '', text: 'Move to another page or pop-up…' }), ...targets.map((t) => h('option', { value: t.key, text: t.label })));
    sel.addEventListener('change', () => { const key = sel.value; if (!key) return; const moved = moveToHost(Store.draft, list, index(), key); closeMenu(); if (moved) onMoved(-1, { to: key, label: (targets.find((t) => t.key === key) || {}).label || '' }); });
    MENU = h('div', { class: 'qa-menu', role: 'menu' },
      item('Move up', i <= 0, () => go('up')), item('Move down', i >= n - 1, () => go('down')),
      item('To the top', i <= 0, () => go('top')), item('To the bottom', i >= n - 1, () => go('bottom')),
      targets.length ? sel : null,
      ...(extra ? extra().map((x) => (x === 'line' ? h('hr') : item(x.label, x.disabled, x.run, x.hint))) : []));
    MENU._for = b;
    (b.closest('.adm') || document.body).append(MENU);
    const r = b.getBoundingClientRect(), w = 250, vw = innerWidth, vh = innerHeight;
    MENU.style.left = Math.max(8, Math.min(r.right - w, vw - w - 8)) + 'px';
    const mh = MENU.offsetHeight || 240, below = vh - r.bottom; MENU.style.top = (below < mh + 12 ? Math.max(8, r.top - mh - 6) : r.bottom + 6) + 'px';
    document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', escMenu, true);
    const first = MENU.querySelector('button:not([disabled])'); if (first) first.focus();
  });
  return b;
}
/** Arrow up / down on a focused drag handle moves the section by one. */
export function keyboardMoves(handle, { list, index, onMoved }) {
  handle.tabIndex = 0; handle.setAttribute('role', 'button');
  handle.setAttribute('aria-label', 'Drag to reorder, or press arrow up or down to move');
  handle.removeAttribute('aria-hidden');
  handle.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault(); e.stopPropagation();
    const t = moveWithin(list, index(), e.key === 'ArrowUp' ? 'up' : 'down'); if (t >= 0) onMoved(t, { keyboard: true });
  });
}
/** A short name for a section in "Between A and B". */
export const shortName = (s, secTitle) => { const t = plain(secTitle(s)) || 'section'; return t.length > 32 ? t.slice(0, 30) + '…' : t; };
