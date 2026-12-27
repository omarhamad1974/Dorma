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
import { fillObjects } from './carouselobject';
import { preferMarked, markAllows } from './webmark';
import { childCategories, topCategories, catFamily, catDepth, shownCategories, isServiceCat } from './libcats';
import { bannerBlank } from './banner';
import { pickLine } from './sentencebank';
import { popCtaSection } from './popcta';
import { guideSection } from './svcguide';
import { svcButton } from './svcbuttons';
import { STYLE_FILLED, fillStyle } from './stylekit';
import { fillMenu, serviceModel } from './modelsections';
import { TABLE_FILLED, fillTable, popKindSection } from './tablemodel';
import { shownNeeds, needServices, needPicture, needPopupId, quoteButton, quoteSection, ON_CARD } from './needs';
/* a service's longer description (c.desc, Writing help → Service facts for AI) and short name (c.short) */
const has = (v) => (typeof v === 'string' ? !!v.trim() : !!(v && typeof v === 'object' && ((v.en || '').trim() || (v.ar || '').trim())));
const longOf = (c) => (has(c.desc) ? c.desc : c.text || '');

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T2 = (en, ar) => ({ en, ar });
export const LINK_TO = [['page', 'Opens its page (or a pop-up of its pictures when it has no page)'], ['popup', 'Opens a pop-up of its pictures'], ['here', 'Opens right here, below the cards (its pictures and sub-services)'], ['none', 'Nothing']];
/** Where sub-services open, in the words of "Make from this" (sec.linkTo values). */
export const OPENS = [['here', 'On the same page, below the cards'], ['popup', 'In a pop-up'], ['page', 'On their own page']];
/** Pictures of a category (and everything under it), newest first, for "Opens right here". */
export function picsOf(cfg, c, n = 6) {
  const fam = catFamily(cfg, c.id);
  return preferMarked(cfg, (cfg.media || []).filter((m) => m && !m.hidden && m.kind === 'image' && fam.has(m.category)))
    .sort((a, b) => String(b.added || '').localeCompare(String(a.added || ''))).slice(0, n).map((m) => m.id);
}
const isService = (cfg, c) => { let r = c, n = 0; const m = new Map((cfg.categories || []).map((x) => [x && x.id, x])); while (r && r.parent && m.get(r.parent) && n++ < 4) r = m.get(r.parent); return !!(r && r.kind === 'service'); };

/** The newest picture filed under a category (or anything under it), or "". */
export function coverOf(cfg, c) {
  if (!c) return '';
  if (c.cover && (cfg.media || []).some((m) => m && m.id === c.cover && markAllows(cfg, m))) return c.cover;
  const fam = catFamily(cfg, c.id);
  const pics = preferMarked(cfg, (cfg.media || []).filter((m) => m && !m.hidden && m.kind === 'image' && fam.has(m.category))).slice();
  pics.sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
  return pics.length ? pics[0].id : '';
}
const hasPictures = (cfg, c) => { const fam = catFamily(cfg, c.id); return preferMarked(cfg, (cfg.media || []).filter((m) => m && !m.hidden && (m.kind === 'image' || m.kind === 'video') && fam.has(m.category))).length > 0; };
/* a service opens something when it has pictures, services under it, or words to read (then: its text and Request a quote) */
const hasContent = (cfg, c) => hasPictures(cfg, c) || (cfg.categories || []).some((x) => x && x.parent === c.id && !x.off) || has(c.desc) || has(c.text);
const popupId = (c) => '_svc-' + c.id;
/** Has this service something to show in a pop-up of its own? */
export const serviceHasContent = (cfg, c) => hasContent(cfg, c);
/** An automatic service pop-up (_svc-<id>) whose service is still there: made while the site is drawn, so it is in no list. */
export const autoPopupOk = (cfg, id) => /^_svc-/.test(String(id || '')) && (cfg.categories || []).some((c) => c && '_svc-' + c.id === id);
/** Where a service's picture goes on its card inside its parent (c.cardPic): behind it, before it, after it, or none. */
export const CARD_PICS = [['', 'As the section shows it'], ['bg', 'Behind it (background picture)'], ['before', 'Before it'], ['after', 'After it'], ['none', 'No picture']];
/** A service's own card look { place, media, shade }, or null when it follows the section. */
export function cardLook(cfg, c) {
  if (!c || !['bg', 'before', 'after', 'none'].includes(c.cardPic)) return null;
  const media = c.cardMedia && (cfg.media || []).some((m) => m && m.id === c.cardMedia && markAllows(cfg, m)) ? c.cardMedia : coverOf(cfg, c);
  const sh = Number(c.cardShade);
  return { place: c.cardPic, media, shade: c.cardShade === '' || c.cardShade == null || !isFinite(sh) ? null : Math.max(0, Math.min(.9, sh)) };
}
const hasKids = (cfg, c) => (cfg.categories || []).some((x) => x && x.parent === c.id && !x.off);
/** How many levels of the tree a section or carousel shows below where it starts (0 = all of them, as before). */
export const LEVELS = [['', 'All levels'], ['1', 'One level (the next one only)'], ['2', 'Two levels'], ['3', 'Three levels']];
export const levelsOf = (sec) => ([1, 2, 3].includes(+((sec && sec.levels) || 0)) ? +sec.levels : 0);

