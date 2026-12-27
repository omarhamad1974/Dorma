/* ================= TABS THAT SHARE ONE PLACE =================
   Some tabs do one job together (making a post, checking the site, a list and its settings). The tab row shows them as
   one tab; inside it a row of chips switches between the parts. Each part keeps its own key, so links, search,
   permissions, workspaces and "Go there" still open the exact part (admin.js openPanel).
   Pure: no DOM, so tests/tabcombos.test.ts can check it. */

/** id, the tab's label, its parts [panel key, chip label] in order, and a one-line description for the tab. */
export const COMBOS = [
  { id: 'check', label: 'Site check', say: 'Everything that needs a look: problems, missing texts and missing pictures.',
    parts: [['health', 'Health check'], ['langcheck', 'Missing texts'], ['missing', 'Missing pictures']] },
  { id: 'deals', label: 'Clients and deals', say: 'Your clients and leads, and the board of deals from first talk to won.',
    parts: [['clients', 'People'], ['pipeline', 'Board']] },
  { id: 'messages', label: 'Messages', say: 'What visitors sent from the site\'s forms, and the form settings.',
    parts: [['inbox', 'Messages'], ['inboxSet', 'Contact form settings']] },
  { id: 'prices', label: 'Price requests', say: 'Prices asked from your team, and who receives them.',
    parts: [['rfq', 'Price requests'], ['rfqSet', 'Settings']] },
  { id: 'textIcons', label: 'Text and icons', say: 'Fonts, title and text sizes, and how every icon looks.',
    parts: [['text', 'Text'], ['iconLook', 'Icons']] },
  { id: 'cards', label: 'Cards and buttons', say: 'The small parts inside a section: cards, rows, linked items and buttons.',
    parts: [['cards', 'Cards'], ['buttons', 'Buttons']] },
  { id: 'header', label: 'Header, logo and menus', say: 'The header, its menu and button, the logo, the phone menu and WhatsApp.',
    parts: [['headerMenu', 'Header and menu'], ['logo', 'Logo'], ['bottomBar', 'Phone bottom menu'], ['waButton', 'WhatsApp button']] },
  { id: 'post', label: 'Make a post', say: 'One click, single posts and post pictures.',
    parts: [['socialQuick', 'One click'], ['social', 'Single post'], ['socialImage', 'Post pictures']] },
  { id: 'carousels', label: 'My carousels', say: 'Make a carousel once, then use it on pages, in videos and as swipe pictures.',
    parts: [['carouselLib', 'Carousels'], ['socialCarousel', 'Swipe pictures and PDF']] },
  { id: 'plan', label: 'Calendar and saved', say: 'When each post goes out, and everything you made, ready to reuse.',
    parts: [['socialCal', 'Posting calendar'], ['socialSaved', 'Saved work']] },
  { id: 'basics', label: 'Site basics', say: 'Name, languages, numbers, branches, Google, and your print prices.',
    parts: [['site', 'Name, languages and numbers'], ['branches', 'Branches'], ['seo', 'Google and sharing'], ['printCosts', 'Print prices']] },
  { id: 'videos', label: 'Videos', say: 'Ready video templates and the video maker.',
    parts: [['socialTemplates', 'Video templates'], ['socialVideo', 'Video maker']] },
  { id: 'campaign', label: 'Campaigns', say: 'Build a campaign, then see what each one brought in.',
    parts: [['campaigns', 'Campaign builder'], ['campaignResults', 'Campaign results']] },
];

const BY_PART = new Map(COMBOS.flatMap((c) => c.parts.map(([k]) => [k, c])));

/** The shared tab a panel key belongs to, or null. */
export function comboOf(key) { return BY_PART.get(key) || null; }

/**
 * The parts of a shared tab that this person can open (ok = tabOk).
 * @param {{ parts: string[][] }|null} combo
 * @param {(key: string) => boolean} [ok]
 * @returns {string[][]}
 */
export function partsShown(combo, ok = (_k) => true) { return combo ? combo.parts.filter(([k]) => ok(k)) : []; }

/**
 * The tab row for a list of panel keys: each shared tab once, where its first part stands.
 * @returns {{ key: string, label: string|null, combo: object|null, keys: string[] }[]}
 *   key: the part to open (the last one used, else the first allowed); label: null = the panel's own name.
 * @param {string[]} keys
 * @param {(key: string) => boolean} [ok]
 * @param {Record<string, string>} [last]
 */
export function tabRow(keys, ok = (_k) => true, last = {}) {
  const out = [], seen = new Set();
  (keys || []).filter(ok).forEach((k) => {
    const c = comboOf(k);
    if (!c) { out.push({ key: k, label: null, combo: null, keys: [k] }); return; }
    if (seen.has(c.id)) return;
    seen.add(c.id);
    const shown = partsShown(c, ok).map(([p]) => p).filter((p) => keys.includes(p));
    const key = shown.includes(last[c.id]) ? last[c.id] : shown[0];
    out.push({ key, label: shown.length > 1 ? c.label : null, combo: shown.length > 1 ? c : null, keys: shown });
  });
  return out;
}

/** Small headings over the tabs of an area with many of them: area → [heading, its panel keys]. */
export const TAB_HEADS = {
  content: [['Pages', ['pages', 'modals', 'flows']], ['Services', ['categories', 'needs']],
    ['Shop', ['shop', 'printForms', 'catalogues']], ['News', ['blog']], ['Set-up', ['site', 'branches', 'seo', 'printCosts', 'import']]],
};
/**
 * A tab row (or plain keys on phones) sorted under its headings. No headings for the area, or tabs under one heading
 * only (a workspace may show fewer): one group without a name. A tab no heading knows goes last, under More.
 * @template T
 * @param {string} area
 * @param {T[]} row
 * @param {(t: any) => string} [keyOf]
 * @returns {[string, T[]][]}
 */
export function tabHeads(area, row, keyOf = (t) => t.key) {
  const H = TAB_HEADS[area]; if (!H) return [['', row]];
  const out = H.map(([l, keys]) => [l, row.filter((t) => keys.includes(keyOf(t)))]);
  const rest = row.filter((t) => !H.some(([, keys]) => keys.includes(keyOf(t))));
  if (rest.length) out.push(['More', rest]);
  const full = out.filter((g) => g[1].length);
  return /** @type {any} */ (full.length > 1 ? full : [['', row]]);
}
