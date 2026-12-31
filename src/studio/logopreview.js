/* ================= SEE YOUR LOGO ON THE PRODUCTS: RULES =================
   Products in the chosen categories (cfg.shop.logo.cats and everything under them, e.g. Giveaways) carry a logo. The team
   sets the place, size and bend of the logo ONCE per product photo, with the site's own logo as the example; every
   visitor's logo then lands exactly there. Visitors never position anything.
   - The setup of a photo is its Product mockups record (cfg.mockups.photos, mockup.js), found by the photo's Library id, so
     a photo is set up once for both tools. `ready: true` = the team pressed "Use this for every logo".
   - The setup is required: such a product stays off the site until its first photo is ready (logoHeld). It shows, marked,
     in the full page preview. Client catalogues (presentations) leave it out of new copies too.
   - A visitor's logo stays in their browser (localStorage); nothing is uploaded.
   Pure: no DOM, pictures arrive as pixel arrays. Site: logopreviewsite.js. Studio: logosetup.js. tests/logopreview.test.ts. */
import { inCategory } from './libcats';

const T2 = (en, ar) => ({ en, ar });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** What the products show before a visitor adds a logo. */
export const EXAMPLES = [['logo', 'Our own logo, as the example'], ['plain', 'The plain product photo']];
export const LOGO_DEFAULTS = () => ({
  on: false, cats: [], example: 'logo',
  title: T2('See your logo on these products', 'شاهد شعارك على هذه المنتجات'),
  text: T2('Choose your logo file. It stays on this device and is not sent to us.', 'اختر ملف شعارك. يبقى على جهازك ولا يُرسل إلينا.'),
  add: T2('Add your logo', 'أضف شعارك'),
  note: T2('A preview only. We send a design to approve before production.', 'معاينة فقط. نرسل لك التصميم لاعتماده قبل التنفيذ.')
});
export function normalizeLogo(l) {
  const d = LOGO_DEFAULTS(), s = isObj(l) ? l : {};
  return { ...d, ...s, on: s.on === true, cats: (Array.isArray(s.cats) ? s.cats : []).filter((x) => typeof x === 'string' && x), example: s.example === 'plain' ? 'plain' : 'logo' };
}
const settings = (cfg) => (isObj(cfg && cfg.shop) && isObj(cfg.shop.logo) ? cfg.shop.logo : null);

/** This product carries a logo, so its photo needs the setup. */
export function needsLogo(cfg, p) {
  const l = settings(cfg);
  return !!(l && l.on && isObj(p) && p.type && (l.cats || []).some((c) => inCategory(cfg, p.type, c)));
}
/** The setup of one Library photo, or null. */
export const setupOf = (cfg, mediaId) => (mediaId && isObj(cfg && cfg.mockups) && Array.isArray(cfg.mockups.photos) && cfg.mockups.photos.find((x) => x && x.media === mediaId)) || null;
/** The setup when the team has approved it, else null: the only one the site uses. */
export const readySetup = (cfg, mediaId) => { const s = setupOf(cfg, mediaId); return s && s.ready === true ? s : null; };
/** A product's own photos (pictures only), in order. The first is the card picture. */
export function logoPhotos(cfg, p) {
  const by = new Map(((cfg && cfg.media) || []).filter(isObj).map((m) => [m.id, m]));
  return ((p && p.media) || []).filter((id) => by.has(id) && by.get(id).kind === 'image');
}
/** 'none' (carries no logo), 'photo' (no photo of its own yet), 'setup' (card picture not set up), 'ready'. */
export function logoState(cfg, p) {
  if (!needsLogo(cfg, p)) return 'none';
  const first = logoPhotos(cfg, p)[0];
  if (!first || p.media[0] !== first) return 'photo';
  return readySetup(cfg, first) ? 'ready' : 'setup';
}
/** Kept off the site until its logo is set up. */
export const logoHeld = (cfg, p) => { const s = logoState(cfg, p); return s === 'photo' || s === 'setup'; };
export const STATE_WORDS = { none: '', photo: 'needs a photo of its own as the card picture', setup: 'waiting for its logo setup', ready: 'logo set up' };
/** The products that carry a logo, with what each still needs; the ones waiting come first. */
export function logoQueue(cfg) {
  const all = ((cfg && cfg.products) || []).filter((p) => needsLogo(cfg, p)).map((p) => ({ p, state: logoState(cfg, p) }));
  return [...all.filter((x) => x.state !== 'ready'), ...all.filter((x) => x.state === 'ready')];
}
/** New products from Library pictures, one each: the picture's name and category (when that carries a logo), no price. */
export function productsFromPictures(cfg, ids, blank, fallbackCat = '') {
  const have = new Set(((cfg && cfg.products) || []).flatMap((p) => (p && p.media && p.media[0] ? [p.media[0]] : []))), l = settings(cfg);
  return [...new Set(ids || [])].filter((id) => !have.has(id)).map((id) => {
    const m = ((cfg && cfg.media) || []).find((x) => x && x.id === id); if (!m || m.kind !== 'image') return null;
    const name = isObj(m.label) ? { en: m.label.en || '', ar: m.label.ar || '' } : T2(String(m.label || ''), '');
    const inOne = m.category && ((l && l.cats) || []).some((c) => inCategory(cfg, m.category, c));
    return { ...blank(), title: name, type: inOne ? m.category : fallbackCat || ((l && l.cats) || [])[0] || '', media: [id] };
  }).filter(Boolean);
}