/** How one service opens. Order: a section set to "Ignore each service's choice" uses its own setting; else the page's or pop-up's
 *  "Services here open" (force: "page" or "popup"); else the service's own choice (c.opens); else the section's "Each service opens".
 *  Only sections that open a page or a pop-up are affected: "Right here" and "Nothing" stay as the section says. */
export const SERVICE_OPENS = [['', 'As the section says'], ['page', 'Its page'], ['popup', 'A pop-up first (with a button to its page)']];
export const PAGE_OPENS = [['', 'Each service decides (or its section)'], ['page', 'Their pages directly'], ['popup', 'A pop-up first, with a button to the page']];
const isMode = (v) => v === 'page' || v === 'popup';
export function opensFor(sectionLinkTo, c, sec, force) {
  if (!(sectionLinkTo === 'page' || sectionLinkTo === 'popup')) return sectionLinkTo;
  if (sec && sec.ownChoice === 'ignore') return sectionLinkTo;
  if (isMode(force)) return force;
  return c && isMode(c.opens) ? c.opens : sectionLinkTo;
}

/** What a button for one service should open (used by the slides import: [UV printing](service:uv-printing)): its page or its automatic
 *  pop-up, following the service's own "When someone taps this service" choice. Returns { action, warn }; warn is "" when all is well. */
export function serviceAction(cfg, c) {
  if (!c) return { action: { type: 'none', target: '' }, warn: 'no service with that id or name' };
  const pageOk = c.page && (cfg.pages || []).some((p) => p && p.id === c.page);
  const popupOk = hasContent(cfg, c);
  const wantPopup = c.opens === 'popup';
  if (wantPopup && popupOk) return { action: { type: 'modal', target: popupId(c) }, warn: '' };
  if (pageOk) return { action: { type: 'page', target: c.page }, warn: '' };
  if (popupOk) return { action: { type: 'modal', target: popupId(c) }, warn: '' };
  return { action: { type: 'none', target: '' }, warn: 'it has no page, no pictures, no text and no services under it, so the button does nothing' };
}

/** The category a tree section starts from: its own, else its page's or pop-up's. */
const startOf = (sec, ownerCat) => (typeof sec.category === 'string' && sec.category) || ownerCat || '';

/** The groups a tree section shows, plus the categories that need an automatic pop-up. */
export function treeGroups(cfg, sec, ownerCat = '', force = '') {
  const byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  const off = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => off.add(x)); });
  const kids = (id) => childCategories(cfg, id).filter((c) => !off.has(c.id));
  const linkTo = LINK_TO.some((x) => x[0] === sec.linkTo) ? sec.linkTo : 'page';
  const popups = new Set();
  /* its page, else its automatic pop-up (its pictures and the services under it, with a button to its page) */
  const deep = (c, mode) => {
    if (mode === 'page' && c.page && (cfg.pages || []).some((p) => p && p.id === c.page)) return { type: 'page', target: c.page };
    if (hasContent(cfg, c)) { popups.add(c.id); return { type: 'modal', target: popupId(c) }; }
    return c.page ? { type: 'page', target: c.page } : { type: 'none', target: '' };
  };
  const action = (c) => {
    if (linkTo === 'none') return { type: 'none', target: '' };
    if (linkTo === 'here') return { type: 'here', target: c.id };
    return deep(c, opensFor(linkTo, c, sec, force));
  };
  const L = levelsOf(sec);
  const here = linkTo === 'here', nPics = Math.max(0, Math.min(12, Number(sec.herePics) || 6));
  const hasPage = (c) => !!(c.page && (cfg.pages || []).some((p) => p && p.id === c.page));
  let shallow = false; // the levels below the cards are not shown: "Opens right here" lists them in its panel
  const item = (c, sub = false) => {
    const it = { title: (sec.shortNames && has(c.short) ? c.short : c.label) || c.id, text: c.hideDesc ? '' : (c.text || ''), action: action(c), icon: c.icon || '', iconColor: c.color || '', media: coverOf(cfg, c), sub, _cat: c.id };
    const lk = sec.ownLooks === false ? null : cardLook(cfg, c); if (lk) it.look = lk;
    if (here) { it.pics = picsOf(cfg, c, nPics); it.line = (has(c.desc) ? c.desc : c.text) || pickLine(cfg, c.id, 0, sec.id || '') || ''; if (hasPage(c) && !svcButton(c, 'page').hidden) { it.page = c.page; it.pageLabel = svcButton(c, 'page').label; }
      if (shallow) it.kids = kids(c.id).map((k) => ({ title: k.label || k.id, icon: k.icon || '', iconColor: k.color || '', action: deep(k, 'page'), _cat: k.id })); }
    return it;
  };
  const more = (c) => { const b = svcButton(c, 'more'); return c.page && (cfg.pages || []).some((p) => p && p.id === c.page) && sec.groupMore !== false && !b.hidden ? { label: b.label, action: { type: 'page', target: c.page } } : { label: '', action: { type: 'none', target: '' } }; }; // the service's own words or Hide (svcbuttons.js)
  const group = (c, items) => ({ title: c.label || c.id, text: c.text || '', icon: c.icon || '', iconColor: c.color || '', media: coverOf(cfg, c), button: more(c), items, _cat: c.id });
  const start = byId.get(startOf(sec, ownerCat));
  let groups;
  const bare = (items) => ({ title: '', text: '', icon: '', iconColor: '', media: '', button: { label: '', action: { type: 'none', target: '' } }, items });
  const companies = () => topCategories(cfg).filter((c) => c.kind === 'service' && !off.has(c.id));
  const d0 = start && isService(cfg, start) && !off.has(start.id) ? catDepth(cfg, start.id) : -1;
  if (!start || !isService(cfg, start)) shallow = L === 1 || L === 2; else if (d0 === 0) shallow = L === 1; else shallow = true;
  if ((!start || !isService(cfg, start)) && L === 1) groups = [bare(companies().map((co) => item(co)))];
  else if ((!start || !isService(cfg, start)) && L === 2) groups = companies().map((co) => group(co, kids(co.id).map((g) => item(g))));
  else if (d0 === 0 && L === 1) groups = [group(start, kids(start.id).map((g) => item(g)))];
  else if (!start || !isService(cfg, start)) {
    groups = topCategories(cfg).filter((c) => c.kind === 'service' && !off.has(c.id))
      .map((co) => group(co, kids(co.id).flatMap((g) => [item(g), ...kids(g.id).map((s) => item(s, true))])));
  } else if (off.has(start.id)) groups = [];
  else {
    const d = catDepth(cfg, start.id);
    if (sec.direct) groups = [group(start, kids(start.id).map((s) => item(s)))]; // a service's own pop-up: the services directly under it, at any depth
    else if (d === 0) groups = kids(start.id).map((g) => group(g, kids(g.id).map((s) => item(s))));
    else if (d === 1) groups = [group(start, kids(start.id).map((s) => item(s)))];
    else { const g = byId.get(start.parent); groups = g ? [group(g, [item(start)])] : []; }
  }
  if (sec.noHead) groups = groups.map((g) => bare(g.items)); // inside a service's own pop-up: its name is already the pop-up's title
  return { groups: groups.filter((g) => g.items.length), popups };
}

