/* ================= TAKING PARTS FROM DORMA X (plain helpers) =================
   A site (not Dorma X itself) takes services, Library folders, approved wording and the writer's settings
   from Dorma X. They become ordinary records of the site's own draft, so every part of the studio works with them as with
   any other, and nothing reaches visitors before that site's Publish. Each record remembers where it came from:
     category.sys = { id, m: { <place>: mark of what was written }, pics? }   glossary term.sys = { id, m }   media.sys = id
     cfg.sysTake  = { words?, ai?: marks, skip?: [ids "not for this site"] }
   The rule for every single text: still the same as what was written = it follows Dorma X; changed or emptied here = the
   site's own, never touched again; empty and never filled = Dorma X fills it. Nothing is ever removed from a site.
   A site that has these services already (Dorma, copies of it) doesn't take them again: linkOwn ties the two together and
   changes no word: what reads the same follows from then on, everything else is the site's own.
   {company} becomes the site's own name on the way in. Files are not copied: both show one stored file.
   Pure: no DOM. tests/fromsystem.test.ts. */
import { catChain, catFamily, catRoot } from './libcats';
import { COMPANY, SYSTEM_ID } from './dormax';
import { companyFor } from './factsheet';
import { fileKey } from './sharedlib';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const arr = (v) => (Array.isArray(v) ? v : []);
/** A short mark of a value, to see later whether it is still the same. */
export function mark(v) { const s = JSON.stringify(v === undefined ? null : v); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }

/* ---------- the site's name ---------- */
export function siteNames(cfg) { const c = companyFor(cfg), en = c.short || c.name || '', ar = c.shortAr || c.nameAr || ''; return { en: en || ar, ar: ar || en }; }
/** The same value with the site's name in place of {company}, in the language of each text. */
export function named(v, names) {
  if (typeof v === 'string') return v.includes(COMPANY) ? v.split(COMPANY).join(/[\u0621-\u064A]/.test(v) ? names.ar : names.en) : v;
  if (Array.isArray(v)) return v.map((x) => named(x, names));
  return isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, named(x, names)])) : v;
}

/* ---------- one record, text by text ---------- */
const keyed = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => isObj(x) && typeof x.id === 'string' && x.id);
/** Brings `inc` into `loc`. st = { marks, n, force, still }: still = only note what is the same, change nothing. Returns the value to keep. */
function merge(loc, inc, path, st) {
  if (keyed(inc) && (empty(loc) || Array.isArray(loc))) {
    const out = arr(loc), none = !Array.isArray(loc); inc.forEach((x) => {
      const at = path + '/#' + x.id, i = out.findIndex((y) => y && y.id === x.id);
      if (i >= 0) { out[i] = merge(out[i], x, at, st); return; }
      if (!st.force && Object.keys(st.marks).some((k) => k.startsWith(at + '/'))) return; // taken out here
      if (st.still) { st.marks[at + '/id'] = 'own'; return; } // Dorma X has one more: not here
      out.push(merge({}, x, at, st)); });
    return st.still && none ? loc : out;
  }
  if (isObj(inc) && (empty(loc) || isObj(loc))) { const out = isObj(loc) ? loc : {}; Object.keys(inc).forEach((k) => { const v = merge(out[k], inc[k], path + '/' + k, st); if (v !== undefined) out[k] = v; }); return st.still ? loc : out; }
  const m = mark(inc), had = st.marks[path];
  if (mark(loc) === m) { st.marks[path] = m; return loc; }
  if (st.still) { if (!empty(inc)) st.marks[path] = 'own'; return loc; }
  if (st.force || (had === undefined ? empty(loc) && !empty(inc) : had === mark(loc))) { st.marks[path] = m; st.n++; return clone(inc); }
  if (had === undefined && !empty(inc)) st.marks[path] = 'own'; // it was here before
  return loc;
}
const at = (rec, path) => path.split('/').slice(1).reduce((v, k) => (v == null ? undefined : k[0] === '#' ? arr(v).find((x) => x && x.id === k.slice(1)) : v[k]), rec);
/** Which parts of a taken record are this site's own now (their keys): changed, emptied or taken out here. */
export const ownParts = (rec) => [...new Set(Object.entries((rec && rec.sys && rec.sys.m) || {}).filter(([p, m]) => !p.endsWith('/id') && mark(at(rec, p)) !== m).map(([p]) => p.split('/')[1]))];

