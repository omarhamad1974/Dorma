/* ================= DA VINCI · ASKING THE FREE AI (pure) =================
   Only used when the editor writes an idea or adds a picture: the request for ai-write action "davinci" and what is taken
   from its answer. Every design is checked and repaired by the studio's own rules, and the rules fill up to three when
   the AI gives fewer good ones. Tested in tests/davinciask.test.ts. */
import { SLOTS, TOKENS, ANIMS, EDGES, cleanSpec, specSig, material } from './davinci';
import { FRAME_IDS, SHAPE_IDS } from './freelayout';
import { STYLE_CHOICES, cleanStyle, styleSig, styleWords, makeStyles } from './davincistyle';
import { makeDesigns, haveOf } from './davincirules';

/** What an AI design of a section may use. */
export const SECTION_CHOICES = { slot: SLOTS, size: ['xl', 'l', 'm', 's'], align: ['start', 'center', 'end'], chip: ['', 'panel', 'pop', 'soft'], frame: FRAME_IDS, shape: SHAPE_IDS, color: TOKENS.filter(Boolean), ground: TOKENS, edge: EDGES, anim: ANIMS };

/** The request. S: { kind, job, idea, image }, M: matter()'s words, names: designs already kept or shown. */
export function askBody(cfg, S, M, { names = [], order, rng = Math.random } = {}) {
  const head = { action: 'davinci', kind: S.kind, idea: String(S.idea || '').trim().slice(0, 400), image: S.image || null, count: 3, avoid: names.slice(-40), model: 'flash', ...(order ? { order } : {}) };
  if (S.kind === 'style') return { ...head, choices: STYLE_CHOICES };
  const D = material(cfg, M, S.job), have = haveOf(D);
  const examples = makeDesigns(S.job, have, { n: 2, rng }).map((d) => JSON.stringify({ ...d.spec, name: d.name }));
  return { ...head, job: S.job, have: { ...have, items: Math.min(8, have.items), pics: Math.min(12, have.pics), buttons: D.buttons.length }, choices: SECTION_CHOICES, examples };
}
/** The good designs of an answer, then designs by the rules until there are n. `made` = how many came from the AI. */
export function takeDesigns(cfg, S, M, answer, { n = 3, seen = new Set(), rng = Math.random, by = 'ai' } = {}) {
  const out = [], got = Array.isArray(answer) ? answer : [];
  if (S.kind === 'style') {
    got.forEach((d) => { const style = cleanStyle(d && d.style); if (!style || out.length >= n) return; const sig = styleSig(style); if (seen.has(sig)) return; seen.add(sig); out.push({ name: d.name || 'New style', say: d.say || styleWords(style), by, style }); });
    const made = out.length; if (made < n) out.push(...makeStyles({ n: n - made, rng, seen })); return { list: out, made };
  }
  const have = haveOf(material(cfg, M, S.job));
  got.forEach((d) => { const spec = cleanSpec(d && d.spec, S.job); if (!spec || out.length >= n) return; const sig = specSig(spec); if (seen.has(sig)) return; seen.add(sig); out.push({ name: d.name || 'New design', say: d.say || '', by, spec }); });
  const made = out.length; if (made < n) out.push(...makeDesigns(S.job, have, { n: n - made, rng, seen })); return { list: out, made };
}
