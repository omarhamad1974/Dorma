/* ================= A NEW SITE FROM A FILE, OR WITH PARTS FROM DORMA X =================
   Pure (tests/newsite.test.ts); the windows are in newsitepanel.js and the New site steps in sitespanel.js.
   readSiteFile: a site's file (Download a copy, a backup or a downloaded version) as a site that can be made.
   startWith: a site just made from a kit takes its company's fact sheet and services of Dorma X; lists with made-up
   "Service 1, Service 2" entries then show the real services. joinSystem: a site that holds the same services already
   follows Dorma X from then on, without a word of it changed. */
import { readBackup } from './backup';
import { sizeKB, siteIdFrom } from './sitekits';
import { applySheet, parseSheet, sheetChanges } from './factsheet';
import { hasTaken, linkOwn, sameHere, take } from './fromsystem';

const arr = (v) => (Array.isArray(v) ? v : []);
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));

/** { ok, error } or { ok, cfg, name, id, pages, files, kb }. `taken` = addresses in use. */
export function readSiteFile(text, taken = []) {
  const r = readBackup(text); if (!r.ok) return { ok: false, error: r.error };
  const cfg = r.draft, name = P(cfg.site.brand).trim() || P(r.site).trim(), pages = cfg.pages.filter(Boolean).length, kb = sizeKB(cfg);
  if (!pages) return { ok: false, error: 'This file has no pages in it.' };
  if (kb > 4000) return { ok: false, error: 'This site is too large (' + kb + ' KB).' };
  return { ok: true, cfg, name: name || 'New site', id: siteIdFrom(name || 'site', taken), pages, files: arr(cfg.media).filter((m) => m && m.kind !== 'scene').length, kb };
}

/** What a fact sheet file says, for the New site steps: { got, count } or null when nothing in it is known. */
export function readSheet(text) { const got = parseSheet(text), count = Object.keys(got.parts).length + Object.keys(got.numbers).length; return count ? { got, count } : null; }

const made = (sec) => sec && sec.source === 'pick' && arr(sec.items).length > 0 && arr(sec.items).every((i) => /^\[Service\b/.test(P(i && i.title)));
/** Lists whose entries are all "[Service …]" show the services tree instead. Returns how many. */
export function useServices(cfg) {
  const roots = arr(cfg.categories).filter((c) => c && c.kind === 'service' && !c.parent), top = roots.length === 1 && arr(cfg.categories).some((c) => c && c.parent === roots[0].id) ? roots[0].id : ''; let n = 0;
  if (!roots.length) return 0;
  arr(cfg.pages).forEach((p) => arr(p && p.sections).forEach((s) => { if (!made(s)) return; s.source = 'tree'; s.category = top; s.items = []; n++; }));
  return n;
}
/** Changed in place. ids = services and folders of Dorma X; sheet = readSheet(…).got.
    @param {any} cfg @param {any} sys @param {{ ids?: Iterable<string>, words?: boolean, writer?: boolean, sheet?: any }} o */
export function startWith(cfg, sys, { ids = [], words = true, writer = true, sheet = null } = {}) {
  if (sheet) applySheet(cfg, sheetChanges(cfg, sheet));
  const got = sys && [...ids].length ? take(cfg, sys, { ids, words, writer }) : null;
  return { taken: got, lists: got ? useServices(cfg) : 0 };
}
/** Returns what linkOwn did, or null when there is nothing to tie. */
export function joinSystem(cfg, sys) { return sys && !hasTaken(cfg) && sameHere(cfg, sys).length ? linkOwn(cfg, sys) : null; }
