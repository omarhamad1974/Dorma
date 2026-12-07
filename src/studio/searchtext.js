/* ================= STUDIO SEARCH · FORGIVING MATCHING =================
   Shared by the studio search (navmodel.js searchFind: phone Start, voice) and Find on a tab (comfort.js).
   - foldText: one spelling for matching. Lower case, accents gone, and Arabic letter forms made the same
     (أ إ آ ٱ → ا, ى → ي, ة → ه, ؤ → و, ئ → ي, no harakat or tatweel, Arabic digits → 0-9), with a leading
     ال / وال / بال / فال / كال / لل taken off each word, so "الخدمات" finds "خدمات".
   - fuzzyFind: Fuse.js over a list, for typos ("logoo", "colr", "gallary"). Every word must match somewhere,
     each one allowing a small spelling slip. Used only after exact matching, as a second pass, so exact
     results always come first. The Fuse index is built once per list and kept while the list lives. */
import Fuse from 'fuse.js';

const AR_MAP = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي', 'ک': 'ك', 'ی': 'ي' };
const AR_PREFIX = /^(?:وال|بال|فال|كال|ال|لل)(?=[ء-ي]{2,})/;

/** Text in the one spelling used for matching, English and Arabic. */
export function foldText(s) {
  return String(s == null ? '' : s).toLowerCase()
    .replace(/[أإآٱىةؤئکی]/g, c => AR_MAP[c])
    .normalize('NFKD')
    .replace(/[̀-ͯؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, ' ').trim()
    .split(' ').map(w => w.replace(AR_PREFIX, '')).join(' ');
}

/* Characters Fuse's extended search reads as commands; people never mean them as such here. */
const cleanQuery = q => foldText(q).replace(/[!'^=$|"]/g, ' ').replace(/\s+/g, ' ').trim();

const cache = new WeakMap();
/**
 * Fuzzy matches from `list`, best first.
 * @param keys  [{ name, weight, get(item) }]: the text of each key (folded here).
 * @param opts  { threshold, limit }
 */
export function fuzzyFind(list, q, keys, opts = {}) {
  const query = cleanQuery(q);
  if (!list || !list.length || query.replace(/ /g, '').length < 3) return [];
  const sig = keys.map(k => k.name).join('|') + '|' + (opts.threshold ?? 0.34);
  let byKeys = cache.get(list); if (!byKeys) cache.set(list, byKeys = new Map());
  let fuse = byKeys.get(sig);
  if (!fuse) {
    fuse = new Fuse(list, {
      keys: keys.map(k => ({ name: k.name, weight: k.weight || 1, getFn: x => foldText(k.get ? k.get(x) : x[k.name]) })),
      threshold: opts.threshold ?? 0.34, ignoreLocation: true, useExtendedSearch: true, includeScore: true, minMatchCharLength: 2, shouldSort: true
    });
    byKeys.set(sig, fuse);
  }
  /* Words of one or two letters cannot carry a typo safely: keep them as exact parts. */
  const words = query.split(' ').map(w => w.length < 3 ? "'" + w : w).join(' ');
  return fuse.search(words, { limit: opts.limit || 30 }).map(r => r.item);
}
