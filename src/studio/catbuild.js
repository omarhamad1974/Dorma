/* ================= BUILD FROM A CATEGORY =================
   Giving a carousel, section, flow or pop-up a category can build it straight away: the studio asks only how many
   pictures (slides, cards, items) and fills them with that category's Library pictures (its sub-categories too, spread
   over them) and short words that already exist for it:
   - the title of each one is the picture's own title or caption from the Library, else the name of the category the
     picture sits in (a service, a service group…), with the category (or its group) as the small label above;
   - the line under it is one of that category's sentences (Pages and content → Services and categories → Sentences; a category with
     none borrows its parent's), else its short line (c.text). Nothing is made up: when there are no words, it stays empty.
   Everything it writes is ordinary content: edit, move or delete it afterwards. Undo is in the studio.
   A Services section (and a Hero carousel) can also follow the services tree, which keeps filling itself.
   Pure: no DOM. tests/catbuild.test.ts. */
import { catFamily, childCategories } from './libcats';
import { pickLine } from './sentencebank';
import { makePicker, LOGO_TYPES, logoCount } from './smartfill';
import { markAllows } from './webmark';
import { socialCats, isSocialFile, opensSocial } from './socialfiles';
import { SECTION_TYPES } from './data';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const hasText = (t) => (isObj(t) ? !!String(t.en || '').trim() || !!String(t.ar || '').trim() : !!String(t || '').trim());
const T2 = (t) => (isObj(t) ? { en: t.en || '', ar: t.ar || '' } : { en: String(t || ''), ar: '' });
const EMPTY = () => ({ en: '', ar: '' });

/** Section types that build from a category with a number of pictures, and what each one calls them. */
export function buildWhat(kind, type) {
  if (kind === 'carousel') return 'slides';
  if (kind === 'flow') return 'items';
  if (kind === 'modal') return '';
  if (type === 'services' || type === 'logoWall' || type === 'marquee' || type === 'blog' || type === 'shop') return '';
  if (type === 'gallery') return 'pictures';
  const L = listField(type); if (L) return L.media ? 'cards' : 'items';
  return mediaKeys(type).length ? '' : null; // one picture: no number to ask; null: nothing to build
}
/** A sensible number to suggest: what it has now (when more than one), else 6 (3 for cards). */
export function suggestCount(obj, kind) {
  const have = kind === 'carousel' ? (obj.slides || []).length : kind === 'flow' ? (obj.items || []).length
    : obj.type === 'gallery' ? (obj.photos || []).length : (() => { const L = listField(obj.type); return L ? (obj[L.key] || []).length : 0; })();
  if (have > 1) return have;
  return kind === 'carousel' || obj.type === 'gallery' ? 6 : 3;
}

/* ---------- which fields hold the words and pictures ---------- */
const fieldsOf = (type) => ((SECTION_TYPES[type] || {}).fields || []);
const TITLE_KEYS = ['title', 'name', 'label', 'quote'], TEXT_KEYS = ['text', 'lede', 'role', 'subtitle', 'sector'];
/** The list a section shows its cards in: { key, media, title, text } (the item keys), or null. */
export function listField(type) {
  const lists = fieldsOf(type).filter((f) => f[1] === 'list');
  let best = null;
  lists.forEach((f) => { const sub = ((f[3] || {}).fields || []);
    const media = (sub.find((x) => x[1] === 'media') || [])[0] || '';
    const title = TITLE_KEYS.find((k) => sub.some((x) => x[0] === k && x[1] === 'text')) || '';
    const text = TEXT_KEYS.find((k) => k !== title && sub.some((x) => x[0] === k && (x[1] === 'area' || x[1] === 'text'))) || '';
    if (!title && !media) return;
    const it = { key: f[0], media, title, text };
    if (!best || (media && !best.media)) best = it; });
  return best;
}
/** The section's own picture keys (not in a list). */
export function mediaKeys(type) { return fieldsOf(type).filter((f) => f[1] === 'media').map((f) => f[0]); }

/* ---------- what goes in ---------- */
/**
 * Up to n entries { media, cat, group, title, text } from a category: pictures from it and every category under it,
 * taken in turn from each category directly under it so the services are spread out, pictures not used elsewhere first.
 * When there are no pictures at all, one entry per category under it (title and words only, its cover if it has one).
 */
