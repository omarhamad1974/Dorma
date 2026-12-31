/* ================= "ONLY MARKED FOR THE WEBSITE": PICTURES PICKED BY HAND =================
   Library → Pictures for the website → "Only marked For the website, never others" (webmark.js strictMarked) also covers
   the pictures and videos picked by hand on pages, pop-ups, saved sections and flows. When the site is drawn, on a copy (the
   saved picks never change, so marking a file or choosing another option brings it straight back):
   - an unmarked picture is swapped for a marked one of the same kind from its own Library category (and the ones under
     it), one the site doesn't show yet when there is one; with none marked there, the place is left empty.
   - where the picture IS the content, another one would be wrong, so the place is only emptied: people in a Team, a Before
     and after, a material's swatch, a testimonial, a Photo grid's own photos (they have captions), phone-only pictures
     (the slide's main picture shows instead) and a video's cover.
   Left as they are: hand-added logos (Logo wall, Moving strip), News article covers, products, what a button opens,
   and presentations made for a client. Runs in site.js renderSite after applySmart. Pure; tests/markfill.test.ts. */
import { mediaUsage } from './data';
import { rulePool, LOGO_TYPES } from './smartfill';
import { isMarked, strictMarked } from './webmark';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** Sections whose pictures can't stand in for one another. */
const NO_SWAP = ['hotspots', 'team', 'beforeAfter', 'materials', 'quotes', 'gallery'];
const NO_SWAP_KEYS = ['mobileMedia', 'defaultMobileMedia', 'cover', 'poster'];
const SKIP_KEYS = ['id', 'action', 'autoPics', 'smartIds', 'type', 'target'];
const LISTS = ['pages', 'modals', 'blocks', 'flows'];

/**
 * @param {any} cfg the settings, after the services tree and Auto pictures are worked out
 * @returns {{ cfg: any, held: Map<string, string[]> }} the copy to draw, and each unmarked file kept off the site with
 *   what took its place ("" = left empty) per place. The same cfg and an empty map when the rule isn't on.
 */
export function holdUnmarked(cfg) {
  const held = new Map();
  if (!isObj(cfg) || cfg.__proposal || !strictMarked(cfg)) return { cfg, held };
  const bad = new Map((cfg.media || []).filter((m) => m && m.id && (m.kind === 'image' || m.kind === 'video') && !isMarked(m)).map((m) => [m.id, m]));
  if (!bad.size) return { cfg, held };
  const used = new Set(mediaUsage(cfg).keys()), taken = new Set();
  const swapFor = (m) => {
    if (!m.category) return '';
    const pool = rulePool(cfg, { cats: [m.category], kinds: m.kind });
    const rank = (x) => (taken.has(x.id) ? 2 : 0) + (used.has(x.id) ? 1 : 0);
    const best = pool.reduce((a, x) => (!a || rank(x) < rank(a) ? x : a), null);
    if (!best) return ''; taken.add(best.id); return best.id;
  };
  const replace = (id, swap) => { const to = swap ? swapFor(bad.get(id)) : ''; held.set(id, [...(held.get(id) || []), to]); return to; };
  const walk = (v, swap) => {
    if (Array.isArray(v)) {
      if (!v.some((x) => typeof x === 'string' && bad.has(x))) return v.map((x) => walk(x, swap));
      const out = []; // a plain list of pictures (a pop-up's): no gaps and no picture twice
      v.forEach((x) => { const y = typeof x === 'string' && bad.has(x) ? replace(x, swap) : x; if (y && (y === x || (!v.includes(y) && !out.includes(y)))) out.push(y); });
      return out;
    }
    if (!isObj(v)) return v;
    let sw = swap; const out = {};
    if (LOGO_TYPES.includes(v.type)) sw = null; else if (NO_SWAP.includes(v.type)) sw = false;
    Object.keys(v).forEach((k) => {
      const x = v[k];
      if (SKIP_KEYS.includes(k) || k.endsWith('Auto') || (sw === null && k === 'items')) out[k] = x;
      else if (typeof x === 'string') out[k] = bad.has(x) ? replace(x, sw !== false && !NO_SWAP_KEYS.includes(k)) : x;
      else out[k] = walk(x, sw === null ? true : sw);
    });
    return out;
  };
  const out = { ...cfg };
  LISTS.forEach((k) => { if (Array.isArray(cfg[k])) out[k] = walk(cfg[k], true); });
  if (Array.isArray(cfg.branches)) out.branches = walk(cfg.branches, false); // a branch's own photo: never swapped for another place
  return { cfg: held.size ? out : cfg, held };
}
/** The settings as the site draws them under "Only marked". */
export const applyMarkedOnly = (cfg) => holdUnmarked(cfg).cfg;
