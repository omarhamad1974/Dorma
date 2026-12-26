/* ================= DA VINCI · ASKING THE FREE AI (pure) =================
   Only used when the editor writes an idea, adds a picture or gives a link to a site: the request for ai-write action
   "davinci" (sections and page styles) or "designRef" (a direction for carousels, flows and pages), and what is taken from the answer. Every design is checked and repaired by the studio's own rules, and the rules fill up to three when
   the AI gives fewer good ones. Tested in tests/davinciask.test.ts. */
import { SLOTS, TOKENS, ANIMS, EDGES, cleanSpec, specSig, material } from './davinci';
import { FRAME_IDS, SHAPE_IDS } from './freelayout';
import { STYLE_CHOICES, cleanStyle, styleSig, styleWords, makeStyles } from './davincistyle';
import { makeDesigns, haveOf } from './davincirules';
import { CHOICES } from './surprisewow';
import { makeMixes, newLayouts, isMix, dvLevel } from './davincimix';

/** What an AI design of a section may use. */
export const SECTION_CHOICES = { slot: SLOTS, size: ['xl', 'l', 'm', 's'], align: ['start', 'center', 'end'], chip: ['', 'panel', 'pop', 'soft'], frame: FRAME_IDS, shape: SHAPE_IDS, color: TOKENS.filter(Boolean), ground: TOKENS, edge: EDGES, anim: ANIMS };

/** What a level means, in words for the AI. */
const LEVEL_SAY = { close: 'Keep it calm and close to an ordinary, tidy website.', fresh: '', wild: 'Go as far as the options allow: very bold.' };
const ideaOf = (S) => [String(S.idea || '').trim().slice(0, 320), String(S.idea || '').trim() || S.image || S.url ? LEVEL_SAY[dvLevel(S.level)] : ''].filter(Boolean).join(' ');
/** Is that a link the studio can look at? */
export const linkOk = (u) => /^https?:\/\/[^\s]+\.[^\s]+$/i.test(String(u || '').trim());
export const wantsAi = (S) => !!(String(S.idea || '').trim() || S.image || String(S.url || '').trim());
/** The request for a direction (carousels, flows, pages): the answer is a "lean", lists of the studio's own options. */
export const leanBody = (S) => ({ action: 'designRef', url: String(S.url || '').trim(), image: S.image || null, note: String(S.idea || '').trim().slice(0, 300), choices: CHOICES });

/** The request. S: { kind, job, idea, image, url, level }, M: matter()'s words, names: designs already kept or shown. */
export function askBody(cfg, S, M, { names = [], order, rng = Math.random } = {}) {
  const head = { action: 'davinci', kind: S.kind, idea: ideaOf(S), image: S.image || null, url: String(S.url || '').trim(), count: 3, avoid: names.slice(-40), model: 'flash', ...(order ? { order } : {}) };
  if (S.kind === 'style') return { ...head, choices: STYLE_CHOICES };
  const D = material(cfg, M, S.job), have = haveOf(D);
  const examples = makeDesigns(S.job, have, { n: 2, rng }).map((d) => JSON.stringify({ ...d.spec, name: d.name }));
  return { ...head, job: S.job, have: { ...have, items: Math.min(8, have.items), pics: Math.min(12, have.pics), buttons: D.buttons.length }, choices: SECTION_CHOICES, examples };
}
/** The good designs of an answer, then designs by the rules until there are n: new layouts and mixes of what the studio has,
    by the level (davincimix.js). `made` = how many came from the AI. mix: { from, types, uid, lean } for the mixes. */
export function takeDesigns(cfg, S, M, answer, { n = 3, seen = new Set(), rng = Math.random, by = 'ai', mix = null } = {}) {
  const out = [], got = Array.isArray(answer) ? answer : [];
  if (isMix(S.kind)) return { list: makeMixes(cfg, S, M, { ...mix, n, seen, rng }), made: 0 };
  if (S.kind === 'style') {
    got.forEach((d) => { const style = cleanStyle(d && d.style); if (!style || out.length >= n) return; const sig = styleSig(style); if (seen.has(sig)) return; seen.add(sig); out.push({ name: d.name || 'New style', say: d.say || styleWords(style), by, style }); });
    const made = out.length; if (made < n) out.push(...makeStyles({ n: n - made, rng, seen, level: dvLevel(S.level) })); return { list: out, made };
  }
  const have = haveOf(material(cfg, M, S.job));
  got.forEach((d) => { const spec = cleanSpec(d && d.spec, S.job); if (!spec || out.length >= n) return; const sig = specSig(spec); if (seen.has(sig)) return; seen.add(sig); out.push({ name: d.name || 'New design', say: d.say || '', by, spec }); });
  const made = out.length, rules = (k) => { if (k > 0) out.push(...makeDesigns(S.job, have, { n: k, rng, seen })); };
  if (!mix || made) rules(n - made);
  else { rules(newLayouts(S.level)); out.push(...makeMixes(cfg, S, M, { ...mix, n: n - out.length, seen, rng })); rules(n - out.length); }
  return { list: out, made };
}
