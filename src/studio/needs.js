/* ================= CLIENT NEEDS (the solution finder) =================
   One list, cfg.needs, next to the services tree: what the client wants to do ("Opening a store"), each pointing at the
   services that help. A need never copies a service: names, texts, pictures and pages stay on the services tree.
   { id, title, text, desc, services: [category ids, in order; the first three show on cards], media, icon, page, hidden }
   - Edited in Pages and content → Solution finder (needspanel.js).
   - Shown by the section `finder` (findersite.js): By Need cards and By Service cards. servicesfill.js applyServicesTree
     fills the section (needCards, serviceCards) and adds the pop-ups "_need-<id>" each time the site is drawn.
   - "Request a quote" (cfg.site.quoteAsk): opens the page holding the Project brief form with the services picked. The
     action is a plain page action carrying `brief: { services, occasion }` (core.js runAction hands it to the form).
   Pure: no DOM. Tested in tests/needs.test.ts. */
import { catFamily, isServiceCat } from './libcats';
import { markAllows } from './webmark';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T2 = (en, ar) => ({ en, ar });
const tx = (v, l) => (isObj(v) ? String(v[l] || '') : l === 'en' ? String(v || '') : '').trim();
const has = (v) => !!(tx(v, 'en') || tx(v, 'ar'));
/** How many services a card shows; the rest are in the need's pop-up. */
export const ON_CARD = 3;
export const needPopupId = (n) => '_need-' + n.id;

/** Every service hidden for now, with everything under it. */
const offSet = (cfg) => { const s = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => s.add(x)); }); return s; };

/** Fills in a need's missing keys (older saves, imports). */
export function normalizeNeeds(cfg) {
  const seen = new Set();
  cfg.needs = (Array.isArray(cfg.needs) ? cfg.needs : []).filter(isObj).map((n, i) => {
    let id = String(n.id || 'need-' + (i + 1)); while (seen.has(id)) id += '-2'; seen.add(id);
    return { ...n, id, title: n.title ?? '', text: n.text ?? '', desc: n.desc ?? '', services: [...new Set((Array.isArray(n.services) ? n.services : []).filter((x) => typeof x === 'string' && x))], media: n.media || '', icon: n.icon || '', page: n.page || '', hidden: !!n.hidden };
  });
}
/** The services a need points at that visitors can see, in its order. */
export function needServices(cfg, n) {
  const off = offSet(cfg), byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  return ((n && n.services) || []).map((id) => byId.get(id)).filter((c) => c && !off.has(c.id) && isServiceCat(cfg, c.id));
}
/** The needs visitors see: shown and named. */
export const shownNeeds = (cfg) => (cfg.needs || []).filter((n) => n && !n.hidden && has(n.title));
/** The need's picture: its own, else the first of its services that has one (cover(c) → media id). */
export function needPicture(cfg, n, cover) {
  const own = n.media && (cfg.media || []).find((m) => m && m.id === n.media);
  if (own && markAllows(cfg, own)) return own.id;
  for (const c of needServices(cfg, n)) { const m = cover(c); if (m) return m; }
  return '';
}

/* ---------- Request a quote ---------- */
const briefIn = (p) => (p && Array.isArray(p.sections) ? p.sections.find((s) => s && s.type === 'brief' && !s.hidden) : null);
/** The page "Request a quote" opens: the chosen one when it has a brief form showing, else the first page that has. "" = none. */
export function quotePage(cfg) {
  const q = (cfg.site && cfg.site.quoteAsk) || {};
  const pages = (cfg.pages || []).filter(Boolean), chosen = pages.find((p) => p.id === q.page);
  if (chosen && briefIn(chosen)) return chosen.id;
  const any = pages.find(briefIn); return any ? any.id : '';
}
/** The button { label, action } asking a quote for these services, or null (switched off, or no form to send it to). */
export function quoteButton(cfg, services, occasion = '') {
  const q = (cfg.site && cfg.site.quoteAsk) || {}; if (q.off) return null;
  const page = quotePage(cfg); if (!page) return null;
  return { label: has(q.label) ? q.label : T2('Request a quote', 'اطلب عرض سعر'), action: { type: 'page', target: page, brief: { services: [...services], occasion } } };
}
/** The section with that button, for the bottom of an automatic pop-up. */
export function quoteSection(cfg, id, services, occasion) {
  const button = quoteButton(cfg, services, occasion);
  return button ? { id, type: 'cta', title: '', text: '', bare: true, button, size: 'm', style: 'site', align: 'start', in: 'none', loop: 'none', delay: 0 } : null;
}

