/* ================= NAME LABELS (debugging) =================
   For signed-in editors only: small tags on the live site naming each page, section, block, flow and modal, each a link
   that opens that thing in the studio. Turned on per browser (Site care → Health check, or Site care → Studio options),
   never shown to visitors. This file is the pure part (names and where each tag leads); namelabelsite.js draws them. */

const txt = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? String(v.en || v.ar || '') : v == null ? '' : String(v));
const short = (s, n = 38) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/** Where a tag opens the studio: { panel, sel, section? } (the same shape as the studio's wayfinding go()). */
export function sectionGo(host, sec, cfg) {
  if (!sec) return null;
  if (sec._block) return { panel: 'blockLib', sel: sec._block, rename: true };
  if (host && host.kind === 'post') return { panel: 'blog', sel: host.id, rename: true };
  if (host && host.kind === 'modal') return { panel: 'modals', sel: host.id, section: sec.id, rename: true };
  if (sec.type === 'heroCarousel') return { panel: 'carousels', sel: sec.id, rename: true };
  const page = host && (((cfg && cfg.pages) || []).find((p) => p && p.id === host.id));
  return page ? { panel: 'pages', sel: page.id, section: sec.id, rename: true } : null;
}
export const pageGo = (page) => (!page ? null : page.isPost && page.postId ? { panel: 'blog', sel: page.postId, rename: true } : { panel: 'pages', sel: page.id, rename: true });
export const flowGo = (id) => ({ panel: 'flows', sel: id, rename: true });
export const modalGo = (id) => ({ panel: 'modals', sel: id, rename: true });

/** The name a section has in the studio: its own "Name in the studio", else what the studio list shows
    (title, small line above it, first slide's title, or the section type). admin.js secTitle uses the same words. */
export function studioSectionName(sec, types, blocks) {
  if (!sec) return 'Section';
  if (txt(sec.name).trim()) return txt(sec.name).trim();
  if (sec.type === 'block') { const b = (blocks || []).find((x) => x && x.id === sec.blockId); return '↻ ' + ((b && txt(b.name)) || 'Missing saved block'); }
  return autoSectionName(sec, types);
}
/** The automatic name, used when no "Name in the studio" is set (also the grey hint in that box). */
export function autoSectionName(sec, types) {
  const T = (types && types[sec && sec.type]) || {};
  const slide = sec && sec.slides && sec.slides[0];
  return txt(sec && sec.title) || txt(sec && sec.eyebrow) || (slide && txt(slide.title)) || T.label || 'Section';
}
const typeLabel = (sec, types) => String(((types && types[sec.type]) || {}).label || sec.type || 'Section').replace(/\s*\(.*$/, '');

/** What a section's tag says: kind (the section type, or Block), its studio name and its saved id. */
export function sectionName(cfg, sec, types) {
  if (sec._block) {
    const b = ((cfg && cfg.blocks) || []).find((x) => x && x.id === sec._block);
    return { kind: 'Block', text: short((b && txt(b.name)) || 'Untitled block'), id: sec._block, full: ((b && txt(b.name)) || 'Untitled block') + ' · ' + typeLabel(sec, types) };
  }
  const name = studioSectionName(sec, types, cfg && cfg.blocks);
  return { kind: sec.type === 'heroCarousel' ? 'Carousel' : typeLabel(sec, types), text: short(name), id: sec.id, full: name };
}
export const flowName = (cfg, id) => { const f = ((cfg && cfg.flows) || []).find((x) => x && x.id === id); return short(f ? txt(f.name) || f.id : id); };
export const modalName = (md) => short(txt(md && md.name) || txt(md && md.title) || (md && md.id) || 'Modal');

/* Per-browser switch and the hand-over to the studio. */
const KEY = 'dorma.nameLabels', GO = 'dorma.studioGo';
export function labelsOn() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setLabelsOn(on) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } }
/** Remember where to go, for the studio to open once it has loaded (takeStudioGo). */
export function rememberStudioGo(g) { try { sessionStorage.setItem(GO, JSON.stringify(g)); } catch { /* storage blocked */ } }
export function takeStudioGo() {
  try { const v = sessionStorage.getItem(GO); sessionStorage.removeItem(GO); const g = v ? JSON.parse(v) : null; return g && typeof g.panel === 'string' ? g : null; }
  catch { return null; }
}
