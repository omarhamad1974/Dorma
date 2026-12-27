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
      if (typeof x === "string") { if (x === id && (k === "category" || CAT_LISTS.has(parentKey))) out.push([v, k]); }
      else walk(x, k);
    }
  };
  Object.keys(cfg || {}).forEach(k => { if (k !== "categories" && k !== "catMoved" && k !== "products") walk(cfg[k], k); });
  /* Shop products keep their category under "type" (it used to be a product type of the Shop's own) */
  (cfg && Array.isArray(cfg.products) ? cfg.products : []).forEach(p => { if (isObj(p)) { if (p.type === id) out.push([p, "type"]); walk(p, ""); } });
  return out;
}
/* Lists of category ids: a Gallery's "categories", a Shop section's "types" (product categories). */
const CAT_LISTS = new Set(["categories", "types"]);

/** How much uses a category: library items, blog posts, products, sub-categories and other places (pages, sections, rules). */
function catUse(cfg, id) {
  const media = (cfg.media || []).filter(m => m && m.category === id).length;
  const posts = (cfg.posts || []).filter(p => p && p.category === id).length;
  const products = (cfg.products || []).filter(p => p && p.type === id).length;
  const pages = (cfg.pages || []).filter(p => p && p.category === id).length;
  const subs = (cfg.categories || []).filter(c => c && c.parent === id).length;
  const other = catRefs(cfg, id).length - media - posts - products - pages;
  return { media, posts, products, pages, subs, other, total: media + posts + products + pages + other + subs };
}

/* ---------- levels: a category can sit under another (Agency services › Digital Marketing › Website design) ---------- */
/** The main categories (no parent, or a parent that no longer exists). */
function topCategories(cfg) {
  const ids = new Set((cfg.categories || []).map(c => c && c.id));
  return (cfg.categories || []).filter(c => c && !(c.parent && ids.has(c.parent) && c.parent !== c.id));
}
/** The sub-categories of one category, in list order. */
function childCategories(cfg, id) { return (cfg.categories || []).filter(c => c && id && c.parent === id && c.id !== id); }
/* ---------- the tree ----------
   A category may name a parent (c.parent). A main category with kind "service" starts the services tree, which has
   four levels (company › service group › service › type); every other tree has two (main › sub-category). */
const byIdOf = cfg => { const m = new Map(); (cfg.categories || []).forEach(c => { if (c && c.id) m.set(c.id, c); }); return m; };
/** The category, its parent, its parent's parent… (stops on a loop or a missing parent). */
function catChain(cfg, id) {
  const m = byIdOf(cfg), out = []; let c = m.get(id);
  while (c && !out.includes(c)) { out.push(c); c = c.parent && c.parent !== c.id ? m.get(c.parent) : null; }
  return out;
}
/** 0 for a main category, 1 under it, 2 under that. */
const catDepth = (cfg, id) => Math.max(0, catChain(cfg, id).length - 1);
/** The main category at the top of its tree. */
const catRoot = (cfg, id) => { const ch = catChain(cfg, id); return ch[ch.length - 1] || null; };
/** Is it in the services tree (its main category is marked Service)? */
const isServiceCat = (cfg, id) => { const r = catRoot(cfg, id); return !!(r && r.kind === "service"); };
/** How many levels its tree may have: 3 for services, 2 for the others. */
const SERVICE_LEVELS = 4;
const maxLevels = (cfg, id) => isServiceCat(cfg, id) ? SERVICE_LEVELS : 2;
/** A category and everything under it, at every level: picking "Print" also takes pictures filed under its services. */
function catFamily(cfg, id) {
  const out = new Set(); if (!id) return out;
  const walk = k => { if (out.has(k)) return; out.add(k); childCategories(cfg, k).forEach(c => walk(c.id)); };
  walk(id); return out;
}
/** Levels a category's branch takes: 1 alone, 2 with sub-categories, 3 with sub-categories of those. */
function branchHeight(cfg, id, seen = new Set()) {
  if (seen.has(id)) return 1; seen.add(id);
  return 1 + Math.max(0, ...childCategories(cfg, id).map(c => branchHeight(cfg, c.id, seen)));
}
/** Can `id` (with its branch) go under `parent` ("" = make it a main category)? */
function canSetParent(cfg, id, parent = "") {
  const m = byIdOf(cfg), c = m.get(id); if (!c) return false;
  if (!parent) return branchHeight(cfg, id) <= (c.kind === "service" ? SERVICE_LEVELS : 2);
  const p = m.get(parent); if (!p || p.id === id || catFamily(cfg, id).has(parent)) return false;
  return catDepth(cfg, parent) + 1 + branchHeight(cfg, id) <= maxLevels(cfg, parent);
}
/**
 * Puts a category (and its branch) under another one ("" makes it a main category). Services have four levels,
 * other categories two; a move that would go deeper is refused. Returns true when it changed.
 */
