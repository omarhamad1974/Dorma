/* ================= SETS / BUNDLES (section "bundles") · MODEL =================
   Pure (no DOM; tested in tests/bundles.test.ts). A set is a curated group of products or services for one occasion
   (a welcome kit, a launch pack): a name, a picture, what is in it, an optional price line in the editor's own words
   (never worked out or invented) and a button. The set's name and its reference travel with the enquiry
   ("Set: Welcome kit (welcome-kit)"), so the team knows which one was asked about. Section keys: items
   [{ key, title, text, media, includes[], priceText, services[], action, buttonText, hidden }], includedLabel,
   columns 2|3, mediaRatio portrait|square, buttonText, action, briefHere, itemWord. Drawn by bundlesite.js. */

const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const str = (v) => P(v).trim();

export const BUNDLE_COLUMNS = [['3', 'Three across on computers'], ['2', 'Two across on computers']];
export const BUNDLE_RATIOS = [['portrait', 'Tall pictures'], ['square', 'Square pictures']];
export const bundleColumns = (sec) => (sec && String(sec.columns) === '2' ? 2 : 3);
export const bundleRatio = (sec) => (sec && sec.mediaRatio === 'square' ? 1 : 4 / 5);

const rowsOf = (sec) => (sec && Array.isArray(sec.items) ? sec.items.filter((it) => it && typeof it === 'object' && !it.hidden) : []);

/** The sets a visitor sees: not hidden and with a name. */
export const shownBundles = (sec) => rowsOf(sec).filter((it) => str(it.title) !== '');

/** What is in a set, as a list of short lines (empty lines left out). */
export const includedOf = (it) => (it && Array.isArray(it.includes) ? it.includes.map(str).filter(Boolean) : []);

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-+|-+$/g, '');
/** A set's reference: its own `key` when the editor typed one, else its English name (or Arabic when there is none), as a slug. */
export const bundleKey = (it) => {
  const title = it && it.title;
  return slug(str(it && it.key)) || slug(title && typeof title === 'object' ? str(title.en) || str(title.ar) : str(title));
};

/** Every shown set's reference, unique inside the section (a second "welcome-kit" becomes "welcome-kit-2"). Same order as shownBundles. */
export function bundleKeys(sec) {
  const seen = new Map();
  return shownBundles(sec).map((it) => {
    const base = bundleKey(it) || 'set'; const n = (seen.get(base) || 0) + 1; seen.set(base, n);
    return n === 1 ? base : base + '-' + n;
  });
}

/** The line that goes with the enquiry: "Set: Welcome kit (welcome-kit)". */
export const bundleNote = (sec, it, key) => (str(sec && sec.itemWord) || 'Set') + ': ' + str(it && it.title) + (key ? ' (' + key + ')' : '');

/** What a set's button does: its own action, else the section's one button for every set. */
export const bundleAction = (sec, it) => { const ok = (a) => !!(a && a.type && a.type !== 'none'); return ok(it && it.action) ? it.action : ok(sec && sec.action) ? sec.action : null; };

/** Sets the editor started but left empty of contents: [{ index, title }] (a reminder in the studio, not a rule). */
export const emptySets = (sec) => shownBundles(sec).map((it, index) => ({ index, title: str(it.title), empty: includedOf(it).length === 0 })).filter((s) => s.empty).map(({ index, title }) => ({ index, title }));
