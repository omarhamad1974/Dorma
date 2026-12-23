/* ================= SERVICES TREE · DORMA'S PLAN =================
   Pure (imports only libcats.js; tested in tests/servicetree.test.ts).

   Pages and content → Services and categories → "Make the services tree" moves Dorma's categories into the three-level services tree
   Omar approved on 11 Dec 2026, updated 12 Dec (company › service group › service), with one Undo:
   - the two divisions become the companies and are marked Service (kind "service"),
   - existing categories that match a group are renamed and moved under their company (their pictures, posts and
     products stay with them, because a category's id never changes),
   - missing groups and services are added; a service with a page takes the page's id and title (English and Arabic)
     and links to it (c.page),
   - Design (main) is merged into Design & Creative and Video production moves under Digital Marketing,
   - General, Dorma office images and Dorma production photos are added as other (not service) categories.
   Running it twice changes nothing more. The plan is data (TREE_PLAN), so a later site can be given its own. */
import { removeCategory, catChain } from './libcats';

const T = (en, ar) => ({ en, ar });
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

/**
 * One node: { id, label?, page?, kids?, merge? }. With `page`, the label comes from the page's title when the node
 * has none. `id` is reused when it exists already (it keeps everything filed in it). `merge` lists categories whose
 * content moves into this one (they are then removed).
 */
