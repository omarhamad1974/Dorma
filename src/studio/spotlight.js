/* ================= SPOTLIGHT PAGES (pure) =================
   Pages and content → Pages → a page with `page.spot`: a temporary page visitors see instead of the site (Coming soon)
   or before it (a seasonal greeting, a big offer), switched on by hand or between two dates. Checked every time a page
   loads (store.ts route), so one Publish is enough. The signed-in team always sees the real site.
   page.spot.hide ("Keep the site private"): only then the ready-made static files hold the Spotlight page alone
   (hiddenBy, spotCopy, spotbuild.js) and search engines are told not to list it. Its cover is the section type
   `spotCover` (spotsite.js); any other section can follow it. No DOM and no import of data.js or seo.js here
   (they import this file): tests/spotlight.test.ts. */
import { siteContacts } from './contact';

export const SPOT_DEFAULTS = () => ({
  on: false,
  mode: 'instead',  // instead (of the site, at every address) | before (the site, with a Continue button)
  hide: false,      // instead only: keep the site's pages out of the static files and out of Google
  from: '', to: '', // ISO times, empty = at once / until switched off
  where: 'home',    // before only: home (visitors who open the home page) | any (whatever page they open first)
  often: 'day',     // before only: visit | day | week | once
  cont: { en: 'Continue to the site', ar: 'المتابعة إلى الموقع' },
  signIn: true,     // instead only: the small "Team sign in" at the bottom
});
export const SPOT_MODES = [['instead', 'Instead of the site (visitors see only this page)'], ['before', 'Before the site (visitors see it first, then continue)']];
export const SPOT_OFTEN = [['visit', 'Every visit'], ['day', 'Once a day'], ['week', 'Once a week'], ['once', 'Only once']];
export const SPOT_WHERE = [['home', 'Opening the home page'], ['any', 'Opening any page of the site']];

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const isSpot = (p) => !!p && isObj(p.spot);
/** @param {any} p @returns {any} */
export const spotOf = (p) => ({ ...SPOT_DEFAULTS(), ...(isSpot(p) ? p.spot : {}) });
export const spotPages = (cfg) => ((cfg && cfg.pages) || []).filter(isSpot);
const at = (v, none) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? t : none; };

/** off · scheduled (on, its time hasn't come) · live · ended */
export function spotState(p, now = Date.now()) {
  const s = spotOf(p); if (!isSpot(p) || s.on !== true) return 'off';
  return at(s.to, Infinity) <= now ? 'ended' : at(s.from, -Infinity) > now ? 'scheduled' : 'live';
}
/* One at a time: a page keeping the site private always wins, then "instead", then the one that started last. */
const weight = (s) => (s.mode === 'before' ? 0 : s.hide ? 2 : 1);
export function firstOf(a, b) {
  const x = spotOf(a), y = spotOf(b), w = weight(y) - weight(x); if (w) return w > 0 ? b : a;
  return at(y.from, -Infinity) > at(x.from, -Infinity) ? b : a;
}
/** The Spotlight page showing now, or null. */
export function spotNow(cfg, now = Date.now()) {
  return spotPages(cfg).filter((p) => spotState(p, now) === 'live').reduce((a, p) => (a ? firstOf(a, p) : p), /** @type {any} */ (null));
}
/** The page shown instead of the site now, or null. */
export function insteadNow(cfg, now = Date.now()) { const p = spotNow(cfg, now); return p && spotOf(p).mode !== 'before' ? p : null; }
/** The page keeping the site private now, or null. */
export function hiddenBy(cfg, now = Date.now()) { const p = insteadNow(cfg, now); return p && spotOf(p).hide === true ? p : null; }

