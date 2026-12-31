/* ================= PORTFOLIO PDF · KINDS OF BUSINESS (pure) =================
   What a restaurant, a shop or an exhibitor usually needs, and which services on the tree make it. Used by the Portfolio PDF
   (portfolio.js): picking a kind of business ticks its services and adds the page "What we make for …".
   { id, title, label, needs: [{ title, services: [category ids] }] } ; label = photos with this Library label come first.
   The list is TRADES until someone changes it in the studio; then it is kept in cfg.proposalKit.trades (nothing private in it).
   A need shows only when one of its services is on the tree and not switched off, so nothing is promised by mistake.
   Tested in tests/portfoliopurpose.test.ts. */
import { isServiceCat } from './libcats';
import { offCategories } from './serviceoff';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const T = (en = '', ar = '') => ({ en, ar });
const txOf = (v) => (isObj(v) ? T(String(v.en || ''), String(v.ar || '')) : T(typeof v === 'string' ? v : ''));
const N = (en, ar, ...services) => ({ title: T(en, ar), services });
const K = (id, en, ar, ...needs) => ({ id, title: T(en, ar), label: '', needs });
export const TRADES = [
  K('restaurants', 'Restaurants and cafés', 'المطاعم والمقاهي', N('Menus', 'قوائم الطعام', 'digital-printing', 'post-print'), N('Takeaway boxes and bags', 'علب وأكياس الطلبات', 'cardboard-boxes'), N('Shop signs', 'لافتات الواجهة', 'directional-sings'),
    N('Wall branding', 'هوية على الجدران', 'in-store-branding'), N('Window stickers', 'ملصقات الواجهات الزجاجية', 'print-cut', 'in-store-branding'), N('Staff uniforms', 'ملابس فريق العمل', 'textile-branding'), N('Flyers and offers', 'فلايرات وعروض', 'digital-printing', 'offset-printing')),
  K('shops', 'Shops and showrooms', 'المتاجر والمعارض التجارية', N('Shopfront signs', 'لافتات الواجهة', 'directional-sings'), N('Wall and window branding', 'هوية على الجدران والواجهات الزجاجية', 'in-store-branding'), N('Large prints and displays', 'مطبوعات كبيرة ووحدات عرض', 'large-format-printing'),
    N('Product labels', 'ملصقات المنتجات', 'print-cut'), N('Bags and boxes', 'أكياس وعلب', 'cardboard-boxes'), N('Delivery vehicles', 'سيارات التوصيل', 'vehicle-branding')),
  K('offices', 'Companies and offices', 'الشركات والمكاتب', N('Office branding', 'هوية المكاتب', 'in-store-branding'), N('Door and direction signs', 'لافتات الأبواب والاتجاهات', 'directional-sings'), N('Brochures and stationery', 'بروشورات ومطبوعات مكتبية', 'digital-printing', 'offset-printing', 'post-print'),
    N('Corporate gifts', 'هدايا الشركات', 'business-giveaways'), N('Fleet branding', 'هوية أسطول السيارات', 'vehicle-branding'), N('Uniforms', 'ملابس موحدة', 'textile-branding')),
  K('events', 'Events and exhibitions', 'الفعاليات والمعارض', N('Exhibition booths', 'أجنحة المعارض', 'booth-production'), N('Event setup', 'تجهيز الفعاليات', 'event-accessories'), N('Banners and backdrops', 'بانرات وخلفيات', 'large-format-printing'),
    N('Sound and lighting', 'الصوت والإضاءة', 'audio-lighting-translation'), N('Ushers', 'المضيفون', 'ushering-training'), N('Giveaways', 'هدايا دعائية', 'business-giveaways')),
  K('property', 'Property developers', 'شركات التطوير العقاري', N('Site and direction signs', 'لافتات المواقع والاتجاهات', 'directional-sings'), N('Sales office branding', 'هوية مكاتب المبيعات', 'in-store-branding'), N('Brochures', 'بروشورات', 'offset-printing', 'digital-printing', 'post-print'),
    N('Large outdoor prints', 'مطبوعات خارجية كبيرة', 'large-format-printing'), N('Launch events', 'فعاليات الإطلاق', 'event-accessories')),
  K('hotels', 'Hotels and resorts', 'الفنادق والمنتجعات', N('Room and direction signs', 'لافتات الغرف والاتجاهات', 'directional-sings'), N('Menus and guest cards', 'قوائم الطعام وبطاقات النزلاء', 'digital-printing', 'post-print'), N('Lobby and wall branding', 'هوية البهو والجدران', 'in-store-branding'),
    N('Guest gifts', 'هدايا النزلاء', 'business-giveaways', 'laser-cutting-engraving'), N('Uniforms', 'ملابس موحدة', 'textile-branding'), N('Event setup', 'تجهيز الفعاليات', 'event-accessories')),
  K('schools', 'Schools and universities', 'المدارس والجامعات', N('Wall graphics', 'رسومات الجدران', 'in-store-branding'), N('Direction signs', 'لافتات الاتجاهات', 'directional-sings'), N('Books and certificates', 'كتب وشهادات', 'digital-printing', 'offset-printing', 'post-print'),
    N('Printed clothing', 'ملابس مطبوعة', 'textile-branding'), N('Gifts and awards', 'هدايا ودروع', 'laser-cutting-engraving', 'business-giveaways'), N('Bus branding', 'هوية الحافلات', 'vehicle-branding')),
  K('clinics', 'Clinics and pharmacies', 'العيادات والصيدليات', N('Outdoor and door signs', 'لافتات خارجية ولافتات أبواب', 'directional-sings'), N('Wall and glass graphics', 'رسومات الجدران والزجاج', 'in-store-branding'), N('Forms and leaflets', 'نماذج ومطويات', 'digital-printing', 'offset-printing'),
    N('Labels', 'ملصقات', 'print-cut'), N('Bags', 'أكياس', 'cardboard-boxes')),
];

