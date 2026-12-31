/* ================= SOCIAL › GREETINGS FOR OCCASIONS (pure) =================
   New Year, Ramadan, the Eids, Christmas, Mother's Day, a thank you, or your own occasion: ready words in English and
   Arabic, a decoration and a suggested day. They are things Make a post can start from (onepost.js postSources), so the
   pictures, captions, video and calendar work as for any other post. A greeting never carries a link, a button or a
   "read more" line. The drawing is greetingart.js. No DOM. Tested in tests/occasions.test.ts. */
const T = (en = '', ar = '') => ({ en, ar });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const tx = (v) => ({ en: isObj(v) ? String(v.en ?? '') : '', ar: isObj(v) ? String(v.ar ?? '') : '' });
const copy = (v) => JSON.parse(JSON.stringify(v));
export const PREFIX = 'occ:', GROUP = 'Greetings for occasions';

/** The decoration drawn on a greeting. */
export const ARTS = [['fireworks', 'Fireworks'], ['moon', 'Crescent moon'], ['lantern', 'Lantern'], ['star', 'Eight-pointed star'], ['tree', 'Tree'], ['flower', 'Flower'], ['confetti', 'Paper confetti'], ['none', 'No decoration']];
const artOk = (v, d = 'confetti') => (ARTS.some((a) => a[0] === v) ? v : d);

/* on: [month, day] every year, or hijri: [month, day] (worked out, so it can be a day off). year: the big number is the new year. */
export const OCCASIONS = [
  { id: 'newyear', name: 'New Year', on: [1, 1], year: true, art: 'fireworks', style: 'night', title: T('Happy New Year', 'كل عام وأنتم بخير'),
    text: T('Thank you for working with us this year. We wish you a new year full of good ideas and good work.', 'شكراً لثقتكم بنا هذا العام. نتمنى لكم عاماً جديداً مليئاً بالأفكار الجميلة والأعمال الناجحة.') },
  { id: 'christmas', name: 'Christmas', on: [1, 7], art: 'tree', style: 'night', title: T('Merry Christmas', 'عيد ميلاد مجيد'),
    text: T('Wishing you and your family a warm and joyful Christmas.', 'نتمنى لكم ولعائلاتكم عيداً دافئاً مليئاً بالفرح.') },
  { id: 'ramadan', name: 'Ramadan', hijri: [9, 1], art: 'lantern', style: 'night', title: T('Ramadan Kareem', 'رمضان كريم'),
    text: T('Wishing you and your family a blessed and peaceful month.', 'نتمنى لكم ولعائلاتكم شهراً مباركاً مليئاً بالخير والسلام.') },
  { id: 'eidfitr', name: 'Eid al-Fitr', hijri: [10, 1], art: 'moon', style: 'blue', title: T('Eid Mubarak', 'عيد فطر سعيد'),
    text: T('Wishing you and your family a happy Eid.', 'كل عام وأنتم وعائلاتكم بخير.') },
  { id: 'eidadha', name: 'Eid al-Adha', hijri: [12, 10], art: 'star', style: 'blue', title: T('Eid Mubarak', 'عيد أضحى مبارك'),
    text: T('Wishing you and your family a blessed Eid al-Adha.', 'كل عام وأنتم وعائلاتكم بخير.') },
  { id: 'hijri', name: 'Islamic New Year', hijri: [1, 1], art: 'moon', style: 'night', title: T('Happy Islamic New Year', 'عام هجري سعيد'),
    text: T('Wishing you a new year of goodness and peace.', 'نتمنى لكم عاماً جديداً مليئاً بالخير والسلام.') },
  { id: 'mothers', name: 'Mother’s Day', on: [3, 21], art: 'flower', style: 'light', title: T('Happy Mother’s Day', 'كل عام وكل أم بخير'),
    text: T('To every mother: thank you for all that you give.', 'إلى كل أم: شكراً على كل ما تقدمينه.') },
  { id: 'thanks', name: 'Thank you to clients', art: 'confetti', style: 'light', title: T('Thank you', 'شكراً لكم'),
    text: T('Thank you for your trust. We enjoy every project we make with you.', 'شكراً لثقتكم. نسعد بكل مشروع نصنعه معكم.') },
  { id: 'own', name: 'My own occasion', art: 'confetti', style: 'night', title: T('Best wishes', 'أطيب التمنيات'),
    text: T('Best wishes to you and your team.', 'أطيب التمنيات لكم ولفريقكم.') },
];
export const occasionOf = (key) => OCCASIONS.find((o) => PREFIX + o.id === key) || null;
export const isGreeting = (src) => !!src && src.type === 'greeting';

