/* ================= SENTENCE BANK =================
   Each category can keep a few short sentences in English and Arabic (c.lines = [{ id, text:{en,ar}, hidden? }],
   Pages and content → Services and categories). They are the words for carousels and videos:
   - a Hero carousel that follows the services tree takes one per slide from each service (sec.lineFrom: "bank"
     (default; the short line when a service has none), "short" or "none");
   - any hand-made carousel slide can take one: slide.bankLine = "auto" (one from the slide's category, else the
     carousel's, else the page's, a different one per slide) or the id of one sentence picked by hand;
   - Social → Video templates put one under each slide's title before the page text.
   A category with no sentences of its own borrows its parent's (a service its group's, then its company's).
   Pure; tests/sentencebank.test.ts. Applied on a copy in site.js renderSite (applyBankLines). */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hasText = (t) => (isObj(t) ? !!String(t.en || '').trim() || !!String(t.ar || '').trim() : !!String(t || '').trim());
const hash = (s) => { let x = 2166136261; for (const ch of String(s || '')) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

/** A category's own usable sentences. */
export function ownLines(c) { return c && Array.isArray(c.lines) ? c.lines.filter((l) => isObj(l) && !l.hidden && hasText(l.text)) : []; }

/** The sentences a category uses: its own, else the nearest category above it that has some. */
export function bankOf(cfg, catId) {
  const byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  let c = byId.get(catId), n = 0;
  while (c && n++ < 5) { const l = ownLines(c); if (l.length) return l; c = c.parent ? byId.get(c.parent) : null; }
  return [];
}

/** The n-th automatic sentence for a category (round and round, starting at a place set by seed), or null. */
export function pickLine(cfg, catId, n = 0, seed = '') {
  const l = bankOf(cfg, catId); if (!l.length) return null;
  return l[(hash(seed + ':' + catId) + Math.max(0, n | 0)) % l.length].text;
}

/** One sentence by its id, from any category, or null. */
export function lineById(cfg, id) {
  if (!id) return null;
  for (const c of cfg.categories || []) for (const l of (c && Array.isArray(c.lines) ? c.lines : [])) if (l && l.id === id) return l.text;
  return null;
}

/** How many sentences each category has of its own (studio counts). */
export function lineCount(c) { return ownLines(c).length; }

/** The settings with every hand-made carousel slide that takes its words from the bank filled in. Not changed in place. */
export function applyBankLines(cfg) {
  if (!isObj(cfg) || !(cfg.categories || []).some((c) => c && Array.isArray(c.lines) && c.lines.length)) return cfg;
  const pageCat = (p) => (p && p.category) || ((cfg.categories || []).find((c) => c && c.page && c.page === p.id) || {}).id || '';
  let any = false;
  const pages = (cfg.pages || []).map((p) => {
    if (!isObj(p) || !Array.isArray(p.sections)) return p;
    let ch = false;
    const secs = p.sections.map((s) => {
      if (!isObj(s) || s.type !== 'heroCarousel' || s.source === 'tree' || !Array.isArray(s.slides) || !s.slides.some((sl) => sl && sl.bankLine)) return s;
      let k = 0;
      const slides = s.slides.map((sl) => {
        if (!isObj(sl) || !sl.bankLine) return sl;
        const t = sl.bankLine === 'auto' ? pickLine(cfg, sl.category || s.category || pageCat(p), k++, s.id || '') : lineById(cfg, sl.bankLine);
        return t ? { ...sl, lede: t } : sl;
      });
      ch = true; return { ...s, slides };
    });
    if (!ch) return p; any = true; return { ...p, sections: secs };
  });
  return any ? { ...cfg, pages } : cfg;
}