/** Other pages that are on and share some of this page's time: [{ page, wins }] (wins = this other page is the one shown). */
export function spotClashes(cfg, p, now = Date.now()) {
  if (['off', 'ended'].includes(spotState(p, now))) return [];
  const a = spotOf(p);
  return spotPages(cfg).filter((o) => o !== p && !['off', 'ended'].includes(spotState(o, now))).filter((o) => {
    const b = spotOf(o); return at(a.from, -Infinity) < at(b.to, Infinity) && at(b.from, -Infinity) < at(a.to, Infinity);
  }).map((o) => { const list = spotPages(cfg), first = list.indexOf(p) < list.indexOf(o) ? firstOf(p, o) : firstOf(o, p); return { page: o, wins: first === o }; });
}

/** Who always sees the real site: anyone with a studio role. Client sign-ins, board-only accounts and visitors don't. */
/** @param {{ canEdit?: boolean, perms?: Record<string, string> | null }} who */
export function seesSite({ canEdit = false, perms = null } = {}) {
  return !!canEdit || (!!perms && Object.entries(perms).some(([k, v]) => k !== 'dish' && v && v !== 'none'));
}

/* ---------- how often one visitor sees a page shown before the site ---------- */
const DAY = 864e5;
/** Its name in the visitor's browser: a new start date counts as a new page. @param {any} p */
export const seenKey = (p) => p.id + '|' + (spotOf(p).from || '');
/** last: when this browser saw it (ms, 0 = never); visit: already seen in this visit. */
export function spotDue(often, last, now = Date.now(), visit = false) {
  if (visit) return false;
  if (!last || often === 'visit') return true;
  return often === 'once' ? false : now - last >= (often === 'week' ? 7 * DAY : DAY);
}
/**
 * The Spotlight page to show at this address, or null for the site itself.
 * id: the address ("" = home); passed: the visitor already went on to the site; due(page): spotDue for this browser;
 * copy: the settings are only the Spotlight page's (spotCopy), so there is no site to show.
 * @param {any} cfg @param {{ id?: string, now?: number, team?: boolean, passed?: boolean, copy?: boolean, due?: (p: any) => boolean }} o
 */
export function spotGate(cfg, { id = '', now = Date.now(), team = false, passed = false, copy = false, due = () => true } = {}) {
  if (copy) return insteadNow(cfg, now) || spotPages(cfg)[0] || null;
  if (team) return null;
  const p = spotNow(cfg, now); if (!p) return null;
  const s = spotOf(p); if (s.mode !== 'before') return p;
  const home = !id || id === ((cfg.site && cfg.site.homePage) || 'home');
  if (passed || id === p.id || (s.where !== 'any' && !home)) return null;
  return due(p) ? p : null;
}

