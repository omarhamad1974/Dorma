/* ================= FLOATING WHATSAPP BUTTON (pure) =================
   Studio → Design → Header, logo and menus → WhatsApp button (cfg.waButton). The round green button in a bottom corner of every page that opens
   a WhatsApp chat with the business, on phones and computers. Separate from the phone bottom menu (bottombar.js):
   where that menu shows, this button sits above it, or steps aside when the menu already has a WhatsApp button.
   The site draws it in wabuttonsite.js. No DOM here, so it is tested (tests/wabutton.test.ts). */
import { phoneOk, waHref, siteTarget } from './contact';
import { barFor, barItems } from './bottombar';

export const WA_DEFAULTS = {
  show: false,            // off until the admin turns it on
  number: '',             // with country code; empty = the WhatsApp number of the phone bottom menu
  message: { en: '', ar: '' }, // typed for the visitor when the chat opens
  on: 'all',              // all | phone (up to 700px) | tablet (up to 1024px) | desktop (wider than 700px)
  side: 'end',            // end (right in English, left in Arabic) | start | right | left
  label: { en: '', ar: '' }, // words beside the circle (empty = just the circle)
  labelOn: 'wide',        // wide (computers and tablets) | all (phones too)
  greeting: { en: '', ar: '' }, // a small speech bubble that pops up once per visit (empty = none)
  greetAfter: 5,          // seconds before the bubble pops up
  size: 58,               // px
  bg: '#25D366', fg: '#ffffff',
  icon: '',               // empty = the WhatsApp logo; else an icon from the icon library
  glow: true,             // a gentle pulse that invites a tap
  shadow: true,
  arrive: 'pop',          // pop | fade | none
  appearAfter: 0,         // seconds after the page opens
  edge: 20,               // px from the screen edges
  whenBar: 'auto',        // where the phone bottom menu shows: auto | above | hide
  hideOnPages: [],        // page ids where it is not shown
  inPresentations: false  // client presentations (#for/…) show it too
};
export const WA_GREEN = '#25D366';
export const WA_WIDTHS = { phone: 700, tablet: 1024 };

const tx = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : { en: String(v ?? ''), ar: '' });
/** Text in one language, falling back to the other (the site gets already-localized strings). */
export function waText(v, lang = 'en') {
  if (v == null) return '';
  if (typeof v !== 'object') return String(v).trim();
  const a = String(v[lang] ?? '').trim(), b = String(v[lang === 'ar' ? 'en' : 'ar'] ?? '').trim();
  return a || b;
}

/** Settings with defaults filled in. */
export function waFor(cfg) {
  const w = (cfg && cfg.waButton) || {};
  return { ...WA_DEFAULTS, ...w, hideOnPages: Array.isArray(w.hideOnPages) ? w.hideOnPages : [] };
}

/** The phone bottom menu's first WhatsApp button, if it has one that is shown. */
function barWhatsApp(cfg) {
  return barFor(cfg).items.find(it => it && !it.hidden && it.action && it.action.type === 'whatsapp') || null;
}

/** The number the button opens: its own, else the phone bottom menu's WhatsApp number, else the site's. "" when none. */
export function waNumber(cfg) {
  const W = waFor(cfg);
  if (String(W.number || '').trim()) return String(W.number).trim();
  const b = barWhatsApp(cfg), own = b ? String(b.action.target || '').trim() : '';
  return own || siteTarget(cfg, 'whatsapp'); // else the site's own WhatsApp number (Site basics, contact.js)
}

/** The wa.me link with the ready message in the visitor's language, or "" when the number is missing or too short. */
export function waLink(cfg, lang = 'en') {
  return waHref(waNumber(cfg), waText(waFor(cfg).message, lang));
}

/** Is the button drawn on this page? (it still only shows on the screen sizes chosen) */
export function waShows(cfg, page, { proposal = false } = {}) {
  const W = waFor(cfg);
  if (!W.show) return false;
  if (proposal && !W.inPresentations) return false;
  if (page && W.hideOnPages.includes(page.id)) return false;
  return !!waLink(cfg);
}

/** Which corner, left or right, for the page direction (rtl for Arabic). */
export function waSide(W, dir = 'ltr') {
  const s = W && W.side;
  if (s === 'left' || s === 'right') return s;
  const rtl = dir === 'rtl';
  if (s === 'start') return rtl ? 'right' : 'left';
  return rtl ? 'left' : 'right';
}

/** Where the phone bottom menu shows: 'hide' (step aside) or 'above' (sit above the menu). */
export function waBarMode(cfg) {
  const W = waFor(cfg);
  if (W.whenBar === 'hide' || W.whenBar === 'above') return W.whenBar;
  const B = barFor(cfg);
  return B.show && barItems(cfg).some(it => it.action && it.action.type === 'whatsapp') ? 'hide' : 'above';
}

/** Size in px, kept within 40 to 80. */
export const waSize = W => Math.max(40, Math.min(80, +(W && W.size) || WA_DEFAULTS.size));

/** Things to fix, in plain words, for the studio. */
export function waProblems(cfg) {
  const W = waFor(cfg), out = [], own = String(W.number || '').trim();
  if (own && !phoneOk(own)) out.push("This number looks too short. Type it with the country code, like +971 50 123 4567.");
  else if (!own && !waNumber(cfg)) out.push(W.show ? 'Add your WhatsApp number, or the button stays hidden.' : 'Add your WhatsApp number.');
  else if (!own) out.push('Using the WhatsApp number of the phone bottom menu (' + waNumber(cfg) + ').');
  if (own && /^0(?!0)/.test(own)) out.push('Start the number with the country code (+971…) instead of 0, or WhatsApp cannot find it.');
  const m = tx(W.message);
  if (String(m.en || '').trim() && !String(m.ar || '').trim()) out.push('The ready message has no Arabic yet; Arabic visitors get the English one.');
  if (String(m.ar || '').trim() && !String(m.en || '').trim()) out.push('The ready message has no English yet; English visitors get the Arabic one.');
  if (W.show && W.whenBar === 'auto' && waBarMode(cfg) === 'hide') out.push('The phone bottom menu already has a WhatsApp button, so this one steps aside where the menu shows.');
  return out;
}

/** The WhatsApp logo, drawn filled in the button's icon colour. */
export const WA_LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.04 3C9 3 3.28 8.7 3.28 15.74c0 2.25.59 4.45 1.71 6.38L3.17 29l7.05-1.78a12.7 12.7 0 0 0 5.81 1.42h.01c7.03 0 12.76-5.71 12.76-12.75 0-3.4-1.33-6.6-3.74-9A12.67 12.67 0 0 0 16.04 3Zm0 23.33h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.18 1.06 1.12-4.07-.25-.42a10.53 10.53 0 0 1-1.62-5.6C5.31 9.9 10.13 5.1 16.05 5.1c2.86 0 5.56 1.12 7.58 3.15a10.6 10.6 0 0 1 3.14 7.57c0 5.92-4.82 10.51-10.73 10.51Zm5.88-7.88c-.32-.16-1.91-.94-2.2-1.05-.3-.11-.51-.16-.73.16-.21.32-.83 1.05-1.02 1.26-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.9-1.79-2.23-.19-.32-.02-.5.14-.66.14-.14.32-.38.48-.56.16-.19.21-.32.32-.54.11-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.29.32-1.12 1.1-1.12 2.68 0 1.58 1.15 3.1 1.31 3.32.16.21 2.26 3.45 5.47 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.91-.78 2.18-1.53.27-.75.27-1.4.19-1.53-.08-.13-.29-.21-.61-.37Z"/></svg>';
