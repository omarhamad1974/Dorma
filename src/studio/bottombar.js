/* ================= PHONE BOTTOM MENU (pure) =================
   Studio → Design → Header, logo and menus → Phone bottom menu (cfg.bottomBar). A row of buttons stuck to the bottom of the screen on phones
   (or tablets, or every screen): each with an icon, an English and Arabic label, and what it does (a page, a modal,
   a call, WhatsApp, an email, a link, the site menu, back to the top). One button can stand out.
   The site draws it in bottombarsite.js. No DOM here, so it is tested (tests/bottombar.test.ts). */
import { CONTACT_TYPES, PLAIN_TYPES, contactHref } from './contact';

export const BAR_DEFAULTS = {
  show: false,          // fresh sites start with it on (data.js STARTER); a save without the key stays off
  on: 'phone',          // phone (up to 700px wide) | tablet (up to 1024px) | all
  look: 'bar',          // bar (edge to edge) | float (a rounded strip above the edge) | pill (narrow, centred)
  labels: 'below',      // below | none
  iconSize: 22,         // px
  labelSize: 11,        // px
  bg: '', bgAlpha: 0.92, blur: 14, fg: '', active: '', line: '', shadow: true,
  hlStyle: 'raised',    // the button that stands out: raised (a circle lifted above the bar) | filled (a filled chip) | none
  hlBg: '', hlFg: '', glow: true,
  hideOnScroll: false,  // slides away while scrolling down, back when scrolling up
  arrive: 'slide',      // slide | fade | none
  hideOnPages: [],      // page ids where it is not shown
  inPresentations: false, // client presentations (#for/…) show it too
  hideHeaderButton: false, // phones: hide the header's menu button (when the bar has a Menu button)
  items: []
};
export const BAR_LIMIT = 6;
export const BAR_WIDTHS = { phone: 700, tablet: 1024 };

/** Settings with defaults filled in. */
export function barFor(cfg) {
  const b = (cfg && cfg.bottomBar) || {};
  return { ...BAR_DEFAULTS, ...b, items: Array.isArray(b.items) ? b.items : [], hideOnPages: Array.isArray(b.hideOnPages) ? b.hideOnPages : [] };
}

/** Does this button do anything yet? (a page or modal picked, a valid number…) */
export function itemWorks(cfg, a) {
  if (!a || !a.type || a.type === 'none') return false;
  if (PLAIN_TYPES.has(a.type)) return true;
  if (CONTACT_TYPES.has(a.type)) return !!contactHref(a, cfg);
  const t = String(a.target ?? '').trim(); if (!t) return false;
  if (a.type === 'page') return (cfg.pages || []).some(p => p && p.id === t);
  if (a.type === 'modal') return (cfg.modals || []).some(m => m && m.id === t);
  if (a.type === 'post') return (cfg.posts || []).some(p => p && p.id === t);
  if (a.type === 'url') return /^https:\/\//i.test(t);
  return true;
}

/** The buttons visitors see: not hidden, and doing something. At most BAR_LIMIT. */
export function barItems(cfg) {
  return barFor(cfg).items.filter(it => it && !it.hidden && itemWorks(cfg, it.action)).slice(0, BAR_LIMIT);
}

/** Is the bar drawn on this page? (it still only shows on the screen sizes chosen) */
export function barShows(cfg, page, { proposal = false } = {}) {
  const B = barFor(cfg);
  if (!B.show) return false;
  if (proposal && !B.inPresentations) return false;
  if (page && B.hideOnPages.includes(page.id)) return false;
  return barItems(cfg).length > 0;
}

/** The button that marks the page being shown (a "Go to page" button for this page, without a section). */
export function activeIndex(items, pageId) {
  return items.findIndex(it => it.action && it.action.type === 'page' && it.action.target === pageId && !it.action.section);
}

/** Height of the bar in px (without the phone's safe area), for the space kept free under the page. */
export function barHeight(B) {
  const icon = Math.max(14, Math.min(40, +B.iconSize || 22)), lab = B.labels === 'none' ? 0 : Math.max(8, Math.min(16, +B.labelSize || 11)) * 1.3 + 3;
  return Math.round(icon + lab + 22 + (B.look === 'float' || B.look === 'pill' ? 12 : 0));
}

