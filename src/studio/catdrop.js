/* ================= THE LIBRARY'S CATEGORY DROP-DOWN =================
   One button instead of a wall of chips: it names the category shown and opens a list of every category with its number
   of files and how many are marked For the website (libcount.js). While pictures are dragged the list opens by itself,
   and dropping them on a row moves them there. */
import { h, $$, plain } from './core';
import { catDepth, shownCategories } from './libcats';
import { markState, markWords } from './libcount';
import './librarytools.css';

const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
export const DRAG_TYPE = 'application/x-dorma-media';

/** The mark indicator: a small bar and "6 of 24 for the website". */
export function markBadge(n) {
  const st = markState(n);
  return h('span', { class: 'mk-badge is-' + (st || 'empty'), title: st ? markWords(n) + ' (pictures and videos marked For the website)' : 'No pictures or videos here' },
    st ? h('i', { class: 'mk-bar', 'aria-hidden': 'true', style: '--mk:' + Math.round(n.marked / n.pics * 100) + '%' }) : null, h('span', { text: markWords(n) }));
}

/**
 * opts: cfg, value() = the category shown, hidden() = hidden ones too, count(id) → markCounts, onPick(id), onDrop(ids, id).
 * Returns { el, draw, dragging(on) }.
 */
export function categoryDrop({ cfg, value, hidden = () => false, count, onPick, onDrop }) {
  const btn = h('button', { type: 'button', class: 'cat-drop-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false' });
  const list = h('div', { class: 'cat-drop-list', role: 'group', 'aria-label': 'Categories. Drop pictures on one to move them there', hidden: true });
  const el = h('div', { class: 'cat-drop-box' }, btn, list);
  const name = (id) => { const c = id && cfg.categories.find((x) => x.id === id); return c ? plain(c.label) : 'All categories'; };
  const outside = (e) => { if (!el.isConnected || !el.contains(e.target)) open(false); };
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); open(false); btn.focus(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rows = $$('.cat-drop-row', list), i = rows.indexOf(document.activeElement), n = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (rows.length) { e.preventDefault(); rows[(n + rows.length) % rows.length].focus(); }
  };
  el.addEventListener('keydown', (e) => { if (!list.hidden) keys(e); });
  function open(on) {
    if (on === !list.hidden) return;
    if (on) fill();
    list.hidden = !on; btn.setAttribute('aria-expanded', String(on));
    document[on ? 'addEventListener' : 'removeEventListener']('pointerdown', outside, true);
    if (on) { const cur = list.querySelector('.on'); if (cur) list.scrollTop = cur.offsetTop - list.clientHeight / 2; }
  }
  function row(id, label, depth, isHidden) {
    const n = count(id);
    const b = h('button', { type: 'button', class: 'cat-drop-row lv' + depth + (value() === id ? ' on' : '') + (isHidden ? ' is-hidden' : ''), 'data-cat': id, 'aria-current': value() === id ? 'true' : null,
      onclick: () => { open(false); onPick(id); btn.focus(); } },
    h('span', { class: 'cd-name', text: label + (isHidden ? ' (hidden)' : '') }), h('b', { class: 'cd-n', title: n.files === 1 ? '1 file' : n.files + ' files', text: String(n.files) }), markBadge(n));
    if (id) {
      b.addEventListener('dragover', (e) => { if (!e.dataTransfer.types.includes(DRAG_TYPE)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; b.classList.add('drop'); });
      b.addEventListener('dragleave', () => b.classList.remove('drop'));
      b.addEventListener('drop', (e) => { e.preventDefault(); let ids = []; try { ids = JSON.parse(e.dataTransfer.getData(DRAG_TYPE) || '[]'); } catch { /* not ours */ } dragging(false); if (ids.length) onDrop(ids, id); });
    }
    return b;
  }
  function fill() {
    list.textContent = '';
    list.append(h('p', { class: 'cd-head', 'aria-hidden': 'true' }, h('span', { text: 'Category' }), h('span', { text: 'Files' }), h('span', { text: 'For the website' })), row('', 'All categories', 0));
    shownCategories(cfg, value(), { all: hidden() }).forEach((c) => list.append(row(c.id, plain(c.label), catDepth(cfg, c.id), c.hidden)));
  }
  const draw = () => {
    const n = count(value()); btn.textContent = '';
    btn.append(h('span', { class: 'cd-name', text: name(value()) }), h('b', { class: 'cd-n', text: String(n.files) }), markBadge(n), h('span', { class: 'cd-chev', html: CHEV }));
    btn.setAttribute('aria-label', 'Category: ' + name(value()) + ', ' + n.files + ' files, ' + markWords(n) + '. Press to choose another');
    if (!list.hidden) fill();
  };
  btn.addEventListener('click', () => open(list.hidden));
  /* after a tick: the browser cancels a drag when the page changes in the same moment it starts */
  let wait = 0;
  const dragging = (on) => { clearTimeout(wait); if (!on) { el.classList.remove('dragging'); open(false); return; } wait = setTimeout(() => { open(true); el.classList.add('dragging'); }, 60); };
  draw();
  return { el, draw, dragging };
}
