/* ================= SHORTER SCREENS ON A PHONE =================
   Everything here keeps a phone editor from scrolling past what they are not using, and changes nothing on a computer:
   - PHONE_FOLDS: the groups of each tab that start folded on a phone (comfort.js folds them; opening one is remembered)
   - oneRow(): a wall of tiles (styles, palettes, templates) becomes one row to swipe, with "Show all"
   - tapRow(): a long row (a slide, a service) shows its name only; a tap opens it
   - dockPreview(): the preview comes first and stays in view, small, while the settings scroll under it
   Styles are in shortphone.css, all inside the phone media query. */
import './shortphone.css';
import { startsFolded } from './phonefolds';

export const PHONE = '(max-width:900px)';
/** Is the studio on a phone-sized screen now? */
export const phone = () => typeof matchMedia === 'function' && matchMedia(PHONE).matches;
export const foldedOnPhone = (panel, title) => phone() && startsFolded(panel, title);

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

const ROWS = new Map(); // key → { all, x }: kept while a tab redraws itself
/**
 * A grid of tiles as one row to swipe on a phone. Returns what to append instead of the grid.
 * @param {HTMLElement} grid
 * @param {string} key one name per place, so the row stays where it was after a redraw
 */
export function oneRow(grid, key) {
  const st = ROWS.get(key) || { all: false, x: null }; ROWS.set(key, st);
  const wrap = el('div', 'one-row'), n = grid.children.length;
  const b = el('button', 'btn sm one-row-b'); b.type = 'button';
  const draw = () => { wrap.classList.toggle('is-all', st.all); b.textContent = st.all ? 'Show one row' : 'Show all ' + n; b.setAttribute('aria-expanded', String(st.all)); };
  b.addEventListener('click', () => { st.all = !st.all; draw(); if (!st.all) wrap.scrollIntoView({ block: 'nearest' }); });
  grid.classList.add('one-row-g'); wrap.append(grid); if (n > 2) wrap.append(b); draw();
  requestAnimationFrame(() => {
    if (st.x == null) { const on = grid.querySelector(':scope > .on, :scope > * > .on'); if (on) grid.scrollLeft += on.getBoundingClientRect().left - grid.getBoundingClientRect().left - 12; } else grid.scrollLeft = st.x;
    grid.addEventListener('scroll', () => { st.x = grid.scrollLeft; }, { passive: true });
  });
  return wrap;
}

const OPENED = new WeakSet(); // the objects whose row is open, kept while a list redraws
/** A row that shows only its head on a phone until the head's title is tapped. thing: the object it edits. */
export function tapRow(row, title, thing) {
  const draw = () => { const open = OPENED.has(thing); row.classList.toggle('is-shut', !open); title.setAttribute('aria-expanded', String(open)); };
  const set = (open) => { if (open) OPENED.add(thing); else OPENED.delete(thing); draw(); };
  title.classList.add('tap-title'); title.setAttribute('role', 'button'); title.tabIndex = 0;
  const flip = () => { if (phone()) set(!OPENED.has(thing)); };
  title.addEventListener('click', flip);
  title.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  row._unshut = () => set(true); draw();
  return row;
}

/** The preview column of a maker: first and in view on a phone, small until it is tapped. stage: the box around the canvas. */
export function dockPreview(col, stage) {
  col.classList.add('mk-dock');
  const card = stage.closest('.card-a'); if (card && phone()) card.classList.add('fold'); // it has no title there, so nothing to fold it by
  const b = el('button', 'btn sm mk-dock-b'); b.type = 'button';
  const draw = () => { const big = col.classList.contains('is-big'); b.textContent = big ? 'Smaller' : 'Bigger'; b.setAttribute('aria-pressed', String(big)); };
  const flip = () => { col.classList.toggle('is-big'); draw(); };
  b.addEventListener('click', flip);
  stage.addEventListener('click', () => { if (phone()) flip(); });
  (stage.parentElement || col).append(b); draw();
}
