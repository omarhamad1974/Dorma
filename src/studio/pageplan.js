/* ================= PLAN A PAGE WITH ME · RULES =================
   Pure (no DOM; tested in tests/pageplan.test.ts). The studio asks what a new page is for, which service or category,
   what visitors should do and what the editor already has; these rules suggest sections made only from the ready
   templates (blocks.js TEMPLATES), never a section the site can't fill (no logo wall without logos, no numbers
   without numbers the editor already put on the site). No AI: the same answers always give the same list.
   The window is pageplanpanel.js; buildPlannedPage makes the page in the draft (the studio's Undo takes it back). */
import { rulePool } from './smartfill';
import { inCategory, childCategories } from './libcats';
import { CONCEPT_PLANS, conceptByKind, conceptStamp } from './concepts';

const str = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.en || v.ar || '' : '');

/** What kind of page. */
export const PAGE_KINDS = [
  { id: 'service', label: 'A service', say: 'One service or service group: what it is, the work, how it goes, then ask.' },
  { id: 'shop', label: 'Products or a shop', say: 'Things visitors can pick and add to a wish list.' },
  { id: 'campaign', label: 'A campaign or offer', say: 'A landing page for an offer or a season, with one clear next step.' },
  { id: 'about', label: 'About us or why choose us', say: 'Who you are, what you do, proof and the people behind it.' },
  { id: 'guide', label: 'A guide that teaches clients', say: 'Explain something (sizes, papers, how to prepare files), then ask.' },
  { id: 'event', label: 'An event or exhibition', say: 'What, when and where, the pictures, and how to take part.' },
  { id: 'case', label: 'A case study (one project)', say: 'The brief, what you did, the pictures and the client’s words.' },
  { id: 'contact', label: 'Contact', say: 'Ways to reach you and the main questions.' },
];
/** The questions the planner asks: the full list for a made-to-measure page, or just the page and its look for a ready (standard) page. */
export const PLAN_STEPS = ['What is this page?', 'Which service or category?', 'What should visitors do?', 'What do you have ready?', 'How long, and which look?', 'Suggested sections'];
export const READY_STEPS = ['What is this page?', 'Which look?'];
export const stepsFor = (ready) => (ready ? READY_STEPS.slice() : PLAN_STEPS.slice());
/** What visitors should do at the end. */
export const PAGE_GOALS = [
  { id: 'price', label: 'Ask for a price', say: 'A quote request form (service, quantity, deadline).' },
  { id: 'brief', label: 'Fill the project brief', say: 'The step-by-step brief form with questions per service.' },
  { id: 'whatsapp', label: 'Send a WhatsApp', say: 'A WhatsApp band with your number.' },
  { id: 'call', label: 'Call you', say: 'A call band with your number.' },
  { id: 'wishlist', label: 'Add to a wish list', say: 'Products they can pick, then send the list.' },
  { id: 'read', label: 'Just read and learn', say: 'A soft invitation and more pages to read.' },
];
/** How long: how many sections, the header and the last step included. */
export const PAGE_LENGTHS = [
  { id: 'short', label: 'Short', n: 4, say: '3 to 4 sections' },
  { id: 'medium', label: 'Medium', n: 6, say: '5 to 7 sections' },
  { id: 'full', label: 'Full', n: 9, say: '8 or more sections' },
];
/** What the editor may have ready. Counted from the draft (haveFor), the editor can tick or untick each. */
export const HAVE_KEYS = [
  { id: 'pictures', label: 'Pictures of this work', need: 4 },
  { id: 'videos', label: 'Videos', need: 1 },
  { id: 'pairs', label: 'Before and after pairs (pictures labelled before and after)', need: 1 },
  { id: 'logos', label: 'Client logos', need: 3 },
  { id: 'numbers', label: 'Numbers you have already put on the site', need: 1 },
  { id: 'quotes', label: 'Clients’ words you have already put on the site', need: 1 },
  { id: 'products', label: 'Products', need: 1 },
  { id: 'subs', label: 'Services under this one', need: 2 },
];

const LOGO_WORD = /logo|client|brand|شعار|عملاء|عميل/i;
const tagHas = (m, re) => (m.tags || []).some((t) => re.test(str(t)));
const live = (cfg) => (cfg.pages || []).flatMap((p) => (p && Array.isArray(p.sections) ? p.sections : [])).filter((s) => s && !s.hidden);

