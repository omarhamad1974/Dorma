/* ================= SAVED SECTIONS INSIDE A FREE LAYOUT (rules) =================
   A Free layout box of kind "saved" shows one saved section (cfg.blocks) in its place: { kind:'saved', blockId }. The
   words and pictures stay in the saved section, so every tool that reads saved sections (missing texts, Library use,
   replace everywhere…) finds them and one edit changes every place.
   On the site the saved sections in use are drawn through the same steps as a page's own sections (services from the
   tree, automatic pictures, language): withInside() puts them on a helper page before those steps, takeInside() takes
   that page off again and leaves them in cfg.__inside {<saved section id>: section}. Drawn in freelayoutsite.js.
   Pure: no DOM, no imports. Tested in tests/insidebox.test.ts. */

/** The kinds of section that fit in a box. Full-width kinds (hero carousels, openings, site style parts…) are left out. */
export const INSIDE_TYPES = ['faq', 'accordion', 'contact', 'quote', 'brief', 'cards', 'features', 'steps', 'services', 'tabs', 'stats', 'quotes',
  'blog', 'slider3d', 'beforeAfter', 'marquee', 'gallery', 'bento', 'grid', 'logo', 'logoWall', 'photo', 'video', 'lottie', 'imageText', 'cta',
  'article', 'about', 'flowStrip', 'timeline', 'team', 'clients', 'branches', 'materials', 'related', 'shop'];
const OK = new Set(INSIDE_TYPES);
export const fitsInside = (sec) => !!sec && OK.has(sec.type);
/** What "Make a new one" offers in the box editor: [template or type, words]. */
export const INSIDE_NEW = [['faq', 'Accordion (questions and answers)'], ['contact', 'Contact form'], ['quote', 'Quote request form'], ['cards', 'Cards'],
  ['blog:slider', 'News slider'], ['slider3d', '3D slider'], ['beforeAfter', 'Before and after slider'], ['marquee', 'Moving strip'], ['gallery', 'Photo grid'], ['tabs', 'Tabs'], ['video', 'Video']];

const PAGE = '_inside';
const list = (v) => (Array.isArray(v) ? v : []);
/** The saved sections a Free layout section places. */
export const savedIn = (sec) => (sec && sec.type === 'freeLayout' ? list(sec.boxes).filter((b) => b && b.kind === 'saved' && b.blockId).map((b) => b.blockId) : []);
/** Every section that can hold boxes: [{ sec, kind, host }]. */
export function boxHosts(cfg) {
  const out = [], look = (l, kind, host) => list(l).forEach((sec) => { if (sec && sec.type === 'freeLayout') out.push({ sec, kind, host }); });
  list(cfg && cfg.pages).forEach((p) => p && look(p.sections, 'page', p));
  list(cfg && cfg.modals).forEach((m) => m && look(m.sections, 'modal', m));
  list(cfg && cfg.blocks).forEach((b) => b && look([b.section], 'saved', b));
  return out;
}
/** The settings with the saved sections that boxes use on a helper page (the input is not changed). */
export function withInside(cfg) {
  if (!cfg || cfg.__inside || !Array.isArray(cfg.pages)) return cfg;
  const ids = [...new Set(boxHosts(cfg).flatMap((h) => savedIn(h.sec)))]; if (!ids.length) return cfg;
  const sections = ids.map((id) => list(cfg.blocks).find((b) => b && b.id === id)).filter((b) => b && fitsInside(b.section) && !b.section.hidden).map((b) => ({ ...b.section, id: 'in-' + b.id, _in: b.id }));
  return { ...cfg, pages: [...cfg.pages, { id: PAGE, title: '', nav: false, sections }] };
}
/** Takes the helper page off again: its finished sections go to cfg.__inside. */
export function takeInside(cfg) {
  const p = cfg && Array.isArray(cfg.pages) ? cfg.pages.find((x) => x && x.id === PAGE) : null; if (!p) return cfg;
  return { ...cfg, pages: cfg.pages.filter((x) => x !== p), __inside: Object.fromEntries(list(p.sections).filter((s) => s && s._in).map((s) => [s._in, s])) };
}