/** An automatic pop-up for one service: its name, short line, its pictures, and a button to its page when it has one. */
export function servicePopup(cfg, c) {
  const parent = (cfg.categories || []).find((x) => x && x.id === c.parent);
  const sub = hasKids(cfg, c) ? [{ id: '_svct-' + c.id, type: 'services', source: 'tree', category: c.id, levels: 1, direct: true, noHead: true, linkTo: 'page', layout: 'cards', eyebrow: '', title: '', text: '', showText: true, showIcons: true, showPics: true, groups: [] }] : [];
  const pop = { id: popupId(c), name: c.label || c.id, type: 5, kicker: (parent && parent.label) || '', title: c.label || c.id, text: longOf(c), category: c.id, auto: true,
    more: c.page && (cfg.pages || []).some((p) => p && p.id === c.page) && !svcButton(c, 'page').hidden ? { label: svcButton(c, 'page').label, action: { type: 'page', target: c.page } } : { label: '', action: { type: 'none', target: '' } },
    sections: [{ id: '_svcg-' + c.id, type: 'gallery', source: 'library', categories: [c.id], limit: 12, filterBy: 'none', layout: 'grid', cols: 3, phoneCols: 2, ratio: '1/1', gap: 10, captions: 'none', lightbox: true, title: '' }] };
  if (!hasPictures(cfg, c)) pop.sections = [];
  const extra = new Set(), kind = popKindSection(cfg, c, treeHelp(cfg, extra)); // its own kind of pop-up (c.popKind): compare, pick one, your name on it, steps
  if (!(kind && kind.type === 'tablePick' && kind.items.some((x) => x._cat))) pop.sections.unshift(...sub); // choices made of the services under it replace their cards
  if (kind) { pop.sections.unshift(kind); if (has(c.text)) pop.text = c.text; /* the short line, so the part to try is seen at once */ pop.kind = c.popKind; if (extra.size) pop.needs = [...extra]; }
  const guide = guideSection(cfg, c); if (guide) pop.sections.push(guide); // a card to a helpful page, such as the paper guide (svcguide.js)
  const ask = ((cfg.site || {}).quoteAsk || {}).inServices !== false && quoteSection(cfg, '_svcq-' + c.id, [c.id], ''); if (ask) pop.sections.push(ask); // Request a quote with this service picked (needs.js)
  const cta = popCtaSection(cfg, c); if (cta) pop.sections.push(cta); // the optional call to action at the bottom (popcta.js)
  return pop;
}