/** Counts what the draft already has for a category ('' = the whole site). Pure. */
export function haveFor(cfg, cat = '') {
  const cats = cat ? [cat] : [];
  const pics = cat ? rulePool(cfg, { cats }) : []; // rulePool already follows the "For the website" mark and leaves Social's files out
  const vids = cat ? rulePool(cfg, { cats, kinds: 'video' }) : [];
  const inCat = (m) => !cat || inCategory(cfg, m.category, cat);
  const media = (cfg.media || []).filter((m) => m && !m.hidden && m.kind === 'image');
  const before = media.filter((m) => inCat(m) && tagHas(m, /^(before|قبل)$/i)).length, after = media.filter((m) => inCat(m) && tagHas(m, /^(after|بعد)$/i)).length;
  const logos = media.filter((m) => tagHas(m, LOGO_WORD) || LOGO_WORD.test(String(m.category || ''))).length
    + live(cfg).filter((s) => s.type === 'logoWall').reduce((a, s) => a + (Array.isArray(s.items) ? s.items.filter((x) => x && (x.media || x.logo)).length : 0), 0);
  const numbers = live(cfg).filter((s) => s.type === 'stats').reduce((a, s) => a + (Array.isArray(s.items) ? s.items.filter((x) => x && !x.hidden && x.value !== '' && x.value != null).length : 0), 0);
  const quotes = live(cfg).filter((s) => s.type === 'quotes').reduce((a, s) => a + (Array.isArray(s.items) ? s.items.filter((x) => x && !x.hidden && str(x.text || x.quote).trim()).length : 0), 0);
  const products = (cfg.products || []).filter((p) => p && !p.sample && !p.hidden && (!cat || inCategory(cfg, p.type, cat))).length;
  const subs = cat ? childCategories(cfg, cat).filter((c) => !c.off && !c.hidden).length : 0;
  return { pictures: pics.length, videos: vids.length, pairs: Math.min(before, after), logos, numbers, quotes, products, subs };
}
/** The ticks to start from: a thing counts as ready when there is enough of it. */
export function haveTicks(counts) {
  const out = {}; HAVE_KEYS.forEach((k) => { out[k.id] = (counts && counts[k.id] || 0) >= k.need; }); return out;
}

/* One slot = one section. tid = template id, alts = other designs of the same kind, need = a HAVE key that must be
   ticked, rank = how important (lower first when the page is short), why = the line shown beside it. */
