/* ================= SERVICES SECTIONS THAT FOLLOW THE TREE =================
   A Services section with source "tree" fills its groups and services from the services tree (Pages and content →
   Categories) every time the site is drawn, so a new service shows by itself and a service switched to Hidden for
   now leaves by itself:
   - From a company (Agency services): a group per service group, its services inside.
   - From a service group (Digital Marketing): that group, its services inside.
   - From a service: that service's group, with only it.
   - From nothing (and the page has no category): a group per company, each holding its service groups, with their
     services under them as sub-services.
   Each card shows the category's name, its short line (c.text), its cover (c.cover, else its newest picture,
   counting everything under it) and opens, by sec.linkTo: "page" its page (c.page), else an automatic pop-up of its
   pictures; "popup" always the pop-up; "none" nothing. Automatic pop-ups are added to the copy as "_svc-<id>".
   Runs on a copy in site.js renderSite (before applySmart, so the pop-up galleries fill too, and before applyServicesOff). Pure; tests/servicesfill.test.ts. */
import { childCategories, topCategories, catFamily, catDepth } from './libcats';
import { bannerBlank } from './banner';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T2 = (en, ar) => ({ en, ar });
export const LINK_TO = [['page', 'Opens its page (or a pop-up of its pictures when it has no page)'], ['popup', 'Opens a pop-up of its pictures'], ['none', 'Nothing']];
const isService = (cfg, c) => { let r = c, n = 0; const m = new Map((cfg.categories || []).map((x) => [x && x.id, x])); while (r && r.parent && m.get(r.parent) && n++ < 4) r = m.get(r.parent); return !!(r && r.kind === 'service'); };

/** The newest picture filed under a category (or anything under it), or "". */
export function coverOf(cfg, c) {
  if (!c) return '';
  if (c.cover && (cfg.media || []).some((m) => m && m.id === c.cover)) return c.cover;
  const fam = catFamily(cfg, c.id);
  const pics = (cfg.media || []).filter((m) => m && !m.hidden && m.kind === 'image' && fam.has(m.category));
  pics.sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
  return pics.length ? pics[0].id : '';
}
const hasPictures = (cfg, c) => { const fam = catFamily(cfg, c.id); return (cfg.media || []).some((m) => m && !m.hidden && (m.kind === 'image' || m.kind === 'video') && fam.has(m.category)); };
const popupId = (c) => '_svc-' + c.id;

/** The category a tree section starts from: its own, else its page's or pop-up's. */
const startOf = (sec, ownerCat) => (typeof sec.category === 'string' && sec.category) || ownerCat || '';

/** The groups a tree section shows, plus the categories that need an automatic pop-up. */
export function treeGroups(cfg, sec, ownerCat = '') {
  const byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  const off = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => off.add(x)); });
  const kids = (id) => childCategories(cfg, id).filter((c) => !off.has(c.id));
  const linkTo = LINK_TO.some((x) => x[0] === sec.linkTo) ? sec.linkTo : 'page';
  const popups = new Set();
  const action = (c) => {
    if (linkTo === 'none') return { type: 'none', target: '' };
    if (linkTo === 'page' && c.page && (cfg.pages || []).some((p) => p && p.id === c.page)) return { type: 'page', target: c.page };
    if (hasPictures(cfg, c)) { popups.add(c.id); return { type: 'modal', target: popupId(c) }; }
    return c.page ? { type: 'page', target: c.page } : { type: 'none', target: '' };
  };
  const item = (c, sub = false) => ({ title: c.label || c.id, text: c.text || '', action: action(c), icon: c.icon || '', media: coverOf(cfg, c), sub, _cat: c.id });
  const more = (c) => (c.page && (cfg.pages || []).some((p) => p && p.id === c.page) && sec.groupMore !== false ? { label: T2('More', 'المزيد'), action: { type: 'page', target: c.page } } : { label: '', action: { type: 'none', target: '' } });
  const group = (c, items) => ({ title: c.label || c.id, text: c.text || '', icon: c.icon || '', media: coverOf(cfg, c), button: more(c), items, _cat: c.id });
  const start = byId.get(startOf(sec, ownerCat));
  let groups;
  if (!start || !isService(cfg, start)) {
    groups = topCategories(cfg).filter((c) => c.kind === 'service' && !off.has(c.id))
      .map((co) => group(co, kids(co.id).flatMap((g) => [item(g), ...kids(g.id).map((s) => item(s, true))])));
  } else if (off.has(start.id)) groups = [];
  else {
    const d = catDepth(cfg, start.id);
    if (d === 0) groups = kids(start.id).map((g) => group(g, kids(g.id).map((s) => item(s))));
    else if (d === 1) groups = [group(start, kids(start.id).map((s) => item(s)))];
    else { const g = byId.get(start.parent); groups = g ? [group(g, [item(start)])] : []; }
  }
  return { groups: groups.filter((g) => g.items.length), popups };
}