/* ---------- Solution finder: client needs and service groups (needs.js) ---------- */
/** One service as a card or button: its name, short line, icon, picture and what it opens. */
function serviceItem(cfg, c, popups, force = '') {
  const page = c.page && (cfg.pages || []).some((p) => p && p.id === c.page) && opensFor('page', c, null, force) === 'page';
  if (!page) popups.add(c.id);
  return { title: c.label || c.id, text: c.hideDesc ? '' : c.text || '', icon: c.icon || '', iconColor: c.color || '', media: coverOf(cfg, c), action: page ? { type: 'page', target: c.page } : { type: 'modal', target: popupId(c) }, _cat: c.id };
}
/** What a finder section shows: { needCards, serviceCards } and the pop-ups of services they open. */
export function finderCards(cfg, sec, force = '') {
  const popups = new Set(), quote = (ids, what) => (sec.showQuote === false ? null : quoteButton(cfg, ids, what));
  const needCards = shownNeeds(cfg).map((n) => { const list = needServices(cfg, n), first = list.slice(0, ON_CARD);
    const page = n.page && (cfg.pages || []).some((p) => p && p.id === n.page);
    return { id: n.id, title: n.title, text: n.text, icon: n.icon || (list.find((c) => c.icon) || {}).icon || '', iconColor: '', media: needPicture(cfg, n, (c) => coverOf(cfg, c)),
      action: page ? { type: 'page', target: n.page } : { type: 'modal', target: needPopupId(n) }, items: first.map((c) => serviceItem(cfg, c, popups, force)), quote: quote(list.map((c) => c.id), n.title) }; });
  const off = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => off.add(x)); });
  const kids = (id) => childCategories(cfg, id).filter((c) => !off.has(c.id));
  const serviceCards = topCategories(cfg).filter((c) => c.kind === 'service' && !off.has(c.id)).flatMap((co) => (kids(co.id).length ? kids(co.id) : [co]))
    .map((g) => ({ id: g.id, ...serviceItem(cfg, g, popups, force), items: kids(g.id).map((c) => serviceItem(cfg, c, popups, force)), quote: quote([g.id], '') }));
  return { needCards, serviceCards, popups };
}
/** What the "On the table" sections and pop-up kinds need from the tree (tablemodel.js). popups collects the pop-ups their buttons open. */
export function treeHelp(cfg, popups, ownerCat = '', force = '') {
  const off = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => off.add(x)); });
  const kids = (id) => childCategories(cfg, id).filter((c) => !off.has(c.id));
  const byId = (id) => (cfg.categories || []).find((c) => c && c.id === id && !off.has(id)) || null;
  return { ownerCat, popups, kids, byId, cover: (c) => coverOf(cfg, c), companies: () => topCategories(cfg).filter((c) => c.kind === 'service' && !off.has(c.id)), item: (c) => serviceItem(cfg, c, popups, force),
    needCards: () => { const r = finderCards(cfg, {}, force); r.popups.forEach((id) => popups.add(id)); return r.needCards; },
    needPics: (id, n) => { const need = shownNeeds(cfg).find((x) => x.id === id); if (!need) return []; // its own picture, then one per service, then more of theirs
      const list = needServices(cfg, need); return [...new Set([needPicture(cfg, need, (c) => coverOf(cfg, c)), ...list.map((c) => coverOf(cfg, c)), ...list.flatMap((c) => picsOf(cfg, c, 3))].filter(Boolean))].slice(0, n); } };
}
/** The automatic pop-up of a need: its words, its services as cards, their pictures and Request a quote. */
export function needPopup(cfg, n, popups) {
  const list = needServices(cfg, n), items = list.map((c) => serviceItem(cfg, c, popups)), ids = list.map((c) => c.id);
  const pics = preferMarked(cfg, (cfg.media || []).filter((m) => m && !m.hidden && m.kind === 'image' && ids.some((id) => catFamily(cfg, id).has(m.category))));
  const sections = [];
  if (items.length) sections.push({ id: '_needs-' + n.id, type: 'services', layout: 'cards', eyebrow: '', title: T2('Services that help', 'خدمات تساعدك'), text: '', showText: true, showIcons: true, showPics: true, groups: [{ title: '', text: '', icon: '', iconColor: '', media: '', button: { label: '', action: { type: 'none', target: '' } }, items }] });
  if (pics.length > items.length) sections.push({ id: '_needg-' + n.id, type: 'gallery', source: 'library', categories: ids, limit: 9, filterBy: 'none', layout: 'grid', cols: 3, phoneCols: 2, ratio: '1/1', gap: 10, captions: 'none', lightbox: true, title: T2('Examples', 'أمثلة') });
  const ask = quoteSection(cfg, '_needq-' + n.id, ids, n.title); if (ask) sections.unshift(ask);
  return { id: needPopupId(n), name: n.title, type: 5, kicker: '', title: n.title, text: has(n.desc) ? n.desc : n.text, auto: true, more: { label: '', action: { type: 'none', target: '' } }, sections };
}

/* ---------- Carousels that follow the tree ---------- */
/** The services a tree carousel shows, in tree order: everything at the lowest level under its start (a service shows itself). */
export function treeServices(cfg, start, levels = 0) {
  const off = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => off.add(x)); });
  const kids = (id) => childCategories(cfg, id).filter((c) => !off.has(c.id));
  const leaves = (c) => { const k = kids(c.id); return k.length ? k.flatMap(leaves) : [c]; };
  const byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  const s = byId.get(start);
  if (s && off.has(s.id)) return [];
  /* n levels down (a branch that ends sooner shows its last level) */
  const down = (c, n) => { const k = kids(c.id); return n <= 0 || !k.length ? [c] : k.flatMap((x) => down(x, n - 1)); };
  const L = [1, 2, 3].includes(+levels) ? +levels : 0;
  if (!s || !isService(cfg, s)) { const cos = topCategories(cfg).filter((c) => c.kind === 'service' && !off.has(c.id));
    return L ? cos.flatMap((co) => down(co, L - 1)) : cos.flatMap((co) => kids(co.id).flatMap(leaves)); }
  if (L) return catDepth(cfg, s.id) <= 1 && kids(s.id).length ? kids(s.id).flatMap((x) => down(x, L - 1)) : [s];
  return catDepth(cfg, s.id) === 0 ? kids(s.id).flatMap(leaves) : leaves(s);
}
const flowFor = (cfg, id, label, action) => ({ id, name: 'Service button', auto: true, separator: 'none', size: 'm', progress: false, display: 'row', design: 'row', center: '', spin: false, details: false, numbers: false,
  anim: { ...((cfg.motion && cfg.motion.flow) || {}) }, custom: { anim: false, colors: false }, colors: {},
  items: [{ id: id + '-b', kind: 'button', label, icon: '', svg: '', showIndex: false, detail: '', action, anim: null }] });