function setCategoryParent(cfg, id, parent = "") {
  const c = byIdOf(cfg).get(id);
  if (!c || (c.parent || "") === parent || !canSetParent(cfg, id, parent)) return false;
  if (parent) { c.parent = parent; delete c.kind; } else delete c.parent;
  return true;
}
/** Marks a main category as the start of the services tree ("service") or not (""). Refused when it would leave a
    branch three levels deep outside the services tree, or for a sub-category. */
function setCategoryKind(cfg, id, kind = "") {
  const c = byIdOf(cfg).get(id); if (!c || catDepth(cfg, id) > 0) return false;
  if (kind === "service") { if (c.kind === "service") return false; c.kind = "service"; return true; }
  if (!c.kind) return false;
  if (branchHeight(cfg, id) > 2) return false;
  delete c.kind; return true;
}
/** Moves a category among its sisters (same parent): order = their ids in the wanted order. Others keep their places. */
function orderSiblings(cfg, order) {
  const L = cfg.categories || [], set = new Set(order), slots = [];
  L.forEach((c, i) => { if (c && set.has(c.id)) slots.push(i); });
  const m = byIdOf(cfg), want = order.map(id => m.get(id)).filter(Boolean);
  if (want.length !== slots.length) return false;
  let changed = false; slots.forEach((i, k) => { if (L[i] !== want[k]) { L[i] = want[k]; changed = true; } });
  return changed;
}
/** Groups for Dorma's two divisions: which starter categories sit under Agency and which under Printing & Production. */
const DIVISION_GROUPS = [
  { id: "agency", label: { en: "Agency", ar: "الوكالة" }, kids: ["brand", "content", "digital", "events"] },
  { id: "print-production", label: { en: "Printing & Production", ar: "الطباعة والإنتاج" }, kids: ["print", "signage", "gifts", "exhibitions"] }
];
/**
 * Adds the two division categories (when missing) and puts the matching categories under them, unless a category
 * already has a parent. Returns { added, moved, undo }.
 */