/** Things to fix, in plain words, for the studio. */
export function barProblems(cfg) {
  const B = barFor(cfg), out = [];
  const shown = B.items.filter(it => it && !it.hidden);
  if (B.show && !shown.length) out.push('Add at least one button, or the menu stays hidden.');
  shown.forEach((it, i) => { if (!itemWorks(cfg, it.action)) out.push(`Button ${i + 1} (${labelOf(it) || 'no label'}) does nothing yet, so it is left out. Pick what it opens.`); });
  if (shown.length > BAR_LIMIT) out.push(`Only the first ${BAR_LIMIT} buttons fit; the rest are left out.`);
  else if (shown.length === BAR_LIMIT) out.push(`${BAR_LIMIT} buttons is a tight fit on small phones; 4 or 5 read best.`);
  if (shown.filter(it => it.highlight).length > 1) out.push('More than one button stands out; only the first one is lifted.');
  return out;
}
const labelOf = it => { const l = it && it.label; return l && typeof l === 'object' ? (l.en || l.ar || '') : String(l || ''); };

/** Ready-made sets of buttons, as a starting point (the admin edits them after). */
export const BAR_STARTERS = [
  ['callwa', 'Call, home, WhatsApp in the middle, quote, menu', home => [
    { icon: 'i-phone', label: { en: 'Call', ar: 'اتصل' }, action: { type: 'call', target: '' } },
    { icon: 'i-home', label: { en: 'Home', ar: 'الرئيسية' }, action: { type: 'page', target: home } },
    { icon: 'i-whatsapp', label: { en: 'WhatsApp', ar: 'واتساب' }, action: { type: 'whatsapp', target: '', message: '' }, highlight: true },
    { icon: 'i-quote', label: { en: 'Quote', ar: 'عرض سعر' }, action: { type: 'modal', target: 'md-quote' } },
    { icon: 'i-menu', label: { en: 'Menu', ar: 'القائمة' }, action: { type: 'menu', target: '' } }]],
  ['contact', 'Home, call, WhatsApp, quote, menu', home => [
    { icon: 'i-home', label: { en: 'Home', ar: 'الرئيسية' }, action: { type: 'page', target: home } },
    { icon: 'i-phone', label: { en: 'Call', ar: 'اتصل' }, action: { type: 'call', target: '' } },
    { icon: 'i-quote', label: { en: 'Quote', ar: 'عرض سعر' }, action: { type: 'modal', target: 'md-quote' }, highlight: true },
    { icon: 'i-whatsapp', label: { en: 'WhatsApp', ar: 'واتساب' }, action: { type: 'whatsapp', target: '', message: '' } },
    { icon: 'i-menu', label: { en: 'Menu', ar: 'القائمة' }, action: { type: 'menu', target: '' } }]],
  ['pages', 'Home, services, work, contact', home => [
    { icon: 'i-home', label: { en: 'Home', ar: 'الرئيسية' }, action: { type: 'page', target: home } },
    { icon: 'i-grid', label: { en: 'Services', ar: 'الخدمات' }, action: { type: 'page', target: '' } },
    { icon: 'i-camera', label: { en: 'Work', ar: 'أعمالنا' }, action: { type: 'page', target: '' } },
    { icon: 'i-mail', label: { en: 'Contact', ar: 'تواصل' }, action: { type: 'modal', target: 'md-quote' }, highlight: true }]],
  ['simple', 'Call, WhatsApp, email', () => [
    { icon: 'i-phone', label: { en: 'Call', ar: 'اتصل' }, action: { type: 'call', target: '' } },
    { icon: 'i-whatsapp', label: { en: 'WhatsApp', ar: 'واتساب' }, action: { type: 'whatsapp', target: '', message: '' }, highlight: true },
    { icon: 'i-mail', label: { en: 'Email', ar: 'البريد' }, action: { type: 'email', target: '' } }]]
];

/** Icons the bar starters use, added to older saves that don't have them (data.js normalize). */
export const BAR_ICONS = [
  { id: 'i-home', label: 'Home', svg: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>' },
  { id: 'i-phone', label: 'Phone', svg: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>' },
  { id: 'i-whatsapp', label: 'WhatsApp', svg: '<svg viewBox="0 0 24 24"><path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2.1-1-1 .9a5 5 0 0 1-2.7-2.7l.9-1-1-2.1z"/></svg>' },
  { id: 'i-mail', label: 'Email', svg: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>' },
  { id: 'i-menu', label: 'Menu', svg: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' },
  { id: 'i-quote', label: 'Quote', svg: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>' },
  { id: 'i-grid', label: 'Grid', svg: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>' },
  { id: 'i-pin', label: 'Location', svg: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>' },
  { id: 'i-news', label: 'News', svg: '<svg viewBox="0 0 24 24"><path d="M5 4h12v15a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M17 8h3v11a2 2 0 0 1-4 0M8 8h6M8 12h6M8 16h4"/></svg>' },
  { id: 'i-arrow-up', label: 'Back to top', svg: '<svg viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/></svg>' }
];