export const TREE_PLAN = {
  companies: [
    { id: 'agency', label: T('Agency services', 'خدمات الوكالة'), page: 'agency', kids: [
      { id: 'brand', label: T('Design & Creative', 'التصميم والإبداع'), page: 'creative-design', merge: ['design'], kids: [
        { id: 'graphic-design-branding', label: T('Graphic Design and Branding', 'التصميم الجرافيكي والهوية') },
        { id: 'copywriting', label: T('Copywriting', 'كتابة المحتوى الإعلاني') },
        { id: 'scriptwriting-storyboarding', label: T('Scriptwriting and Storyboarding', 'كتابة السيناريو والقصة المصوّرة') },
        { id: 'photo-video-music', label: T('Videography and Photography', 'التصوير الفوتوغرافي والفيديو'), page: 'photo-video-music' },
        { id: 'audio-voice-over', label: T('Audio and Voice Over', 'الصوت والتعليق الصوتي') },
        { id: 'packaging-design', label: T('Packaging design', 'تصميم العبوات') },
        { id: 'presentation-design', label: T('Presentation design', 'تصميم العروض التقديمية') },
      ] },
      { id: 'digital', label: T('Digital Marketing', 'التسويق الرقمي'), kids: [
        { id: 'websites-apps', label: T('Websites and mobile apps', 'المواقع الإلكترونية وتطبيقات الهواتف'), page: 'websites-apps' },
        { id: 'digital-marketing', label: T('Social media design', 'تصميم منشورات التواصل الاجتماعي'), page: 'digital-marketing' },
        { id: 'social-media-management', label: T('Social media management', 'إدارة حسابات التواصل الاجتماعي') },
        { id: 'video-production', label: T('Video editing and motion graphics', 'مونتاج الفيديو والموشن جرافيك') },
        { id: 'content-generation', label: T('Content Generation', 'صناعة المحتوى') },
        { id: 'seo', label: T('SEO', 'تحسين الظهور في محركات البحث') },
        { id: 'paid-ads', label: T('Paid ads', 'الإعلانات المدفوعة') },
        { id: 'email-whatsapp-campaigns', label: T('Email and WhatsApp campaigns', 'حملات البريد الإلكتروني وواتساب') },
      ] },
      { id: 'events', label: T('Events Management', 'إدارة الفعاليات'), page: 'event-logistics', kids: [
        { id: 'booking-reservation', label: T('Booking and Reservation', 'الحجوزات') },
        { id: 'ushering-training', label: T('Ushering and Training', 'المضيفون والتدريب') },
        { id: 'audio-lighting-translation', label: T('Audio, Lighting and Translation Services', 'خدمات الصوت والإضاءة والترجمة') },
        { id: 'invitation-reception', label: T('Invitation and Reception', 'الدعوات والاستقبال') },
      ] },
    ] },
    { id: 'print-production', label: T('Print & Production services', 'خدمات الطباعة والإنتاج'), page: 'print', kids: [
      { id: 'print', label: T('Printing', 'الطباعة'), page: 'printing-finishing', kids: [ // as listed on the Printing & Finishing page
        { id: 'digital-printing', label: T('Digital printing', 'الطباعة الرقمية') },
        { id: 'offset-printing', label: T('Offset printing', 'طباعة الأوفست') },
        { id: 'large-format-printing', label: T('Large-format printing', 'طباعة المقاسات الكبيرة') },
        { id: 'uv-printing', label: T('UV printing', 'الطباعة بالأشعة فوق البنفسجية') },
        { id: 'print-cut', label: T('Print & Cut', 'الطباعة والقص') },
      ] },
      { id: 'packaging', page: 'packaging', kids: [ // as listed on the Packaging page
        { id: 'cardboard-boxes', label: T('Cardboard boxes', 'علب كرتونية') },
        { id: 'paper-sleeves-wraps', label: T('Paper sleeves and wraps', 'أغلفة ورقية') },
        { id: 'cardboard-inserts', label: T('Cardboard inserts', 'فواصل كرتونية') },
        { id: 'kit-assembly', label: T('Kit assembly', 'تجميع المجموعات') },
      ] },
      { id: 'post-print', label: T('Post-Print', 'ما بعد الطباعة'), kids: [ // finishing types named on the Printing & Finishing page
        { id: 'lamination', label: T('Lamination', 'التغليف الحراري') },
        { id: 'die-cutting', label: T('Die-cutting', 'القص بالقوالب') },
        { id: 'binding', label: T('Binding', 'التجليد') },
        { id: 'foiling', label: T('Foiling', 'التشطيب بالرقائق المعدنية') },
        { id: 'embossing', label: T('Embossing', 'البروز') },
      ] },
      { id: 'signage', label: T('Signage and Display', 'اللافتات ووحدات العرض'), page: 'signage-displays', kids: [
        { id: 'in-store-branding', page: 'in-store-branding' },
        { id: 'event-accessories', page: 'event-accessories' },
        { id: 'booth-production', page: 'booth-production' },
        { id: 'custom-fabrication', page: 'custom-fabrication' },
        { id: 'exhibition-stands', label: T('Exhibition stands', 'منصات العرض في المعارض') },
        { id: 'vehicle-branding', label: T('Vehicle branding', 'تغليف المركبات بالهوية') },
      ] },
      { id: 'gifts', label: T('Giveaways', 'الهدايا الدعائية'), page: 'giveaways', kids: [
        { id: 'business-giveaways', page: 'business-giveaways' },
        { id: 'personalized-gifts', page: 'personalized-gifts' },
      ] },
    ] },
  ],
  others: [
    { id: 'general', label: T('General', 'عام') },
    { id: 'dorma-office', label: T('Dorma office images', 'صور مكتب دورما') },
    { id: 'dorma-production', label: T('Dorma production photos', 'صور إنتاج دورما') },
  ],
};

/** Has the services tree been made already (a main category marked Service)? */
export const hasServiceTree = (cfg) => (cfg.categories || []).some((c) => c && c.kind === 'service' && !c.parent);

const pageTitle = (cfg, id) => { const p = (cfg.pages || []).find((x) => x && x.id === id); const t = p && p.title;
  if (!t) return null; return isObj(t) ? { en: t.en || t.ar || '', ar: t.ar || t.en || '' } : { en: String(t), ar: String(t) }; };
