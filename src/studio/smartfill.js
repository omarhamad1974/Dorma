/* ================= CATEGORIES AND AUTO PICTURES (smart slots) =================
   One category list (cfg.categories, Pages and content → Services and categories) is shared by the Library, blog posts, products, pages,
   sections, carousels and modals. A page, section, carousel or modal can name a category; a section without its own
   follows its page (or modal), and a page without one follows the category whose "Service page" it is.

   A picture slot can store a rule instead of a fixed picture:
   - one slot:      obj[key + "Auto"] = { smart:true, category:"" }      ("" follows the section, then the page)
   - a whole part:  sec.autoPics = { on, category, order, unusedFirst, kinds, every }   (sections, carousels, modals)
                    fills the empty pictures inside it (every: a carousel replaces every slide's picture).
                    Without it, a part with a category (its own or its page's) still fills the pictures it NEEDS and
                    has none of, unless autoPics.off (autoRule).
   - a Photo grid:  source "library" with categories (empty follows the section/page), kinds, order, unusedFirst, limit
   The rules are worked out when the site is drawn (and so when Publish pre-renders the pages), always the same way
   for the same settings: pictures nobody has picked by hand come first (when asked), then the chosen order, and two
   auto slots never take the same picture while another one is left. "Freeze" in the studio turns the result into
   fixed pictures. Pure: no DOM. */
import { SECTION_TYPES, mediaUsage } from './data';
import { catFamily } from './libcats';
import { preferMarked } from './webmark';
import { byNewest } from './schedule';
import { socialCats, isSocialFile, opensSocial } from './socialfiles';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));

export const AUTO_ORDERS = [['newest', 'Newest first'], ['oldest', 'Oldest first'], ['az', 'By name (A to Z)'], ['shuffle', 'Mixed (stays the same until you change it)']];
export const AUTO_KINDS = [['image', 'Photos only'], ['video', 'Videos only'], ['both', 'Photos and videos']];
export const AUTO_BLANK = () => ({ on: false, off: false, category: '', order: 'newest', unusedFirst: true, kinds: 'image', every: false });
/** A one-slot rule ("Auto from the category"). */
export const SLOT_RULE = (category = '') => ({ smart: true, category });
export const isSlotRule = (v) => isObj(v) && v.smart === true;
/** The key holding a slot's rule. */
export const ruleKey = (key) => String(key) + 'Auto';

/* ---------- which category applies ---------- */
/** The category a page belongs to: its own, else the category that names it as its service page. */
export function pageCategory(cfg, page) {
  if (!page) return '';
  if (page.category) return page.category;
  const c = (cfg.categories || []).find((x) => x && x.page && x.page === page.id);
  return c ? c.id : '';
}
/** Where a section lives: { kind:'page'|'modal'|'block', owner, sec } or null. */
export function findSection(cfg, id) {
  for (const p of cfg.pages || []) { const s = (p && p.sections || []).find((x) => x && x.id === id); if (s) return { kind: 'page', owner: p, sec: s }; }
  for (const m of cfg.modals || []) { const s = (m && m.sections || []).find((x) => x && x.id === id); if (s) return { kind: 'modal', owner: m, sec: s }; }
  for (const b of cfg.blocks || []) { if (b && b.section && b.section.id === id) return { kind: 'block', owner: b, sec: b.section }; }
  return null;
}
/** The category the owner of a section gives it (page or modal). */
export function ownerCategory(cfg, where) {
  if (!where) return '';
  if (where.kind === 'page') return pageCategory(cfg, where.owner);
  if (where.kind === 'modal') return where.owner.category || '';
  return '';
}
/** The category a section uses: its own, else its page's (or modal's). */
export function sectionCategory(cfg, sec, ownerCat = '') {
  return (sec && typeof sec.category === 'string' && sec.category) || ownerCat || '';
}

