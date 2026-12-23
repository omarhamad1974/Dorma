/* ================= COMING SOON PAGE (pure) =================
   Pages and content → Site basics → Coming soon page (cfg.site.holding). While it is on, every address of the site
   shows visitors one page in the site's own colours, fonts and logo, over a slow slider of Library pictures; people signed in to the studio see the real site
   (store.ts route). It goes on and off with Publish.
   holdingCopy() is the only part of the settings that is written into the static files meanwhile (scripts/prerender.mjs),
   so the ready-made pages and site-data.json hold none of the real pages. No DOM here: tests/holding.test.ts. */
import { siteContacts } from './contact';

export const HOLDING_DEFAULTS = () => ({
  on: false,
  title: { en: 'Coming soon', ar: 'قريبًا' },
  text: { en: 'Our new website is on its way.', ar: 'موقعنا الجديد في الطريق إليكم.' },
  pictures: [],     // Library pictures that fade into each other behind the words (none: the site's dark background with a soft glow)
  seconds: 7,       // how long each picture stays
  dim: 60,          // how dark the pictures are, in %
  logo: 'silver',   // silver (the Silver logo from Design → Logo with a light passing over it) | header (the header's logo)
  shine: 5,         // seconds between two passes of the light, 0 = no light
  whatsapp: true,   // WhatsApp button with the site's own number (Site basics → Your phone, WhatsApp and email)
  whatsappText: { en: 'Get in touch', ar: 'تواصل معنا' }, // the words on it (empty: "WhatsApp")
  contacts: false,  // Call and email buttons too
  signIn: true,     // the small "Team sign in" at the bottom
});
/** The page's settings with anything missing filled in. */
export function holdingOf(cfg) {
  const x = cfg && cfg.site && cfg.site.holding;
  const H = { ...HOLDING_DEFAULTS(), ...(x && typeof x === 'object' ? x : {}) };
  const n = (v, lo, hi, d) => (v === '' || v == null || !Number.isFinite(+v) ? d : Math.min(hi, Math.max(lo, +v)));
  return { ...H, pictures: (Array.isArray(H.pictures) ? H.pictures : []).filter((p) => typeof p === 'string' && p), seconds: n(H.seconds, 2, 60, 7), dim: n(H.dim, 0, 95, 60), shine: n(H.shine, 0, 20, 5) };
}
export const holdingOn = (cfg) => holdingOf(cfg).on === true;

/** Who sees the real site while the page is on: anyone with a studio role. Client sign-ins and visitors don't. */
/** @param {{ canEdit?: boolean, perms?: Record<string, string> | null }} who */
export function seesSite({ canEdit = false, perms = null } = {}) {
  return !!canEdit || (!!perms && Object.values(perms).some((v) => v && v !== 'none'));
}

const MEDIA_KEYS = ['id', 'kind', 'path', 'url', 'ext', 'embed', 'fx', 'fy', 'alt', 'label'];
/** A copy of the settings with only what this page needs: colours, fonts, logo, contacts and its own words. */
export function holdingCopy(cfg) {
  const s = (cfg && cfg.site) || {}, H = holdingOf(cfg), out = {};
  for (const k of ['version', 'contentVersion', 'theme', 'colorMode', 'loader']) if (cfg[k] !== undefined) out[k] = cfg[k];
  out.site = {};
  for (const k of ['brand', 'languages', 'defaultLang', 'footer', 'logo', 'logoMode', 'logoHeight', 'logos']) if (s[k] !== undefined) out.site[k] = s[k];
  const C = siteContacts(cfg);
  out.site.contact = { phone: H.contacts ? C.phone : '', whatsapp: H.whatsapp ? C.whatsapp : '', email: H.contacts ? C.email : '' };
  out.site.holding = H;
  const seo = s.seo || {};
  out.site.seo = { prerender: seo.prerender !== false, offline: seo.offline !== false, siteUrl: seo.siteUrl || '' };
  const ids = new Set([...H.pictures, ...(((s.logos || {}).versions) || []).map((v) => v && v.image)].filter(Boolean));
  out.media = ((cfg && cfg.media) || []).filter((m) => m && ids.has(m.id)).map((m) => Object.fromEntries(MEDIA_KEYS.filter((k) => m[k] !== undefined).map((k) => [k, m[k]])));
  return out;
}

/** "Pick for me": the pictures of the home page's slides, then those marked For the website. */
export function suggestPictures(cfg, n = 6) {
  const pics = new Map(((cfg && cfg.media) || []).filter((m) => m && m.kind === 'image').map((m) => [m.id, m]));
  const home = ((cfg && cfg.pages) || []).find((p) => p && p.id === ((cfg.site && cfg.site.homePage) || 'home'));
  const slides = ((home && home.sections) || []).filter((s) => s && !s.hidden && Array.isArray(s.slides)).flatMap((s) => s.slides).filter((s) => s && !s.hidden).map((s) => s.media);
  return [...new Set([...slides, ...[...pics.values()].filter((m) => m.forSite).map((m) => m.id)])].filter((id) => pics.has(id)).slice(0, n);
}