/* ---------- what the studio warns about ---------- */
/** What needs a look in one need, in plain words. */
export function needIssues(cfg, n, cover = () => '') {
  const out = [], cats = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c])), off = offSet(cfg);
  if (!has(n.title)) out.push('No name yet, so it does not show.');
  else if ((cfg.site || {}).languages === 'both') {
    const miss = [['title', 'name'], ['text', 'short line']].flatMap(([k, w]) => (has(n[k]) ? [['en', 'English'], ['ar', 'Arabic']].filter(([l]) => !tx(n[k], l)).map(([, l]) => l + ' ' + w) : []));
    if (miss.length) out.push('Missing: ' + miss.join(', ') + '.');
  }
  const ids = n.services || [];
  if (!ids.length) out.push('No services picked yet.');
  const gone = ids.filter((id) => !cats.has(id)).length, hid = ids.filter((id) => off.has(id)).map((id) => tx(cats.get(id).label, 'en') || id);
  if (gone) out.push(gone + (gone === 1 ? ' service was' : ' services were') + ' removed from the tree.');
  if (hid.length) out.push('Hidden for now, so left out: ' + hid.join(', ') + '.');
  if (n.page && !(cfg.pages || []).some((p) => p && p.id === n.page)) out.push('Its page no longer exists, so it opens a pop-up.');
  if (n.media && !markAllows(cfg, (cfg.media || []).find((m) => m && m.id === n.media))) out.push('Its own picture is not marked For the website.');
  if (ids.length && !needPicture(cfg, n, cover)) out.push('No picture marked For the website in its services, so its icon shows instead.');
  return out;
}

/* ---------- ready examples ---------- */
/* Services are matched by their id on the tree; ones a site doesn't have are left out, so nothing is invented. */
const E = (id, en, ar, ten, tar, ...services) => ({ id, title: T2(en, ar), text: T2(ten, tar), services });
export const NEED_EXAMPLES = [
  E('store', 'Opening or renovating a store', 'افتتاح متجر أو تجديده', 'Shopfront, signs and printed graphics that match your brand.', 'واجهة ولافتات ومطبوعات تعكس هوية علامتك التجارية.', 'in-store-branding', 'directional-sings', 'large-format-printing'),
  E('exhibition', 'Preparing for an exhibition', 'الاستعداد لمعرض', 'Your booth, its graphics and everything that goes on it.', 'جناحك ومطبوعاته وكل ما يحتاج إليه.', 'booth-production', 'event-accessories', 'large-format-printing'),
  E('event', 'Planning a corporate event', 'تنظيم فعالية للشركة', 'Setup, sound and lighting, invitations and guest reception.', 'التجهيزات والصوت والإضاءة والدعوات واستقبال الضيوف.', 'event-accessories', 'audio-lighting-translation', 'invitation-reception'),
  E('brochures', 'Printing brochures and booklets', 'طباعة البروشورات والكتيبات', 'From a short run to large quantities, finished and bound.', 'من الكميات القليلة إلى الكبيرة، مع التقفيل والتجليد.', 'digital-printing', 'offset-printing', 'post-print'),
  E('activation', 'Organizing a brand activation', 'تنظيم تنشيط تسويقي', 'The setup, the team and the giveaways for your activation.', 'التجهيزات وفريق العمل والهدايا لحملتك.', 'event-accessories', 'ushering-training', 'business-giveaways'),
  E('vehicles', 'Branding your vehicles', 'وضع هويتك على مركباتك', 'Full or partial wraps and stickers, for one vehicle or a fleet.', 'تغليف كامل أو جزئي وملصقات، لمركبة واحدة أو أسطول.', 'vehicle-branding', 'large-format-printing', 'print-cut'),
  E('giveaways', 'Ordering corporate giveaways', 'طلب هدايا دعائية للشركات', 'Gifts printed or engraved with your logo.', 'هدايا مطبوعة أو محفورة بشعارك.', 'business-giveaways', 'laser-cutting-engraving', 'uv-dtf-printing'),
  E('clothing', 'Producing branded clothing', 'إنتاج ملابس تحمل علامتك', 'T-shirts, uniforms and textiles with your design.', 'تيشيرتات وأزياء موحدة ومنسوجات بتصميمك.', 'textile-branding', 'graphic-design-branding'),
  E('packaging', 'Creating product packaging', 'تصميم وتنفيذ عبوات المنتجات', 'Boxes, bags, sleeves and labels for your product.', 'علب وأكياس وأغلفة وملصقات لمنتجك.', 'cardboard-boxes', 'paper-sleeves-wraps', 'print-cut'),
  E('signs', 'Installing indoor or outdoor signs', 'تركيب لافتات داخلية أو خارجية', 'Signs that are easy to see and help people find their way.', 'لافتات واضحة ترشد الناس إلى وجهتهم.', 'directional-sings', 'uv-printing', 'large-format-printing'),
];
/** Adds the examples the list doesn't have yet. Returns how many were added. */
export function addNeedExamples(cfg) {
  cfg.needs = Array.isArray(cfg.needs) ? cfg.needs : [];
  const cats = new Set((cfg.categories || []).map((c) => c && c.id)), have = new Set(cfg.needs.map((n) => n && n.id));
  const add = NEED_EXAMPLES.filter((n) => !have.has(n.id)).map((n) => ({ ...JSON.parse(JSON.stringify(n)), services: n.services.filter((x) => cats.has(x)) }));
  cfg.needs.push(...add); normalizeNeeds(cfg); return add.length;
}