/* ---------- the day ---------- */
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Month and day in the Islamic calendar (Umm al-Qura), or null when the browser can't tell. */
function hijriOf(d) {
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', day: 'numeric' }); if (!/^islamic/.test(f.resolvedOptions().calendar)) return null;
    const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, +x.value])); return [p.month, p.day];
  } catch { return null; }
}
/** How long after the day a greeting still makes sense. */
const LATE = 7;
/** The occasion's own day: the coming one, or the one just gone by up to a week. '' when it has no day. */
export function occasionDay(o, now = new Date()) {
  if (o.on) { for (const y of [now.getFullYear(), now.getFullYear() + 1]) { const d = new Date(y, o.on[0] - 1, o.on[1]); if (d >= plus(now, -LATE)) return iso(d); } }
  if (o.hijri) for (let i = -LATE; i < 380; i++) { const d = plus(now, i), h = hijriOf(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)); if (!h) return ''; if (h[0] === o.hijri[0] && h[1] === o.hijri[1]) return iso(d); }
  return '';
}
/** The day to post it: its own day, or today when that just went by. */
export const postDay = (day, now = new Date()) => (day && day < iso(now) ? iso(now) : day);

/* ---------- as something a post starts from ---------- */
const brandIn = (cfg, l) => { const b = cfg && cfg.site && cfg.site.brand; return String((isObj(b) ? b[l] || b.en : b) || '').trim(); };
/** The line that ends the video and the message to clients. */
export const closeLine = (cfg) => { const en = brandIn(cfg, 'en'), ar = brandIn(cfg, 'ar'); return T(en ? 'With best wishes from all of us at ' + en : 'With our best wishes', ar ? 'مع أطيب التمنيات من فريق ' + ar : 'مع أطيب تمنياتنا'); };
/** Every occasion in the shape of social.js socialSources, the nearest day first; the ones without a day last. */
export function occasionSources(cfg, now = new Date()) {
  return OCCASIONS.map((o) => ({ o, day: occasionDay(o, now) })).sort((a, b) => (a.day || '9') < (b.day || '9') ? -1 : (a.day || '9') > (b.day || '9') ? 1 : 0).map(({ o, day }) => {
    const y = o.year && day ? day.slice(0, 4) : '';
    return { key: PREFIX + o.id, type: 'greeting', group: GROUP, topic: 'greeting', cats: [], label: o.name + (y ? ' ' + y : ''), title: { ...o.title }, summary: { ...o.text }, points: [], slides: [], image: '', link: '', page: null, draft: false,
      day, moon: !!o.hijri, art: o.art, style: o.style, big: T(y, y), close: closeLine(cfg) };
  });
}

/* ---------- a big number that counts up (2000 to 2027) ----------
   count { from: the number it starts at ('' = no counting), secs, line: the words under it while it counts }. Videos only:
   a picture shows the finished number. The other words and the fireworks wait until it lands. */