/** A tree carousel's slides (one per service: its cover, group, name, short line, a button to it) and the flows and pop-ups they need. */
export function treeSlides(cfg, sec, ownerCat = '', force = '') {
  const sectionLink = sec.linkTo === 'here' ? 'popup' : LINK_TO.some((x) => x[0] === sec.linkTo) ? sec.linkTo : 'page'; // a carousel has nothing "below the cards": its own pop-up
  const label = isObj(sec.linkLabel) && (sec.linkLabel.en || sec.linkLabel.ar) ? sec.linkLabel : typeof sec.linkLabel === 'string' && sec.linkLabel ? sec.linkLabel : T2('See the service', 'عرض الخدمة');
  const byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  const popups = new Set(), flows = [];
  const lineFrom = ['bank', 'short', 'none'].includes(sec.lineFrom) ? sec.lineFrom : 'bank';
  /* what a service opens from here, and the pop-up it needs */
  const opens = (c) => {
    const linkTo = opensFor(sectionLink, c, sec, force); if (linkTo === 'none') return null;
    if (linkTo === 'page' && c.page && (cfg.pages || []).some((p) => p && p.id === c.page)) return { type: 'page', target: c.page };
    if (hasContent(cfg, c)) { popups.add(c.id); return { type: 'modal', target: popupId(c) }; }
    return c.page ? { type: 'page', target: c.page } : null;
  };
  /* Steps that stay on the slide (stepslides.js): one slide per group, its services are the steps */
  if (sec.steps === 'stay') {
    const groups = new Map(); treeServices(cfg, startOf(sec, ownerCat), levelsOf(sec)).forEach((c) => { const g = byId.get(c.parent) || c; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(c); });
    const slides = [...groups].map(([g, list], k) => {
      const up = byId.get(g.parent), fid = '_svcf-' + (sec.id || 's') + '-' + g.id, f = flowFor(cfg, fid, label, null);
      f.name = 'Service steps'; f.separator = 'dots3';
      f.items = list.map((c) => ({ id: fid + '-' + c.id, kind: 'button', label: has(c.short) ? c.short : c.label || c.id, icon: c.icon || '', svg: '', showIndex: false, detail: c.hideDesc ? '' : c.text || '', media: coverOf(cfg, c), action: opens(c), ctaLabel: label, anim: null }));
      flows.push(f);
      return { eyebrow: (up && up.label) || '', title: g.label || g.id, lede: lineFrom === 'none' ? '' : (lineFrom === 'bank' && pickLine(cfg, g.id, k, sec.id || '')) || g.text || '', media: coverOf(cfg, g), flowId: fid, hideButtons: false, _cat: g.id };
    });
    return { slides, popups, flows };
  }
  const slides = treeServices(cfg, startOf(sec, ownerCat), levelsOf(sec)).map((c, k) => {
    let action = null;
    const linkTo = opensFor(sectionLink, c, sec, force);
    if (linkTo === 'page' && c.page && (cfg.pages || []).some((p) => p && p.id === c.page)) action = { type: 'page', target: c.page };
    else if (linkTo !== 'none' && hasContent(cfg, c)) { popups.add(c.id); action = { type: 'modal', target: popupId(c) }; }
    else if (linkTo !== 'none' && c.page) action = { type: 'page', target: c.page };
    const g = byId.get(c.parent), fid = '_svcf-' + (sec.id || 's') + '-' + c.id;
    if (action) flows.push(flowFor(cfg, fid, label, action));
    return { eyebrow: (g && g.label) || '', title: c.label || c.id, lede: lineFrom === 'none' ? '' : (lineFrom === 'bank' && pickLine(cfg, c.id, k, sec.id || '')) || c.text || '', media: coverOf(cfg, c), flowId: action ? fid : '', hideButtons: !action, _cat: c.id };
  });
  return { slides, popups, flows };
}

/**
 * The settings with every tree Services section filled in, and the automatic pop-ups they open. The settings passed in
 * are not changed; with no tree section they come back as they are.
 */
