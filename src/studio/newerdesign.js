/* ================= NEWER DESIGNS (rules) =================
   Which sections still wear an older look although the studio has a newer design for them (fresh.js), and how to change
   over without touching a word or a picture.
   - newerFor(sec): the newer designs a section could wear, [] when it has none or the editor already chose to keep it.
   - A section remembers what was offered in `sec.freshSeen`, so the mark goes away when the old look is kept and comes
     back by itself when a later design is added to FRESH. Nothing to register for a new design.
   - bestFor(sec): the one to suggest first, from what the section holds.
   - waiting(cfg): every section that has one, page by page, then saved sections and My carousels.
   - wear / keepOld: change one section. Both only touch fresh, freshPaint and freshSeen.
   Pure, no DOM; tested in tests/newerdesign.test.ts. */
import { FRESH, freshOf } from './fresh';
import { isTest } from './testpage';

const arr = (v) => (Array.isArray(v) ? v : []);
const plain = (v) => String(v && typeof v === 'object' ? v.en || v.ar || '' : v || '').trim();

/* The designs that were there when the marks began (31 Dec 2026): a section already in one of them has seen all of these. */
const FIRST = {
  hero: ['split', 'frame'], about: ['giant'], division: ['panel'], services: ['bold'], imageText: ['layer'], features: ['blocks'],
  cards: ['solid', 'icons', 'posters', 'podium', 'tags'], gallery: ['stagger', 'wall', 'lead'], steps: ['bignum', 'stairs', 'years'], team: ['tall'],
  quotes: ['voice'], logoWall: ['tiles'], heroCarousel: ['poster'], faq: ['open', 'pads'], tabs: ['stage', 'doors'], blog: ['front'], contact: ['desk'],
  quote: ['desk'], planner: ['ideas'], related: ['next'], materials: ['samples'], article: ['read'], cta: ['block', 'ticket', 'line', 'burst'],
};

/** The newer designs this section could wear and hasn't been offered yet: [[key, name]]. `all` is FRESH (tests add to it). */
export function newerFor(sec, all = FRESH) {
  if (!sec || !all[sec.type]) return [];
  const seen = new Set([...arr(sec.freshSeen), ...(sec.fresh ? FIRST[sec.type] || [] : [])]);
  return all[sec.type].filter(([k]) => k !== sec.fresh && !seen.has(k) && (all !== FRESH || freshOf({ ...sec, fresh: k })));
}

const FIT = {
  hero: (s) => (s.layout === 'full' || s.height === 'full' ? 'frame' : 'split'),
  cards: (s) => { const i = arr(s.items); return i.some((x) => plain(x && x.price)) ? 'tags' : i.length && i.every((x) => x && x.icon && !x.media) ? 'icons' : i.some((x) => x && x.media) ? 'posters' : 'solid'; },
  gallery: (s) => (s.layout === 'masonry' ? 'wall' : s.layout === 'mosaic' ? 'lead' : 'stagger'),
  steps: (s) => (arr(s.items).length > 4 ? 'years' : 'bignum'),
  faq: (s) => (String(s.columns) === '2' ? 'pads' : 'open'),
  tabs: (s) => (/side|cards/.test(String(s.layout || '')) ? 'doors' : 'stage'),
  cta: () => 'block',
};
/** The newer design to suggest first, or ''. */
export function bestFor(sec, all = FRESH) {
  const list = newerFor(sec, all).map((x) => x[0]); if (!list.length) return '';
  const want = !sec.fresh && FIT[sec.type] ? FIT[sec.type](sec) : ''; return list.includes(want) ? want : list[0];
}
export const designName = (type, key) => ((FRESH[type] || []).find((x) => x[0] === key) || ['', ''])[1];

/** Puts a newer design on. The words, pictures, buttons and settings stay. */
export function wear(sec, design) {
  if (!sec || !(FRESH[sec.type] || []).some((x) => x[0] === design)) return false;
  sec.freshSeen = FRESH[sec.type].map((x) => x[0]); sec.fresh = design; return true;
}
/** Keeps the look it has: the mark goes until a later design comes. */
export function keepOld(sec) { if (sec && FRESH[sec.type]) sec.freshSeen = FRESH[sec.type].map((x) => x[0]); }

/** The sections of one page that have a newer design; a linked saved section counts where it is shown: [{ sec, saved }]. */
export function newerOn(cfg, page) {
  const saved = new Map([...arr(cfg && cfg.blocks).map((b) => [b && b.id, b && b.section]), ...arr(cfg && cfg.adCarousels).map((c) => [c && c.id, c])]);
  return arr(page && page.sections).map((s) => (s && s.type === 'block' ? { sec: saved.get(s.blockId), saved: s.blockId, at: s.id } : { sec: s, saved: '', at: s && s.id })).filter((x) => newerFor(x.sec).length);
}
/** Everything on the site with a newer design, in groups: [{ kind: 'page'|'saved', id, title, list }]. */
export function waiting(cfg) {
  const groups = arr(cfg && cfg.pages).filter((p) => p && !isTest(p)).map((p) => ({ kind: 'page', id: p.id, title: plain(p.title) || p.id, page: p, list: newerOn(cfg, p).filter((x) => !x.saved) }));
  const parts = [...arr(cfg && cfg.blocks).map((b) => b && b.section && { sec: b.section, saved: b.id, at: b.id, name: plain(b.name) }), ...arr(cfg && cfg.adCarousels).map((c) => c && { sec: c, saved: c.id, at: c.id, name: plain(c.name) })].filter((x) => x && newerFor(x.sec).length);
  if (parts.length) groups.push({ kind: 'saved', id: '', title: 'Saved sections and carousels', page: null, list: parts });
  return groups.filter((g) => g.list.length);
}
