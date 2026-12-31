/* ================= MATERIALS AND FINISHES EXPLORER (section "materials", V04) · MODEL =================
   Pure (no DOM; tested in tests/materials.test.ts). Every word comes from the editor: the section never invents a
   material, a property or a claim. sec.items = [{ title, text, media, uses:[strings], facts:[strings "Label: value"],
   services:[category ids], action, hidden }]. Visitors filter by "use" chips (e.g. Outdoor, Shop windows) and open one
   material to see its facts and the services that use it. */

const str = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.en || v.ar || '' : '');
const key = (v) => str(v).trim().toLowerCase();

/** The materials visitors can see (hidden ones and ones with no name left out). */
export const shownMaterials = (sec) => (Array.isArray(sec && sec.items) ? sec.items : []).filter((x) => x && !x.hidden && str(x.title).trim());

/** The filter chips: every "use" in the order first met, with how many materials have it. Same words (any case) join. */
export function materialFilters(items) {
  const out = [], at = new Map();
  (items || []).forEach((it) => (Array.isArray(it.uses) ? it.uses : []).forEach((u) => {
    const k = key(u); if (!k) return;
    if (at.has(k)) { const f = out[at.get(k)]; if (!f.items.includes(it)) { f.items.push(it); f.count++; } return; }
    at.set(k, out.length); out.push({ key: k, label: u, count: 1, items: [it] });
  }));
  return out.map(({ items: _i, ...f }) => f);
}

/** Materials that have a use (empty use = all of them). */
export function filterMaterials(items, use) {
  const k = key(use);
  return k ? (items || []).filter((it) => (Array.isArray(it.uses) ? it.uses : []).some((u) => key(u) === k)) : (items || []).slice();
}

/** "Thickness: 3 mm" → { label:"Thickness", value:"3 mm" }; a line without a colon is a plain point. Keeps {en,ar}. */
export function factPairs(facts) {
  const split = (s) => { const i = s.search(/[:：]/); return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : ['', s.trim()]; };
  return (Array.isArray(facts) ? facts : []).map((f) => {
    if (f && typeof f === 'object') {
      const en = split(String(f.en || '')), ar = split(String(f.ar || ''));
      return { label: en[0] || ar[0] ? { en: en[0], ar: ar[0] } : '', value: { en: en[1], ar: ar[1] } };
    }
    const [label, value] = split(String(f || ''));
    return { label, value };
  }).filter((f) => str(f.value) || str(f.label));
}

/** Studio check: what each material still lacks (picture, a line about it, uses). Never asks for numbers. */
export function materialGaps(sec) {
  return shownMaterials(sec).map((it) => ({ title: str(it.title), missing: [!it.media && 'picture', !str(it.text).trim() && 'a line about it', !(it.uses || []).some((u) => key(u)) && 'what it is good for'].filter(Boolean) }))
    .filter((r) => r.missing.length);
}

/** Drawn papers: a small CSS sheet shown on a card when it has no picture (item.paper), and the sheet of the 3D look. Purely decorative. */
export const PAPER_LOOKS = [['', 'None (plain tint)'], ['gloss', 'Gloss (shiny)'], ['matte', 'Matte (smooth, no shine)'], ['offset', 'Uncoated (writing paper)'], ['duplex', 'Duplex (white front, grey back)'],
  ['ivory', 'White card'], ['board', 'Thick board'], ['kraft', 'Kraft (brown)'], ['sticker', 'Sticker (peeling corner)'], ['news', 'Newsprint'],
  ['vinyl', 'Sticker vinyl'], ['banner', 'Banner'], ['mesh', 'Mesh banner'], ['canvas', 'Canvas'], ['foam', 'Foam board'], ['acrylic', 'Acrylic (clear edge)'],
  ['mlam', 'Finish: matte lamination'], ['glam', 'Finish: gloss lamination'], ['uv', 'Finish: spot gloss (UV)'], ['foil', 'Finish: gold foil'], ['silver', 'Finish: silver foil'], ['emboss', 'Finish: embossing']];
export const paperLook = (it) => (it && !it.media && PAPER_LOOKS.some(([k]) => k && k === it.paper) ? it.paper : '');
/** What a material's button does: its own action, else the section's one button for every material. */
export const materialAction = (sec, it) => { const ok = (a) => !!(a && a.type && a.type !== 'none'); return ok(it && it.action) ? it.action : ok(sec && sec.action) ? sec.action : null; };