const pretty = (id) => { const t = String(id).replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
/** The name a node gets: its own, else its page's title, else the one it has, else one made from its id. */
const labelFor = (cfg, n, c) => n.label || (n.page && pageTitle(cfg, n.page)) || (c && c.label) || T(pretty(n.id), pretty(n.id));
const sameLabel = (a, b) => JSON.stringify(a || '') === JSON.stringify(b || '');

/**
 * What the plan would do, without changing anything: { add:[{id,label,parent}], rename:[{id,from,to}], move:[{id,parent}],
 * merge:[{from,to}], link:[{id,page}] }. Pages that don't exist are not linked.
 */
export function previewTree(cfg, plan = TREE_PLAN) {
  const out = { add: [], rename: [], move: [], merge: [], link: [] };
  const have = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  const pages = new Set((cfg.pages || []).map((p) => p && p.id));
  const visit = (n, parent) => {
    const c = have.get(n.id), label = labelFor(cfg, n, c);
    if (!c) out.add.push({ id: n.id, label, parent });
    else { if (!sameLabel(c.label, label)) out.rename.push({ id: n.id, from: c.label, to: label }); if ((c.parent || '') !== parent) out.move.push({ id: n.id, parent }); }
    if (n.page && pages.has(n.page) && (!c || c.page !== n.page)) out.link.push({ id: n.id, page: n.page });
    (n.merge || []).forEach((m) => { if (have.has(m) && m !== n.id) out.merge.push({ from: m, to: n.id }); });
    (n.kids || []).forEach((k) => visit(k, n.id));
  };
  plan.companies.forEach((n) => visit(n, ''));
  (plan.others || []).forEach((n) => { if (!have.has(n.id)) out.add.push({ id: n.id, label: n.label, parent: '' }); });
  return out;
}

/**
 * Makes the tree. Returns { added, renamed, moved, merged, linked, undo }. Undo puts the category list, every moved
 * reference and the removed-categories map back exactly as they were.
 */
export function applyTree(cfg, plan = TREE_PLAN) {
  cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : [];
  const before = clone(cfg.categories), beforeMoved = isObj(cfg.catMoved) ? clone(cfg.catMoved) : undefined;
  const p = previewTree(cfg, plan), L = cfg.categories, undos = [];
  const get = (id) => L.find((c) => c && c.id === id);
  const visit = (n, parent, top) => {
    let c = get(n.id);
    if (!c) { c = { id: n.id }; L.push(c); if (isObj(cfg.catMoved)) delete cfg.catMoved[n.id]; }
    c.label = clone(labelFor(cfg, n, c));
    if (parent) { c.parent = parent; delete c.kind; } else delete c.parent;
    if (top) c.kind = 'service';
    if (n.page && (cfg.pages || []).some((x) => x && x.id === n.page)) c.page = n.page;
    delete c.hidden;
    (n.kids || []).forEach((k) => visit(k, n.id, false));
  };
  plan.companies.forEach((n) => visit(n, '', true));
  (plan.others || []).forEach((n) => { if (!get(n.id)) { L.push({ id: n.id, label: clone(n.label) }); if (isObj(cfg.catMoved)) delete cfg.catMoved[n.id]; } });
  p.merge.forEach((m) => { const r = removeCategory(cfg, m.from, m.to); if (r.ok) undos.push(r.undo); });
  // the tree in the plan's order, where the first company stood
  const ids = []; const walk = (n) => { ids.push(n.id); (n.kids || []).forEach(walk); }; plan.companies.forEach(walk);
  const set = new Set(ids), at = L.findIndex((c) => c && set.has(c.id)), nodes = ids.map(get).filter(Boolean);
  const rest = L.filter((c) => !(c && set.has(c.id))), cut = Math.max(0, L.slice(0, at).filter((c) => !(c && set.has(c.id))).length);
  L.splice(0, L.length, ...rest.slice(0, cut), ...nodes, ...rest.slice(cut));
  // a category another one pointed at may have turned into a loop of parents: cut it (never expected)
  L.forEach((c) => { if (c && c.parent && catChain(cfg, c.id).length > 3) delete c.parent; });
  const undo = () => {
    undos.slice().reverse().forEach((u) => u());
    cfg.categories.splice(0, cfg.categories.length, ...before);
    if (beforeMoved === undefined) delete cfg.catMoved; else cfg.catMoved = beforeMoved;
  };
  return { added: p.add.length, renamed: p.rename.length, moved: p.move.length, merged: p.merge.length, linked: p.link.length, undo };
}