/* where a record sits, and what belongs to one website */
const PLACE = new Set(['id', 'parent', 'kind', 'sys', 'off', 'hidden']);
const PICS = ['cover', 'cardMedia', 'model'];
/* file of Dorma X → this site's record of it: one that was taken, or one that shows the same stored file */
const mediaOf = (cfg, sys) => {
  const by = new Map(arr(cfg.media).filter(Boolean).map((m) => [fileKey(m), m.id])), out = new Map(); by.delete('');
  arr(sys.media).forEach((m) => { const k = fileKey(m); if (k && by.has(k)) out.set(m.id, by.get(k)); });
  arr(cfg.media).forEach((m) => { if (m && m.sys) out.set(m.sys, m.id); }); return out;
};
/** A service as this site would have it: its name in the texts, its own records of the pictures. */
function incoming(cfg, c, names, media) {
  const out = {}; Object.keys(c).forEach((k) => { if (!PLACE.has(k)) out[k] = named(c[k], names); });
  PICS.forEach((k) => { const v = out[k]; if (typeof v !== 'string' || !v || v === 'none' || /\.glb$/.test(v)) return; if (media.has(v)) out[k] = media.get(v); else delete out[k]; });
  return out;
}
function bringIcon(cfg, sys, id) {
  if (!id || typeof id !== 'string') return; cfg.icons = arr(cfg.icons);
  if (cfg.icons.some((i) => i && i.id === id)) return; const i = arr(sys.icons).find((x) => x && x.id === id); if (i) cfg.icons.push(clone(i));
}
function fillCat(cfg, sys, c, rec, names, media, force = false, still = false) {
  rec.sys = isObj(rec.sys) ? rec.sys : { id: c.id }; rec.sys.m = isObj(rec.sys.m) ? rec.sys.m : {};
  const st = { marks: rec.sys.m, n: 0, force, still }; merge(rec, incoming(cfg, c, names, media), '', st); if (!still) bringIcon(cfg, sys, rec.icon); return st.n;
}

/* ---------- pictures ---------- */
const KINDS = new Set(['image', 'video', 'audio', 'pdf', 'lottie', 'model']);
const usable = (m) => !!m && !!m.id && KINDS.has(m.kind) && !m.hidden && !m.fromGuest;
const filesOf = (sys, id) => arr(sys.media).filter((m) => usable(m) && m.category === id);
/** Puts files of Dorma X in the site's Library, in the folder `to`. One small record each, no stored copy. */
function bringFiles(cfg, sys, list, to, names) {
  cfg.media = arr(cfg.media); let n = 0; const mine = new Map(cfg.media.filter((m) => m && m.sys).map((m) => [m.sys, m])), ids = new Set(cfg.media.map((m) => m && m.id)), keys = new Set(cfg.media.map(fileKey).filter(Boolean));
  const added = list.filter((m) => !mine.has(m.id) && !keys.has(fileKey(m))).map((m) => {
    const rec = named(clone(m), names); let id = m.id; for (let k = 2; ids.has(id); k++) id = m.id + '-' + k; ids.add(id); n++;
    Object.assign(rec, { id, category: to(m), sys: m.id, from: isObj(m.from) ? { ...m.from } : { site: SYSTEM_ID, id: m.id, file: fileKey(m) } }); cfg.media.push(rec); return rec; });
  const now = mediaOf(cfg, sys); added.forEach((m) => { // pictures it points at: this site's own records of them
    if (m.cover) { if (now.has(m.cover)) m.cover = now.get(m.cover); else delete m.cover; }
    if (isObj(m.skins)) Object.values(m.skins).forEach((s) => { if (isObj(s) && s.media) { if (now.has(s.media)) s.media = now.get(s.media); else delete s.media; } }); });
  return n;
}

