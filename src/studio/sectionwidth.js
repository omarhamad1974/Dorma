/* ================= SECTION WIDTH ON COMPUTERS =================
   How wide a section's content may get on a big screen (styles.css .wrap reads --wrap-w).
   Key `width` on theme.sections (every section) or on a section's own look sec.style (when it is set to Custom):
   - a number = the most px the content may take (640 to 2400), e.g. 900 for a narrow section
   - "full"   = no limit: the content runs edge to edge (the side margins stay)
   - "" / none = follow the level above (section → site → built-in 1320 px)
   Phones and small tablets are narrower than every choice, so they are never changed.
   Pure: no DOM. Tested in tests/sectionwidth.test.ts. */

/** The ready choices, widest first. The value is what is saved in `width`. */
export const WIDTHS = [
  ['full', 'Full width (edge to edge)'],
  [1600, 'Extra wide (1600 px)'],
  [1320, 'Wide (1320 px, normal)'],
  [1100, 'Medium (1100 px)'],
  [900, 'Narrow (900 px)'],
  [720, 'Very narrow (720 px)'],
];

const isNum = (v) => v !== '' && v != null && v !== true && v !== false && !isNaN(+v);
export const clampWidth = (v) => Math.max(640, Math.min(2400, Math.round(+v)));

/** The --wrap-w value for a saved width (null = remove the variable, so the level above applies). */
export function widthVar(w) {
  if (w === 'full') return 'none';
  return isNum(w) ? clampWidth(w) + 'px' : null;
}

/** Words for a saved width, for hints and the site style list. */
export function widthLabel(w, empty = 'Site default') {
  if (w === 'full') return WIDTHS[0][1];
  if (!isNum(w)) return empty;
  const px = clampWidth(w), hit = WIDTHS.find((x) => x[0] === px);
  return hit ? hit[1] : `Exact: ${px} px`;
}

/** Choices for a picker: the ready ones, plus the current exact width when it is not one of them.
    `inherit` adds a first "follow the site" choice (for one section). */
/** @param {any} current @param {{ inherit?: string | null }} [o] */
export function widthOptions(current, { inherit = null } = {}) {
  /** @type {any[][]} */ const out = inherit ? [['', inherit]] : [];
  out.push(...WIDTHS);
  if (isNum(current) && !WIDTHS.some((x) => x[0] === clampWidth(current))) out.push([+current, widthLabel(current)]);
  return out;
}

/** One width list with an "Exact width in px…" choice (Design → Spacing and layout, a section's Look).
    Which choice a saved width shows as: a ready one, "" (follow the site) or "exact" for any other number. */
/** @param {any} w */
export function widthChoice(w) {
  if (w === 'full') return 'full';
  if (!isNum(w)) return '';
  return WIDTHS.some((x) => x[0] === clampWidth(w)) ? String(clampWidth(w)) : 'exact';
}
/** The width to save when a choice is picked. "exact" keeps an exact number already there, else starts at 1200 px. */
/** @param {string} choice @param {any} current */
export function pickWidth(choice, current) {
  if (choice === 'exact') return widthChoice(current) === 'exact' ? clampWidth(current) : 1200;
  if (choice === 'full') return 'full';
  return isNum(choice) ? clampWidth(choice) : '';
}