export const cleanTrade = (t, i = 0) => ({ id: String((t && t.id) || 'trade-' + (i + 1)), title: txOf(t && t.title), label: typeof (t && t.label) === 'string' ? t.label : '',
  needs: (Array.isArray(t && t.needs) ? t.needs : []).filter(isObj).map((n) => ({ title: txOf(n.title), services: (Array.isArray(n.services) ? n.services : []).filter((x) => typeof x === 'string' && x) })) });
/** The kinds of business of this site: its own list, or the ready ones. */
export function tradesOf(cfg) { const own = ((cfg && cfg.proposalKit) || {}).trades; return Array.isArray(own) ? own.filter(isObj).map(cleanTrade) : TRADES; }
export const tradeById = (cfg, id) => (id && tradesOf(cfg).find((t) => t.id === id)) || null;
/** The needs that something on the tree answers: [{ title, services: [categories] }]. */
export function tradeNeeds(cfg, t) {
  const off = offCategories(cfg), byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  return ((t && t.needs) || []).map((n) => ({ title: n.title, services: n.services.map((id) => byId.get(id)).filter((c) => c && !off.has(c.id) && !c.hidden && isServiceCat(cfg, c.id)) })).filter((n) => n.services.length);
}
/** Why a service is suggested: the needs it answers. */
export const tradeWhy = (cfg, t, id) => tradeNeeds(cfg, t).filter((n) => n.services.some((c) => c.id === id)).map((n) => n.title);
/** "What we make for restaurants and cafés" */
export function tradeTitle(t) {
  const ar = t.title.ar.trim(), en = t.title.en.trim();
  return T(en ? 'What we make for ' + en[0].toLowerCase() + en.slice(1) : '', ar ? 'ما نقدمه ' + (ar.startsWith('ال') ? 'لل' + ar.slice(2) : 'لـ ' + ar) : '');
}