/* ---------- what can be taken ---------- */
const isSvc = (cfg, id) => { const r = catRoot(cfg, id); return !!r && r.kind === 'service'; };
/** The services and folders of Dorma X in the order of its tree: [{ id, parent, depth, label, service, files, lines, state }], state '' / 'taken' (follows) / 'own'. */
export function offers(sys, cfg) {
  const all = arr(sys && sys.categories).filter((c) => c && c.id), mine = new Map(arr(cfg.categories).filter(Boolean).map((c) => [c.id, c])), out = [];
  const walk = (parent, depth) => all.filter((c) => (c.parent || '') === parent).forEach((c) => { const m = mine.get(c.id);
    out.push({ id: c.id, parent, depth, label: c.label, service: isSvc(sys, c.id), files: filesOf(sys, c.id).length, lines: arr(c.lines).length, state: !m ? '' : m.sys ? 'taken' : 'own' }); walk(c.id, depth + 1); });
  walk('', 0); return out.filter((o) => o.service || o.files);
}
/** Ticking one takes what is above it along; unticking lets go of what is under it. */
export function tick(sys, set, id, on) {
  const out = new Set(set); if (on) { catChain(sys, id).forEach((c) => out.add(c.id)); catFamily(sys, id).forEach((x) => out.add(x)); } else catFamily(sys, id).forEach((x) => out.delete(x));
  return out;
}

const AI = ['svcRefs', 'lengths', 'svcWrite', 'avoid', 'presets'];
const take_ = (cfg) => { cfg.sysTake = isObj(cfg.sysTake) ? cfg.sysTake : {}; return cfg.sysTake; };
function fillWords(cfg, sys, names, add) {
  cfg.glossary = isObj(cfg.glossary) ? cfg.glossary : {}; const terms = (cfg.glossary.terms = arr(cfg.glossary.terms)), skip = new Set(arr(cfg.sysTake && cfg.sysTake.skip)); let n = 0, changed = 0;
  arr(sys.glossary && sys.glossary.terms).filter((t) => t && t.id).forEach((t) => {
    const inc = named(clone(t), names); delete inc.id; let rec = terms.find((x) => x && x.sys && x.sys.id === t.id);
    if (!rec) { if (!add || skip.has(t.id) || terms.some((x) => x && (x.id === t.id || (x.en && inc.en && String(x.en).toLowerCase() === String(inc.en).toLowerCase())))) return; rec = { id: t.id, sys: { id: t.id, m: {} } }; terms.push(rec); n++; merge(rec, inc, '', { marks: rec.sys.m, n: 0 }); return; }
    const st = { marks: rec.sys.m, n: 0 }; merge(rec, inc, '', st); changed += st.n; });
  return { n, changed };
}
function fillAi(cfg, sys, names, force, still = false) {
  const t = take_(cfg); t.ai = isObj(t.ai) ? t.ai : {}; cfg.ai = isObj(cfg.ai) ? cfg.ai : {};
  const inc = {}; AI.forEach((k) => { const v = sys.ai && sys.ai[k]; if (!empty(v)) inc[k] = named(clone(v), names); });
  const st = { marks: t.ai, n: 0, force, still }; merge(cfg.ai, inc, '', st); return st.n;
}

/**
 * Takes parts from Dorma X into a site's settings (changed in place). What the site has itself stays as it is: only what is
 * empty there is filled.
 * @param {any} cfg @param {any} sys  settings of Dorma X
 * @param {{ ids?: Iterable<string>, pictures?: boolean, words?: boolean, writer?: boolean }} o
 */
export function take(cfg, sys, { ids = [], pictures = true, words = false, writer = false } = {}) {
  const names = siteNames(cfg), want = new Set(); cfg.categories = arr(cfg.categories);
  for (const id of ids) catChain(sys, id).forEach((c) => want.add(c.id));
  const list = arr(sys.categories).filter((c) => c && want.has(c.id)), out = { services: 0, folders: 0, files: 0, words: 0, writer: 0 };
  const recs = list.map((c) => { let rec = cfg.categories.find((x) => x && x.id === c.id); const svc = isSvc(sys, c.id);
    if (!rec) { rec = { id: c.id }; ['parent', 'kind', 'off'].forEach((k) => { if (c[k] !== undefined) rec[k] = c[k]; }); cfg.categories.push(rec); out[svc ? 'services' : 'folders']++; } else if (!rec.sys) out[svc ? 'services' : 'folders']++;
    rec.sys = isObj(rec.sys) ? rec.sys : { id: c.id, m: {} }; if (pictures || !svc) rec.sys.pics = true; return [c, rec]; });
  const withPics = new Set(recs.filter(([, r]) => r.sys.pics).map(([c]) => c.id));
  out.files = bringFiles(cfg, sys, arr(sys.media).filter((m) => usable(m) && withPics.has(m.category)), (m) => m.category, names);
  const media = mediaOf(cfg, sys); recs.forEach(([c, rec]) => fillCat(cfg, sys, c, rec, names, media));
  if (words) { take_(cfg).words = true; out.words = fillWords(cfg, sys, names, true).n; }
  if (writer) out.writer = fillAi(cfg, sys, names, true);
  /* what was left unticked now is known: "new" is only what Dorma X gets after this */
  const t = take_(cfg); t.skip = arr(t.skip).filter((x) => !want.has(x)); const left = whatsNew(cfg, sys); t.skip.push(...left.services, ...left.files);
  if (!t.skip.length) delete t.skip; if (!Object.keys(t).length) delete cfg.sysTake;
  return out;
}
/** The services and folders both have, and this site doesn't follow yet: [ids]. */
export const sameHere = (cfg, sys) => offers(sys, cfg).filter((o) => o.state === 'own').map((o) => o.id);
/**
 * Ties what this site has already to Dorma X without changing a word, a picture or a page of it (changed in place: only the
 * notes `sys` and `sysTake`). What Dorma X has more is known now, so only later additions are offered as new.
 * Returns { linked, same: how many read the same everywhere, words }.
 */
