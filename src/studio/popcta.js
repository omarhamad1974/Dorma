/* ================= CALL TO ACTION IN THE AUTOMATIC SERVICE POP-UPS =================
   A heading, a short line and a button at the bottom of the automatic service pop-ups (_svc-<id>).
   Whether a service shows it, most specific first:
     1. the service's own choice (c.popCta "on" or "off"),
     2. its category, then the category above it, and so on (their c.popCta),
     3. the site switch (motion.deco.popCta "on"). Empty everywhere = off.
   What it says: the site's words (cfg.site.popCta: title, text, button). A service can write its own
   (c.popCtaOwn); any part it leaves empty uses the site's, and the site's button falls back to the header button
   (cfg.site.cta). Pure; tests/popcta.test.ts. */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => (typeof v === 'string' ? !!v.trim() : isObj(v) && !!(String(v.en || '').trim() || String(v.ar || '').trim()));
const T2 = (en, ar) => ({ en, ar });

export const POP_CTA_CHOICES = [['', 'Follow its category and the site'], ['on', 'Show it'], ['off', 'Hide it']];
export const POP_CTA_SITE = [['', 'Off'], ['on', 'Show on every service pop-up']];

/** The choice of a service or category up the chain: "on", "off" or "" (nothing chosen anywhere). */
export function popCtaChoice(cfg, c) {
  const byId = new Map(((cfg && cfg.categories) || []).filter(Boolean).map((x) => [x.id, x]));
  const seen = new Set();
  for (let x = c; x && !seen.has(x.id); x = byId.get(x.parent)) {
    seen.add(x.id);
    if (x.popCta === 'on' || x.popCta === 'off') return x.popCta;
  }
  return '';
}
/** Does this service's automatic pop-up get the call to action? */
export function popCtaShown(cfg, c) {
  const own = popCtaChoice(cfg, c);
  if (own) return own === 'on';
  return !!(cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.popCta === 'on');
}
/** The words and button, the service's own first, the site's next, the built-in ones last. Null when there is no button to show. */
export function popCtaContent(cfg, c) {
  const site = (cfg && cfg.site && isObj(cfg.site.popCta)) ? cfg.site.popCta : {};
  const own = isObj(c && c.popCtaOwn) ? c.popCtaOwn : {};
  const pick = (k, dflt) => (has(own[k]) ? own[k] : has(site[k]) ? site[k] : dflt);
  const btn = (b) => (isObj(b) && has(b.label) && isObj(b.action) && b.action.type && b.action.type !== 'none' ? b : null);
  const header = (cfg && cfg.site && cfg.site.cta) || null;
  const button = btn(own.button) || btn(site.button) || btn(header);
  if (!button) return null;
  return { title: pick('title', T2('Have a project in mind?', 'هل لديك مشروع في بالك؟')), text: pick('text', ''), button };
}
/** The cta section to put at the end of a service's automatic pop-up, or null. */
export function popCtaSection(cfg, c) {
  if (!popCtaShown(cfg, c)) return null;
  const k = popCtaContent(cfg, c);
  if (!k) return null;
  return { id: '_svcc-' + c.id, type: 'cta', title: k.title, text: k.text, button: JSON.parse(JSON.stringify(k.button)), size: 'm', style: 'site', align: 'center', in: 'none', loop: 'none', delay: 0 };
}
