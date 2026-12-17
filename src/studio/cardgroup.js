/* ================= CARDS IN A GROUP: WHERE THEY SIT AND HOW TALL THEY ARE =================
   Every section that shows several cards in a grid (Services cards and tabs, the new Services designs, Cards, Card grid,
   Team, Steps, Blog, Catalog) has two settings, whatever the design:
   - Cards sit (sec.cardAlign): "start" (the default, as before), "center" or "end". It matters when the last row is not full
     (5 cards in 3 columns, or 2 cards where 4 would fit): the cards that are there sit in the middle or at the end of the row.
   - Card heights (sec.cardHeight): "" or "same" = every card as tall as the tallest, whatever its text (automatic, the default);
     "own" = each card as tall as its own content.
   The height is CSS (cardgroup.css). The sitting is a few lines of script: the grid is measured, and when the last row is not full its
   cards are placed on a grid with twice as many tracks (each card spans two), shifted by half the empty space (centre) or all of it (end).
   Rules are pure here so tests can import them. */
import './cardgroup.css';

/** The grids this applies to (a section can have more than one: one per tab or group). */
export const CARD_GRIDS = '.sv-cgrid,.sv-wgrid,.grid-cards,.bk-cards,.bk-team,.bk-steps';
export const ALIGNS = ['start', 'center', 'end'];

/** @param {object} sec @returns {{ align: 'start'|'center'|'end', same: boolean }} */
export function cardGroupOpts(sec) {
  const s = sec || {};
  return { align: ALIGNS.includes(s.cardAlign) ? s.cardAlign : 'start', same: s.cardHeight !== 'own' };
}

/**
 * Where the cards of the last, partly empty row start, on a grid of twice as many tracks as columns (each card spans two).
 * @param {number} count cards shown  @param {number} cols columns now  @param {string} align
 * @returns {Array<{ index: number, col: number }>} col is the first track (1-based); empty when nothing has to move
 */
export function lastRowPlan(count, cols, align) {
  if (!(count > 0) || !(cols > 1) || !ALIGNS.includes(align) || align === 'start') return [];
  const r = count % cols; if (!r) return [];
  const free = cols - r, shift = align === 'center' ? free : 2 * free; // tracks: a card is two, so half the free cards is `free` tracks
  const first = count - r;
  return Array.from({ length: r }, (_, k) => ({ index: first + k, col: shift + 2 * k + 1 }));
}

const shown = (k) => !k.hidden && getComputedStyle(k).display !== 'none';

/** Called for every section when it is built (site.js decorateSection). */
export function applyCardGroup(sec, el) {
  const { align, same } = cardGroupOpts(sec);
  const grids = [...el.querySelectorAll(CARD_GRIDS)]; if (!grids.length) return;
  grids.forEach((g) => g.classList.add(same ? 'cg-same' : 'cg-own'));
  if (align === 'start') return;
  grids.forEach((grid) => {
    let lastW = -1;
    const run = () => {
      grid.style.gridTemplateColumns = ''; [...grid.children].forEach((k) => { k.style.gridColumn = ''; }); // measure the grid as the design draws it
      if (el.hasAttribute('data-dl-bento')) return; // a bento grid (desklayout.js) has its own columns and spans
      if (!grid.clientWidth) return; // not on screen (a closed tab): measured again when it shows
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
      const kids = [...grid.children].filter(shown);
      const plan = lastRowPlan(kids.length, cols, align); if (!plan.length) return;
      grid.style.gridTemplateColumns = 'repeat(' + cols * 2 + ',minmax(0,1fr))';
      kids.forEach((k) => { k.style.gridColumn = 'span 2'; });
      plan.forEach(({ index, col }) => { kids[index].style.gridColumn = col + ' / span 2'; });
    };
    if (typeof ResizeObserver === 'undefined') { run(); return; }
    new ResizeObserver(() => { const w = grid.clientWidth; if (w === lastW) return; lastW = w; run(); }).observe(grid);
    el.addEventListener('click', () => setTimeout(run, 60)); el.addEventListener('change', () => setTimeout(run, 60)); // filter buttons hide cards
  });
}