export function linkOwn(cfg, sys) {
  const names = siteNames(cfg), media = mediaOf(cfg, sys), ids = new Set(sameHere(cfg, sys)), mine = new Map(arr(cfg.categories).filter(Boolean).map((c) => [c.id, c])); let same = 0, words = 0;
  arr(sys.categories).filter((c) => c && ids.has(c.id)).forEach((c) => { const rec = mine.get(c.id); rec.sys = { id: c.id, m: {}, pics: true }; fillCat(cfg, sys, c, rec, names, media, false, true); if (!ownParts(rec).length) same++; });
  const t = take_(cfg); t.words = true; const terms = arr(cfg.glossary && cfg.glossary.terms);
  arr(sys.glossary && sys.glossary.terms).filter((x) => x && x.id).forEach((x) => { const rec = terms.find((y) => y && y.id === x.id); if (!rec || rec.sys) return; const inc = named(clone(x), names); delete inc.id; rec.sys = { id: x.id, m: {} }; merge(rec, inc, '', { marks: rec.sys.m, n: 0, still: true }); words++; });
  fillAi(cfg, sys, names, false, true); const w = whatsNew(cfg, sys); t.skip = [...new Set([...arr(t.skip), ...w.services, ...w.files, ...w.words])]; if (!t.skip.length) delete t.skip;
  return { linked: ids.size, same, words };
}
/** Has this site taken anything? */
export const hasTaken = (cfg) => !!cfg && (arr(cfg.categories).some((c) => c && c.sys) || arr(cfg.media).some((m) => m && m.sys) || (isObj(cfg.sysTake) && !!(cfg.sysTake.words || cfg.sysTake.ai)));
/** Brings changes made in Dorma X to the parts that still follow it. Returns how many places changed. */
export function follow(cfg, sys) {
  const names = siteNames(cfg), by = new Map(arr(sys.categories).filter(Boolean).map((c) => [c.id, c])), files = new Map(arr(sys.media).filter(Boolean).map((m) => [m.id, m])); let n = 0;
  arr(cfg.media).forEach((m) => { // a file that got a new name or was replaced there
    if (!m || !m.sys || !isObj(m.from)) return; const o = files.get(m.sys), key = fileKey(o); if (!o || !key || o.kind !== m.kind || m.from.file !== fileKey(m) || key === m.from.file) return;
    ['assetId', 'url', 'path', 'ext', 'embed', 'bytes', 'w', 'h', 'duration', 'pages'].forEach((k) => { if (o[k] === undefined) delete m[k]; else m[k] = clone(o[k]); });
    m.from = isObj(o.from) ? { ...o.from } : { ...m.from, file: key }; n++; });
  const media = mediaOf(cfg, sys); arr(cfg.categories).forEach((c) => { const o = c && c.sys && by.get(c.sys.id); if (o) n += fillCat(cfg, sys, o, c, names, media); });
  if (isObj(cfg.sysTake)) { if (cfg.sysTake.words) n += fillWords(cfg, sys, names, false).changed; if (cfg.sysTake.ai) n += fillAi(cfg, sys, names, false); }
  return n;
}
/** What Dorma X has now that fits what this site took, and isn't here: { services: [ids], files: [ids], words: [ids] }. */
export function whatsNew(cfg, sys) {
  const skip = new Set(arr(cfg.sysTake && cfg.sysTake.skip)), mine = new Map(arr(cfg.categories).filter(Boolean).map((c) => [c.id, c])), services = [];
  const taken = (id) => { const c = mine.get(id); return !!(c && c.sys) || services.includes(id); };
  offers(sys, cfg).forEach((o) => { if (!o.state && o.parent && taken(o.parent) && !skip.has(o.id)) services.push(o.id); });
  const have = new Set(arr(cfg.media).flatMap((m) => (m ? [m.sys, fileKey(m)] : [])).filter(Boolean)), terms = arr(cfg.glossary && cfg.glossary.terms);
  const files = arr(sys.media).filter((m) => { const c = usable(m) && mine.get(m.category); return c && c.sys && c.sys.pics && !skip.has(m.id) && !have.has(m.id) && !have.has(fileKey(m)); }).map((m) => m.id);
  const words = cfg.sysTake && cfg.sysTake.words ? arr(sys.glossary && sys.glossary.terms).filter((t) => t && t.id && !skip.has(t.id) && !terms.some((x) => x && (x.id === t.id || (x.sys && x.sys.id === t.id) || (x.en && t.en && String(x.en).toLowerCase() === String(t.en).toLowerCase())))).map((t) => t.id) : [];
  return { services, files, words };
}
export function takeNew(cfg, sys) {
  const w = whatsNew(cfg, sys), skip = new Set(arr(cfg.sysTake && cfg.sysTake.skip)), groups = new Map(arr(cfg.categories).filter(Boolean).map((c) => [c.id, c]));
  const pics = w.services.filter((id) => catChain(sys, id).some((c) => { const g = groups.get(c.id); return !!(g && g.sys && g.sys.pics); })), plain = w.services.filter((id) => !pics.includes(id));
  const out = { services: 0, files: bringFiles(cfg, sys, arr(sys.media).filter((m) => m && w.files.includes(m.id) && !skip.has(m.id)), (m) => m.category, siteNames(cfg)), words: 0 };
  /* only the new ones themselves: what is above them is here already */
  [[pics, true], [plain, false]].forEach(([list, pictures]) => { const part = { ...sys, categories: arr(sys.categories) }; list.forEach((id) => { const r = takeOne(cfg, part, id, pictures); out.services++; out.files += r; }); });
  if (w.words.length) out.words = fillWords(cfg, sys, siteNames(cfg), true).n;
  return out;
}
function takeOne(cfg, sys, id, pictures) {
  const c = sys.categories.find((x) => x && x.id === id), names = siteNames(cfg), rec = { id, sys: { id, m: {} } }; ['parent', 'kind', 'off'].forEach((k) => { if (c[k] !== undefined) rec[k] = c[k]; });
  if (pictures) rec.sys.pics = true; cfg.categories.push(rec); const n = pictures ? bringFiles(cfg, sys, filesOf(sys, id), () => id, names) : 0; fillCat(cfg, sys, c, rec, names, mediaOf(cfg, sys)); return n;
}
/** "Not for this site": stop offering these. */
export function skipNew(cfg, sys) { const w = whatsNew(cfg, sys), t = take_(cfg); t.skip = [...new Set([...arr(t.skip), ...w.services, ...w.files, ...w.words])]; }

/** This site's own from now on: keeps everything it has and stops following. */
export const stopFollowing = (c) => { delete c.sys; };
/** Puts back what Dorma X says, everywhere in this service. */
export function takeAgain(cfg, sys, c) { const o = c.sys && arr(sys.categories).find((x) => x && x.id === c.sys.id); return o ? fillCat(cfg, sys, o, c, siteNames(cfg), mediaOf(cfg, sys), true) : 0; }

/** Who uses what: sites = [{ name, categories }] → Map(id in Dorma X → [{ name, own: [parts changed there] }]). */
export function usersOf(sites) {
  const out = new Map(); arr(sites).forEach((s) => arr(s.categories).forEach((c) => { if (!c || !c.sys || !c.sys.id) return; const l = out.get(c.sys.id) || []; l.push({ name: s.name, own: ownParts(c) }); out.set(c.sys.id, l); }));
  return out;
}
