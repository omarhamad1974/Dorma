/* ================= DORMA'S FOLDERS ON ANOTHER SITE (plain helpers) =================
   Another site can choose to use folders of Dorma's Library: cfg.libLinks = { folders: [ids], except: [ids] }. A chosen
   folder brings everything under it, new folders included; `except` leaves a branch out again. The files are only
   looked at: they stay in Dorma's Library and in Dorma's storage. A file that is picked gets one small record in the
   site's own Library, in "From Dorma", with the address of Dorma's file:
     m.from = { site: 'dorma', id: <Dorma's item>, file: <its file when picked> }
   so pages, Publish and the static files work as for any picture. The link holds only while the record still shows that
   file: a cropped, renamed or own copy is the site's own from then on. Pure: no DOM. tests/sharedlib.test.ts. */
import { catChain, catFamily } from './libcats';

export const FROM_DORMA = 'from-dorma';
export const FROM_LABEL = { en: 'From Dorma', ar: 'من دورما' };
/** Kinds another site can use. Drawn scenes and articles belong to the site that made them. */
const KINDS = new Set(['image', 'video', 'audio', 'pdf', 'lottie', 'model']);
const strs = (v) => [...new Set((Array.isArray(v) ? v : []).filter((x) => typeof x === 'string' && x))];
const clone = (v) => JSON.parse(JSON.stringify(v));

/** The site's choice, always in the full shape. */
export const linksOf = (cfg) => { const l = (cfg && cfg.libLinks) || {}; return { folders: strs(l.folders), except: strs(l.except) }; };
export const isLinked = (cfg) => linksOf(cfg).folders.length > 0;
/** Is this folder chosen? The nearest choice on the way up decides. */
export function folderOn(src, links, id) {
  for (const c of catChain(src, id)) { if (links.folders.includes(c.id)) return true; if (links.except.includes(c.id)) return false; }
  return false;
}
/** Ticks or unticks a folder with everything under it. Returns the new choice. */
export function setFolder(src, links, id, on) {
  const fam = catFamily(src, id), next = { folders: links.folders.filter((x) => !fam.has(x)), except: links.except.filter((x) => !fam.has(x)) };
  if (folderOn(src, next, id) !== on) (on ? next.folders : next.except).push(id);
  return next;
}
/** 'on' all of it, 'some' a part of it, 'off'. */
export function folderState(src, links, id) {
  const all = [...catFamily(src, id)].map((x) => folderOn(src, links, x));
  return all.every(Boolean) ? 'on' : all.some(Boolean) ? 'some' : 'off';
}
const usable = (m) => !!m && !!m.id && KINDS.has(m.kind) && !m.hidden && !m.fromGuest;
/** Files in a folder and under it that another site could use. */
export const filesIn = (src, id) => { const fam = catFamily(src, id); return (src.media || []).filter((m) => usable(m) && fam.has(m.category)).length; };

/** What the site sees of Dorma's Library: { media, categories } of the chosen folders only. */
export function linkedView(src, links) {
  const all = (src && src.categories) || [], on = new Set(all.filter((c) => c && folderOn(src, links, c.id)).map((c) => c.id));
  return { media: ((src && src.media) || []).filter((m) => usable(m) && on.has(m.category)), categories: all.filter((c) => c && on.has(c.id)) };
}

/** The file an item shows, wherever it lives. */
export const fileKey = (m) => (m && (m.assetId || m.path || m.ext || (m.embed && m.embed.provider + ':' + m.embed.id))) || '';
/** Still Dorma's file (not a copy, a crop or a renamed one)? */
export const fromDorma = (m) => !!(m && m.from && m.from.site === 'dorma' && m.from.file && m.from.file === fileKey(m));
/** Dorma's item id → the record this site already has for it. */
export const takenFrom = (cfg) => new Map(((cfg && cfg.media) || []).filter(fromDorma).map((m) => [m.from.id, m]));

/* what only means something in Dorma's own Library: other items it points at, notes for the team */
const LEAVE = ['cover', 'skins', 'files', 'fromGuest', 'fromPath', 'hidden', 'division', 'copyOf', 'from'];
/** Puts one of Dorma's files to use here: the record it already has, or a new one. No file is copied. */
export function takeFile(cfg, m) {
  const had = takenFrom(cfg).get(m.id); if (had) { delete had.hidden; return had; }
  cfg.media = Array.isArray(cfg.media) ? cfg.media : []; cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : [];
  if (!cfg.categories.some((c) => c && c.id === FROM_DORMA)) cfg.categories.push({ id: FROM_DORMA, label: { ...FROM_LABEL } });
  const rec = clone(m), ids = new Set(cfg.media.map((x) => x && x.id)); LEAVE.forEach((k) => { delete rec[k]; });
  let id = m.id; for (let n = 2; ids.has(id); n++) id = m.id + '-' + n;
  Object.assign(rec, { id, category: FROM_DORMA, from: { site: 'dorma', id: m.id, file: fileKey(m) } });
  cfg.media.push(rec); return rec;
}

/** Follows Dorma when a file got a new name or was replaced there. Words and crops of this site stay. Returns how many changed. */
export function refreshLinked(cfg, src) {
  const by = new Map(((src && src.media) || []).filter(Boolean).map((m) => [m.id, m])); let n = 0;
  ((cfg && cfg.media) || []).forEach((m) => {
    if (!fromDorma(m)) return; const o = by.get(m.from.id), key = fileKey(o); if (!o || !key || key === m.from.file || o.kind !== m.kind) return;
    ['assetId', 'url', 'path', 'ext', 'embed', 'bytes', 'w', 'h', 'duration', 'pages'].forEach((k) => { if (o[k] === undefined) delete m[k]; else m[k] = clone(o[k]); });
    m.from.file = key; n++;
  });
  return n;
}

/** A new site made from Dorma that keeps using Dorma's stored files: says so on every such item. Returns how many. */
export function markShared(cfg) {
  let n = 0; ((cfg && cfg.media) || []).forEach((m) => { if (m && m.assetId && !String(m.assetId).startsWith('sites/')) { m.from = { site: 'dorma', id: m.id, file: m.assetId }; n++; } });
  return n;
}

/** Every file an item needs (stored or in the project's own folder): itself, a 3D model's still picture, its cut-out. */
export const storedFiles = (m) => [m && m.assetId, m && !m.assetId && m.path, m && m.thumbId, m && m.cutoutId].filter(Boolean);
/** Which of these stored files other sites show. sites = [{ name, media: [lists] }] → Map(file → [site names]). */
export function usedElsewhere(files, sites) {
  const want = new Set(files), out = new Map();
  (sites || []).forEach((s) => (s.media || []).forEach((list) => (Array.isArray(list) ? list : []).forEach((m) => storedFiles(m).forEach((f) => {
    if (!want.has(f)) return; const names = out.get(f) || []; if (!names.includes(s.name)) names.push(s.name); out.set(f, names); }))));
  return out;
}