const S = (id, tid, alts, rank, why, need = '') => ({ id, tid, alts, rank, why, need });
const HERO = (tid = 'hero-page') => S('hero', tid, ['hero-page', 'hero-full'].filter((x) => x !== tid), 0, 'Opens the page with a heading and a picture.');
const PLANS = {
  service: [HERO(),
    S('intro', 'image-right', ['image-left', 'service-detail', 'about-statement'], 1, 'Says what the service is, beside a picture.'),
    S('subs', 'services-cards', ['services-tiles', 'bento-services', 'tabs-services'], 2, 'Shows the services under this one.', 'subs'),
    S('features', 'service-features', ['features', 'cards-4-icons'], 2, 'What is included, in short points.'),
    S('gallery', 'gallery-masonry', ['gallery-mosaic', 'slider-work-3d', 'bento-work'], 2, 'Shows your work in this category.', 'pictures'),
    S('pairs', 'compare', ['before-after'], 3, 'Before and after, because you have labelled pairs.', 'pairs'),
    S('video', 'video-head', ['video-short'], 4, 'A video of this work.', 'videos'),
    S('steps', 'steps-print', ['steps', 'steps-cards', 'project-steps'], 3, 'How the job goes, step by step.'),
    S('materials', 'materials-soft', ['paper-types'], 6, 'Materials and finishes to choose from (you add them).'),
    S('quotes', 'quotes', ['quotes-3'], 5, 'Clients’ words, because you have some on the site.', 'quotes'),
    S('logos', 'logo-strip', ['logo-wall', 'logo-marquee'], 5, 'Client logos, because you have them.', 'logos'),
    S('faq', 'faq-print', ['faq', 'faq-2col', 'faq-agency'], 4, 'Answers to the usual questions.'),
    S('related', 'related-auto', [], 6, 'Other services and pages close to this one (fills itself).')],
  shop: [HERO(),
    S('shop', 'shop-grid', ['shop-cards', 'shop-side', 'shop-compact'], 1, 'Your products with filters and the wish list.'),
    S('features', 'features', ['service-features', 'cards-4-icons'], 3, 'Why order from you, in short points.'),
    S('gallery', 'gallery-masonry', ['gallery-mosaic', 'bento-work'], 3, 'Pictures of finished work.', 'pictures'),
    S('steps', 'steps', ['steps-cards', 'steps-print'], 4, 'How ordering works.'),
    S('faq', 'faq', ['faq-2col', 'faq-print'], 3, 'Answers to the usual questions.'),
    S('related', 'related-auto', [], 6, 'More pages close to this one (fills itself).')],
  campaign: [HERO('hero-full'),
    S('offer', 'offer-band', ['cta-whatsapp-offer', 'offer-cards'], 1, 'The offer in one band.'),
    S('intro', 'image-right', ['image-left', 'image-big'], 2, 'What is on offer, beside a picture.'),
    S('gallery', 'gallery-mosaic', ['gallery-masonry', 'slider-work-3d'], 3, 'Work that shows what they will get.', 'pictures'),
    S('video', 'video-short', ['video-head'], 4, 'A short video.', 'videos'),
    S('planner', 'planner-tiles', [], 3, 'What are you planning? Tiles that lead to the right services.'),
    S('quotes', 'quotes', ['quotes-3'], 4, 'Clients’ words, because you have some on the site.', 'quotes'),
    S('strip', 'strip-offer', ['strip-band'], 6, 'A moving strip that repeats the offer.'),
    S('faq', 'faq', ['faq-2col'], 5, 'Answers about the offer.')],
  about: [HERO(),
    S('about', 'about-statement', ['image-right', 'division-intro'], 1, 'Who you are, in a few lines.'),
    S('subs', 'services-cards', ['services-tiles', 'bento-services'], 2, 'What you do, from your services.', 'subs'),
    S('numbers', 'stats-since', ['stats'], 2, 'Your numbers, because you already show some on the site.', 'numbers'),
    S('logos', 'logo-strip', ['logo-wall', 'logo-marquee'], 3, 'Client logos, because you have them.', 'logos'),
    S('gallery', 'bento-work', ['gallery-masonry', 'gallery-mosaic'], 3, 'A look at your work.', 'pictures'),
    S('steps', 'steps-agency', ['steps', 'story'], 4, 'How you work with clients.'),
    S('quotes', 'quotes-3', ['quotes'], 4, 'Clients’ words, because you have some on the site.', 'quotes'),
    S('team', 'team', ['team-round'], 6, 'The people behind the work (you add them).')],
  guide: [HERO(),
    S('article', 'article', ['service-article'], 1, 'The explanation, with headings.'),
    S('tabs', 'tabs-pills', ['tabs-side'], 3, 'Options side by side in tabs.'),
    S('gallery', 'gallery-masonry', ['gallery-mosaic'], 4, 'Pictures that show the difference.', 'pictures'),
    S('faq', 'faq-2col', ['faq', 'faq-print'], 2, 'Answers to the usual questions.'),
    S('related', 'related-auto', [], 5, 'More to read (fills itself).')],
  event: [HERO('hero-full'),
    S('intro', 'image-right', ['image-left', 'image-big'], 1, 'What, when and where.'),
    S('steps', 'steps', ['steps-cards', 'story'], 3, 'The programme or how to take part.'),
    S('gallery', 'gallery-mosaic', ['gallery-masonry', 'slider-work-3d'], 2, 'Pictures from the event or your stand.', 'pictures'),
    S('video', 'video-head', ['video-short'], 4, 'A video.', 'videos'),
    S('faq', 'faq', ['faq-2col'], 4, 'Practical questions.')],
  case: [HERO(),
    S('overview', 'case-overview', ['image-right'], 1, 'The client’s need and what you made.'),
    S('story', 'case-story', ['steps', 'project-steps'], 2, 'What you did, step by step.'),
    S('gallery', 'case-gallery', ['gallery-masonry', 'bento-work'], 2, 'The project’s pictures.', 'pictures'),
    S('pairs', 'compare', ['before-after'], 3, 'Before and after, because you have labelled pairs.', 'pairs'),
    S('video', 'video-head', ['video-short'], 4, 'A video of the project.', 'videos'),
    S('quotes', 'case-quote', ['quotes'], 3, 'The client’s words, because you have some on the site.', 'quotes'),
    S('related', 'related-auto', [], 5, 'Similar work (fills itself).')],
  contact: [HERO(),
    S('contact', 'contact', [], 1, 'Your address, numbers and a message form.'),
    S('faq', 'faq', ['faq-2col'], 3, 'Answers before they write.')],
};
/** The last step for each goal (contact pages end with their own form unless another goal is picked). */
const ACTIONS = {
  price: S('action', 'brief-campaign', ['cta-quote', 'contact'], 0, 'Ends with a form: what they need, then a price from you.'),
  brief: S('action', 'brief-campaign', ['planner-tiles', 'contact'], 0, 'Ends with the project brief form.'),
  whatsapp: S('action', 'cta-whatsapp', ['cta-whatsapp-offer', 'cta-three'], 0, 'Ends with a WhatsApp band.'),
  call: S('action', 'cta-call', ['cta-three', 'cta-talk'], 0, 'Ends with a call band.'),
  wishlist: S('action', 'cta-talk', ['cta-quote', 'cta-three'], 0, 'Ends with a soft invitation to send the wish list or talk.'),
  read: S('action', 'cta-talk', ['cta', 'cta-three'], 0, 'Ends with a soft invitation to talk.'),
};

