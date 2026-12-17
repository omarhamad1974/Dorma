/* ================= STUDIO › COMBINE EDITS FROM TWO DEVICES (pure) =================
   When a save is refused because another device saved the draft first, the studio has three copies:
   - base:   the draft as this window last saved or loaded it,
   - mine:   the draft in this window now (base + my edits),
   - theirs: the draft in the database now (base + the other device's edits).
   merge3 keeps both sets of edits when they touch different things. Only when both changed the same thing
   (the same text, the same setting, the same picture, one deleted what the other edited) is it a clash:
   then the studio asks, as before. Lists whose entries carry an id (pages, sections, items, Library…) are
   combined entry by entry, so adding a section here and changing another one on the phone is not a clash.
   patchInPlace then writes the result into the open draft without replacing its objects, so the panel that is
   open keeps working on the same objects. */

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const NONE = undefined;

/** Deep equality for JSON data (key order does not matter). */
export function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) { if (!Array.isArray(b) || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false; return true; }
  if (isObj(a)) {
    if (!isObj(b)) return false;
    const ka = Object.keys(a).filter((k) => a[k] !== undefined), kb = Object.keys(b).filter((k) => b[k] !== undefined);
    if (ka.length !== kb.length) return false;
    for (const k of ka) if (!same(a[k], b[k])) return false;
    return true;
  }
  return Number.isNaN(a) && Number.isNaN(b);
}

/** A list whose entries are all objects with their own, different id. */
function idList(a) {
  if (!Array.isArray(a)) return false;
  const seen = new Set();
  for (const x of a) {
    if (!isObj(x) || x.id == null || x.id === '') return false;
    const k = typeof x.id + ':' + x.id; if (seen.has(k)) return false; seen.add(k);
  }
  return true;
}
const key = (x) => typeof x.id + ':' + x.id;

/** The order of a list, by the ids that are in `keep`. */
const orderOf = (list, keep) => list.map(key).filter((k) => keep.has(k));

/**
 * Combine two sets of edits made from the same starting point.
 * @returns {{ value: any, clashes: string[] }} value is the combined data; for a clash it holds "mine" at that place.
 */
export function merge3(base, mine, theirs, path = '') {
  const clashes = [];
  const value = m3(base, mine, theirs, path, clashes);
  return { value, clashes };
}

function m3(base, mine, theirs, path, clashes) {
  if (same(mine, theirs)) return mine;
  if (same(base, mine)) return theirs;
  if (same(base, theirs)) return mine;
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {};
    const out = {};
    const keys = new Set([...Object.keys(mine), ...Object.keys(theirs), ...Object.keys(b)]);
    for (const k of keys) {
      const v = m3(b[k], mine[k], theirs[k], path ? path + '.' + k : k, clashes);
      if (v !== NONE) out[k] = v;
    }
    return out;
  }
  if (idList(mine) && idList(theirs) && (base == null || idList(base))) return mergeList(base || [], mine, theirs, path, clashes);
  clashes.push(path || '(everything)');
  return mine;
}

function mergeList(base, mine, theirs, path, clashes) {
  const B = new Map(base.map((x) => [key(x), x])), M = new Map(mine.map((x) => [key(x), x])), T = new Map(theirs.map((x) => [key(x), x]));
  const merged = new Map();
  for (const k of new Set([...B.keys(), ...M.keys(), ...T.keys()])) {
    const label = path + '[' + String((M.get(k) || T.get(k) || B.get(k)).id) + ']';
    const v = m3(B.get(k), M.get(k), T.get(k), label, clashes);
    if (v !== NONE) merged.set(k, v);
  }
  /* The order: whoever moved entries wins; both moving them differently is a clash (mine is kept). */
  const keep = new Set(merged.keys());
  const common = new Set([...keep].filter((k) => M.has(k) && T.has(k)));
  const bo = orderOf(base, common).join('|'), mo = orderOf(mine, common).join('|'), to = orderOf(theirs, common).join('|');
  let lead = mine, other = theirs;
  if (mo === bo && to !== bo) { lead = theirs; other = mine; }
  else if (mo !== bo && to !== bo && mo !== to) clashes.push(path + ' (order)');
  const ids = orderOf(lead, keep);
  /* entries only the other side has go in after the entry before them on that side */
  const oth = other.map(key);
  oth.forEach((k, i) => {
    if (!keep.has(k) || ids.includes(k)) return;
    let at = 0;
    for (let j = i - 1; j >= 0; j--) { const p = ids.indexOf(oth[j]); if (p >= 0) { at = p + 1; break; } }
    ids.splice(at, 0, k);
  });
  return ids.map((k) => merged.get(k));
}

/**
 * Make `target` equal to `src` while keeping its objects (and the objects of lists with ids) where they stay.
 * Returns target, or src when the two cannot be patched (different kinds).
 */
export function patchInPlace(target, src) {
  if (isObj(target) && isObj(src)) {
    Object.keys(target).forEach((k) => { if (!(k in src)) delete target[k]; });
    Object.keys(src).forEach((k) => { target[k] = patchInPlace(target[k], src[k]); });
    return target;
  }
  if (Array.isArray(target) && Array.isArray(src)) {
    const old = idList(target) && idList(src) ? new Map(target.map((x) => [key(x), x])) : null;
    const next = src.map((x, i) => old ? (old.has(key(x)) ? patchInPlace(old.get(key(x)), x) : x) : patchInPlace(target[i], x));
    target.length = 0; next.forEach((x) => target.push(x));
    return target;
  }
  return src;
}

/** A clash place in words for people: "pages › home › sections › hero › title". */
export function clashText(path) {
  return String(path || '').replace(/\[([^\]]+)\]/g, ' › $1').replace(/\./g, ' › ').replace(/^ › /, '');
}
