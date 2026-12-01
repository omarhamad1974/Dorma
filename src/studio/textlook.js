/* ================= TEXT AND ICON LOOK =================
   Global colours for headings, subtitles, text and icons, with overrides on a page, a section or a modal.
   - Global: Design → Global style → Text and icons (cfg.theme.heading, cfg.theme.type.subColor / textColor, cfg.theme.iconColor;
     sizes and fonts in cfg.theme.type). Light mode has its own (cfg.theme.light.heading / sub / text / icon).
   - Page: Pages → page → Text and icons on this page (page.text {custom, ...TEXT_KEYS}).
   - Section: Pages → section → More options → Look (section.style {custom, title, sub, text, icon, ...}).
   - Modal: Modals → Look (modal.look {custom, heading, sub, text, icon, ...}).
   Each level sets CSS variables on its own element, so the nearest one wins: section → page or modal → global → designed colours.
   Empty values follow the level above. Pure: the site and the tests use textVarsFor(); applyTextVars() writes them. */

const hexOk = v => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const num = v => (v === '' || v == null || isNaN(+v) ? null : +v);
const FONT_OK = /^[\w .'-]{1,60}$/;
const fontStack = f => (f && FONT_OK.test(f) ? `"${f}","IBM Plex Sans Arabic",system-ui,sans-serif` : null);

/** The keys a page or modal override can hold (all optional). */
export const TEXT_KEYS = ['heading', 'sub', 'text', 'icon', 'headingSize', 'subSize', 'bodySize', 'labelSize', 'headingFont', 'bodyFont'];

/** CSS variables for one override object. A key that is empty gives null (the variable is removed, so the level above shows). */
export function textVarsFor(o) {
  o = o && typeof o === 'object' ? o : {};
  const hs = num(o.headingSize), ss = num(o.subSize), bs = num(o.bodySize), ls = num(o.labelSize);
  const clamp = v => (v == null ? null : String(Math.max(0.3, Math.min(3, v))));
  return {
    '--heading': hexOk(o.heading) ? o.heading : null,
    '--sub-c': hexOk(o.sub) ? o.sub : null,
    '--text-c': hexOk(o.text) ? o.text : null,
    '--icon-c': hexOk(o.icon) ? o.icon : null,
    '--ts-h': clamp(hs), '--ts-title': clamp(hs), '--md-ts': clamp(hs),
    '--ts-sub': clamp(ss), '--ts-body': clamp(bs), '--ts-label': clamp(ls),
    '--display': fontStack(o.headingFont), '--head-font': fontStack(o.headingFont), '--body': fontStack(o.bodyFont),
  };
}
/** Classes that switch on the colour rules for subtitles and text (their designed colours differ by element, so they only change when set). */
export const textClasses = vars => ({ 'sub-c': !!vars['--sub-c'], 'tx-c': !!vars['--text-c'] });

/** Writes an override onto an element (a page's main, a modal panel). Returns the fonts it needs loaded. */
export function applyTextVars(el, o) {
  const v = textVarsFor(o);
  for (const [k, val] of Object.entries(v)) { if (val == null) el.style.removeProperty(k); else el.style.setProperty(k, val); }
  for (const [c, on] of Object.entries(textClasses(v))) el.classList.toggle(c, on);
  return [o && o.headingFont, o && o.bodyFont].filter(f => f && FONT_OK.test(f));
}
/** A page's own text and icon look, or null when it follows the global one. */
export const pageText = page => (page && page.text && page.text.custom ? page.text : null);
/** A modal's text and icon look (from its Custom look), or null. */
export function modalText(md) {
  const L = md && md.look && md.look.custom ? md.look : null; if (!L) return null;
  return { heading: L.heading, sub: L.sub, text: L.text, icon: L.icon, headingSize: L.titleSize, subSize: L.subSize, bodySize: L.bodySize, labelSize: L.labelSize, headingFont: L.titleFont, bodyFont: L.bodyFont };
}
/** Global values (dark mode, or light mode with its own colours) as an override object for the root. */
export function globalText(theme, light = false) {
  const t = theme || {}, ty = t.type || {}, L = t.light || {};
  if (light) return { sub: L.sub, text: L.text, icon: L.icon };
  return { sub: ty.subColor, text: ty.textColor, icon: t.iconColor };
}
/** How many pages and modals use their own text and icon look (for the Global style hint). */
export function countTextOwn(cfg) {
  const pages = ((cfg && cfg.pages) || []).filter(p => pageText(p)).length;
  const modals = ((cfg && cfg.modals) || []).filter(m => m && m.look && m.look.custom && ['heading', 'sub', 'text', 'icon', 'titleSize', 'subSize', 'bodySize', 'labelSize', 'titleFont', 'bodyFont'].some(k => m.look[k] !== '' && m.look[k] != null)).length;
  return { pages, modals };
}

/* ================= CAPTIONS AND TITLES =================
   Pure helpers for the caption switch and the carousel title look (the site uses them through core.js). */

/** Whether the caption shows with one Library picture or video: its own choice (Library → Caption on the site: "show" or "hide"),
    else the site default (Design → Global style → Captions: cfg.theme.captions "hide" hides them all). */
export function captionShown(cfg, mid) {
  const m = mid && cfg && Array.isArray(cfg.media) ? cfg.media.find(x => x && x.id === mid) : null, own = m && m.captionMode;
  if (own === 'show') return true;
  if (own === 'hide') return false;
  return !(cfg && cfg.theme && cfg.theme.captions === 'hide');
}
/** A carousel title's own font, size and weight: the slide's (when its look is Custom), then the carousel's.
    Empty values come back as "" / null, so the global title settings (Global style → Titles and title icons) show. */
export function slideTitleLook(slideLook, carouselLook) {
  const own = k => [slideLook, carouselLook].map(o => o && o[k]).find(v => v !== '' && v != null);
  const f = own('titleFont'), s = num(own('titleSize')), w = num(own('titleWeight'));
  return { titleFont: f && FONT_OK.test(f) ? f : '', titleSize: s == null ? null : Math.max(0.3, Math.min(3, s)), titleWeight: w == null ? null : Math.max(100, Math.min(900, w)) };
}
