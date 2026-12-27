/* ================= DA VINCI · MIXES AND LEVELS (pure) =================
   What the Da Vinci tab makes beside its own layouts and page styles: carousels, flows, whole pages and ordinary sections,
   mixed from everything the studio has by surprise.js (free, no AI). One set of levels for all of it, the same three as
   the Da Vinci button on a page: Close to mine, Fresh, Wild. A design here is { name, say, by, spec } (a new layout),
   { …, style } (a page style) or { …, mix } (one result of surprise.js, added with useSurprise).
   Pure: no DOM. Tested in tests/davincimix.test.ts. */
import { surprises, kindsFor } from './surprise';
import { partsOf, kindOf } from './taste';

export const DV_LEVELS = [['close', 'Close to mine', 'Calm, near how the site looks now.'], ['fresh', 'Fresh', 'New layouts and livelier motion.'], ['wild', 'Wild', 'As far as the studio can go, in your own colours and fonts.']];
export const dvLevel = (v) => (DV_LEVELS.some((l) => l[0] === v) ? v : 'fresh');

/** What the tab can make: id, name, what it is. */
export const MAKES = [
  ['section', 'A section', 'One part of a page: an opening, services, pictures, a closing.'],
  ['carousel', 'A carousel', 'One slide for each service or picture, at the top of a page.'],
  ['flow', 'A flow', 'Step buttons in a row, a circle, a timeline or a path.'],
  ['page', 'A whole page', 'An opening, a middle and an ending in one mood, as a new page.'],
  ['style', 'A page style', 'A whole look for a page: backgrounds, edges, cards, buttons and motion.'],
];
export const makeOf = (v) => (MAKES.some((m) => m[0] === v) ? v : 'section');
/** Carousels, flows and pages are always mixes. */
export const isMix = (kind) => kind === 'carousel' || kind === 'flow' || kind === 'page';

/** The ordinary section kinds that do each job, the calmer ones first; the last group only from Fresh on. */
const JOB_KINDS = {
  open: [['hero', 'pageBanner'], ['hero3d']],
  services: [['services', 'cards', 'features', 'bento', 'tabs'], ['slider3d']],
  story: [['imageText', 'division', 'about'], ['timeline']],
  pictures: [['gallery'], ['photo', 'slider3d', 'marquee']],
  contact: [['cta'], []],
  offer: [['cta', 'pageBanner'], []],
};
/** Section kinds for a job that this material can fill. */
export function kindsForJob(M, job, level) {
  const [calm, loud] = JOB_KINDS[job] || JOB_KINDS.open, ok = new Set(kindsFor(M)), l = [...calm, ...(dvLevel(level) === 'close' ? [] : loud)].filter((k) => ok.has(k));
  return l.length ? l : [calm[0]];
}
const pick = (l, rng) => l[Math.floor(rng() * l.length) % l.length];
/** The mixer's own level for one of the three. */
export const mixLevel = (level, rng = Math.random) => ({ close: pick(['tidy', 'bold'], rng), fresh: 'wow', wild: 'wild' })[dvLevel(level)];

/** n mixes, none like the site's own or the ones in `seen`. S: { kind, job, level }, from: { category } | { page } | {}. */
export function makeMixes(cfg, S, M, { from = {}, ok = () => true, n = 3, rng = Math.random, types = null, uid, seen = new Set(), lean = null } = {}) {
  const out = [], section = !isMix(S.kind); let kinds = [], spare = 60; // tries that a dislike used up are given back
  for (let t = 0; t < n * 4 && out.length < n; t++) {
    if (section && !kinds.length) kinds = kindsForJob(M, S.job, S.level).slice();
    const type = section ? kinds.splice(Math.floor(rng() * kinds.length) % kinds.length, 1)[0] : '';
    const [m] = surprises(cfg, { kind: section ? 'section' : S.kind, type, from, level: mixLevel(S.level, rng), lean }, { n: 1, rng, types, uid, seen });
    if (!m) continue;
    const d = { mix: m }; if (!ok(kindOf(d), partsOf(d))) { if (spare-- > 0) t--; continue; }
    seen.add(m.sig); out.push({ name: m.label.replace(/ · (Tidy|Wow|Wild)$/, ''), say: m.sub || '', by: 'rules', mix: m });
  }
  return out;
}
/** How many of the three are brand new layouts; the rest are mixes of what the studio has. */
export const newLayouts = (level) => ({ close: 0, fresh: 2, wild: 1 })[dvLevel(level)];
