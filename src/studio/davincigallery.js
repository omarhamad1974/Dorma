/* ================= DA VINCI · WHERE ITS DESIGNS SHOW (pure) =================
   Between the rules (davinci.js, davincirules.js, davincistyle.js) and the places that use them: the words a design is
   filled with, the preview copies of the draft, the + gallery's "Made by Da Vinci" and the magic word.
   Pure: no DOM. Tested in tests/davincigallery.test.ts. */
import { gather } from './surprise';
import { isServiceCat, childCategories } from './libcats';
import { serviceHasContent } from './servicesfill';
import { JOB_IDS, jobLabel, material, materialOf, myDesigns, designById, pour, redress, shows, specSig, specKey } from './davinci';
import { makeDesigns, haveOf } from './davincirules';
import { wearStyle } from './davincistyle';
import { myMixes, mixById, pourMix } from './davincikeep';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => JSON.parse(JSON.stringify(v));
export const PREVIEW_PAGE = 'design-preview';

/** The words and pictures for a new design: { category } or { page } or nothing (sample words).
    A service with no page of its own opens its pop-up, as the Services sections do. */
export function matter(cfg, from = {}) {
  const M = gather(cfg, from); if (M.from !== 'category') return M;
  const kids = childCategories(cfg, M.catId).filter((c) => c && !c.off);
  M.items.forEach((it, n) => { const c = kids[n]; if (c && (!it.action || it.action.type === 'none') && isServiceCat(cfg, c.id) && serviceHasContent(cfg, c)) it.action = { type: 'modal', target: '_svc-' + c.id }; });
  return M;
}
/** The jobs this material can fill. */
export function jobsFor(M) {
  const h = haveOf(M);
  return JOB_IDS.filter((j) => (j === 'services' ? h.items >= 2 : j === 'pictures' ? h.pics >= 3 || M.from === 'sample' : true));
}
/** n new section designs for a job, filled in: [{ name, say, by, spec, sig }]. */
export function newSections(cfg, M, job, o = {}) {
  return makeDesigns(job, haveOf(material(cfg, M, job)), o).map((d) => ({ ...d, sig: specSig(d.spec) }));
}

/** The page to show a style on: the one asked for, else the home page, else the first with a few sections. */
export function stylePageOf(cfg, id) {
  const l = (cfg.pages || []).filter((p) => isObj(p) && p.id && !p.spot && p.id !== PREVIEW_PAGE), by = (x) => l.find((p) => p.id === x);
  return by(id) || by(cfg.site && cfg.site.homePage) || l.find((p) => (p.sections || []).length > 2) || l[0] || null;
}
/** A copy of the draft with one page that shows a new section, or a page wearing a new style. d: { spec } or { style }. */
export function previewCopy(cfg, d, { M = null, page = null } = {}) {
  const C = copy(cfg); C.pages = (C.pages || []).filter((p) => p && p.id !== PREVIEW_PAGE);
  if (d.style) { const p = copy(page || { sections: [] }); p.id = PREVIEW_PAGE; p.nav = false; delete p.pageChange; wearStyle(p, { id: 'preview', name: d.name, style: d.style }); C.pages.push(p); }
  else C.pages.push({ id: PREVIEW_PAGE, title: { en: 'Design preview', ar: 'معاينة التصميم' }, nav: false, layout: 'cinematic', hideCrumbs: true, sections: [pour(C, d.spec, M, { id: 'dv-preview' })] });
  return C;
}

/** Kept designs as entries of the + gallery (pagetools.js). */
export const davinciEntries = (cfg, { types = null, inModal = false } = {}) => [...((!types || types.freeLayout) ? myDesigns(cfg) : []).map((d) => ({ key: 'd:' + d.id, kind: 'davinci', id: d.id, group: 'davinci', label: d.name, type: 'freeLayout', hint: d.say || jobLabel(d.spec.job), words: 'da vinci davinci made by new liked ' + jobLabel(d.spec.job) })),
  /* mixes with a thumbs up: ordinary sections, carousels and flows */
  ...myMixes(cfg).map((e) => ({ e, type: e.mix.kind === 'flow' ? 'flowStrip' : e.mix.section.type })).filter((x) => (!types || types[x.type]) && !(inModal && x.type === 'heroCarousel')).map(({ e, type }) => ({ key: 'd:' + e.id, kind: 'davinci', id: e.id, group: 'davinci', label: e.name, type, hint: e.say || (e.mix.kind === 'flow' ? 'A flow you liked' : 'A design you liked'), words: 'da vinci davinci liked thumbs up template ' + e.mix.kind }))];
/** A kept design as a new section, with the words of a category (the page's), or sample words. A liked mix keeps its own
    words when there is no category; the flows it needs are added to cfg.
 * @param {any} cfg @param {string} id @param {{ category?: string, uid?: any, types?: any }} [o] @returns {any} */
export function keptSection(cfg, id, { category = '', uid, types = null } = {}) {
  const has = category && (cfg.categories || []).some((c) => c && c.id === category); const mixed = mixById(cfg, id);
  if (mixed) {
    const x = pourMix(mixed, has ? matter(cfg, { category }) : null, { uid, types }); if (x.kind === 'page') return null;
    cfg.flows = [...(cfg.flows || []), ...x.flows];
    return x.kind === 'flow' ? { id: uid('s'), type: 'flowStrip', num: '', eyebrow: '', title: '', flowId: x.flow.id } : x.section;
  }
  const d = designById(cfg, id); if (!d) return null; let M = matter(cfg, has ? { category } : {});
  if (!jobsFor(M).includes(d.spec.job)) M = matter(cfg, {});
  return pour(cfg, d.spec, M, { uid, name: d.name });
}

/** The magic word on one section: kept designs that can show all of it, and for a section made here also brand new ones. */
export function davinciDesigns(cfg, sec, { rng = Math.random, now = sec.dvKey || '' } = {}) {
  const M = materialOf(sec); if (!M) return [];
  const kept = myDesigns(cfg).filter((d) => (d.spec.job === M.job || (M.job === 'story' && d.spec.job === 'open')) && shows(d.spec, M));
  const made = sec.dv ? makeDesigns(sec.dv, haveOf(M), { n: 3, rng, ok: (d) => shows(d.spec, M) }) : [];
  return [...kept, ...made].map((d) => ({ key: 'dv:' + (d.id || specSig(d.spec)), label: d.name + ' (Da Vinci)', from: 'davinci', type: 'freeLayout', spec: d.spec, sig: 'dv:' + specKey(d.spec), make: () => redress(cfg, sec, d.spec) })).filter((d) => d.sig !== 'dv:' + now);
}
