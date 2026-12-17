/* ================= CONTACT LINKS (pure) =================
   The "Call", "WhatsApp" and "Send email" actions any button can run (and the phone bottom menu uses most).
   No DOM, so it is tested (tests/bottombar.test.ts). */

/** Digits of a phone number, keeping a leading +. "+971 (4) 123-4567" → "+97141234567". */
export function phoneDigits(v) {
  const s = String(v ?? '').trim();
  const d = s.replace(/[^\d]/g, '');
  return d ? (s.startsWith('+') || s.startsWith('00') ? '+' + d.replace(/^00/, '') : d) : '';
}
export const phoneOk = v => phoneDigits(v).replace('+', '').length >= 6;
export const emailOk = v => /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}$/i.test(String(v ?? '').trim());

/** tel: link, or "" when the number is too short. */
export function telHref(v) { return phoneOk(v) ? 'tel:' + phoneDigits(v) : ''; }
/** WhatsApp chat link (wa.me needs the full international number without + or 00). */
export function waHref(v, message = '') {
  if (!phoneOk(v)) return '';
  const n = phoneDigits(v).replace('+', ''), m = String(message ?? '').trim();
  return 'https://wa.me/' + n + (m ? '?text=' + encodeURIComponent(m) : '');
}
/** mailto: link with an optional subject. */
export function mailHref(v, subject = '') {
  if (!emailOk(v)) return '';
  const s = String(subject ?? '').trim();
  return 'mailto:' + String(v).trim() + (s ? '?subject=' + encodeURIComponent(s) : '');
}
const str = v => String(v ?? '').trim();

/** The site's own phone, WhatsApp number and email (Brand and languages → Your phone, WhatsApp and email, cfg.site.contact).
    A button set to Call, WhatsApp or Send an email with nothing typed uses these. Empty ones fall back to what the site
    already has: the phone bottom menu's buttons, the floating WhatsApp button and the forms' email. WhatsApp falls back to the phone. */
export function siteContacts(cfg) {
  const c = (cfg && cfg.site && cfg.site.contact && typeof cfg.site.contact === 'object') ? cfg.site.contact : {};
  const items = (cfg && cfg.bottomBar && Array.isArray(cfg.bottomBar.items)) ? cfg.bottomBar.items : [];
  const fromBar = type => { const it = items.find(x => x && x.action && x.action.type === type && str(x.action.target)); return it ? str(it.action.target) : ''; };
  const phone = str(c.phone) || fromBar('call');
  const whatsapp = str(c.whatsapp) || str(cfg && cfg.waButton && cfg.waButton.number) || fromBar('whatsapp') || phone;
  const email = str(c.email) || str(cfg && cfg.site && cfg.site.quoteEmail) || fromBar('email');
  return { phone, whatsapp, email };
}
/** Which site number or address an empty Call / WhatsApp / email button uses. */
export function siteTarget(cfg, type) {
  const s = siteContacts(cfg);
  return type === 'call' ? s.phone : type === 'whatsapp' ? s.whatsapp : type === 'email' ? s.email : '';
}
/** The number or address a contact action really uses: its own, else (with cfg) the site's. */
export function contactTarget(a, cfg) {
  const t = str(a && a.target);
  return t || (cfg ? siteTarget(cfg, a && a.type) : '');
}

/** Link for a contact action ({ type: call | whatsapp | email, target, message }), or "".
    With cfg, an empty target uses the site's own number or email (siteContacts). */
export function contactHref(a, cfg) {
  if (!a) return '';
  const t = contactTarget(a, cfg);
  if (a.type === 'call') return telHref(t);
  if (a.type === 'whatsapp') return waHref(t, a.message);
  if (a.type === 'email') return mailHref(t, a.message);
  return '';
}
/** Health check words for a contact action: [status, note] like connections.js linkStatus.
    With cfg, an empty one is fine when the site has its own number or email. */
export function contactStatus(a, cfg) {
  const own = str(a && a.target), t = contactTarget(a, cfg), site = !own && !!t;
  const where = ' (the site\'s own, under Brand and languages)';
  if (a.type === 'email') return !t ? ['empty', 'No email address'] : emailOk(t) ? ['ok', ''] : ['warn', "This email address doesn't look right" + (site ? where : '')];
  return !t ? ['empty', 'No phone number'] : phoneOk(t) ? ['ok', ''] : ['warn', 'This phone number looks too short' + (site ? where : '')];
}
export const CONTACT_TYPES = new Set(['call', 'whatsapp', 'email']);
/** Actions that need no target: open the site menu, back to the top of the page. */
export const PLAIN_TYPES = new Set(['menu', 'top']);