export function buildEntries(cfg, catId, n, { seed = '', kinds = 'image' } = {}) {
  n = Math.max(0, Math.min(60, n | 0)); if (!catId || !n) return [];
  const cats = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  const root = cats.get(catId); if (!root) return [];
  const off = new Set(); (cfg.categories || []).forEach((x) => { if (x && x.off) catFamily(cfg, x.id).forEach((y) => off.add(y)); });
  const kids = childCategories(cfg, catId).filter((k) => !off.has(k.id));
  const pick = makePicker(cfg);
  const rule = (cid) => ({ cats: [cid], kinds, order: 'newest', unusedFirst: true, seed: seed + cid });
  // one pool per category under it (each with its whole family), plus the category's own pictures
  const pools = kids.map((k) => ({ cat: k.id, ids: [] }));
  const sfam = socialCats(cfg), social = opensSocial(cfg, catId, sfam);
  const ownIds = (cfg.media || []).filter((m) => m && !m.hidden && m.category === catId && (social || !isSocialFile(m, sfam))).map((m) => m.id);
  const famOf = new Map(kids.map((k) => [k.id, catFamily(cfg, k.id)]));
  const ordered = pick.take(rule(catId), Math.min(500, (cfg.media || []).length)); // every picture once, unused first
  const seen = new Set(), all = ordered.filter((id) => !seen.has(id) && seen.add(id));
  const byId = new Map((cfg.media || []).filter(Boolean).map((m) => [m.id, m]));
  all.forEach((id) => { const m = byId.get(id); if (!m || off.has(m.category)) return;
    const p = pools.find((x) => famOf.get(x.cat).has(m.category)); if (p) p.ids.push(id); });
  const rest = all.filter((id) => ownIds.includes(id));
  if (rest.length || !pools.length) pools.push({ cat: catId, ids: pools.length ? rest : all.filter((id) => !off.has((byId.get(id) || {}).category)) });
  const picks = [];
  for (let round = 0; picks.length < n; round++) {
    let any = false;
    pools.forEach((p) => { if (picks.length < n && p.ids[round]) { picks.push(p.ids[round]); any = true; } });
    if (!any) break;
  }
  const count = new Map(), words = (cid) => { const k = count.get(cid) || 0; count.set(cid, k + 1);
    const line = pickLine(cfg, cid, k, seed), c = cats.get(cid);
    return line ? T2(line) : c && hasText(c.text) ? T2(c.text) : EMPTY(); };
  const groupOf = (cid) => { const c = cats.get(cid); const p = c && c.parent ? cats.get(c.parent) : null; return p ? T2(p.label) : EMPTY(); };
  const pageOf = (cid) => { const c = cats.get(cid); return c && c.page && (cfg.pages || []).some((p) => p && p.id === c.page) ? c.page : ''; };
  if (!picks.length) {
    const coverOk = (id) => !!id && markAllows(cfg, byId.get(id));
    return kids.slice(0, n).map((k) => ({ media: coverOk(k.cover) ? k.cover : '', cat: k.id, group: T2(root.label), title: T2(k.label), text: words(k.id), page: pageOf(k.id) }));
  }
  return picks.map((id) => { const m = byId.get(id) || {}, cid = cats.has(m.category) ? m.category : catId, catLabel = T2((cats.get(cid) || root).label);
    // a picture's own title or caption (written in the Library) names it best; else the name of its category
    const own = [m.title, m.caption].find((t) => hasText(t) && !/\.(jpe?g|png|webp|gif|mp4|webm)$/i.test(String(isObj(t) ? t.en : t)));
    let text = words(cid); if (!hasText(text) && hasText(m.description)) text = T2(m.description);
    return own ? { media: id, cat: cid, group: catLabel, title: T2(own), text, page: pageOf(cid) }
      : { media: id, cat: cid, group: cid === catId ? EMPTY() : groupOf(cid), title: catLabel, text, page: pageOf(cid) }; });
}

/* ---------- building ---------- */
/** An empty copy of an item, keeping its settings (kind, size…) but none of its words or pictures. */
function blankLike(it, keys) {
  const o = isObj(it) ? clone(it) : {};
  keys.filter(Boolean).forEach((k) => { if (k in o) o[k] = isObj(o[k]) ? EMPTY() : ''; });
  delete o.hidden; delete o.id; ['mediaAuto', 'imageAuto', 'bankLine', 'category'].forEach((k) => delete o[k]);
  return o;
}
const act = (page) => (page ? { type: 'page', target: page } : { type: 'none', target: '' });

/**
 * Builds obj from category catId with n pictures, in place. kind: 'carousel' | 'section' | 'flow' | 'modal'.
 * uid makes new ids. Returns { ok, n, msg }: n = how many pictures it put in.
 */