export function applyServicesTree(cfg) {
  if (!isObj(cfg)) return cfg;
  const need = new Set(), flows = []; let any = false, finder = false;
  (cfg.flows || []).forEach((f) => ((f && f.items) || []).forEach((it) => { const t = it && it.action && it.action.type === 'modal' && /^_svc-/.test(it.action.target || '') ? it.action.target.slice(5) : ''; if (t) { need.add(t); any = true; } })); // buttons made by the slides import that open a service pop-up
  /* Da Vinci designs (davinci.js): their pictures and names open a service's own pop-up */
  [...(cfg.pages || []), ...(cfg.modals || [])].forEach((p) => ((p && p.sections) || []).forEach((s) => { if (s && s.type === 'freeLayout') (s.boxes || []).forEach((b) => { const a = b && (b.action || (b.button && b.button.action)), t = a && a.type === 'modal' && /^_svc-/.test(a.target || '') ? a.target.slice(5) : ''; if (t) { need.add(t); any = true; } }); }));
  const pageCat = (p) => (p && p.category) || ((cfg.categories || []).find((c) => c && c.page && p && c.page === p.id) || {}).id || '';
  const fill = (list, ownerCat, force = '') => {
    if (!Array.isArray(list)) return list;
    let changed = false;
    const out = list.map((s) => {
      if (isObj(s) && s.type === 'finder') { changed = true; any = true; finder = true; const r = finderCards(cfg, s, force); r.popups.forEach((id) => need.add(id)); return { ...s, needCards: r.needCards, serviceCards: r.serviceCards }; }
      if (isObj(s) && TABLE_FILLED.has(s.type)) { const out = fillTable(cfg, s, treeHelp(cfg, need, ownerCat, force)); if (out === s) return s; changed = true; any = true; if (s.type === 'tableAsk') finder = true; return out; }
      if (isObj(s) && STYLE_FILLED.has(s.type)) { changed = true; any = true; return fillStyle(s, treeHelp(cfg, need, ownerCat, force), (id) => serviceModel(cfg, id)); }
      if (isObj(s) && s.type === 'modelMenu' && s.source !== 'pick') { changed = true; any = true; return fillMenu(cfg, s, treeHelp(cfg, need, ownerCat, force)); }
      if (isObj(s) && s.type === 'heroCarousel' && s.source !== 'tree' && (s.object === 'slide' || s.object === 'step')) { changed = true; any = true; return fillObjects(cfg, s); }
      if (!isObj(s) || s.source !== 'tree' || (s.type !== 'services' && s.type !== 'heroCarousel')) return s;
      changed = true; any = true;
      if (s.type === 'heroCarousel') { const r = treeSlides(cfg, s, ownerCat, force); r.popups.forEach((id) => need.add(id)); flows.push(...r.flows);
        return r.slides.length ? fillObjects(cfg, { ...s, slides: r.slides }) : { ...s, hidden: true }; }
      const r = treeGroups(cfg, s, ownerCat, force); r.popups.forEach((id) => need.add(id)); return { ...s, groups: r.groups }; });
    return changed ? out : list;
  };
  const pages = (cfg.pages || []).map((p) => { if (!isObj(p)) return p; const s = fill(p.sections, pageCat(p), p.svcOpens); return s === p.sections ? p : { ...p, sections: s }; });
  const modals = (cfg.modals || []).map((m) => { if (!isObj(m)) return m; const s = fill(m.sections, m.category || '', m.svcOpens); return s === m.sections ? m : { ...m, sections: s }; });
  if (!any) return cfg;
  const have = new Set(modals.map((m) => m && m.id));
  if (finder) shownNeeds(cfg).forEach((n) => modals.push(needPopup(cfg, n, need)));
  /* automatic pop-ups list the services under them, which can need pop-ups of their own (at most four rounds: the tree's depth) */
  for (let round = 0; round < 4 && need.size; round++) {
    const now = [...need]; need.clear();
    (cfg.categories || []).forEach((c) => { if (c && now.includes(c.id) && !have.has(popupId(c))) { const m = servicePopup(cfg, c); have.add(m.id); (m.needs || []).forEach((id) => need.add(id)); delete m.needs; m.sections = fill(m.sections, c.id); modals.push(m); } });
  }
  const out = { ...cfg, pages, modals };
  if (flows.length) out.flows = [...(cfg.flows || []), ...flows];
  return out;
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
export function pageFromCategory(cfg, c, uid, opts = {}) {
  let id = slug(labelEn(c.label)) || c.id, n = 2;
  const base = id; while ((cfg.pages || []).some((p) => p && p.id === id)) id = base + '-' + n++;
  const clone = (v) => JSON.parse(JSON.stringify(v ?? ''));
  const sections = [
    { ...bannerBlank(), id: uid('s'), type: 'pageBanner', title: clone(c.label), lede: clone(c.text || ''), media: c.cover || '', mediaAuto: c.cover ? undefined : { smart: true, category: '' } },
  ];
  if (has(c.desc)) sections.push({ id: uid('s'), type: 'about', num: '', eyebrow: T2('About this service', 'عن الخدمة'), text: clone(c.desc), media: '', link: { label: '', action: { type: 'none', target: '' } } });
  if (childCategories(cfg, c.id).length) sections.push({ id: uid('s'), type: 'services', source: 'tree', category: '', linkTo: opts.opens || 'page', levels: opts.levels || '', eyebrow: T2('Services', 'الخدمات'), title: T2('What we do', 'ماذا نقدّم'), text: '',
    layout: opts.layout || (catDepth(cfg, c.id) === 0 ? 'columns' : 'cards'), showText: true, showIcons: true, showPics: true, groups: [] });
  if (opts.glance) sections.push(...glanceParts(cfg, c, uid)); // Service at a glance: before and after, related, WhatsApp
  sections.push({ id: uid('s'), type: 'gallery', eyebrow: T2('Previous work', 'أعمال سابقة'), title: T2('Our work', 'من أعمالنا'), text: '', source: 'library', categories: [], onlyTag: '', limit: 12, photos: [],
    filterBy: childCategories(cfg, c.id).length ? 'category' : 'none', allLabel: T2('All', 'الكل'), layout: 'masonry', cols: 3, phoneCols: 2, ratio: '1/1', gap: 12, captions: 'hover', lightbox: true, count: false });
  if (opts.glance) sections.push(glanceWhatsApp(c, uid));
  if (opts.glance) { const about = sections.find((x) => x.type === 'about'); if (about && c.icon) about.headIcon = c.icon; } // the service's own icon by its description
  return { id, title: clone(c.label), nav: false, layout: 'cinematic', category: c.id, sections };
}

/** Service at a glance (Create from services → A service page at a glance): a before and after slider to fill, related items. */
function glanceParts(cfg, c, uid) {
  return [
    { id: uid('s'), type: 'beforeAfter', eyebrow: T2('Before and after', 'قبل وبعد'), title: T2('What changed', 'ما الذي تغيّر'), text: '', media: '', image: '', kicker: '', sub: '', labels: true, dir: 'x', start: 50, handle: 'circle', hover: false, nudge: true, ratio: '4/3', width: 'narrow', align: 'center', round: true, phoneFull: true, caption: [] },
    { id: uid('s'), type: 'related', eyebrow: T2('See also', 'انظر أيضاً'), title: T2('You may also like', 'قد يعجبك أيضاً'), text: '', from: c.id, showServices: true, showPages: true, showNews: true, showProducts: true, limit: 6, items: [], showText: true, kindLabels: true },
  ];
}
/** A Quick WhatsApp band naming the service (the site's own WhatsApp number). */
function glanceWhatsApp(c, uid) {
  const name = (l) => (l && typeof l === 'object' ? l : { en: String(l || ''), ar: String(l || '') });
  const n = name(c.label);
  return { id: uid('s'), type: 'cta', title: T2('Questions about ' + (n.en || n.ar) + '?', 'أسئلة عن ' + (n.ar || n.en) + '؟'), text: T2('Message us on WhatsApp and we will reply soon.', 'راسلنا عبر واتساب وسنرد عليك قريباً.'),
    button: { label: T2('Chat on WhatsApp', 'تواصل عبر واتساب'), action: { type: 'whatsapp', target: '', message: T2('Hello, I would like to know more about ' + (n.en || n.ar) + '.', 'مرحباً، أود معرفة المزيد عن ' + (n.ar || n.en) + '.') } },
    size: 'l', style: 'site', align: 'center', in: 'rise', loop: 'glow' };
}

/**
 * A new pop-up about a category (type 5, sections): its name and short line, its services when it has any (a tree
 * Services section, so it keeps following the tree), and a gallery of its pictures, which fills itself because the pop-up
 * follows the category (modal.category). A button opens its page when it has one. Returns the pop-up; the caller adds it.
 */
export function modalFromCategory(cfg, c, uid, opts = {}) {
  let id = 'md-' + (slug(labelEn(c.label)) || c.id), n = 2;
  const base = id; while ((cfg.modals || []).some((m) => m && m.id === id)) id = base + '-' + n++;
  const clone = (v) => JSON.parse(JSON.stringify(v ?? ''));
  const parent = (cfg.categories || []).find((x) => x && x.id === c.parent);
  const hasPage = !!(c.page && (cfg.pages || []).some((p) => p && p.id === c.page));
  const sections = [];
  if (childCategories(cfg, c.id).length) sections.push({ id: uid('s'), type: 'services', source: 'tree', category: '', linkTo: opts.opens || 'page', levels: opts.levels || '', eyebrow: '', title: '', text: '',
    layout: opts.layout || 'cards', showText: true, showIcons: true, showPics: true, groups: [] });
  sections.push({ id: uid('s'), type: 'gallery', eyebrow: '', title: T2('Our work', 'من أعمالنا'), text: '', source: 'library', categories: [], onlyTag: '', limit: 12, photos: [],
    filterBy: 'none', allLabel: T2('All', 'الكل'), layout: 'grid', cols: 3, phoneCols: 2, ratio: '1/1', gap: 10, captions: 'none', lightbox: true, count: false });
  const m = { id, name: labelEn(c.label) + ' (pop-up)', type: 5, kicker: clone(parent ? parent.label : ''), title: clone(c.label), text: clone(longOf(c)), media: [], caption: [], flowId: '', category: c.id,
    more: hasPage ? { label: T2('See the service', 'عرض الخدمة'), action: { type: 'page', target: c.page } } : { label: '', action: { type: 'none', target: '' } }, sections };
  if (hasPage) m.servicePage = c.page;
  return m;
}

/**
 * A carousel about a category (a Hero carousel section): one slide per service under it, following the tree, with its
 * cover picture, group, name, short line and a button to its page (or its automatic pop-up).
 */
export function carouselFromCategory(cfg, c, uid, opts = {}) {
  return { id: uid('s'), type: 'heroCarousel', name: labelEn(c.label) + ' carousel', source: 'tree', category: c.id, linkTo: opts.opens === 'popup' ? 'popup' : 'page', levels: opts.levels || '', linkLabel: T2('See the service', 'عرض الخدمة'),
    flowId: '', autoplay: true, hud: false, controls: 'sides', arrowsPhone: true, timing: {}, replayFlow: false, slides: [] };
}

/* ---------- "Make from this" (studio, Pages and content → Services and categories) ---------- */
export const MAKE_WHAT = [['page', 'A page'], ['glance', 'A service page at a glance (icon, descriptions, before and after, WhatsApp)'], ['popup', 'A pop-up'], ['carousel', 'A carousel'], ['tabs', 'Tabs on a page (one tab per group)'], ['section', 'A section on a page']];

/**
 * Every entry of the services tree, in tree order, for "Create from services" to pick from: a company, a service group
 * or one service. { c, depth, kids (how many right under it), off (Hidden for now, itself or above) }.
 */
export function serviceChoices(cfg) {
  const off = new Set(); (cfg.categories || []).forEach((x) => { if (x && x.off) catFamily(cfg, x.id).forEach((y) => off.add(y)); });
  return shownCategories(cfg, '', { all: true }).filter((c) => c && c.id && isServiceCat(cfg, c.id))
    .map((c) => ({ c, depth: catDepth(cfg, c.id), kids: childCategories(cfg, c.id).length, off: off.has(c.id) }));
}

/**
 * One button for everything: makes a page, a pop-up, a carousel or a Services section from a category, all following the
 * tree. opts: { what, opens ('here'|'popup'|'page'), layout (Services design), pageId (where a section or carousel goes) }.
 * Changes cfg and returns { ok, panel, sel, section?, msg } for the studio to open what was made.
 */
export function makeFromCategory(cfg, c, opts, uid) {
  const o = { what: 'page', opens: 'page', ...(opts || {}) };
  if (o.what === 'tabs') { o.what = 'section'; o.layout = 'tabs'; } // tabs = a Services section in the Tabs design
  const sub = o.subPages ? subPagesFor(cfg, c, uid, o) : 0;
  const r = makeOne(cfg, c, o, uid);
  if (r.ok && sub) r.msg += ' Also made ' + sub + (sub === 1 ? ' page' : ' pages') + ' for the services under it that had none.';
  return r;
}
/**
 * A page for every service under a category that has no page yet, each following the tree (its own services, then its
 * pictures). Cards that show fewer levels then open these pages. Returns how many were made.
 */
export function subPagesFor(cfg, c, uid, opts = {}) {
  const off = new Set(); (cfg.categories || []).forEach((x) => { if (x && x.off) catFamily(cfg, x.id).forEach((y) => off.add(y)); });
  const ok = (id) => !!(id && (cfg.pages || []).some((p) => p && p.id === id));
  let n = 0;
  const walk = (id) => childCategories(cfg, id).forEach((k) => { if (off.has(k.id)) return;
    if (!ok(k.page)) { const pg = pageFromCategory(cfg, k, uid, { opens: opts.opens === 'here' ? 'page' : opts.opens, levels: opts.levels || '' }); (cfg.pages = cfg.pages || []).push(pg); k.page = pg.id; n++; }
    walk(k.id); });
  walk(c.id);
  return n;
}
function makeOne(cfg, c, o, uid) {
  const clone = (v) => JSON.parse(JSON.stringify(v ?? ''));
  const name = labelEn(c.label) || c.id;
  const pageOf = (id) => (cfg.pages || []).find((p) => p && p.id === id);
  if (o.what === 'popup') {
    const md = modalFromCategory(cfg, c, uid, o); (cfg.modals = cfg.modals || []).push(md);
    return { ok: true, panel: 'modals', sel: md.id, msg: 'Made the pop-up ' + name + '. Open it from any button: action Open pop-up.' };
  }
  if (o.what === 'carousel') {
    const car = carouselFromCategory(cfg, c, uid, o); let pg = pageOf(o.pageId) || pageOf(c.page), made = false;
    if (!pg) { pg = pageFromCategory(cfg, c, uid, o); pg.sections = pg.sections.filter((x) => x.type !== 'pageBanner'); (cfg.pages = cfg.pages || []).push(pg); if (!c.page) c.page = pg.id; made = true; }
    const ban = pg.sections.findIndex((x) => x && x.type === 'pageBanner'); if (ban === 0) pg.sections[0].hidden = true;
    pg.sections.unshift(car);
    return { ok: true, panel: 'pages', sel: pg.id, section: car.id, msg: 'Made a carousel of ' + name + ' at the top of ' + (made ? 'a new page, ' : 'the page ') + labelEn(pg.title) + (ban === 0 ? ' (its banner is hidden, not deleted).' : '.') };
  }
  if (o.what === 'section') {
    const pg = pageOf(o.pageId); if (!pg) return { ok: false, msg: 'Pick the page it goes on.' };
    const sec = { id: uid('s'), type: 'services', source: 'tree', category: c.id, linkTo: o.opens, levels: o.levels || '', eyebrow: T2('Services', 'الخدمات'), title: clone(c.label), text: clone(c.text || ''),
      layout: o.layout || 'cards', showText: true, showIcons: true, showPics: true, groups: [] };
    (pg.sections = pg.sections || []).push(sec);
    return { ok: true, panel: 'pages', sel: pg.id, section: sec.id, msg: 'Added a Services section about ' + name + ' at the end of ' + labelEn(pg.title) + '. It follows the tree.' };
  }
  if (o.what === 'glance') o.glance = true;
  const pg = pageFromCategory(cfg, c, uid, o); (cfg.pages = cfg.pages || []).push(pg); const first = !c.page; if (first) c.page = pg.id;
  return { ok: true, panel: 'pages', sel: pg.id, msg: 'Made the page ' + name + (first ? ', now its page' : '') + '. It\'s not in the menu yet.' };
}
