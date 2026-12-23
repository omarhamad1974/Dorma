/* ================= A HELPFUL GUIDE IN A SERVICE'S POP-UP (pure) =================
   One card in the automatic service pop-ups that opens a page such as the paper guide: c.guide = { title, text, icon, action }.
   A service without its own follows the nearest category above it; c.guideOff stops it there and below.
   Tested in tests/svcguide.test.ts. */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));

/** Complete enough to show: a title and somewhere to go. */
export const guideReady = (g) => isObj(g) && has(g.title) && isObj(g.action) && !!g.action.type && g.action.type !== 'none' && !(g.action.type === 'page' && !g.action.target);

/** The guide a service shows: its own, else the nearest one above it. Null = none. */
export function guideFor(cfg, c) {
  const byId = new Map(((cfg && cfg.categories) || []).filter(Boolean).map((x) => [x.id, x]));
  const seen = new Set();
  for (let x = c; x && !seen.has(x.id); x = byId.get(x.parent)) {
    seen.add(x.id);
    if (x.guideOff) return null;
    if (guideReady(x.guide)) {
      const a = x.guide.action; // a page that was deleted: no dead card
      return a.type === 'page' && !((cfg.pages) || []).some((p) => p && p.id === a.target) ? null : x.guide;
    }
  }
  return null;
}
/** The section put in the pop-up, or null. */
export function guideSection(cfg, c) {
  const g = guideFor(cfg, c); if (!g) return null;
  return { id: '_svch-' + c.id, type: 'related', eyebrow: '', title: '', text: '', showServices: false, showPages: false, showNews: false, showProducts: false, kindLabels: false, showText: true, wideCard: true, autoPics: { off: true },
    items: [{ title: g.title, text: g.text || '', media: '', icon: g.icon || '', action: { ...g.action } }] };
}
/** Empty settings leave nothing behind on the category. */
export function tidyGuide(c) {
  const g = c.guide; if (isObj(g) && !has(g.title) && !has(g.text) && !g.icon && !(isObj(g.action) && g.action.type && g.action.type !== 'none')) delete c.guide;
  if (!c.guideOff) delete c.guideOff;
}
