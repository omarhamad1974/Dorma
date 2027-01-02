/* ================= WHERE THE AI'S FACTS COME FROM (pure) =================
   One choice per kind of text (Writing help → AI writer → Where facts come from):
     general = general knowledge of the trade as well, or only the references, notes and fact sheet.
   Facts about the company itself never come from general knowledge, whatever is chosen here (prompt.ts generalRule).
   Kept where each writer already looked: cfg.ai.general, cfg.ai.fill.general, cfg.ai.svcWrite.general; the newer ones in cfg.ai.know. */

export const KNOW_STEPS = [
  ['write', 'The AI button beside a box', 'Write with AI, anywhere in the studio'],
  ['fill', 'Fill missing content', 'Empty boxes of a page, pop-up or section'],
  ['service', 'Service texts', 'Names and descriptions of services'],
  ['plan', 'Content plan', 'Pillars and topics suggested by the free AI'],
  ['topics', 'Article topics', 'Suggest topics, in News and articles'],
  ['article', 'Articles', 'Create an article with AI'],
  ['slides', 'Slide ideas', 'New slides for a carousel'],
];
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const HOME = { fill: 'fill', service: 'svcWrite' };

/** May this kind of text use general knowledge? Unset ones follow the AI button's choice (topics: yes, as they always did). */
export function knows(ai, step) {
  const a = isObj(ai) ? ai : {}, main = a.general === true;
  if (step === 'write') return main;
  const own = HOME[step] ? (isObj(a[HOME[step]]) ? a[HOME[step]].general : null) : (isObj(a.know) ? a.know[step] : null);
  return typeof own === 'boolean' ? own : step === 'topics' ? true : main;
}
/** Saves one choice where its writer looks for it. */
export function setKnows(ai, step, on) {
  if (step === 'write') { ai.general = !!on; return; }
  const k = HOME[step] || 'know', at = HOME[step] ? 'general' : step;
  ai[k] = { ...(isObj(ai[k]) ? ai[k] : {}), [at]: !!on };
}
