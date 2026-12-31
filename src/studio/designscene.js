/* ================= DA VINCI ON THE PAGE · WHAT EACH PICTURE SHOWS =================
   Pure helpers (no DOM; tested in tests/designscene.test.ts) for the design picker (designpicker.js): for the current look
   and for each of the 3 designs, a copy of the draft that shows only that part, so every option can be drawn in its own
   small preview side by side. The draft itself is never changed here.
   - A section (or a saved section on a page) is put alone on a preview page.
   - A flow is shown in the first section that uses it (alone on the preview page), or in a plain flow strip.
   - A modal is opened over the home page with its new look. */
import { restyle, restyleFlow, restyleModal } from './restyle';
import { restyleAt } from './lookslevel';

/** The page id used for the preview page (never saved). */
export const SCENE_PAGE = 'design-preview';
const clone = (o) => JSON.parse(JSON.stringify(o));

/** The first section (on a page or in a modal) whose flow is this flow, also through a carousel slide. */
export function sectionWithFlow(cfg, flowId) {
  const uses = (s) => s && (s.flowId === flowId || (s.flowUnder && s.flowUnder.flowId === flowId) || (Array.isArray(s.slides) && s.slides.some((x) => x && x.flowId === flowId)));
  for (const p of (cfg && cfg.pages) || []) for (const s of (p && p.sections) || []) if (uses(s)) return s;
  for (const m of (cfg && cfg.modals) || []) for (const s of (m && m.sections) || []) if (uses(s)) return s;
  return null;
}

const alonePage = (cfg, sec, category = '') => {
  const x = clone(sec); x.hidden = false; delete x.anchor; delete x.previewOnly;
  cfg.pages = (cfg.pages || []).filter((p) => p && p.id !== SCENE_PAGE);
  cfg.pages.push({ id: SCENE_PAGE, title: { en: 'Design preview', ar: 'معاينة التصميم' }, nav: false, layout: 'cinematic', hideCrumbs: true, ...(category ? { category } : {}), sections: [x] });
};

/**
 * What one picture in the picker shows.
 * @param {any} draft the studio draft (not changed)
 * @param {{ kind: 'section'|'flow'|'modal', edit?: any, flow?: any, modal?: any, category?: string }} target what the designs are for (category: the page's, so lists that follow it fill the same)
 * @param {any} [design] one design from sectionDesigns / flowDesigns / modalDesigns; empty for the current look
 * @returns {{ cfg: any, page: string, modal: string }}
 */
export function designScene(draft, target, design) {
  const cfg = clone(draft || {});
  if (target.kind === 'flow') {
    const f = design ? restyleFlow(target.flow, design.look) : clone(target.flow);
    cfg.flows = (cfg.flows || []).map((x) => (x && x.id === f.id ? f : x));
    const host = sectionWithFlow(cfg, f.id);
    alonePage(cfg, host || { id: 'design-flow', type: 'flowStrip', eyebrow: '', title: { en: f.name || '', ar: '' }, flowId: f.id });
    if (host && Array.isArray(host.slides)) { const pg = cfg.pages[cfg.pages.length - 1], s = pg.sections[0]; s.slides = s.slides.filter((x) => x && x.flowId === f.id).slice(0, 1); if (!s.slides.length) s.slides = (host.slides || []).slice(0, 1); }
    return { cfg, page: SCENE_PAGE, modal: '' };
  }
  if (target.kind === 'modal') {
    const m = design ? restyleModal(target.modal, design.look) : clone(target.modal);
    cfg.modals = (cfg.modals || []).map((x) => (x && x.id === m.id ? m : x));
    return { cfg, page: (cfg.site && cfg.site.homePage) || ((cfg.pages || [])[0] || {}).id || '', modal: m.id };
  }
  const sec = design ? restyleAt(target.edit, design) : clone(target.edit);
  alonePage(cfg, sec, target.category);
  return { cfg, page: SCENE_PAGE, modal: '' };
}
