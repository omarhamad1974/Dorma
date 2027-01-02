/* ================= SLIDE IDEAS: plain rules =================
   Studio › a hero carousel › Slide ideas: new slides about the services you pick, written by the AI (ai-write action
   slideIdeas), with a picture and buttons from the site itself. No page or browser code here, so tests/slideideas.test.ts
   can check it. The card is in slideideaspanel.js. */
import { knows } from './aiknow.js';
import { textLengths } from './ailengths';
import { articleModel } from './articlemodel';
import { catChain } from './libcats';
import { serviceAction, serviceChoices } from './servicesfill';
import { refPrompt, refsToUse } from './svcrefs';
import { resolveImage, applySlidesImport } from './mdslides';

export const COUNTS = [3, 4, 5, 6, 8, 10];
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const tx = (v, l) => String(isObj(v) ? v[l] || '' : l === 'en' ? v || '' : '').trim();
const name = (c) => tx(c.label, 'en') || tx(c.label, 'ar') || c.id;
const byId = (cfg, id) => (cfg.categories || []).find((c) => c && c.id === id) || null;

/** The services to pick from (not the ones hidden for now): [{ id, name, depth }]. */
export const ideaServices = (cfg) => serviceChoices(cfg).filter((x) => !x.off).map((x) => ({ id: x.c.id, name: name(x.c), depth: x.depth }));
/** The ones a button can open: they have a page or something to show in a pop-up. */
export const buttonServices = (cfg) => ideaServices(cfg).filter((s) => !serviceAction(cfg, byId(cfg, s.id)).warn);

/** @param {any} cfg @param {any} sec @param {{services?: string[], count?: number, angle?: string, shown?: any[], glossary?: any, order?: any}} [opts]
 *  The body for ai-write's "slideIdeas". opts: { services (ids), count, angle, shown (ideas already on the list), glossary, order } */
export function ideasRequest(cfg, sec, { services = [], count = 5, angle = '', shown = [], glossary = null, order = undefined } = {}) {
  const ai = cfg.ai || {}, len = textLengths(ai), all = ideaServices(cfg), pick = all.filter((s) => services.includes(s.id));
  const line = (s) => ({ id: s.id, name: s.name });
  const refIds = [...new Set(pick.flatMap((s) => refsToUse(cfg, { pick: s.id })))];
  return {
    action: 'slideIdeas', count, angle: String(angle || '').trim(), arabic: ((cfg.site && cfg.site.languages) || 'en') !== 'en',
    services: pick.map(line), buttons: buttonServices(cfg).map(line),
    now: [...((sec && sec.slides) || []).filter(Boolean).map((s) => ({ label: tx(s.eyebrow, 'en'), title: tx(s.title, 'en') || tx(s.title, 'ar'), text: tx(s.lede, 'en') })),
      ...shown.map((s) => ({ label: s.label.en, title: s.title.en, text: s.text.en }))],
    words: { title: len.slideTitle, text: len.slideText }, svcRef: refPrompt(cfg, refIds).text,
    brand: ai.brand || '', arabicNotes: ai.arabic || '', avoid: ai.avoid || '', general: knows(ai, 'slides'), model: articleModel(ai), order, glossary,
  };
}

/** @param {any} cfg @param {any} sec @param {any[]} ideas @param {any[]} [shown]
 *  Gives each idea a picture of its service (or of the group above it) that the carousel and the other ideas don't use yet. */
export function withPictures(cfg, sec, ideas, shown = []) {
  const taken = new Set([...((sec && sec.slides) || []).map((s) => s && s.media), ...shown.map((s) => s.media)].filter(Boolean));
  return ideas.map((x) => {
    let media = '';
    for (const c of catChain(cfg, x.service)) {
      const r = resolveImage(cfg, 'category:' + c.id, { taken });
      if (r.id) { media = r.id; break; }
    }
    return { ...x, media };
  });
}

/** The services an idea's buttons open: its own first, then the related ones, three at most. */
export function ideaButtons(cfg, idea) {
  const can = new Set(buttonServices(cfg).map((s) => s.id));
  return [...new Set([idea.service, ...(idea.related || [])])].filter((id) => can.has(id)).slice(0, 3).map((id) => byId(cfg, id));
}

/** Adds the ideas to the end of a carousel as hidden slides, each with its own flow. Returns { slides, undo }. */
export function addIdeas(cfg, sec, ideas) {
  const before = (sec.slides || []).length;
  applySlidesImport(cfg, sec, ideas.map((x) => ({
    image: x.media || '', phone: '', eyebrow: pair(x.label), title: x.title.en, title_ar: x.title.ar, subtitle: x.text.en, subtitle_ar: x.text.ar, seconds: '',
    flow: ideaButtons(cfg, x).map((c) => ({ kind: 'button', label: pair({ en: tx(c.label, 'en'), ar: tx(c.label, 'ar') }), action: { type: 'service', target: c.id } })),
  })));
  const made = sec.slides.slice(before), flows = new Set(made.map((s) => s.flowId).filter(Boolean));
  made.forEach((s) => { s.hidden = true; });
  return { slides: made, undo: () => {
    sec.slides = sec.slides.filter((s) => !made.includes(s) && !(s.flowId && flows.has(s.flowId)));
    cfg.flows = (cfg.flows || []).filter((f) => !flows.has(f.id));
  } };
}
const pair = (p) => (p.ar ? { en: p.en || '', ar: p.ar } : p.en || '');