/** An automatic pop-up for one service: its name, short line, its pictures, and a button to its page when it has one. */
export function servicePopup(cfg, c) {
  const parent = (cfg.categories || []).find((x) => x && x.id === c.parent);
  return { id: popupId(c), name: c.label || c.id, type: 5, kicker: (parent && parent.label) || '', title: c.label || c.id, text: c.text || '', category: c.id, auto: true,
    more: c.page ? { label: T2('See the service', 'عرض الخدمة'), action: { type: 'page', target: c.page } } : { label: '', action: { type: 'none', target: '' } },
    sections: [{ id: '_svcg-' + c.id, type: 'gallery', source: 'library', categories: [c.id], limit: 12, filterBy: 'none', layout: 'grid', cols: 3, phoneCols: 2, ratio: '1/1', gap: 10, captions: 'none', lightbox: true, title: '' }] };
}

/**
 * The settings with every tree Services section filled in, and the automatic pop-ups they open. The settings passed in
 * are not changed; with no tree section they come back as they are.
 */
export function applyServicesTree(cfg) {
  if (!isObj(cfg)) return cfg;
  const need = new Set(); let any = false;
  const pageCat = (p) => (p && p.category) || ((cfg.categories || []).find((c) => c && c.page && p && c.page === p.id) || {}).id || '';
  const fill = (list, ownerCat) => {
    if (!Array.isArray(list)) return list;
    let changed = false;
    const out = list.map((s) => { if (!isObj(s) || s.type !== 'services' || s.source !== 'tree') return s;
      const r = treeGroups(cfg, s, ownerCat); r.popups.forEach((id) => need.add(id)); changed = true; any = true; return { ...s, groups: r.groups }; });
    return changed ? out : list;
  };
  const pages = (cfg.pages || []).map((p) => { if (!isObj(p)) return p; const s = fill(p.sections, pageCat(p)); return s === p.sections ? p : { ...p, sections: s }; });
  const modals = (cfg.modals || []).map((m) => { if (!isObj(m)) return m; const s = fill(m.sections, m.category || ''); return s === m.sections ? m : { ...m, sections: s }; });
  if (!any) return cfg;
  const have = new Set(modals.map((m) => m && m.id));
  (cfg.categories || []).forEach((c) => { if (c && need.has(c.id) && !have.has(popupId(c))) modals.push(servicePopup(cfg, c)); });
  return { ...cfg, pages, modals };
}

/* ---------- "Make a page" from a category (studio) ---------- */
const slug = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
const labelEn = (l) => (isObj(l) ? l.en || l.ar || '' : String(l || ''));

/**
 * A new page about a category: a banner (its name, short line and a picture from it), its services when it has any
 * (a tree Services section, so it keeps following the tree), and a gallery of its work. The page follows the category
 * (page.category), so every picture set to Auto comes from it. Returns the page; the caller adds it and links c.page.
 * uid makes section ids.
 */
export function pageFromCategory(cfg, c, uid) {
  let id = slug(labelEn(c.label)) || c.id, n = 2;
  const base = id; while ((cfg.pages || []).some((p) => p && p.id === id)) id = base + '-' + n++;
  const clone = (v) => JSON.parse(JSON.stringify(v ?? ''));
  const sections = [
    { ...bannerBlank(), id: uid('s'), type: 'pageBanner', title: clone(c.label), lede: clone(c.text || ''), media: c.cover || '', mediaAuto: c.cover ? undefined : { smart: true, category: '' } },
  ];
  if (childCategories(cfg, c.id).length) sections.push({ id: uid('s'), type: 'services', source: 'tree', category: '', linkTo: 'page', eyebrow: T2('Services', 'الخدمات'), title: T2('What we do', 'ماذا نقدّم'), text: '',
    layout: catDepth(cfg, c.id) === 0 ? 'columns' : 'cards', showText: true, showIcons: true, showPics: true, groups: [] });
  sections.push({ id: uid('s'), type: 'gallery', eyebrow: T2('Previous work', 'أعمال سابقة'), title: T2('Our work', 'من أعمالنا'), text: '', source: 'library', categories: [], onlyTag: '', limit: 12, photos: [],
    filterBy: childCategories(cfg, c.id).length ? 'category' : 'none', allLabel: T2('All', 'الكل'), layout: 'masonry', cols: 3, phoneCols: 2, ratio: '1/1', gap: 12, captions: 'hover', lightbox: true, count: false });
  return { id, title: clone(c.label), nav: false, layout: 'cinematic', category: c.id, sections };
}
