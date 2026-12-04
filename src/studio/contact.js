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
/** Link for a contact action ({ type: call | whatsapp | email, target, message }), or "". */
export function contactHref(a) {
  if (!a) return '';
  if (a.type === 'call') return telHref(a.target);
  if (a.type === 'whatsapp') return waHref(a.target, a.message);
  if (a.type === 'email') return mailHref(a.target, a.message);
  return '';
}
/** Health check words for a contact action: [status, note] like connections.js linkStatus. */
export function contactStatus(a) {
  const t = String((a && a.target) ?? '').trim();
  if (a.type === 'email') return !t ? ['empty', 'No email address'] : emailOk(t) ? ['ok', ''] : ['warn', "This email address doesn't look right"];
  return !t ? ['empty', 'No phone number'] : phoneOk(t) ? ['ok', ''] : ['warn', "This phone number looks too short"];
}
export const CONTACT_TYPES = new Set(['call', 'whatsapp', 'email']);
/** Actions that need no target: open the site menu, back to the top of the page. */
export const PLAIN_TYPES = new Set(['menu', 'top']);
