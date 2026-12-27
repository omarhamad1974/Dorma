/* ================= STUDIO LOOK: dropdown lists and area colours =================
   Two per-person preferences for the studio only (never the public site), kept in this browser:
   - lists: "drop" (default) shows the lists of pages, modals, flows, blocks, posts… as one
     dropdown row above the editor, so the editor gets the full width and nothing scrolls past;
     "side" keeps the old list on the left. Phones always use the dropdown.
   - colours: each studio area (Content, Design, Blocks, Library, Social, Site care…) has its own
     accent, shown as a stripe on the studio head, the sidebar, the tabs and the group titles.
   Pure helpers are exported for tests; the DOM parts only run in the studio. */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = String(v); else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };

export const LISTS_KEY = 'dorma.studioLists', COLOURS_KEY = 'dorma.studioColours';

/** One accent per studio area (the sidebar groups). The colours themselves live in studiolook.css. */
export const AREA_COLOURS = [
  ['outline', 'Site map', 'Slate'],
  ['content', 'Pages and content', 'Blue'],
  ['writing', 'Writing help', 'Indigo'],
  ['clients', 'Clients', 'Teal'],
  ['inbox', 'Messages', 'Orange'],
  ['design', 'Design', 'Violet'],
  ['blocks', 'Saved sections', 'Green'],
  ['media', 'Library', 'Yellow'],
  ['dish', 'Dish of the Day', 'Gold'],
  ['social', 'Social', 'Pink'],
  ['care', 'Site care', 'Cyan'],
  ['hosting', 'Sites and hosting (old area, now in Site care)', 'Sky'],
  ['team', 'Team', 'Bronze'],
];
export const areaKnown = g => AREA_COLOURS.some(a => a[0] === g);

/** "drop" unless the editor chose the side list. */
export const listStyle = (v = read(LISTS_KEY, 'drop')) => (v === 'side' ? 'side' : 'drop');
/** Area colours are on unless turned off. */
export const coloursOn = (v = read(COLOURS_KEY, true)) => v !== false;

/** Puts the preferences on the studio root as classes (and the open area as data-area). */
export function applyStudioLook(root, area) {
  if (!root) return;
  root.classList.toggle('lists-drop', listStyle() === 'drop');
  root.classList.toggle('area-on', coloursOn());
  if (area !== undefined) { if (areaKnown(area)) root.dataset.area = area; else delete root.dataset.area; }
}
export function setListStyle(v) { write(LISTS_KEY, v === 'side' ? 'side' : 'drop'); applyStudioLook(document.querySelector('.adm')); }
export function setColours(on) { write(COLOURS_KEY, !!on); applyStudioLook(document.querySelector('.adm')); }

/** The two switches, shown under the studio text size (the Aa button). */
export function lookBox() {
  const box = h('div', { class: 'look-box' });
  const draw = () => { box.textContent = '';
    const ls = listStyle(), co = coloursOn();
    const opt = (on, label, hint, act) => h('button', { type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', class: 'look-opt' + (on ? ' on' : ''), onclick: () => { act(); draw(); } }, h('b', { text: label }), h('small', { text: hint }));
    box.append(h('p', { class: 'find-h', text: 'Lists of pages, pop-ups, flows, saved sections…' }),
      h('div', { class: 'look-opts', role: 'radiogroup', 'aria-label': 'How lists are shown' },
        opt(ls === 'drop', 'Dropdown', 'One row above the editor; the editor gets the full width', () => setListStyle('drop')),
        opt(ls === 'side', 'List on the left', 'The whole list beside the editor (phones always use the dropdown)', () => setListStyle('side'))),
      h('p', { class: 'find-h', text: 'Colour for each studio area' }),
      h('div', { class: 'look-opts', role: 'radiogroup', 'aria-label': 'Area colours' },
        opt(co, 'On', 'Content blue, Design violet, Saved sections green, Library yellow…', () => setColours(true)),
        opt(!co, 'Off', 'One accent colour everywhere', () => setColours(false))),
      h('div', { class: 'look-swatches', 'aria-hidden': 'true' }, ...AREA_COLOURS.map(([g, l]) => h('span', { 'data-g': g, title: l }, h('i'), l))));
  };
  draw(); return box;
}

/* ---------- the dropdown list (used by masterDetail in admin.js) ---------- */
/** The next or previous item, wrapping around; null when there is nothing to move to. */
export function stepItem(ids, cur, dir) {
  if (!ids.length) return null;
  const i = ids.indexOf(cur);
  if (i < 0) return ids[dir < 0 ? ids.length - 1 : 0];
  if (ids.length === 1) return null;
  return ids[(i + (dir < 0 ? -1 : 1) + ids.length) % ids.length];
}

/** Close any open dropdown list when the editor taps elsewhere or presses Escape. */
if (typeof document !== 'undefined') {
  const closeAll = except => document.querySelectorAll('.md-dd.open').forEach(l => { if (l !== except) l._close?.(); });
  document.addEventListener('pointerdown', e => { const t = e.target; closeAll(t && t.closest ? t.closest('.md-dd') : null); }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { const o = document.querySelector('.md-dd.open'); if (o) { o._close?.(); o.querySelector('.md-head')?.focus(); } return; }
    /* arrows move through the open list: from the filter box into the rows, and row to row */
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const t = e.target, l = t && t.closest && t.closest('.md-dd.open'); if (!l) return;
    const rows = [...l.querySelectorAll('.md-rows .li')]; if (!rows.length) return;
    const i = rows.indexOf(t);
    if (i < 0 && !t.classList.contains('md-find') && !t.classList.contains('md-head')) return;
    e.preventDefault();
    const n = i < 0 ? (e.key === 'ArrowDown' ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)));
    rows[n].focus();
  });
}