/** The last day of a page with an end time, e.g. "Until 31 January 2027" (an end at midnight means the day before). */
export function untilWords(to, lang) {
  const t = at(to, 0); if (!t) return '';
  const d = new Date(t - 6e4).toLocaleDateString(lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (lang === 'ar' ? 'حتى ' : 'Until ') + d;
}

/* ================= THE COVER (section type spotCover) ================= */
export const COVER_DEFAULTS = () => ({
  logo: 'silver',   // silver (Design → Header, logo and menus → Logo → Silver logo, with a light passing over it) | header (the header's logo) | none
  eyebrow: '',
  title: { en: 'Coming soon', ar: 'قريبًا' },
  text: { en: 'Our new website is on its way.', ar: 'موقعنا الجديد في الطريق إليكم.' },
  pictures: [],     // Library pictures that fade into each other behind the words (none: the site's dark background with a soft glow)
  button: { label: '', action: { type: 'none', target: '' } },
  whatsapp: true,   // WhatsApp button with the site's own number (Site basics → Your phone, WhatsApp and email)
  whatsappText: { en: 'Get in touch', ar: 'تواصل معنا' }, // the words on it (empty: "WhatsApp")
  contacts: false,  // Call and email buttons too
  showEnd: false,   // "Until <the page's last day>"
  align: 'center',  // center | start
  place: 'middle',  // middle | bottom
  frame: false,     // a fine line around the screen
  seconds: 7,       // how long each picture stays
  dim: 60,          // how dark the pictures are, in %
  shine: 5,         // seconds between two passes of the light, 0 = no light
});
/** A cover's settings with anything missing filled in. @param {any} sec */
export function coverOf(sec) {
  const H = { ...COVER_DEFAULTS(), ...(isObj(sec) ? sec : {}) };
  const n = (v, lo, hi, d) => (v === '' || v == null || !Number.isFinite(+v) ? d : Math.min(hi, Math.max(lo, +v)));
  return { ...H, pictures: (Array.isArray(H.pictures) ? H.pictures : []).filter((p) => typeof p === 'string' && p), seconds: n(H.seconds, 2, 60, 7), dim: n(H.dim, 0, 95, 60), shine: n(H.shine, 0, 20, 5) };
}
export const coverIn = (p) => ((p && p.sections) || []).find((s) => s && s.type === 'spotCover' && !s.hidden) || null;

/** "Pick for me": the pictures of the home page's slides, then those marked For the website. */
export function suggestPictures(cfg, n = 6) {
  const pics = new Map(((cfg && cfg.media) || []).filter((m) => m && m.kind === 'image').map((m) => [m.id, m]));
  const home = ((cfg && cfg.pages) || []).find((p) => p && p.id === ((cfg.site && cfg.site.homePage) || 'home'));
  const slides = ((home && home.sections) || []).filter((s) => s && !s.hidden && Array.isArray(s.slides)).flatMap((s) => s.slides).filter((s) => s && !s.hidden).map((s) => s.media);
  return [...new Set([...slides, ...[...pics.values()].filter((m) => m.forSite).map((m) => m.id)])].filter((id) => pics.has(id)).slice(0, n);
}

/* ---------- ready designs ---------- */
export const SPOT_DESIGNS = [
  { id: 'soon', label: 'Coming soon', hint: 'Shown instead of the site while you work on it, and keeps the site private.', address: 'coming-soon' },
  { id: 'season', label: 'Seasonal greeting', hint: 'A short greeting before the site: Ramadan, Eid, National Day, New Year.', address: 'greeting' },
  { id: 'offer', label: 'Big offer', hint: 'A bold offer or ad before the site, with its last day and a WhatsApp button.', address: 'offer' },
];
const T2 = (en, ar) => ({ en, ar });
const DESIGN = {
  soon: () => ({ title: T2('Coming soon', 'قريبًا'), spot: { mode: 'instead', hide: true }, cover: {} }),
  season: () => ({ title: T2('Seasonal greeting', 'تهنئة موسمية'), spot: { mode: 'before' },
    cover: { eyebrow: T2("Season's greetings", 'أطيب التهاني'), title: T2('Happy holidays', 'كل عام وأنتم بخير'), text: T2('Warm wishes from all of us.', 'أطيب الأمنيات من فريقنا.'), whatsapp: false, frame: true, bgfx: { type: 'orbits', color: '', opacity: 0.35, speed: 1 } } }),
  offer: () => ({ title: T2('Big offer', 'عرض خاص'), spot: { mode: 'before' },
    cover: { eyebrow: T2('Limited time', 'لفترة محدودة'), title: T2('Your offer here', 'اكتب عرضك هنا'), text: T2('One clear line about the offer.', 'سطر واحد واضح عن العرض.'), whatsappText: T2('Ask about this offer', 'اسأل عن هذا العرض'), logo: 'header', align: 'start', place: 'bottom', dim: 35, showEnd: true } }),
};
const freeId = (cfg, want) => { const taken = new Set(((cfg && cfg.pages) || []).map((p) => p && p.id)); let id = want, n = 2; while (taken.has(id)) id = want + '-' + n++; return id; };
/** A new Spotlight page (switched off) in one of the ready designs. sid: the cover's id. */
export function makeSpot(cfg, design, sid) {
  const d = SPOT_DESIGNS.find((x) => x.id === design) || SPOT_DESIGNS[0], X = DESIGN[d.id]();
  return { id: freeId(cfg, d.address), title: X.title, nav: false, layout: 'cinematic', hideCrumbs: true, spot: { ...SPOT_DEFAULTS(), ...X.spot },
    sections: [{ id: sid, type: 'spotCover', ...COVER_DEFAULTS(), ...X.cover }] };
}

/* ---------- the first Coming soon page (cfg.site.holding, a card in Site basics until 23 Dec 2026) ---------- */
/** Turns it into a Spotlight page with the same words, pictures and switch, once. An untouched one is dropped. Changes cfg. */
export function moveHolding(cfg) {
  const x = cfg && cfg.site && cfg.site.holding; if (!x || typeof x !== 'object') return cfg;
  delete cfg.site.holding;
  if (spotPages(cfg).some((p) => p.sections && p.sections.some((s) => s && s.id === 'spot-soon'))) return cfg;
  const same = (k) => x[k] === undefined || JSON.stringify(x[k]) === JSON.stringify(COVER_DEFAULTS()[k]);
  const keys = ['title', 'text', 'pictures', 'whatsapp', 'whatsappText', 'contacts', 'seconds', 'dim', 'logo', 'shine'];
  if (x.on !== true && keys.every(same)) return cfg;
  const p = makeSpot(cfg, 'soon', 'spot-soon'), c = p.sections[0];
  p.spot.on = x.on === true; if (x.signIn === false) p.spot.signIn = false;
  keys.forEach((k) => { if (x[k] !== undefined) c[k] = x[k]; });
  cfg.pages = [...(cfg.pages || []), p];
  return cfg;
}

/* ---------- the static files while the site is private ---------- */
const MEDIA_KEYS = ['id', 'kind', 'path', 'url', 'ext', 'embed', 'fx', 'fy', 'alt', 'label', 'cutout'];
/** A copy of the settings with only what this page needs: colours, fonts, logo, contacts, its own sections and what they open. */
export function spotCopy(cfg, page) {
  const s = (cfg && cfg.site) || {}, out = {};
  for (const k of ['version', 'contentVersion', 'theme', 'colorMode', 'loader', 'motion']) if (cfg[k] !== undefined) out[k] = cfg[k];
  out.site = { homePage: page.id };
  for (const k of ['brand', 'languages', 'defaultLang', 'footer', 'logo', 'logoMode', 'logoHeight', 'logos', 'showNumbers']) if (s[k] !== undefined) out.site[k] = s[k];
  const p = { ...page, sections: (page.sections || []).filter((x) => x && !x.hidden && !x.previewOnly) }; delete p.category;
  // everything its sections point at, and what those point at in turn (a pop-up's pictures, a flow's icons)
  const LISTS = ['modals', 'flows', 'blocks', 'icons'], byId = new Map(LISTS.flatMap((k) => (cfg[k] || []).filter((x) => x && x.id).map((x) => [x.id, [k, x]])));
  const words = new Set(), found = new Set();
  const walk = (v) => { if (typeof v === 'string') { words.add(v); if (byId.has(v) && !found.has(v)) { found.add(v); walk(byId.get(v)[1]); } } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(p);
  out.pages = [p];
  LISTS.forEach((k) => { out[k] = (cfg[k] || []).filter((x) => x && found.has(x.id)); });
  out.posts = []; out.products = [];
  const C = siteContacts(cfg), cover = coverOf(coverIn(p)), has = (t) => JSON.stringify([p, out.modals, out.flows, out.blocks]).includes('"type":"' + t + '"');
  const mine = !!coverIn(p);
  out.site.contact = { phone: (mine && cover.contacts) || has('call') ? C.phone : '', whatsapp: (mine && cover.whatsapp) || has('whatsapp') ? C.whatsapp : '', email: (mine && cover.contacts) || has('email') ? C.email : '' };
  const seo = s.seo || {};
  out.site.seo = { prerender: seo.prerender !== false, offline: seo.offline !== false, siteUrl: seo.siteUrl || '' };
  (((s.logos || {}).versions) || []).forEach((v) => v && v.image && words.add(v.image));
  out.media = ((cfg && cfg.media) || []).filter((m) => m && words.has(m.id)).map((m) => Object.fromEntries(MEDIA_KEYS.filter((k) => m[k] !== undefined).map((k) => [k, m[k]])));
  return out;
}