/* ---------- the visitor's logo, as pixels (RGBA) ---------- */
/**
 * Takes a plain background off a logo: when the edge of the picture is one even colour, everything of that colour
 * connected to the edge becomes see-through (white inside a letter's outline stays only when it is enclosed). Changes
 * `data` in place. Returns true when a background was removed.
 */
export function clearBackground(data, w, h, tol = 26) {
  if (w < 3 || h < 3) return false;
  const at = (x, y) => (y * w + x) * 4, edge = [];
  for (let x = 0; x < w; x++) edge.push(at(x, 0), at(x, h - 1));
  for (let y = 1; y < h - 1; y++) edge.push(at(0, y), at(w - 1, y));
  if (edge.filter((i) => data[i + 3] < 250).length > edge.length * 0.02) return false; // already see-through
  const med = [0, 1, 2].map((k) => edge.map((i) => data[i + k]).sort((a, b) => a - b)[edge.length >> 1]);
  const far = (i) => Math.max(Math.abs(data[i] - med[0]), Math.abs(data[i + 1] - med[1]), Math.abs(data[i + 2] - med[2]));
  if (edge.filter((i) => far(i) <= tol).length < edge.length * 0.92) return false; // a photo or a pattern: leave it
  const seen = new Uint8Array(w * h), stack = [];
  const push = (n) => { if (!seen[n]) { seen[n] = 1; stack.push(n); } };
  edge.forEach((i) => { if (far(i) <= tol) push(i / 4); });
  while (stack.length) {
    const n = stack.pop(), i = n * 4, x = n % w, d = far(i);
    if (d > tol * 2.4) continue;
    // the soft rim between background and logo fades instead of leaving a pale outline
    data[i + 3] = d <= tol ? 0 : Math.round(255 * (d - tol) / (tol * 1.4));
    if (d > tol) continue;
    if (x > 0) push(n - 1); if (x < w - 1) push(n + 1); if (n >= w) push(n - w); if (n < w * (h - 1)) push(n + w);
  }
  return true;
}
/** The box holding everything visible: { x, y, w, h }, or null when the picture is empty. */
export function trimBox(data, w, h, min = 12) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > min) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** How light the visible part of a logo is, 0 (black) to 1 (white). */
export function logoLight(data) {
  let sum = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) { const a = data[i + 3] / 255; if (a < 0.1) continue; sum += a * (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255; n += a; }
  return n ? sum / n : 0;
}
/** Makes the white parts of a coloured logo see-through, so its one-colour version keeps its shapes. False (nothing changed) when little else would be left. */
export function knockWhite(data) {
  const whiteness = (i) => Math.max(0, Math.min(1, (Math.min(data[i], data[i + 1], data[i + 2]) - 200) / 50));
  let all = 0, rest = 0;
  for (let i = 0; i < data.length; i += 4) { all += data[i + 3]; rest += data[i + 3] * (1 - whiteness(i)); }
  if (rest < all * 0.25 || rest > all * 0.995) return false;
  for (let i = 0; i < data.length; i += 4) data[i + 3] = Math.round(data[i + 3] * (1 - whiteness(i)));
  return true;
}
/** A logo that would vanish on this product is drawn in one colour: white on a dark product, near black on a light one. */
export function inkFor(area, logo) {
  if (area < 0.45 && logo - area < 0.25) return 'white';
  if (area >= 0.45 && logo > 0.82) return 'dark';
  return '';
}