export const COUNT_SECS = [1, 8, 3];
const HOLD = 0.8; // the first number stands still for a moment
const west = (s) => String(s ?? '').trim().replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
/** @param {any} c */
export const normalizeCount = (c) => ({ from: isObj(c) && c.from != null ? String(c.from).slice(0, 7) : '', secs: isObj(c) && c.secs !== '' && +c.secs >= COUNT_SECS[0] ? Math.min(COUNT_SECS[1], +c.secs) : COUNT_SECS[2], line: tx(isObj(c) ? c.line : null) });
/** The number at t seconds: { text, p 0 to 1 = how far, speed 0 to 1, land = the second it arrives, n, of }, or null when these two can't be counted. */
export function countAt(count, big, t) {
  const c = normalizeCount(count), a = west(c.from), b = west(big); if (!/^\d{1,7}$/.test(a) || !/^\d{1,7}$/.test(b) || +a === +b) return null;
  const land = HOLD + c.secs, x = Math.max(0, Math.min(1, (t - HOLD) / c.secs)), p = x * x * (3 - 2 * x), of = Math.abs(+b - +a), n = Math.round(of * p), v = String(+a + Math.sign(+b - +a) * n);
  return { text: /[٠-٩]/.test(String(big)) ? v.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : v, p, speed: 4 * x * (1 - x), land, n, of };
}
/** The shortest a slide may be, so the words can still be read after the number lands. */
export const countNeeds = (count, big) => { const k = countAt(count, big, 0); return k ? k.land + 5 : 0; };

/* ---------- on a post (onepost.js) ----------
   P.art, P.big: the decoration and the big number or word (any post with the Greeting template).
   P.greet { close, msg, before }: only on a greeting; before = the look the post had, put back when another thing is picked. */
const LOOK = ['style', 'custom', 'logo', 'logoSize', 'edgeSpace', 'overlays', 'template', 'pictures', 'video', 'art', 'big', 'count'];
/** @param {any} p */
export function normalizeGreeting(p) {
  const g = isObj(p.greet) ? p.greet : null, msg = {};
  if (g && isObj(g.msg)) ['en', 'ar'].forEach((l) => { if (typeof g.msg[l] === 'string') msg[l] = g.msg[l]; });
  return { art: artOk(p.art), big: tx(p.big), count: normalizeCount(p.count), greet: g ? { close: tx(g.close), msg, before: isObj(g.before) ? g.before : null } : null };
}
/** The four pictures of a greeting: square for LinkedIn and Facebook, tall for Instagram and for sending to clients, and a story or status. */
const PICTURES = [['q-li', 'linkedin', 'square'], ['q-fb', 'facebook', 'square'], ['q-ig', 'instagram', 'portrait'], ['q-igs', 'instagram', 'story']];
/** Puts the greeting's look on the post. The logo, its size and the music stay. */
export function wearGreeting(P, src) {
  const before = P.greet ? P.greet.before : copy(Object.fromEntries(LOOK.map((k) => [k, P[k]])));
  P.greet = { close: { ...src.close }, msg: {}, before };
  P.style = src.style; P.art = src.art; P.big = { ...src.big }; P.count = normalizeCount(null); P.template = 'greeting';
  P.pictures = PICTURES.map(([id, net, format]) => ({ id, on: true, net, format, layout: 'greeting', logoSpot: 'bc' }));
  P.video = { ...P.video, on: true, look: '', size: 'vertical', layout: 'greeting', anim: 'fade', slides: 1, perSlide: 6, langs: 'each', intro: true };
  return P;
}
/** Takes the greeting off again: the look from before comes back. */
export function dropGreeting(P) {
  if (P.greet && P.greet.before) LOOK.forEach((k) => { if (P.greet.before[k] !== undefined) P[k] = copy(P.greet.before[k]); });
  P.greet = null; return P;
}
/** The message to send to clients (WhatsApp, email): the editor's own, else the greeting's words. No link, no hashtags. */
export function clientMessage(P, lang) {
  const own = P.greet && P.greet.msg[lang]; if (own != null) return own;
  return [P.words.title[lang], P.words.text[lang], P.greet && P.greet.close[lang]].map((x) => String(x || '').trim()).filter(Boolean).join('\n\n');
}