/**
 * The suggested list, in page order: [{ id, tid, alts, why, on, can, missing }].
 * on = ticked (fits the length and can be filled); can = false when it needs something not ticked in "have"
 * (shown greyed with the reason, never ticked). Wish list pages always get the products section.
 */
export function suggestSections({ kind = 'service', goal = 'price', have = {}, length = 'medium' } = {}) {
  const base = (PLANS[kind] || CONCEPT_PLANS[kind] || PLANS.service).map((s) => ({ ...s })); // a page kind, or a page concept (concepts.js)
  if (goal === 'wishlist' && !base.some((s) => s.id === 'shop')) base.splice(1, 0, S('shop', 'shop-grid', ['shop-cards', 'shop-compact'], 1, 'Products to add to the wish list.'));
  const action = ACTIONS[goal] || ACTIONS.price;
  if (!(kind === 'contact' && goal === 'read')) base.push({ ...action });
  const n = (PAGE_LENGTHS.find((l) => l.id === length) || PAGE_LENGTHS[1]).n;
  const can = (s) => !s.need || !!have[s.need];
  const fixed = base.filter((s) => s.id === 'hero' || s.id === 'action');
  const room = Math.max(0, n - fixed.length);
  const chosen = new Set(base.filter((s) => s.id !== 'hero' && s.id !== 'action' && can(s)).map((s, i) => ({ s, i }))
    .sort((a, b) => a.s.rank - b.s.rank || a.i - b.i).slice(0, room).map((x) => x.s.id));
  const missingWhy = (s) => { const k = HAVE_KEYS.find((x) => x.id === s.need); return k ? 'Needs: ' + k.label.toLowerCase() : ''; };
  return base.map((s) => ({ id: s.id, tid: s.tid, alts: s.alts.slice(), why: s.why, can: can(s), on: can(s) && (fixed.includes(s) || chosen.has(s.id)), missing: can(s) ? '' : missingWhy(s) }));
}

/** Move a row up (-1) or down (+1); the header stays first. Returns a new list. */
export function moveRow(list, i, d) {
  const j = i + d, out = list.slice();
  if (i <= 0 || j <= 0 || j >= out.length) return out;
  [out[i], out[j]] = [out[j], out[i]]; return out;
}
/** Swap a row's design for one of its alternatives (the old one becomes an alternative). */
export function swapDesign(list, i, tid) {
  return list.map((r, k) => (k !== i || !r.alts.includes(tid) ? r : { ...r, tid, alts: [r.tid, ...r.alts.filter((x) => x !== tid)] }));
}

/** A page address from a title, unique in the draft. */
export function pageId(cfg, title) {
  const base = String(str(title) || 'new-page').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'new-page';
  const ids = new Set((cfg.pages || []).map((p) => p && p.id));
  let id = base, n = 2; while (ids.has(id)) id = base + '-' + n++;
  return id;
}

/**
 * Makes the page in cfg (pushes it to cfg.pages) and returns it. make(tid) = a fresh section from a template
 * (blocks.js sectionFromTemplate); title = { en, ar } (the category's name, else the page kind). The page follows the
 * category (page.category), so Auto pictures fill the pictures it needs from there; it is left out of the menu.
 * @param {any} cfg
 * @param {{ rows?: any[], title?: any, category?: string, kind?: string }} opts
 * @param {(tid: string) => any} make
 * @returns {any}
 */
export function buildPlannedPage(cfg, { rows = [], title = null, category = '', kind = 'service' } = {}, make) {
  const named = PAGE_KINDS.find((k) => k.id === kind) || conceptByKind(kind) || PAGE_KINDS[0];
  const t = title && (str(title) || '').trim() ? title : { en: named.label || named.name, ar: '' };
  const page = { id: pageId(cfg, t), title: { en: str(t.en ?? t) || (t && t.ar ? '' : 'New page'), ar: (t && t.ar) || '' }, nav: false, layout: 'cinematic', sections: [] };
  if (category) page.category = category;
  const stamp = conceptStamp(kind); if (stamp) page.concept = stamp; // which page concept it was made from (concepts.js)
  rows.filter((r) => r && r.on).forEach((r) => {
    const s = make(r.tid); if (!s) return;
    if (r.id === 'hero' && title && str(title)) s.title = { en: str(title.en ?? title), ar: title.ar || '' };
    if (category && s.type === 'services') { s.source = 'tree'; s.category = category; } // the services under this one, from the tree
    page.sections.push(s);
  });
  (cfg.pages = cfg.pages || []).push(page);
  return page;
}