export function buildFromCategory(cfg, obj, kind, catId, n, uid = (p) => p + Math.random().toString(36).slice(2, 9)) {
  if (!isObj(obj) || !catId) return { ok: false, n: 0, msg: 'Pick a category first.' };
  const c = (cfg.categories || []).find((x) => x && x.id === catId);
  if (!c) return { ok: false, n: 0, msg: 'That category no longer exists.' };
  const name = T2(c.label).en || c.id, seed = obj.id || '';
  if (kind === 'section' && obj.type === 'services') {
    obj.source = 'tree'; obj.category = catId;
    return { ok: true, n: 0, msg: 'This Services section now follows ' + name + ' in the services tree: its services, pictures and short lines fill in by themselves.' };
  }
  if (kind === 'section' && LOGO_TYPES.includes(obj.type)) { // follows the category instead of fixing today's logos
    obj.source = 'library'; obj.category = catId; obj.categories = [];
    const k = logoCount(cfg, catId);
    return { ok: true, n: k.shown, msg: 'Shows every picture in ' + name + ' (' + k.shown + ' now), and follows it from here on.' };
  }
  if (kind === 'carousel' && obj.source === 'tree') return { ok: false, n: 0, msg: 'This carousel already follows the services tree and fills itself.' };
  const E = buildEntries(cfg, catId, n, { seed });
  if (!E.length) return { ok: false, n: 0, msg: name + ' has no pictures in the Library yet, and no categories under it. Add pictures to it first.' };
  const pics = E.filter((e) => e.media).length;
  if (kind === 'carousel') {
    const old = Array.isArray(obj.slides) ? obj.slides : [];
    obj.slides = E.map((e, i) => { const base = old[i] ? clone(old[i]) : blankLike(old[0], ['eyebrow', 'title', 'lede', 'media']);
      delete base.bankLine; delete base.mediaAuto;
      return { ...base, id: base.id || uid('sl'), media: e.media || base.media || '', eyebrow: e.group, title: e.title, lede: e.text, category: e.cat, hidden: false }; });
    if (isObj(obj.autoPics)) obj.autoPics.on = false;
  } else if (kind === 'flow') {
    const old = Array.isArray(obj.items) ? obj.items : [], kindOf = (old[0] && old[0].kind) || 'button';
    obj.items = E.map((e, i) => { const base = old[i] ? clone(old[i]) : blankLike(old[0], ['label', 'detail', 'media']);
      return { icon: '', svg: '', showIndex: false, anim: null, ...base, id: base.id || uid('x'), kind: base.kind || kindOf, label: e.title, detail: e.text, media: e.media || '', action: e.page ? act(e.page) : base.action || act('') }; });
    obj.category = catId;
  } else if (kind === 'modal') {
    if (Array.isArray(obj.media)) obj.media = obj.media.map((x, i) => (E[i] && E[i].media) || x);
    if (!hasText(obj.title)) obj.title = T2(c.label);
    if (!hasText(obj.text) && hasText(c.text)) obj.text = T2(c.text);
    obj.category = catId;
  } else {
    const type = obj.type;
    if (type === 'gallery') {
      obj.source = 'pick'; obj.photos = E.filter((e) => e.media).map((e) => ({ media: e.media, caption: e.title, tag: '' }));
    } else {
      const L = listField(type);
      if (L) {
        const old = Array.isArray(obj[L.key]) ? obj[L.key] : [];
        obj[L.key] = E.map((e, i) => { const base = old[i] ? clone(old[i]) : blankLike(old[0], [L.media, L.title, L.text]);
          if (L.media) { base[L.media] = e.media || ''; delete base[L.media + 'Auto']; if (L.media === 'image') delete base.imageHidden; }
          if (L.title) base[L.title] = e.title;
          if (L.text) base[L.text] = e.text;
          delete base.hidden; if (!base.id && old[0] && old[0].id) base.id = uid('i');
          return base; });
      }
      // the section's own picture(s): the first picture(s) of the category
      const own = mediaKeys(type); let k = 0;
      own.forEach((key) => { const e = E[k++] || E[0]; if (e && e.media) { obj[key] = e.media; delete obj[key + 'Auto']; if (key === 'media') delete obj.mediaHidden; } });
      // its own heading and words, only where empty
      if (!L || own.length) {
        if (!hasText(obj.title) && fieldsOf(type).some((f) => f[0] === 'title')) obj.title = T2(c.label);
        const tk = ['text', 'lede'].find((x) => fieldsOf(type).some((f) => f[0] === x));
        if (tk && !hasText(obj[tk]) && hasText(E[0].text)) obj[tk] = E[0].text;
      }
    }
    if (isObj(obj.autoPics)) obj.autoPics.on = false;
  }
  if (kind !== 'flow' && kind !== 'modal' && !obj.category) obj.category = catId;
  const what = kind === 'carousel' ? 'slide' : kind === 'flow' ? 'item' : 'picture';
  const many = kind === 'carousel' || kind === 'flow' ? E.length : pics;
  return { ok: true, n: pics, msg: 'Built from ' + name + ': ' + many + ' ' + what + (many === 1 ? '' : 's') + (pics < n && kind !== 'modal' && buildWhat(kind, obj.type) ? ' (it has ' + pics + ' picture' + (pics === 1 ? '' : 's') + ' to use)' : '') + '. Change anything you like.' };
}
