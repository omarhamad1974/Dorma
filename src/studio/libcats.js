/* ================= LIBRARY CATEGORIES =================
   Pure helpers behind Library › Categories: add, rename, reorder, hide and remove.
   A category's id never changes once made. Library items, blog posts, Blog sections and the Social settings store
   the id, and a GitHub folder is named after it, so renaming changes only the label and nothing on the site breaks.
   Removing a category moves everything that names it to another one first, and remembers the move in
   cfg.catMoved ({ removedId: newId or "" }) so files later found in its old GitHub folder go to the new category
   instead of bringing the old one back. Every removal returns an undo. */

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const labelOf = c => { const l = c && c.label; return typeof l === "string" ? l : isObj(l) ? (l.en || l.ar || "") : ""; };
/** Kinds with a default category when nothing better is known (kept in step with KIND_CATEGORY in data.js). */
const KIND_HOME = { image:"content", video:"content", scene:"backgrounds", article:"articles", pdf:"documents", audio:"music" };

/** A folder-safe id from a label: lower case latin letters, digits and dashes. Arabic-only labels give "". */
function catSlug(s) {
  return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}

/** Every place in the site settings that names category `id`, as [object, key] pairs (the category list itself is left out). */
function catRefs(cfg, id) {
  const out = [], seen = new Set();
  const walk = (v, parentKey) => {
    if (!v || typeof v !== "object" || seen.has(v)) return; seen.add(v);
    if (Array.isArray(v)) { v.forEach(x => walk(x, "")); return; }
    for (const k of Object.keys(v)) {
      const x = v[k];
      if (typeof x === "string") { if (x === id && (k === "category" || parentKey === "categories")) out.push([v, k]); }
      else walk(x, k);
    }
  };
  Object.keys(cfg || {}).forEach(k => { if (k !== "categories" && k !== "catMoved") walk(cfg[k], k); });
  return out;
}

/** How much uses a category: library items, blog posts, and other places (Blog sections, Social settings). */
function catUse(cfg, id) {
  const media = (cfg.media || []).filter(m => m && m.category === id).length;
  const posts = (cfg.posts || []).filter(p => p && p.category === id).length;
  const other = catRefs(cfg, id).length - media - posts;
  return { media, posts, other, total: media + posts + other };
}

/** Adds a category from a name (text or {en,ar}). Returns its new id, or "" when the name is empty or already used. */
function addCategory(cfg, label) {
  cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : [];
  const name = typeof label === "string" ? label.trim() : isObj(label) ? { en: String(label.en || "").trim(), ar: String(label.ar || "").trim() } : "";
  const en = typeof name === "string" ? name : name.en || name.ar;
  if (!en) return "";
  if (cfg.categories.some(c => labelOf(c).trim().toLowerCase() === en.toLowerCase())) return "";
  const base = catSlug(typeof name === "string" ? name : name.en) || "category";
  let id = base, n = 2;
  while (cfg.categories.some(c => c && c.id === id)) id = base + "-" + (n++);
  cfg.categories.push({ id, label: name });
  if (isObj(cfg.catMoved)) delete cfg.catMoved[id]; // made again: its GitHub folder counts once more
  return id;
}

/** Moves a category up (-1) or down (+1) in the list, or to an index with {to}. Returns true when it moved. */
function moveCategory(cfg, id, delta, { to } = {}) {
  const L = cfg.categories || [], i = L.findIndex(c => c && c.id === id);
  if (i < 0) return false;
  const j = to != null ? Math.max(0, Math.min(L.length - 1, to)) : i + delta;
  if (j < 0 || j >= L.length || j === i) return false;
  const [c] = L.splice(i, 1); L.splice(j, 0, c); return true;
}

/** Hides or shows a category in the studio's lists. Its items stay where they are and keep working on the site. */
function setCategoryHidden(cfg, id, hidden) {
  const c = (cfg.categories || []).find(x => x && x.id === id);
  if (!c) return false;
  if (hidden) c.hidden = true; else delete c.hidden;
  return true;
}

/**
 * Removes a category. When anything uses it, `to` (another category's id) is required and everything moves there.
 * Returns { ok, moved, undo } or { ok:false, why }.
 */
function removeCategory(cfg, id, to = "") {
  const L = cfg.categories || [], i = L.findIndex(c => c && c.id === id);
  if (i < 0) return { ok: false, why: "missing" };
  const refs = catRefs(cfg, id);
  if (refs.length && (!to || to === id || !L.some(c => c && c.id === to))) return { ok: false, why: "needs-target", count: refs.length };
  const cat = L[i];
  cfg.catMoved = isObj(cfg.catMoved) ? cfg.catMoved : {};
  const hadMoved = Object.prototype.hasOwnProperty.call(cfg.catMoved, id), prevMoved = cfg.catMoved[id];
  // Earlier removals that pointed here now point on to the new home, so old folders keep a home
  const chained = Object.keys(cfg.catMoved).filter(k => cfg.catMoved[k] === id);
  refs.forEach(([o, k]) => { o[k] = to; });
  chained.forEach(k => { cfg.catMoved[k] = to; });
  L.splice(i, 1);
  cfg.catMoved[id] = to;
  const undo = () => {
    refs.forEach(([o, k]) => { o[k] = id; });
    chained.forEach(k => { cfg.catMoved[k] = id; });
    if (hadMoved) cfg.catMoved[id] = prevMoved; else delete cfg.catMoved[id];
    if (!L.some(c => c && c.id === id)) L.splice(Math.min(i, L.length), 0, cat);
  };
  return { ok: true, moved: refs.length, undo };
}

/** The category for a file found in a GitHub folder: the folder's own category, or where it moved when removed. */
function folderCategory(cfg, folder, kind) {
  const moved = isObj(cfg.catMoved) ? cfg.catMoved : {};
  let id = folder || "", hops = 0;
  while (id && Object.prototype.hasOwnProperty.call(moved, id) && hops++ < 20) id = moved[id];
  return id || KIND_HOME[kind] || "content";
}

/** Should Check GitHub add this folder as a category? Not when it was removed in the studio. */
function folderWanted(cfg, folder) {
  return !(isObj(cfg.catMoved) && Object.prototype.hasOwnProperty.call(cfg.catMoved, folder));
}

/** Categories to offer in a list: the shown ones, plus `keep` (the current value) even when hidden. */
function shownCategories(cfg, keep = "") {
  return (cfg.categories || []).filter(c => c && (!c.hidden || c.id === keep));
}

export { catSlug, catRefs, catUse, addCategory, moveCategory, setCategoryHidden, removeCategory, folderCategory, folderWanted, shownCategories, labelOf };
