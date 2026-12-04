/* ================= NAME LABELS (debugging) =================
   For signed-in editors only: small tags on the live site naming each page, section, block, flow and modal, each a link
   that opens that thing in the studio. Turned on per browser (Site care → Health check, or Design → Site and titles),
   never shown to visitors. This file is the pure part (names and where each tag leads); namelabelsite.js draws them. */

const txt = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? String(v.en || v.ar || '') : v == null ? '' : String(v));
const short = (s, n = 38) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/** Where a tag opens the studio: { panel, sel, section? } (the same shape as the studio's wayfinding go()). */
export function sectionGo(host, sec, cfg) {
  if (!sec) return null;
  if (sec._block) return { panel: 'blockLib', sel: sec._block };
  if (host && host.kind === 'post') return { panel: 'blog', sel: host.id };
  if (host && host.kind === 'modal') return { panel: 'modals', sel: host.id, section: sec.id };
  if (sec.type === 'heroCarousel') return { panel: 'carousels', sel: sec.id };
  const page = host && (((cfg && cfg.pages) || []).find((p) => p && p.id === host.id));
  return page ? { panel: 'pages', sel: page.id, section: sec.id } : null;
}
export const pageGo = (page) => (!page ? null : page.isPost && page.postId ? { panel: 'blog', sel: page.postId } : { panel: 'pages', sel: page.id });
export const flowGo = (id) => ({ panel: 'flows', sel: id });
export const modalGo = (id) => ({ panel: 'modals', sel: id });

/** What a section's tag says: "Block · <block name>" or "<Type> · <its title>". */
export function sectionName(cfg, sec, types) {
  const T = (types && types[sec.type]) || {};
  const type = String(T.label || sec.type || 'Section').replace(/\s*\(.*$/, '');
  if (sec._block) {
    const b = ((cfg && cfg.blocks) || []).find((x) => x && x.id === sec._block);
    return { kind: 'Block', text: short((b && txt(b.name)) || 'Saved block') + ' · ' + type };
  }
  const first = sec.type === 'heroCarousel' ? ((sec.slides || []).find((s) => s && !s.hidden) || {}) : sec;
  const words = txt(sec.anchor) || txt(first.title) || txt(first.eyebrow) || txt(sec.name) || '';
  return { kind: 'Section', text: type + (words ? ' · ' + short(words) : '') };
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
