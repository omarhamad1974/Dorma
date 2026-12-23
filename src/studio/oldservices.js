/* ================= OLD SERVICE LISTS (not linked to the services tree) =================
   Before the services tree, services were typed by hand in three places: Services sections with their own groups,
   "Services" pop-ups (type 4, a hand-made list) and pages marked as a service by hand (page.service). They still work,
   but they don't follow the tree, so Pages and content → Services and categories lists them as "Old, not linked to the tree" and offers:
   - a section: Switch to the tree (it then fills itself; its typed groups are kept, unused, so Undo is exact) or Remove,
   - a pop-up: Switch to the tree (it becomes a sections pop-up with a tree Services section first) or Remove, but only
     once nothing opens it any more (Connections),
   - a page: Link it to a tree entry (the entry takes its icon and colour and becomes its one record).
   Every change returns an undo. Pure: tested in tests/oldservices.test.ts. */
import { collectLinks } from './connections';
import { isServiceCat, labelOf } from './libcats';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const txt = (v) => (isObj(v) ? String(v.en || v.ar || '') : String(v || ''));
const fold = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/services?\b/g, '').replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();

/** How many links open this pop-up (menu, buttons, cards, flows…). */
export function opensOf(cfg, modalId) {
  return collectLinks(cfg).filter((l) => l.type === 'modal' && l.target === modalId).length;
}

/** The service tree entry whose name matches a text (English or Arabic, "services" and punctuation ignored), or "". */
export function guessCategory(cfg, ...texts) {
  const want = texts.map((t) => fold(txt(t))).filter(Boolean);
  if (!want.length) return '';
  const cats = (cfg.categories || []).filter((c) => c && c.id && isServiceCat(cfg, c.id));
  for (const w of want) {
    const hit = cats.find((c) => { const l = c.label; return [labelOf(c), isObj(l) ? l.ar : ''].some((x) => x && fold(x) === w); });
    if (hit) return hit.id;
  }
  return '';
}

/** Every old service list: { kind: 'section'|'modal'|'page', key, name, where, host?, sec?, modal?, page?, count, opens, guess }. */
export function oldServiceLists(cfg) {
  const out = [];
  const pageCat = (p) => (p && p.category) || ((cfg.categories || []).find((c) => c && c.page === p.id) || {}).id || '';
  const look = (list, host, hostName, hostKind, ownerCat) => (list || []).forEach((s) => {
    if (!isObj(s) || s.type !== 'services' || s.source === 'tree') return;
    const count = (s.groups || []).reduce((n, g) => n + ((isObj(g) && g.items) || []).length, 0);
    out.push({ kind: 'section', key: 'sec:' + s.id, name: txt(s.title) || txt(s.eyebrow) || 'Services section', where: (hostKind === 'modal' ? 'Pop-up ' : 'Page ') + hostName,
      hostKind, host: host.id, sec: s.id, count, opens: 0, guess: ownerCat || guessCategory(cfg, s.title, ...(s.groups || []).map((g) => isObj(g) && g.title)) });
  });
  (cfg.pages || []).forEach((p) => p && look(p.sections, p, txt(p.title) || p.id, 'page', pageCat(p)));
  (cfg.modals || []).forEach((m) => {
    if (!m || !m.id || m.auto) return;
    look(m.sections, m, txt(m.name) || txt(m.title) || m.id, 'modal', m.category || '');
    if (m.type === 4 && Array.isArray(m.services) && m.services.length)
      out.push({ kind: 'modal', key: 'md:' + m.id, name: txt(m.name) || txt(m.title) || m.id, where: 'Pop-up ' + m.id, modal: m.id, count: m.services.length,
        opens: opensOf(cfg, m.id), guess: m.category || guessCategory(cfg, m.title, m.name, String(m.id).replace(/^md-/, '')) });
  });
  const linked = new Set((cfg.categories || []).filter((c) => c && c.page && isServiceCat(cfg, c.id)).map((c) => c.page));
  (cfg.pages || []).forEach((p) => {
    if (!p || !isObj(p.service) || p.service.on === false || linked.has(p.id)) return;
    out.push({ kind: 'page', key: 'pg:' + p.id, name: txt(p.title) || p.id, where: 'Page ' + p.id, page: p.id, count: 1, opens: 0, guess: guessCategory(cfg, p.title, p.id) });
  });
  return out;
}

