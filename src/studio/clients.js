/* ================= CLIENTS AND LEADS · MODEL =================
   Pure helpers for studio → Clients (no DOM, tested in tests/clients.test.ts). A client row is
   { id, kind: client|lead, status, name, data } (0011_clients.sql); data holds everything else. */

export const CLIENT_KINDS = [['client', 'Client'], ['lead', 'Lead']];
export const CLIENT_STATUSES = [['active', 'Active'], ['talking', 'In talks'], ['paused', 'Paused'], ['past', 'Past']];
export const PRESENTATION_KINDS = [['proposal', 'Proposal (with services, may have prices)'], ['offer', 'Offer (a specific offer)'], ['catalogue', 'Catalogue (the client picks products and sends them back)'], ['showcase', 'Showcase (work to show)'], ['other', 'Other']];
export const CONTACT_FIELDS = [['person', 'Contact person'], ['role', 'Their job title'], ['email', 'Email'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['website', 'Website'], ['address', 'Address']];

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n = 500) => (typeof v === 'string' ? v.slice(0, n) : '');
const strs = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x))] : []);

export function clientData(d) {
  const s = isObj(d) ? d : {}, n = isObj(s.name) ? s.name : {}, l = isObj(s.logo) ? s.logo : {}, c = isObj(s.contact) ? s.contact : {};
  return {
    ...s,
    name: { ar: str(n.ar, 120) },
    logo: { id: str(l.id), src: str(l.src, 1000), bg: l.bg === 'none' ? 'none' : 'white' },
    contact: Object.fromEntries(CONTACT_FIELDS.map(([k]) => [k, str(c[k], k === 'address' ? 400 : 200)])),
    notes: str(s.notes, 5000),
    source: str(s.source, 200),
    uses: strs(s.uses),
    interests: strs(s.interests)
  };
}
export function normalizeClient(r) {
  const x = isObj(r) ? r : {};
  return {
    ...x,
    kind: x.kind === 'client' ? 'client' : 'lead',
    status: CLIENT_STATUSES.some(s => s[0] === x.status) ? x.status : 'active',
    name: str(x.name, 120),
    data: clientData(x.data)
  };
}
export const newClient = (id, kind = 'lead') => normalizeClient({ id, kind, status: kind === 'lead' ? 'talking' : 'active', name: '', data: {} });
export const clientName = (r, lang = 'en') => (lang === 'ar' && r.data && r.data.name && r.data.name.ar) || r.name || (r.data && r.data.name && r.data.name.ar) || 'Unnamed';
export const kindName = k => (CLIENT_KINDS.find(x => x[0] === k) || CLIENT_KINDS[1])[1];
export const statusName = s => (CLIENT_STATUSES.find(x => x[0] === s) || CLIENT_STATUSES[0])[1];

/* ---------- logins ---------- */
export const usernameOk = u => /^[a-z0-9][a-z0-9._-]{2,39}$/.test(String(u || ''));
/** A username from the client's name: "Acme Trading Co." → "acme-trading" (unique against the taken list). */
export function usernameFrom(name, taken = []) {
  let b = String(name || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')
    .split('-').filter(w => w && !['co', 'llc', 'ltd', 'inc', 'sal', 'the', 'and'].includes(w)).slice(0, 2).join('-');
  if (b.length < 3) b = 'client';
  b = b.slice(0, 30).replace(/-+$/, '');
  let u = b, n = 2; while (taken.includes(u)) u = b + '-' + n++;
  return u;
}
/** A ready-to-send message with the sign-in details, in English, Arabic or both. */
export function clientLoginMessage({ url, username, password, name = '', lang = 'both' }) {
  const link = String(url || '').replace(/#.*$/, '') + '#client';
  const en = 'Hello' + (name ? ' ' + name : '') + ',\n\nWe have prepared a private page for you on the Dorma Advertising website.\n\nOpen: ' + link +
    '\nUsername: ' + username + '\nPassword: ' + password + '\n\nPlease keep these details private.\n';
  const ar = 'مرحباً' + (name ? ' ' + name : '') + '،\n\nأعددنا لك صفحة خاصة على موقع دورما للإعلان.\n\nالرابط: ' + link +
    '\nاسم المستخدم: ' + username + '\nكلمة المرور: ' + password + '\n\nيرجى الحفاظ على سرّية هذه البيانات.\n';
  return lang === 'en' ? en : lang === 'ar' ? ar : en + '\n—\n\n' + ar;
}
/** "Signed in 3 Dec" / "Never signed in" / "Waiting after wrong tries" for a login row. */
export function loginState(a, now = Date.now()) {
  if (a.disabled) return 'Turned off';
  if (a.locked_until && Date.parse(a.locked_until) > now) return 'Paused after 5 wrong passwords (15 minutes)';
  return a.last_login ? 'Last signed in ' + new Date(a.last_login).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never signed in';
}