function groupByDivision(cfg) {
  cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : [];
  const L = cfg.categories, added = [], moved = [];
  DIVISION_GROUPS.forEach(g => {
    let top = L.find(c => c && c.id === g.id);
    if (!top) { top = { id: g.id, label: JSON.parse(JSON.stringify(g.label)) }; const at = L.findIndex(c => c && g.kids.includes(c.id)); L.splice(at < 0 ? L.length : at, 0, top); added.push(g.id);
      if (isObj(cfg.catMoved)) delete cfg.catMoved[g.id]; }
    g.kids.forEach(k => { const c = L.find(x => x && x.id === k); if (c && !c.parent && !childCategories(cfg, k).length && top.id !== k && !top.parent) { c.parent = top.id; moved.push(k); } });
  });
  // Keep each main category's sub-categories right after it, so the list reads like the menu
  const order = []; topCategories(cfg).forEach(t => { order.push(t); childCategories(cfg, t.id).forEach(k => order.push(k)); });
  const before = L.slice(); L.splice(0, L.length, ...order, ...before.filter(c => !order.includes(c)));
  const undo = () => { moved.forEach(k => { const c = L.find(x => x && x.id === k); if (c) delete c.parent; });
    L.splice(0, L.length, ...before.filter(c => !added.includes(c && c.id))); };
  return { added, moved, undo };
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
  if (id === "unclassified") return { ok: false, why: "fixed" }; // the default home of uploads stays
  const refs = catRefs(cfg, id);
  if (refs.length && (!to || to === id || !L.some(c => c && c.id === to))) return { ok: false, why: "needs-target", count: refs.length };
  const cat = L[i];
  cfg.catMoved = isObj(cfg.catMoved) ? cfg.catMoved : {};
  const hadMoved = Object.prototype.hasOwnProperty.call(cfg.catMoved, id), prevMoved = cfg.catMoved[id];
  // Earlier removals that pointed here now point on to the new home, so old folders keep a home
  const chained = Object.keys(cfg.catMoved).filter(k => cfg.catMoved[k] === id);
  const kids = childCategories(cfg, id); // its sub-categories move under the new home when they fit, else under its parent
  const up = cat.parent && cat.parent !== id ? cat.parent : "";
  L.splice(i, 1); // out first, so the level checks below don't count it
  kids.forEach(c => { if (to && to !== c.id && canSetParent(cfg, c.id, to)) c.parent = to; else if (up && canSetParent(cfg, c.id, up)) c.parent = up; else delete c.parent; });
  L.splice(i, 0, cat);
  refs.forEach(([o, k]) => { o[k] = to; });
  /* Client needs name services in a list: they follow to the new home when it is a service, else let go of it */
  const wasNeeds = (cfg.needs || []).filter(n => n && Array.isArray(n.services) && n.services.includes(id)).map(n => [n, n.services]);
  const next = to && isServiceCat(cfg, to) ? to : "";
  wasNeeds.forEach(([n, l]) => { n.services = [...new Set(l.map(x => x === id ? next : x).filter(Boolean))]; });
  chained.forEach(k => { cfg.catMoved[k] = to; });
  L.splice(i, 1);
  cfg.catMoved[id] = to;
  const undo = () => {
    wasNeeds.forEach(([n, l]) => { n.services = l; });
    kids.forEach(c => { c.parent = id; });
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

/** Categories to offer in a list: the shown ones, plus `keep` (the current value) even when hidden. Each category
    comes right after its parent, at every level, whatever order the list was saved in, so each picker shows the same
    tree. {all} also takes hidden ones. Under a hidden category, its sub-categories still show. */
function shownCategories(cfg, keep = "", { all = false } = {}) {
  const L = (cfg.categories || []).filter(Boolean), show = c => all || !c.hidden || c.id === keep, out = [], seen = new Set();
  const walk = c => { if (seen.has(c.id)) return; seen.add(c.id); if (show(c)) out.push(c); childCategories(cfg, c.id).forEach(walk); };
  topCategories(cfg).forEach(walk);
  L.forEach(c => { if (!seen.has(c.id)) { seen.add(c.id); if (show(c)) out.push(c); } }); // a loop of parents (never expected)
  return out;
}
/** Is this category a sub-category (its main one exists)? */
function isSubCategory(cfg, c) {
  return !!(c && c.parent && c.parent !== c.id && (cfg.categories || []).some(x => x && x.id === c.parent));
}
/** Does an item filed under `itemCat` belong to `cat`? A category also holds everything under it, at every level. */
function inCategory(cfg, itemCat, cat) {
  if (!cat) return true; if (!itemCat) return false; if (itemCat === cat) return true;
  return catChain(cfg, itemCat).some(c => c.id === cat);
}
/** The categories a visitor filter offers for items filed under `itemCats` (one category id per item). Two or more
    ticked categories (`picked`) win; else, with one category to start from (`base`, or the only ticked one), its
    sub-categories that hold items; else every category the items use, in the tree's order. Each one also takes
    everything under it, so match items with inCategory. Pure.
    @param {any} cfg @param {string[]} itemCats @param {{base?: string, picked?: string[], main?: boolean}} [opts] @returns {string[]} */
function filterCategories(cfg, itemCats, { base = "", picked = [], main = false } = {}) {
  const used = [...new Set((itemCats || []).filter(Boolean))], ticked = (picked || []).filter(Boolean);
  const holds = id => used.some(u => inCategory(cfg, u, id));
  if (ticked.length > 1) return ticked.filter(holds);
  const root = base || ticked[0] || "";
  if (root) return childCategories(cfg, root).map(c => c.id).filter(holds);
  if (main) return topCategories(cfg).filter(c => !c.hidden).map(c => c.id).filter(holds); // one button per main category, each taking everything under it
  const ids = shownCategories(cfg, "", { all: true }).map(c => c.id).filter(id => used.includes(id));
  used.forEach(u => { if (!ids.includes(u)) ids.push(u); });
  return ids;
}
/** Spaces and a mark that show a category's level in a plain list ("" for a main category). */
const levelMark = (cfg, c) => { const d = catDepth(cfg, c && c.id); return d ? "\u00a0\u00a0".repeat(d) + "› " : ""; };

export { SERVICE_LEVELS, topCategories, childCategories, catFamily, setCategoryParent, groupByDivision, DIVISION_GROUPS, catChain, catDepth, catRoot, isServiceCat, maxLevels, branchHeight, canSetParent, setCategoryKind, orderSiblings, levelMark };
export { catSlug, catRefs, catUse, addCategory, moveCategory, setCategoryHidden, removeCategory, folderCategory, folderWanted, shownCategories, isSubCategory, inCategory, labelOf, filterCategories };
