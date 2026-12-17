/* ================= QUICK BUTTON CHOICES (pure) =================
   The three quick choices at the top of every button's "What it does": Form · WhatsApp · Call.
   - Form lists only the pop-ups and pages that hold a form (a Quote request or Contact section).
   - WhatsApp and Call leave the number empty, so the button uses the site's own number (contact.js siteContacts);
     a number typed on one button still wins for that button.
   No DOM, so it is tested (tests/ctaquick.test.ts). */

const FORM_TYPES = new Set(['quote', 'contact']);
const txt = v => (v && typeof v === 'object') ? String(v.en || v.ar || '') : String(v ?? '');

/** What kind of form a section is: 'quote', 'contact' or '' (not a form). */
export function formKind(sec) {
  if (!sec || typeof sec !== 'object' || !FORM_TYPES.has(sec.type)) return '';
  return sec.type === 'contact' || sec.form === 'contact' ? 'contact' : 'quote';
}

/** Every pop-up and page with a form shown on it, in the order the studio lists them:
    [{ type: 'modal'|'page', target, section, name, form }]. A page form gets its label (section) so the button travels to it. */
export function formPlaces(cfg) {
  const out = [];
  const firstForm = list => (Array.isArray(list) ? list : []).find(s => s && !s.hidden && formKind(s));
  (cfg && Array.isArray(cfg.modals) ? cfg.modals : []).forEach(m => {
    if (!m || !m.id) return;
    const s = firstForm(m.sections); if (!s) return;
    out.push({ type: 'modal', target: m.id, section: '', name: txt(m.name) || txt(m.title) || m.id, form: formKind(s) });
  });
  (cfg && Array.isArray(cfg.pages) ? cfg.pages : []).forEach(p => {
    if (!p || !p.id || p.hidden) return;
    const s = firstForm(p.sections); if (!s) return;
    out.push({ type: 'page', target: p.id, section: String(s.anchor || '').trim(), name: txt(p.title) || txt(p.name) || p.id, form: formKind(s) });
  });
  return out;
}

/** Words for one form place in a list: "Request a Quote · pop-up · quote form". */
export function placeLabel(p) {
  return p.name + ' · ' + (p.type === 'modal' ? 'pop-up' : 'page') + ' · ' + (p.form === 'contact' ? 'contact form' : 'quote form');
}

/** Which quick choice a button already is: 'form', 'whatsapp', 'call' or ''. */
export function quickKind(a, cfg) {
  if (!a || typeof a !== 'object') return '';
  if (a.type === 'whatsapp' || a.type === 'call') return a.type;
  if (a.type === 'modal' || a.type === 'page') return formPlaces(cfg).some(p => p.type === a.type && p.target === a.target) ? 'form' : '';
  return '';
}

/** Sets a button's action to a quick choice, in place. Form takes a place from formPlaces. Returns the action. */
export function applyQuick(a, kind, place) {
  const keep = (kind === 'whatsapp' && a.type === 'whatsapp') ? a.message : undefined;
  for (const k of Object.keys(a)) delete a[k];
  if (kind === 'form' && place) {
    a.type = place.type; a.target = place.target;
    if (place.section) a.section = place.section;
  } else if (kind === 'whatsapp' || kind === 'call') {
    a.type = kind; a.target = ''; // empty = the site's own number
    if (keep) a.message = keep;
  } else { a.type = 'none'; a.target = ''; }
  return a;
}

/** A new pop-up holding one form, for when the site has none yet (quote or contact). */
export function formModal(kind, makeId, blankSection) {
  const contact = kind === 'contact';
  // the pop-up carries the heading, so the form inside it has none (like the starter's Request a Quote pop-up)
  const sec = { id: makeId('s'), type: contact ? 'contact' : 'quote', ...blankSection(contact ? 'contact' : 'quote'), eyebrow: { en: '', ar: '' }, title: { en: '', ar: '' } };
  return {
    id: makeId('md'), name: contact ? 'Contact form' : 'Request a Quote', type: 5, kicker: '',
    title: contact ? { en: 'Send us a message', ar: 'أرسل لنا رسالة' } : { en: 'Request a Quote', ar: 'اطلب عرض سعر' },
    text: '', media: [], caption: [], flowId: '', more: { label: '', action: { type: 'none', target: '' } }, sections: [sec]
  };
}