const hostOf = (cfg, kind, id) => (kind === 'modal' ? cfg.modals : cfg.pages || []).find((x) => x && x.id === id);
const treeSection = (id, category) => ({ id, type: 'services', source: 'tree', category: category || '', linkTo: 'page', eyebrow: '', title: '', text: '',
  layout: 'cards', showText: true, showIcons: true, showPics: true, groups: [] });

/** Switch one old entry to the tree. category: where it starts from ("" = the page's own). Returns { ok, undo }. */
export function switchToTree(cfg, entry, category, uid = (p) => p + Math.random().toString(36).slice(2, 8)) {
  if (entry.kind === 'section') {
    const host = hostOf(cfg, entry.hostKind, entry.host), s = host && (host.sections || []).find((x) => x && x.id === entry.sec);
    if (!s) return { ok: false };
    const before = { source: s.source, category: s.category };
    s.source = 'tree'; if (category) s.category = category; else if (s.category === undefined) s.category = '';
    if (!s.linkTo) s.linkTo = 'page';
    return { ok: true, undo: () => { if (before.source === undefined) delete s.source; else s.source = before.source; if (before.category === undefined) delete s.category; else s.category = before.category; } };
  }
  if (entry.kind === 'modal') {
    const m = (cfg.modals || []).find((x) => x && x.id === entry.modal); if (!m) return { ok: false };
    const before = clone(m);
    m.type = 5; m.sections = [treeSection(uid('s'), category), ...(Array.isArray(m.sections) ? m.sections : [])];
    if (category && !m.category) m.category = category;
    return { ok: true, undo: () => { Object.keys(m).forEach((k) => delete m[k]); Object.assign(m, before); } };
  }
  if (entry.kind === 'page') return linkPageToTree(cfg, entry.page, category);
  return { ok: false };
}

/** A tree entry becomes this page's service: it links to the page and takes the page's icon and colour (one record). */
export function linkPageToTree(cfg, pageId, catId) {
  const p = (cfg.pages || []).find((x) => x && x.id === pageId), c = (cfg.categories || []).find((x) => x && x.id === catId);
  if (!p || !c || !isServiceCat(cfg, c.id)) return { ok: false };
  const beforeC = clone(c), beforeS = p.service === undefined ? undefined : clone(p.service);
  c.page = p.id;
  if (isObj(p.service)) { if (!c.icon && p.service.icon) c.icon = p.service.icon; if (!c.color && p.service.color) c.color = p.service.color; }
  delete p.service;
  return { ok: true, undo: () => { Object.keys(c).forEach((k) => delete c[k]); Object.assign(c, beforeC); if (beforeS === undefined) delete p.service; else p.service = beforeS; } };
}

/** Remove one old entry (a section, or a pop-up nothing opens). Returns { ok, undo, why? }. */
export function removeOld(cfg, entry) {
  if (entry.kind === 'section') {
    const host = hostOf(cfg, entry.hostKind, entry.host), list = host && host.sections, i = list ? list.findIndex((x) => x && x.id === entry.sec) : -1;
    if (i < 0) return { ok: false };
    const [s] = list.splice(i, 1);
    return { ok: true, undo: () => list.splice(i, 0, s) };
  }
  if (entry.kind === 'modal') {
    const n = opensOf(cfg, entry.modal); if (n) return { ok: false, why: 'opened', opens: n };
    const i = (cfg.modals || []).findIndex((x) => x && x.id === entry.modal); if (i < 0) return { ok: false };
    const [m] = cfg.modals.splice(i, 1);
    return { ok: true, undo: () => cfg.modals.splice(i, 0, m) };
  }
  if (entry.kind === 'page') {
    const p = (cfg.pages || []).find((x) => x && x.id === entry.page); if (!p || !isObj(p.service)) return { ok: false };
    const before = clone(p.service); delete p.service; // the page stays; it just stops being a hand-made service
    return { ok: true, undo: () => { p.service = before; } };
  }
  return { ok: false };
}