/* ---------- picking ---------- */
const kindOk = (m, kinds) => (kinds === 'video' ? m.kind === 'video' : kinds === 'both' ? m.kind === 'image' || m.kind === 'video' : m.kind === 'image');
const hash = (s) => { let x = 2166136261; for (const ch of String(s)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
/**
 * The library items a rule can use, in its order. cats: category ids ([] = the whole library).
 * @param {any} cfg
 * @param {{ cats?: string[], kinds?: string, order?: string, tag?: any, seed?: string, unusedFirst?: boolean, soft?: boolean }} [rule] (soft: with no picture carrying the tag, use the category without it)
 */
export function rulePool(cfg, { cats = [], kinds = 'image', order = 'newest', tag = '', seed = '', soft = false } = {}) {
  const fam = new Set(); cats.filter(Boolean).forEach((c) => catFamily(cfg, c).forEach((x) => fam.add(x)));
  const want = String(P(tag) || '').trim().toLowerCase();
  const sfam = socialCats(cfg), social = opensSocial(cfg, cats, sfam); // Social's own files only when a rule names the social category
  const pool = (w) => (cfg.media || []).map((m, i) => ({ m, i })).filter(({ m }) => m && m.id && !m.hidden && kindOk(m, kinds) && (social || !isSocialFile(m, sfam))
    && (!fam.size || fam.has(m.category)) && (!w || (m.tags || []).some((t) => P(t).trim().toLowerCase() === w)));
  let lib = pool(want);
  if (want && soft && !lib.length) lib = pool(''); // an Auto rule never leaves a hole: with no labelled picture it uses the category as before
  const added = (x) => String(x.m.added || '');
  if (order === 'oldest') lib.sort((a, b) => added(a).localeCompare(added(b)) || a.i - b.i);
  else if (order === 'az') lib.sort((a, b) => P(a.m.label).localeCompare(P(b.m.label)) || a.i - b.i);
  else if (order === 'shuffle') lib.sort((a, b) => hash(seed + a.m.id) - hash(seed + b.m.id) || a.i - b.i);
  else lib.sort((a, b) => added(b).localeCompare(added(a)) || a.i - b.i);
  return preferMarked(cfg, lib.map((x) => x.m));
}
/**
 * A picker shared by every rule on the site, so auto slots share the pictures out: pictures not used anywhere
 * by hand (when unusedFirst) and not yet taken by another auto slot come first; when a category runs out, pictures
 * already used come back rather than leaving a hole.
 */
export function makePicker(cfg, { used } = {}) {
  const usedSet = used || new Set(mediaUsage(cfg).keys()), taken = new Set();
  const rank = (m, unusedFirst) => (taken.has(m.id) ? 2 : 0) + (unusedFirst && usedSet.has(m.id) ? 1 : 0);
  const take = (rule, n = 1) => {
    const pool = rulePool(cfg, rule); if (!pool.length || n <= 0) return [];
    const order = pool.map((m, i) => ({ m, i, r: rank(m, rule.unusedFirst !== false) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.m);
    const out = []; for (let i = 0; i < n; i++) out.push(order[i % order.length].id);
    out.forEach((id) => taken.add(id)); return out;
  };
  return { take, taken, used: usedSet };
}

/* ---------- logo walls and moving strips ---------- */
export const LOGO_TYPES = ['logoWall', 'marquee'];
export const hasOwnItems = (sec) => (Array.isArray(sec.items) ? sec.items : []).some((it) => isObj(it) && !it.hidden && (it.media || P(it.text).trim() || P(it.name).trim() || it.icon));
/**
 * The categories a Logo wall or Moving strip fills itself from, or null when it shows the items added by hand.
 * - "What moves / Logos: from Library categories": the ticked categories, else the section's (or page's) category.
 * - "Items I add" but none added yet, and the section has its OWN category (e.g. a saved section given a category):
 *   it fills from that category too, so giving an empty logo strip a category is enough.
 */
export function logoFill(sec, pageCat = '') {
  if (!isObj(sec) || !LOGO_TYPES.includes(sec.type)) return null;
  const ticked = (Array.isArray(sec.categories) ? sec.categories : []).filter(Boolean);
  if (sec.source === 'library') { const cats = ticked.length ? ticked : [sectionCategory(null, sec, pageCat)].filter(Boolean); return cats.length ? cats : []; }
  if (hasOwnItems(sec)) return null;
  const cats = ticked.length ? ticked : [typeof sec.category === 'string' ? sec.category : ''].filter(Boolean);
  return cats.length ? cats : null;
}

/** How many pictures a Logo wall or Moving strip shows from a category, and the ones the site leaves out because they
    aren't marked For the website: { shown, left } (left = their ids). */
export function logoCount(cfg, cats) {
  const list = [].concat(cats || []).filter(Boolean); if (!list.length) return { shown: 0, left: [] };
  const on = new Set(rulePool(cfg, { cats: list }).map((m) => m.id));
  const all = rulePool({ ...cfg, motion: {} }, { cats: list }); // motion.deco.picsMarked holds the "only marked" choice
  return { shown: on.size, left: all.filter((m) => !on.has(m.id)).map((m) => m.id) };
}

/* ---------- article covers ---------- */
/** Where an article without a cover looks for one: its own category (with everything under it), then the groups above it.
    A company at the top of the services tree is too wide (a packaging story would show a vehicle), so it is never used. */
function coverChain(cfg, cat) {
  const by = new Map((cfg.categories || []).filter((c) => c && c.id).map((c) => [c.id, c])), out = [];
  for (let c = by.get(cat); c && !out.includes(c.id); c = c.parent ? by.get(c.parent) : null) if (c.id === cat || c.parent || c.kind !== 'service') out.push(c.id);
  return out;
}
/**
 * The automatic covers: Map(post id → picture id) for every post with a category and no cover of its own (or one that
 * left the Library). Newest posts choose first, and two posts never share a picture while another one is left.
 * Off for the site (motion.deco.postCovers "off") or for one post (p.noAutoCover).
 */
export function postCovers(cfg) {
  const out = new Map(), deco = cfg && cfg.motion && cfg.motion.deco; if (!cfg || (deco && deco.postCovers === 'off')) return out;
  const has = new Set((cfg.media || []).map((m) => m && m.id)), posts = (cfg.posts || []).filter(isObj), own = (p) => !!p.cover && has.has(p.cover);
  const taken = new Set(posts.filter(own).map((p) => p.cover));
  posts.filter((p) => !own(p) && p.category && !p.noAutoCover).sort(byNewest).forEach((p) => {
    const ids = coverChain(cfg, p.category).flatMap((c) => rulePool(cfg, { cats: [c] }).map((m) => m.id));
    const id = ids.find((x) => !taken.has(x)) || ids[0]; if (id) { taken.add(id); out.set(p.id, id); }
  });
  return out;
}
/** The posts as the site shows them, with their automatic covers (the saved posts are left alone). */
export function withPostCovers(cfg) {
  const m = postCovers(cfg);
  return m.size ? (cfg.posts || []).map((p) => (isObj(p) && m.has(p.id) ? { ...p, cover: m.get(p.id) } : p)) : (cfg && cfg.posts) || [];
}

/* ---------- filling ---------- */
const ruleFrom = (a, cat, seed) => ({ cats: [a.category || cat].filter(Boolean), kinds: a.kinds || 'image', order: a.order || 'newest', unusedFirst: a.unusedFirst !== false, tag: a.tag || '', soft: true, seed });
/** Empty picture slots inside an object, following its section fields: [obj, key] pairs, hidden items and hidden pictures left out.
    Optional pictures count too: turning auto pictures on asks for them. */
function emptySlots(obj, fields, out = [], needed = false, ph = null) {
  (fields || []).forEach(([key, kind, , o = {}]) => {
    if (kind === 'media') { if ((!obj[key] || (needed && ph && ph.has(obj[key]))) && !(needed && o.allowNone) && !(key === 'media' && obj.mediaHidden) && !(o.hideKey && obj[o.hideKey])) out.push([obj, key]); }
    else if (kind === 'list' && Array.isArray(obj[key])) obj[key].forEach((it) => { if (isObj(it) && !it.hidden) emptySlots(it, o.fields, out, needed, ph); });
  });
  return out;
}
/** Every one-slot rule inside an object: [obj, key, rule] (key is the picture's key). */
function slotRules(v, out = [], seen = new Set()) {
  if (!v || typeof v !== 'object' || seen.has(v)) return out; seen.add(v);
  if (Array.isArray(v)) { v.forEach((x) => slotRules(x, out, seen)); return out; }
  Object.keys(v).forEach((k) => { const x = v[k];
    if (k.length > 4 && k.endsWith('Auto') && isSlotRule(x)) out.push([v, k.slice(0, -4), x]);
    else if (x && typeof x === 'object' && k !== 'autoPics') slotRules(x, out, seen); });
  return out;
}
/** The studio's stand-in pictures (Library "Placeholder · …" scenes): a part that follows a category by default
    treats them as empty, so a new section or slide shows the category's real pictures instead. */
export function placeholderIds(cfg) {
  return new Set((cfg.media || []).filter((m) => m && m.kind === 'scene' && /^placeholder/i.test(P(m.label))).map((m) => m.id));
}
/**
 * The auto pictures rule of a section, carousel or modal: its own when switched on; otherwise, when it has a category
 * (its own or its page's) and nobody switched "Fill empty pictures by themselves" off (autoPics.off), the pictures it
 * NEEDS (not the optional ones) and has none of come from that category. So a section put on a service page shows that
 * service's pictures straight away.
 */
export function autoRule(obj, cat) { // needed: only pictures it must have (empty or a placeholder)
  const a = isObj(obj.autoPics) ? obj.autoPics : null;
  if (a && a.on) return a;
  if ((a && a.off) || !cat) return null;
  return { ...AUTO_BLANK(), on: true, needed: true };
}
/** autoPics.stand (the ready site kits): a built-in scene for a picture place whose category is still empty. */
function standIn(cfg, seed, n) { const L = [...placeholderIds(cfg)]; return L.length ? L[(hash(seed) + n) % L.length] : ''; }
/** Fills one section's rules in place. cat: the category it follows when it has none of its own. */
function fillSection(cfg, sec, cat, pick) {
  if (!isObj(sec)) return;
  const own = sectionCategory(cfg, sec, cat), seed = sec.id || '';
  // Photo grid that fills itself
  if (sec.type === 'gallery' && sec.source === 'library') {
    const cats = Array.isArray(sec.categories) && sec.categories.length ? sec.categories : [own].filter(Boolean);
    const lim = +sec.limit || 0, rule = { cats, kinds: sec.kinds || 'both', order: sec.order || 'newest', tag: sec.onlyTag || '', unusedFirst: !!sec.unusedFirst, seed };
    if (sec.unusedFirst && lim > 0) sec.smartIds = pick.take(rule, Math.min(lim, rulePool(cfg, rule).length));
    else { const all = rulePool(cfg, rule); sec.smartIds = (lim > 0 ? all.slice(0, lim) : all).map((m) => m.id); }
  }
  // Logo wall and Moving strip that fill themselves (logos or pictures from Library categories)
  const lf = logoFill(sec, cat);
  if (lf) {
    const lim = +sec.limit || 0, all = !lf.length ? [] : rulePool(cfg, { cats: lf, kinds: 'image', order: sec.order || (sec.type === 'logoWall' ? 'az' : 'newest'), seed });
    sec.smartIds = (lim > 0 ? all.slice(0, lim) : all).map((m) => m.id);
    sec.source = 'library'; // (on the copy) so the renderer draws the filled list
  }
  const a = autoRule(sec, own);
  if (a && sec.type === 'heroCarousel') {
    const rule = ruleFrom(a, own, seed);
    const ph = a.needed ? placeholderIds(cfg) : null;
    (sec.slides || []).forEach((sl) => { if (isObj(sl) && !sl.hidden && (a.every || !sl.media || (ph && ph.has(sl.media))) && !isSlotRule(sl.mediaAuto)) {
      const r = sl.category ? { ...rule, cats: [sl.category] } : rule; const [id] = pick.take(r, 1); if (id) sl.media = id; } });
  } else if (a) {
    const T = SECTION_TYPES[sec.type], rule = ruleFrom(a, own, seed);
    emptySlots(sec, T ? T.fields : [], [], !!a.needed, a.needed ? placeholderIds(cfg) : null).forEach(([o, k], n) => { if (isSlotRule(o[ruleKey(k)])) return; const [id] = pick.take(rule, 1); if (id) o[k] = id; else if (a.stand) o[k] = standIn(cfg, seed + k, n) || o[k]; });
  }
  slotRules(sec).forEach(([o, k, r]) => { const [id] = pick.take({ cats: [r.category || own].filter(Boolean), kinds: r.kinds || 'image', order: r.order || 'newest', unusedFirst: r.unusedFirst !== false, tag: r.tag || '', soft: true, seed: seed + k }, 1);
    if (id && (r.category || own)) o[k] = id; });
}
/** Fills a modal's own pictures (its media list) and its sections. */
function fillModal(cfg, m, pick) {
  if (!isObj(m)) return;
  const cat = m.category || '', a = autoRule(m, cat);
  if (a && Array.isArray(m.media)) { const rule = ruleFrom(a, cat, m.id || ''); const ph = a.needed ? placeholderIds(cfg) : new Set(); m.media.forEach((id, i) => { if (!id || ph.has(id)) { const [x] = pick.take(rule, 1); if (x) m.media[i] = x; } }); }
  (m.sections || []).forEach((s) => fillSection(cfg, s, cat, pick));
  // one-slot rules on the modal's own fields (not inside its sections, done above)
  slotRules({ ...m, sections: [] }).forEach(([o, k, r]) => { const c = r.category || cat; if (!c) return; const [id] = pick.take({ cats: [c], kinds: r.kinds || 'image', order: r.order || 'newest', unusedFirst: r.unusedFirst !== false, tag: r.tag || '', soft: true, seed: (m.id || '') + k }, 1); if (id) o[k] = id; });
}
/** Is there any rule to work out? (Cheap check, so sites without rules are drawn exactly as before.) */
export function hasSmart(cfg) {
  const s = JSON.stringify([cfg.pages || [], cfg.modals || [], cfg.blocks || []]);
  return s.includes('"smart":true') || /"category":"[^"]/.test(s) || (cfg.categories || []).some((c) => c && c.page) || /"autoPics":\{[^}]*"on":true/.test(s) || s.includes('"source":"library"') || /"type":"(logoWall|marquee)"/.test(s);
}
/**
 * The site with every rule worked out: a copy of pages, modals and blocks with the pictures filled in (cfg itself is
 * left alone). In the same order as the site: pages, then modals, then saved sections.
 */
export function applySmart(site) {
  const posts = site ? withPostCovers(site) : [], cfg = site && posts !== site.posts && posts.length ? { ...site, posts } : site; // articles without a cover
  if (!cfg || !hasSmart(cfg)) return cfg;
  const out = { ...cfg, pages: JSON.parse(JSON.stringify(cfg.pages || [])), modals: JSON.parse(JSON.stringify(cfg.modals || [])), blocks: JSON.parse(JSON.stringify(cfg.blocks || [])) };
  const pick = makePicker(out, { used: new Set(mediaUsage(cfg).keys()) });
  out.pages.forEach((p) => { if (!isObj(p)) return; const cat = pageCategory(out, p); (p.sections || []).forEach((s) => fillSection(out, s, cat, pick)); });
  out.modals.forEach((m) => fillModal(out, m, pick));
  out.blocks.forEach((b) => { if (isObj(b) && isObj(b.section)) fillSection(out, b.section, '', pick); });
  return out;
}

/* ---------- studio: preview and freeze ---------- */
/** What a section's rules pick right now: [{ where, id }] (where: words for the studio). */
export function previewSection(cfg, id) {
  const done = applySmart(cfg), before = findSection(cfg, id), after = findSection(done, id); if (!before || !after) return [];
  const out = [], walk = (a, b, where) => {
    if (!a || !b || typeof a !== 'object') return;
    if (Array.isArray(a)) { a.forEach((x, i) => walk(x, b[i], where)); return; }
    Object.keys(b).forEach((k) => { if (k === 'smartIds' || k === 'autoPics') return;
      if (typeof b[k] === 'string' && b[k] !== a[k] && (cfg.media || []).some((m) => m && m.id === b[k])) out.push({ where: P(a.title) || P(a.label) || where, id: b[k] });
      else if (b[k] && typeof b[k] === 'object') walk(a[k], b[k], P(a.title) || where); });
  };
  walk(before.sec, after.sec, '');
  if (Array.isArray(after.sec.smartIds)) after.sec.smartIds.forEach((x) => out.push({ where: after.sec.type === 'gallery' ? 'Photo grid' : 'Logo', id: x }));
  return out;
}
/** The pictures a modal's own rule picks now. */
export function previewModal(cfg, id) {
  const done = applySmart(cfg), a = (cfg.modals || []).find((m) => m && m.id === id), b = (done.modals || []).find((m) => m && m.id === id);
  if (!a || !b) return [];
  return (b.media || []).map((x, i) => (x && x !== (a.media || [])[i] ? { where: 'Picture ' + (i + 1), id: x } : null)).filter(Boolean);
}
/**
 * Freeze: writes what a section's rules pick now as fixed pictures, and turns its rules off (a Photo grid becomes
 * "Photos I pick" with the same photos). Changes cfg in place. Returns how many pictures were fixed.
 */
export function freezeSection(cfg, id) {
  const done = applySmart(cfg), here = findSection(cfg, id), there = findSection(done, id);
  if (!here || !there) return 0;
  let n = 0;
  const isMedia = (x) => (cfg.media || []).some((m) => m && m.id === x);
  // applySmart changes nothing but rule-filled pictures, so every picture that differs came from a rule
  const copy = (a, b) => {
    if (!a || !b || typeof a !== 'object') return;
    if (Array.isArray(a)) { a.forEach((x, i) => { if (typeof b[i] === 'string' && b[i] !== x && isMedia(b[i])) { a[i] = b[i]; n++; } else copy(x, b[i]); }); return; }
    Object.keys(a).forEach((k) => { if (k.length > 4 && k.endsWith('Auto') && isSlotRule(a[k])) delete a[k]; });
    Object.keys(b).forEach((k) => { if (k === 'smartIds' || k === 'autoPics' || (k.endsWith('Auto') && isSlotRule(b[k]))) return;
      if (typeof b[k] === 'string') { if (b[k] !== a[k] && isMedia(b[k])) { a[k] = b[k]; n++; } }
      else if (b[k] && typeof b[k] === 'object') copy(a[k], b[k]); });
  };
  copy(here.sec, there.sec);
  if (here.sec.type === 'gallery' && here.sec.source === 'library' && Array.isArray(there.sec.smartIds)) {
    here.sec.photos = there.sec.smartIds.map((x) => ({ media: x, caption: '', tag: '' })); here.sec.source = 'pick'; n += there.sec.smartIds.length;
  }
  if (LOGO_TYPES.includes(here.sec.type) && there.sec.source === 'library' && Array.isArray(there.sec.smartIds)) {
    const byId = new Map((cfg.media || []).filter(Boolean).map((m) => [m.id, m]));
    here.sec.items = there.sec.smartIds.map((x) => { const m = byId.get(x), nm = (m && (P(m.alt) || P(m.label))) || '';
      return here.sec.type === 'logoWall' ? { media: x, name: nm, action: { type: 'none', target: '' } } : { media: x, text: nm, icon: '', action: { type: 'none', target: '' } }; });
    here.sec.source = 'pick'; here.sec.categories = []; n += there.sec.smartIds.length;
  }
  if (isObj(here.sec.autoPics)) here.sec.autoPics.on = false;
  return n;
}
/** Freeze for a modal's own pictures. */
export function freezeModal(cfg, id) {
  const done = applySmart(cfg), a = (cfg.modals || []).find((m) => m && m.id === id), b = (done.modals || []).find((m) => m && m.id === id);
  if (!a || !b) return 0; let n = 0;
  (a.media || []).forEach((x, i) => { if (!x && b.media[i]) { a.media[i] = b.media[i]; n++; } });
  if (isObj(a.autoPics)) a.autoPics.on = false;
  return n;
}
