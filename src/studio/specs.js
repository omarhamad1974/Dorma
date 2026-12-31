/* ================= SPECIFICATIONS (section "specs") · MODEL =================
   Pure (no DOM; tested in tests/specs.test.ts). A list of label and value rows for technical capabilities, machine
   or material facts, sizes, what is included. Only what the editor typed is shown: a row without both a label and a
   value is left out of the site (and listed by specGaps for the studio), so no empty or invented figure ever appears.
   The section is drawn by specssite.js. Section keys: items [{ label, value, note, hidden }], mode rows|cards,
   columns 1|2 (rows only). */

const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const has = (v) => P(v).trim() !== '';

/** The two looks (studio select options). */
export const SPEC_MODES = [['rows', 'Rows: the label on one side, the value on the other'], ['cards', 'Cards: the value big, its label under it']];
export const SPEC_COLUMNS = [['1', 'One column'], ['2', 'Two columns on computers']];

export const specMode = (sec) => (sec && sec.mode === 'cards' ? 'cards' : 'rows');
/** 1 or 2; cards fill the width by themselves, so this only matters for rows. */
export const specColumns = (sec) => (sec && String(sec.columns) === '2' ? 2 : 1);

const rowsOf = (sec) => (sec && Array.isArray(sec.items) ? sec.items.filter((r) => r && typeof r === 'object' && !r.hidden) : []);

/** The rows a visitor sees: not hidden, with both a label and a value. */
export const shownSpecs = (sec) => rowsOf(sec).filter((r) => has(r.label) && has(r.value));

/** Rows the editor started but did not finish (one of label or value is missing): [{ index, row, missing: 'label'|'value' }]. */
export function specGaps(sec) {
  return rowsOf(sec).map((row, index) => ({ index, row, missing: !has(row.label) && !has(row.value) ? 'both' : !has(row.label) ? 'label' : !has(row.value) ? 'value' : '' }))
    .filter((g) => g.missing && g.missing !== 'both'); // a completely empty row is just an unused line, not a gap
}

/** A value still written as a placeholder such as [To be supplied by Dorma] (studio reminder before Publish). */
export const isPlaceholder = (v) => /^\s*\[[^\]]+\]\s*$/.test(P(v));
export const placeholderRows = (sec) => rowsOf(sec).filter((r) => isPlaceholder(r.value) || isPlaceholder(r.label)).length;
