/* ================= DA VINCI · A WHOLE WEBSITE (pure) =================
   Design → Da Vinci → Make a whole website (sitemakerpanel.js):
   0. brief.style           the site style chosen first ('' = three home pages in three styles).
   1. briefFrom(cfg, root)  ten answers, filled in from what the studio knows; cleanBrief() checks them.
   2. makeHomes(cfg, brief) three home pages that differ in style, opening and order. No AI: rules and a seed.
   3. planPages(cfg, brief) the pages, each with a tick; the first ones can't be left out.
   4. buildWebsite(…)       the settings of a new site: every page in the chosen look, its own services tree and Library.
   Everything is ordinary sections, so all of it is edited in the studio as usual. The site it is made from never changes.
   brief.root ALL = every company of the tree on one site (Print and the agency together): each keeps its own place in the
   new tree and its own part on the home, Services and About pages.
   Never invents: names, texts, figures, values, logos and work come from the site and the brief; a part with nothing real
   is left out (leftOut says which). Ready words: sitemakerwords.js. Tests: tests/sitemaker.test.ts. */
import { blankSection } from './blocks';
import { FACTS, factBlanks, parseFact } from './companyfacts';
import { sheetBlanks, sheetOf } from './factsheet';
import { applyPageTheme } from './pagethemes';
import { addBlog } from './blogline';
import { STYLES, styleOf } from './stylekit';
import { modelForWords, serviceModel } from './modelsections';
import { readyItem, readyModel } from './readymodels';
import { catFamily, childCategories } from './libcats';
import { adoptService } from './followservice';
import { OBJECTS, STORY, UI, words } from './sitemakerwords';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const T = (en, ar = '') => ({ en, ar });
const tx = (v) => (isObj(v) ? { en: String(v.en || ''), ar: String(v.ar || '') } : T(String(v ?? '')));
const P = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));
const has = (v) => !!P(v).trim();
const hex = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
const NONE = () => ({ type: 'none', target: '' });
const btn = (label, action) => ({ label, action });
const go = (id) => ({ type: 'page', target: id });
/** Seeded numbers, 0 to 1 (the same seed makes the same three). */
export function seeded(n) { let a = (n >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickOne = (L, r) => L[Math.floor(r() * L.length) % L.length];

/* ---------- the brief ---------- */
export const GOALS = [['brief', 'Send a project brief'], ['whatsapp', 'Write on WhatsApp'], ['call', 'Call']];
export const FEELS = [['bold', 'Bold'], ['playful', 'Playful'], ['precise', 'Precise'], ['calm', 'Calm'], ['elegant', 'Elegant'], ['cinematic', 'Cinematic'], ['friendly', 'Friendly']];
export const LEVELS_3D = [['max', 'As much as possible'], ['some', 'A little'], ['none', 'None']];
/** How well each style fits a feeling. */
const FITS = { street: ['bold', 'cinematic'], screen: ['cinematic', 'bold', 'precise'], show: ['precise', 'calm', 'friendly', 'playful'], wall: ['playful', 'bold', 'friendly'], cover: ['elegant', 'calm', 'precise'], press: ['bold', 'precise'] };

/** The answer "every company": brief.root when one site shows them all. */
export const ALL = '*';
/** The companies at the top of the services tree. */
const companies = (cfg) => (cfg.categories || []).filter((c) => c && !c.parent && c.kind === 'service' && !c.off);
/** Can one site show several companies? */
export const canJoin = (cfg) => companies(cfg).length > 1;
/** The company a service belongs to. */
export const companyOf = (cfg, id) => { const by = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c])); let c = by.get(id); for (let n = 0; c && c.parent && by.has(c.parent) && n < 9; n++) c = by.get(c.parent); return c || null; };
/** One from each list in turn. */
const inTurn = (lists) => { const out = []; for (let i = 0; lists.some((l) => i < l.length); i++) lists.forEach((l) => { if (i < l.length) out.push(l[i]); }); return out; };

/** The services under a root that have no services of their own (a root with none is its own service). */
export function leafServices(cfg, root) {
  if (root === ALL) return companies(cfg).flatMap((c) => leafServices(cfg, c.id));
  const out = [], down = (id) => { const k = childCategories(cfg, id).filter((c) => !c.off); if (!k.length) return void out.push((cfg.categories || []).find((c) => c.id === id)); k.forEach((c) => down(c.id)); };
  if (root) down(root); return out.filter(Boolean);
}
/** Which services get a page: every service straight under the company, the groups alone, or both. */
export const PAGE_DEPTHS = [['all', 'Every service'], ['1', 'The groups only'], ['tree', 'The groups and every service under them']];
const below = (cfg, c) => childCategories(cfg, c.id).filter((k) => !k.off);
/** Does the question make sense: does a group under this root have services of its own? */
export const hasGroups = (cfg, root) => (root === ALL ? companies(cfg).some((c) => hasGroups(cfg, c.id)) : below(cfg, { id: root }).some((g) => below(cfg, g).length));
/** The services to choose from: those at the bottom of the tree, or the level straight under the root. */
export function mainServices(cfg, root, depth = 'all') { if (root === ALL) return companies(cfg).flatMap((c) => mainServices(cfg, c.id, depth)); const L = depth === 'all' ? [] : below(cfg, { id: root }); return L.length ? L : leafServices(cfg, root); }
/** Is this the agency's kind of work? Most of its services are shown by an agency object. */
export const isCreative = (list) => list.length > 0 && list.filter((c) => /agency-/.test(modelForWords(P(c.label)))).length * 2 >= list.length;
const allSections = (cfg) => (cfg.pages || []).filter((p) => p && !p.spot).flatMap((p) => (p.sections || []).filter((s) => s && !s.hidden).map((s) => ({ p, s })));
/** Figures already on the site: the longest Numbers section, else the numbers of the company fact sheet. */
const FACT_AR = { founded: 'سنة التأسيس', employees: 'عضو في الفريق', clients: 'عميل', projects: 'مشروع' };
const sheetFacts = (cfg) => FACTS.flatMap(([k, label]) => { const f = parseFact(((cfg.site || {}).facts || {})[k]); return f ? [{ value: f.value, suffix: k === 'founded' ? '' : f.suffix, decimals: f.decimals, year: k === 'founded', label: T(label, FACT_AR[k]), fact: k }] : []; });
const factsOf = (cfg) => { const L = pageFacts(cfg); return L.length ? L : sheetFacts(cfg); };
const pageFacts = (cfg) => clone(allSections(cfg).filter((x) => x.s.type === 'stats').map((x) => (x.s.items || []).filter((i) => i && has(i.label) && +i.value)).sort((a, b) => b.length - a.length)[0] || []);
/** Words a ready design starts with, not the company's own ("Write your mission here."). */
const unwritten = (v) => [tx(v).en, tx(v).ar].some((x) => /^\s*(write your |اكتب (رسالت|رؤيت|قيم))|to be supplied/i.test(x));
/** Mission, vision and values: cards of a page or the flow it shows, the About page first. */
function valuesOf(cfg) {
  const flow = (s) => ((cfg.flows || []).find((f) => f && f.id === s.flowId) || {}).items || [];
  const L = allSections(cfg).flatMap((x) => [(x.s.items || []), flow(x.s).map((i) => (isObj(i) ? { title: i.label, text: i.detail } : null))].map((items) => ({ about: /about/i.test(x.p.id + ' ' + P(x.p.title)), items: items.filter((i) => isObj(i) && has(i.title) && has(i.text) && !unwritten(i.text)) })))
    .filter((x) => x.items.length >= 2 && x.items.length <= 6).sort((a, b) => +b.about - +a.about);
  const hit = L.find((x) => x.items.some((i) => /mission|vision|values/i.test(P(i.title)))) || null;
  return hit ? hit.items.map((i) => ({ title: tx(i.title), text: tx(i.text) })) : [];
}
const logoCats = (cfg) => (cfg.categories || []).filter((c) => c && /logo/i.test(c.id + ' ' + P(c.label)) && (cfg.media || []).some((m) => m && m.category === c.id && m.kind === 'image'));
/** Service trees a site can be made for: every company and every group under it. */
export function rootsFor(cfg) { const tops = (cfg.categories || []).filter((c) => c && !c.parent && c.kind === 'service' && !c.off); return tops.flatMap((c) => [c, ...childCategories(cfg, c.id).filter((g) => !g.off && childCategories(cfg, g.id).length)]); }

/** The ten answers, from what the studio knows. */
export function briefFrom(cfg, root = '') {
  const every = root === ALL && canJoin(cfg), c = every ? { id: ALL } : (cfg.categories || []).find((x) => x && x.id === root) || rootsFor(cfg)[0] || null, list = c ? leafServices(cfg, c.id) : [], creative = isCreative(list), site = cfg.site || {}, brand = tx(site.brand);
  const first = T(brand.en.split(/\s+/)[0] || 'New site', brand.ar.split(/\s+/)[0] || '');
  return cleanBrief(cfg, {
    root: c ? c.id : '', name: creative && !/agency/i.test(brand.en) ? T(first.en + ' Agency', first.ar ? 'وكالة ' + first.ar : '') : brand, own: true,
    audience: creative ? T('Marketing managers and business owners') : T(sheetOf(cfg).audience), goal: 'brief', services: list.map((x) => x.id), line: creative && list.length > 3 ? T('Design, words, film, websites and social media, from one team.', 'تصميم وكلمات وأفلام ومواقع وتواصل اجتماعي، من فريق واحد.') : tx(c && has(c.text) ? c.text : (site.seo || {}).description),
    feel: creative ? ['bold', 'playful', 'precise'] : ['friendly', 'precise'], colours: creative ? ['#0072bc', '#ed0677', '#ffcb08'] : [((cfg.theme || {}).accent) || '#0072bc', '', ''], dark: true,
    style: '', depth: 'all', level: 'max', languages: site.languages || 'both', defaultLang: site.defaultLang === 'ar' ? 'ar' : 'en', facts: true, values: true, logos: (logoCats(cfg)[0] || {}).id || '', workTag: '', workTags: [], workCats: [], workIds: [], workOff: [], note: '',
  });
}
/** The brief for another company (or all of them): what was typed stays, words nobody touched change with it.
    auto = the words as they were filled in; picks = the services ticked before, per company and depth (changed in place). */
export function switchRoot(cfg, b, auto, root, picks = {}) {
  const fresh = briefFrom(cfg, root), out = { ...b, root: fresh.root }, was = auto || {};
  ['name', 'line', 'audience'].forEach((k) => { out[k] = { ...tx(b[k]) }; ['en', 'ar'].forEach((l) => { if (out[k][l] === tx(was[k])[l]) out[k][l] = fresh[k][l]; }); });
  picks[b.root + '|' + b.depth] = [...(b.services || [])];
  if (!hasGroups(cfg, out.root)) out.depth = 'all';
  out.services = [...(picks[out.root + '|' + out.depth] || mainServices(cfg, out.root, out.depth).map((c) => c.id))];
  return { brief: out, auto: { name: fresh.name, line: fresh.line, audience: fresh.audience } };
}
/** Another depth for the same company; the services ticked at each depth are remembered too. */
export function switchDepth(cfg, b, depth, picks = {}) {
  picks[b.root + '|' + b.depth] = [...(b.services || [])];
  return { ...b, depth, services: [...(picks[b.root + '|' + depth] || mainServices(cfg, b.root, depth).map((c) => c.id))] };
}
const strings = (v) => [...new Set((Array.isArray(v) ? v : []).map((x) => String(x || '').trim()).filter(Boolean))];
/** Answers that can be used, whatever was typed. (workTag = the one label of older briefs.) */
export function cleanBrief(cfg, b) {
  const depth = PAGE_DEPTHS.some((x) => x[0] === b.depth) && hasGroups(cfg, b.root) ? b.depth : 'all', list = mainServices(cfg, b.root, depth), ids = list.map((c) => c.id), C = (Array.isArray(b.colours) ? b.colours : []).map((x) => (hex(x) ? x.toLowerCase() : '')), name = tx(b.name);
  const one = (v, L, d) => (L.some((x) => x[0] === v) ? v : d), services = (Array.isArray(b.services) ? b.services : ids).filter((x) => ids.includes(x));
  return { root: b.root || '', style: MAKER_STYLES.includes(b.style) ? b.style : '', depth, name: has(name) ? name : T('New site'), own: b.own !== false, audience: tx(b.audience), goal: one(b.goal, GOALS, 'brief'), services: services.length ? services : ids, line: tx(b.line),
    feel: (Array.isArray(b.feel) ? b.feel : []).filter((x) => FEELS.some((f) => f[0] === x)).slice(0, 3), colours: [C[0] || '#0072bc', C[1] || '', C[2] || ''], dark: b.dark !== false, level: one(b.level, LEVELS_3D, 'max'),
    languages: ['en', 'ar', 'both'].includes(b.languages) ? b.languages : 'both', defaultLang: b.defaultLang === 'ar' ? 'ar' : 'en', facts: b.facts !== false, values: b.values !== false, logos: b.logos || '',
    workTag: '', workTags: strings([...(Array.isArray(b.workTags) ? b.workTags : []), b.workTag]), workCats: strings(b.workCats), workIds: strings(b.workIds), workOff: strings(b.workOff), note: String(b.note || '').slice(0, 600) };
}
/** How many pictures a Work page needs, and how many it shows. */
export const WORK_MIN = 3, WORK_MAX = 12;
/** Pictures of real work: the ones picked by hand, then those with the labels and in the folders the editor named. Never
    guessed, each once, without the ones taken out. */
export function workPictures(cfg, b) {
  const L = (cfg.media || []).filter((m) => m && m.kind === 'image' && !m.hidden), by = new Map(L.map((m) => [m.id, m])), off = new Set(b.workOff || []);
  const tags = new Set([...(b.workTags || []), b.workTag].filter(Boolean).map((t) => String(t).toLowerCase())), cats = new Set((b.workCats || []).flatMap((c) => [...catFamily(cfg, c)]));
  const all = [...(b.workIds || []).map((id) => by.get(id)).filter(Boolean), ...L.filter((m) => cats.has(m.category) || (tags.size && (m.tags || []).some((t) => tags.has(String(t).toLowerCase()))))];
  return [...new Set(all)].filter((m) => !off.has(m.id));
}

/** A service's picture: its own, else one from its Library category (marked For the website first), else none. */
function coverOf(cfg, c) {
  const fam = catFamily(cfg, c.id), L = (cfg.media || []).filter((m) => m && m.kind === 'image' && !m.hidden), own = L.filter((m) => m.category === c.id), mine = own.length ? own : L.filter((m) => fam.has(m.category));
  return (L.find((m) => m.id === c.cover) || mine.find((m) => m.forSite) || mine[0] || {}).id || '';
}

/** Every service under one, at any level. */
const descend = (cfg, c) => below(cfg, c).flatMap((k) => [k, ...descend(cfg, k)]);

/* ---------- what everything is made from ---------- */
function matter(cfg, brief) {
  const b = cleanBrief(cfg, brief), dress = (c) => ({ ...c, cover: coverOf(cfg, c) }), services = mainServices(cfg, b.root, b.depth).filter((c) => b.services.includes(c.id)).map(dress), creative = isCreative(b.depth === 'all' ? services : services.flatMap((c) => leafServices(cfg, c.id))), W = words(creative);
  const name = (path) => String(path).replace(/^.*\/|\.glb$/g, '');
  /* every service with a page: the ones chosen, and with 'tree' all those under them */
  const all = b.depth === 'tree' ? services.flatMap((c) => [c, ...descend(cfg, c).map(dress)]) : services;
  const models = all.map((c) => { const ref = b.level === 'none' ? '' : serviceModel(cfg, c.id), own = (cfg.media || []).find((m) => m && m.id === ref); return { c, model: ref, key: name(own ? own.path || '' : ref) }; });
  /* several companies: each with its services; one: nothing to split */
  const divs = b.root === ALL ? companies(cfg).map((root) => ({ root, services: services.filter((c) => (companyOf(cfg, c.id) || {}).id === root.id) })).filter((d) => d.services.length) : [];
  const first = [T(b.line.en, b.line.ar), ...divs.map((d) => tx(d.root.desc))], root = b.root === ALL ? { desc: T(first.map((x) => x.en).filter(Boolean).join('\n\n'), first.map((x) => x.ar).filter(Boolean).join('\n\n')) } : (cfg.categories || []).find((c) => c.id === b.root) || {};
  const mine = models.filter((x) => services.includes(x.c)), mixed = divs.length ? inTurn(divs.map((d) => mine.filter((x) => d.services.includes(x.c)))) : mine;
  const goal = { brief: btn(UI.start, go('start')), whatsapp: btn(UI.wa, { type: 'whatsapp', target: '' }), call: btn(UI.call, { type: 'call', target: '' }) }[b.goal];
  return { cfg, b, services, all, creative, W, models, mine: mixed, divs, goal, work: workPictures(cfg, b), facts: b.facts ? factsOf(cfg) : [], values: b.values ? valuesOf(cfg) : [], root };
}
const file = (n) => '3d-models/' + n + '.glb';
let N = 0;
const S = (type, o = {}) => ({ id: 'dvs-' + (++N).toString(36), ...clone(blankSection(type) || {}), type, eyebrow: '', ...clone(o) });

/* ---------- parts of a home page ---------- */
/** Openings: each needs something (3D, enough objects) and suits some styles. */
export const OPENINGS = [
  { id: 'change', label: 'One object that changes as you scroll', d3: true, styles: ['screen', 'show', 'street', 'press'], ok: (M) => story(M).length >= 3 && (!M.divs.length || M.creative) },
  { id: 'dots', label: 'Dots that gather into a word', d3: false, styles: ['screen', 'street', 'wall', 'cover', 'show', 'press'], ok: () => true },
  { id: 'room', label: 'A showroom you can turn', d3: true, styles: ['show', 'wall', 'cover', 'press'], ok: (M) => M.mine.filter((x) => x.model).length >= 3 },
  { id: 'giant', label: 'Giant words behind a 3D object', d3: true, styles: ['wall', 'street', 'press', 'show'], ok: (M) => M.mine.some((x) => x.model) },
  { id: 'cube', label: 'A turning cube of your services', d3: false, styles: ['screen'], ok: (M) => M.services.length >= 3 },
  { id: 'poster', label: 'A poster that breaks into your services', d3: false, styles: ['wall'], ok: (M) => M.services.length >= 3 },
  { id: 'magazine', label: 'A magazine cover', d3: false, styles: ['cover'], ok: () => true },
];
/** The services whose object has a line in the story, in the order of the story. */
const story = (M) => STORY.map((k) => M.mine.find((x) => x.key === k)).filter(Boolean);
function opening(M, id, r) {
  const { W, b, goal } = M, see = btn(UI.see, go('services')), line = b.line;
  if (id === 'change') {
    const L = story(M), want = L.length > 4 ? [L[0], ...L.slice(1, -1).filter((_, i, a) => i === Math.floor(a.length / 3) || i === Math.floor((2 * a.length) / 3)), L[L.length - 1]] : L;
    const loud = M.creative && !want.some((x) => x.key === 'agency-megaphone') ? [{ key: 'agency-megaphone', model: file('agency-megaphone') }] : [], all = [...want.slice(0, 4), ...loud];
    return S('turn3d', { kind: 'model', model: all[0].model, turns: all.length - 1, start: -28, tilt: 8, size: 1.05, stops: all.map((x, i) => ({ title: OBJECTS[x.key].stop[0], text: i || !has(line) ? OBJECTS[x.key].stop[1] : line, side: i % 2 ? 'end' : 'start', face: 'front', zoom: 1, model: i ? x.model : '', button: i === 0 ? goal : i === all.length - 1 ? see : btn('', NONE()) })) });
  }
  if (id === 'dots') { const [word, title] = pickOne(W.dots, r); return S('styleDots', { draw: 'word', word, title, text: line, button: goal, button2: see }); }
  if (id === 'room') return S('modelGallery', { title: pickOne(W.room, r), text: line, layout: 'under', source: 'pick', sway: true, tone: '', items: M.mine.filter((x) => x.model).slice(0, 10).map((x) => ({ model: x.model, title: x.c.label, text: x.c.text || '', service: x.c.id, button: btn(UI.more, go('svc-' + x.c.id)) })) });
  if (id === 'giant') { const x = M.creative ? { model: file('agency-megaphone') } : M.mine.find((m) => m.model); return S('modelHero', { title: pickOne(W.giant, r), text: line, layout: 'behind', decor: pickOne(['ribbons', 'rings'], r), model: x.model, sway: true, start: 10, size: 1.1, c1: b.colours[0], c2: b.colours[1], c3: b.colours[2], button: goal, button2: see }); }
  const type = { cube: 'screenOpen', poster: 'wallOpen', magazine: 'coverOpen' }[id];
  return S(type, { title: pickOne(W.open, r), text: line, ...(id === 'magazine' ? { word: b.name } : {}), ...(M.divs.length ? { mix: true } : {}), button: goal, button2: see, limit: id === 'magazine' ? 5 : 6 });
}
/** Ways to show the services: [type, settings, needs 3D]. */
const SERVICE_PARTS = {
  screen: [['screenServices', {}], ['screenDetail', { limit: 7 }], ['modelMenu', {}, true]], show: [['showServices', {}, true], ['showDetail', {}], ['styleReveal', {}]], wall: [['wallServices', {}], ['wallDetail', {}], ['modelMenu', {}, true]],
  street: [['streetList', {}], ['streetPanels', { limit: 7 }], ['modelMenu', {}, true]], cover: [['coverServices', {}], ['coverDetail', {}], ['styleSlides', { look: 'spread' }]], press: [['pressFan', {}], ['pressFollow', { limit: 7 }], ['modelMenu', {}, true]],
};
/** The styles a whole website can be made in. */
export const MAKER_STYLES = Object.keys(SERVICE_PARTS);
const steps = (M, fresh) => S('steps', { title: M.W.steps[0], text: '', items: M.W.steps[1].map(([title, text]) => ({ title, text })), cols: M.W.steps[1].length, fresh, freshPaint: 'own', freshA: M.b.colours[0], freshB: M.b.colours[2] || M.b.colours[0], freshC: M.b.colours[1] || M.b.colours[0] });
const numbers = (M) => (M.facts.length ? S('stats', { style: 'giant', items: M.facts }) : null);
const logoRow = (M) => (M.b.logos ? S('logoWall', { title: UI.logos, source: 'library', categories: [M.b.logos], cols: 5, height: 52, gray: false, fresh: 'tiles' }) : null);
const contact = (M, style, title = null, r = () => 0) => S(style + 'Contact', { title: title || pickOne(M.W.ask, r), text: M.W.askText, showWhatsapp: true, showCall: true, showEmail: false, showForm: true, form: 'contact' });
const workPart = (M, style, title) => (M.work.length >= WORK_MIN ? S(style === 'street' ? 'streetRoad' : style === 'press' ? 'pressSheets' : style + 'Work', { title, source: 'pick', names: false, photos: M.work.slice(0, WORK_MAX).map((m) => ({ media: m.id, caption: '' })) }) : null);

/* ---------- three home pages ---------- */
/**
 * Home pages that differ in style, opening and the way services are shown.
 * @param {any} cfg @param {any} brief @param {{ seed?: number, seen?: Set<string>, count?: number, ok?: (h: any) => boolean }} [o]
 * @returns {Array<{ key: string, style: string, open: string, services: number, order: number, steps: string, seed: number, name: string, say: string }>}
 */
export function makeHomes(cfg, brief, { seed = 1, seen = new Set(), count = 3, ok = () => true } = {}) {
  const M = matter(cfg, brief), r = seeded(seed), ids = M.b.style ? [M.b.style] : MAKER_STYLES, out = [];
  const score = (st) => FITS[st].filter((f) => M.b.feel.includes(f)).length, all = [];
  ids.forEach((style) => OPENINGS.filter((o) => o.styles.includes(style) && o.ok(M) && !(o.d3 && M.b.level === 'none')).forEach((o) => SERVICE_PARTS[style].forEach((p, services) => {
    if (p[2] && (M.b.level === 'none' || M.mine.filter((x) => x.model).length < 2)) return;
    if (M.b.level !== 'max' && o.d3 && p[2]) return; // "a little" = one 3D part on a page
    if (o.id === 'room' && p[2]) return; // the same objects twice in a row
    const key = [style, o.id, services].join('.'); if (seen.has(key) || !ok({ style, open: o.id, services })) return;
    all.push({ key, style, open: o.id, services, d3: !!p[2], w: score(style) * 0.5 + (M.b.level === 'max' ? (o.d3 ? 0.6 : 0) + (p[2] ? 0.3 : 0) : 0) + r() });
  })));
  all.sort((a, b) => b.w - a.w);
  const take = (test) => { const x = all.find((c) => !out.some((o) => o.key === c.key) && test(c)); if (x) out.push(x); return x; };
  while (out.length < count && all.length > out.length) take((c) => !out.some((o) => o.style === c.style || o.open === c.open || (o.d3 && c.d3))) || take((c) => !out.some((o) => o.style === c.style || o.open === c.open)) || take((c) => !out.some((o) => o.style === c.style)) || take((c) => !out.some((o) => o.open === c.open)) || take(() => true);
  return out.map((c, i) => ({ key: c.key, style: c.style, open: c.open, services: c.services, order: Math.floor(r() * 3), steps: pickOne(['bignum', 'stairs'], r), seed: seed * 7 + i + 1, name: styleOf(c.style).label, say: OPENINGS.find((o) => o.id === c.open).label + (out.slice(0, i).some((o) => o.style === c.style && o.open === c.open) ? ', with the services shown another way' : '') }));
}
/** Can this home page (one kept with a thumbs up) be made for this brief? */
export const homeFits = (cfg, brief, home) => makeHomes(cfg, brief, { count: 999 }).some((x) => x.key === home.key);
/** The services as one part, in one of the style's ways; several companies: a part each, under its own name. */
function serviceParts(M, st, n, title, r = () => 0) {
  if (M.divs.length < 2) return [servicePart(M, st, n, title, r, M.divs[0])];
  return M.divs.map((d) => servicePart(M, st, n, d.root.label, r, d));
}
function servicePart(M, st, n, title, r, d = { root: { id: M.b.root }, services: M.services }) {
  const [type, o] = SERVICE_PARTS[st][n] || SERVICE_PARTS[st][0];
  return S(type, { title, source: 'tree', category: d.root.id, limit: Math.min(12, Math.max(2, d.services.length)), ...o, ...(type === 'modelMenu' ? { flip: r() > 0.5 } : {}) });
}
function homeSections(M, home) {
  const r = seeded(home.seed), st = home.style, svc = serviceParts(M, st, home.services, pickOne(M.W.services, r), r);
  const mid = { work: workPart(M, st, M.W.work), steps: steps(M, home.steps), facts: numbers(M), logos: logoRow(M) };
  const order = [['work', 'steps', 'facts', 'logos'], ['facts', 'work', 'logos', 'steps'], ['steps', 'work', 'logos', 'facts']][home.order] || ['work', 'steps', 'facts', 'logos'];
  return [opening(M, home.open, r), ...svc, ...order.map((k) => mid[k]), contact(M, st, null, r)].filter(Boolean);
}

/* ---------- the pages ---------- */
/** What the About page can show between its opening and the contact part: { id, label, on, off (nothing real to show yet) }. */
const ABOUT = [['story', 'The longer story', true, (M) => paragraphs(M.root.desc).length > 1], ['values', 'Mission, vision and values', true, (M) => M.values.length > 0], ['numbers', 'Your numbers', true, (M) => M.facts.length > 0], ['services', 'What you do', false, () => true],
  ['steps', 'How you work, step by step', false, () => true], ['work', 'Pictures of your work', false, (M) => M.work.length >= WORK_MIN], ['logos', 'Client logos', true, (M) => !!M.b.logos], ['find', 'Where to find you', true, (M) => M.b.own && (M.cfg.branches || []).some((x) => x && !x.hidden)]];
const aboutParts = (M) => ABOUT.map(([id, label, on, ok]) => ({ id, label, on: on && ok(M), off: !ok(M) }));
/** The pages the site will have: { id, title, on, must, note }. */
export function planPages(cfg, brief) {
  const M = matter(cfg, brief);
  return [{ id: 'home', title: UI.home, on: true, must: true, note: 'The home page you picked.' }, { id: 'services', title: UI.services, on: true, must: true, note: 'All your services on one page.' },
    ...M.all.map((c) => ({ id: 'svc-' + c.id, title: tx(c.label), on: true, must: false, under: M.services.includes(c) ? '' : 'svc-' + c.parent, group: M.divs.length > 1 ? P((companyOf(cfg, c.id) || {}).label) : '', note: M.models.find((x) => x.c === c && OBJECTS[x.key]) ? 'Its own page, with an object to turn and points to tap.' : 'Its own page.' })),
    { id: 'work', title: UI.work, on: M.work.length >= WORK_MIN, must: false, off: M.work.length < WORK_MIN, note: M.work.length >= WORK_MIN ? M.work.length + ' pictures of real work.' : 'Left out until there are at least three pictures of real work.' },
    { id: 'about', title: UI.about, on: true, must: false, note: 'Opens with who you are and ends with how to reach you. Choose what comes between.', parts: aboutParts(M) },
    { id: 'articles', title: T('Articles', 'مقالات'), on: false, must: false, note: 'A blog page, and the three latest on the home page. Tick it when articles are coming; the Content plan can add it later too.' },
    { id: 'start', title: UI.start, on: true, must: true, note: 'The project brief form, WhatsApp and call.' }];
}
/** Parts that were left out because there is nothing real to put in them yet. */
export function leftOut(cfg, brief) {
  const M = matter(cfg, brief), out = [];
  if (!has(M.b.line)) out.push('The line about the site: it is empty, so the home and About pages open without it. Write it in question 1.');
  if (M.work.length < WORK_MIN) out.push('Work: no pictures of real work were named.'); if (!M.facts.length) out.push('Numbers: the site has no figures to use.'); if (!M.values.length) out.push('Mission and values: none written on the site.'); if (!M.b.logos) out.push('Client logos: none chosen.');
  const bare = M.all.filter((c) => !has(c.text) && !has(c.desc)); if (bare.length) out.push('No text yet for: ' + bare.map((c) => P(c.label)).join(', ') + '.');
  return out;
}
const paragraphs = (v) => { const a = tx(v), cut = (s) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean), en = cut(a.en), ar = cut(a.ar); return Array.from({ length: Math.max(en.length, ar.length) }, (_, i) => T(en[i] || '', ar[i] || '')); };
function servicePage(M, style, c) {
  const x = M.models.find((m) => m.c === c), O = OBJECTS[x.key], text = has(c.text) ? c.text : paragraphs(c.desc)[0] || '', body = paragraphs(c.desc)[0], out = [], pic = (M.cfg.media || []).some((m) => m && m.id === c.cover) ? c.cover : '';
  /* pages take turns: the picture's side, the first colour, and pictures or 3D objects for the services beside it */
  const div = M.divs.find((d) => d.services.includes(c)), row = M.services.includes(c) ? (div ? div.services : M.services) : M.all.filter((x) => x.parent === c.parent), at = row.indexOf(c), kids = M.b.depth === 'all' ? [] : below(M.cfg, c), ink = M.b.colours.filter(Boolean), mine = ink.map((_, i) => ink[(i + at) % ink.length]);
  const ask = M.b.goal === 'brief' ? btn(UI.start, { ...go('start'), brief: { services: [c.id] } }) : M.goal;
  if (O) out.push(S('modelTour', { title: c.label, text, model: x.model, sway: true, spin: true, points: O.points.map((p) => ({ ...p, button: btn('', NONE()) })), tone: '' }));
  else if (x.model) out.push(S('modelHero', { title: c.label, text, layout: 'side', model: x.model, sway: true, button: ask }));
  else out.push(S(style + (style === 'street' ? 'Hero' : 'Intro'), { title: c.label, text, media: pic, button: ask }));
  if (body && has(body) && P(body) !== P(text)) out.push(S('imageText', { title: '', text: body, media: pic, side: at % 2 ? 'left' : 'right', bullets: [], button: ask, fresh: pic ? 'layer' : '', freshPaint: 'own', freshA: mine[0], freshB: mine[1 % mine.length], freshC: mine[2 % mine.length] }));
  if (kids.length) out.push(S('services', { title: UI.includes, source: 'tree', category: c.id, layout: 'cards', levels: 1, direct: true, noHead: true, linkTo: 'page' })); // its services, without the group's own name again
  const near = row.filter((o) => o !== c), next = [...near.slice(at), ...near.slice(0, at)].slice(0, 3), pics = next.every((o) => o.cover);
  const stands = next.map((o) => M.models.find((m) => m.c === o)).filter((m) => m && m.model);
  if (M.b.level === 'max' && at % 2 && stands.length >= 3) out.push(S('modelGallery', { title: M.W.others, text: '', layout: 'under', source: 'pick', sway: true, tone: '', items: stands.map((m) => ({ model: m.model, title: m.c.label, text: m.c.text || '', service: m.c.id, button: btn(UI.more, go('svc-' + m.c.id)) })) }));
  else if (next.length > 1 || (next.length && M.b.depth === 'all')) out.push(S('cards', { title: M.W.others, cols: next.length, fresh: pics ? 'posters' : 'solid', freshPaint: 'own', freshA: M.b.colours[0], freshB: M.b.colours[2] || M.b.colours[0], freshC: M.b.colours[1] || M.b.colours[0], items: next.map((o) => ({ media: pics ? o.cover : '', icon: o.icon || '', kicker: '', title: o.label, text: '', tag: '', whole: true, button: btn(UI.more, go('svc-' + o.id)) })) }));
  out.push(contact(M, style, M.W.svcAsk)); return out;
}
const MENU_MAX = 14;
const PAGES = {
  services: (M, st) => [...(M.divs.length > 1 ? M.divs : [M.divs[0] || { root: { id: M.b.root }, services: M.services }]).map((d, i, L) => { const title = L.length > 1 ? d.root.label : M.W.all;
    /* the list of objects holds MENU_MAX; with more services a plain list shows them all */
    return M.b.level !== 'none' && d.services.length <= MENU_MAX && M.mine.filter((x) => x.model && d.services.includes(x.c)).length >= 2 ? S('modelMenu', { title, text: '', source: 'tree', category: d.root.id, limit: MENU_MAX, flip: i % 2 === 1 }) : S('services', { title, source: 'tree', category: d.root.id, layout: 'columns', levels: '1', linkTo: 'page', fresh: 'bold' }); }), steps(M, 'bignum'), contact(M, st)],
  work: (M, st) => [workPart(M, st, M.W.work), M.work.length >= 4 && M.b.level !== 'none' ? S('styleScreens', { title: '', computer: M.work[0].id, tablet: M.work[1].id, phone: M.work[2].id, roll: false, layout: '' }) : null, logoRow(M), contact(M, st)],
  about: (M, st, plan) => { const L = paragraphs(M.root.desc), first = L[0] || M.b.line, booth = M.b.level !== 'none' && (M.creative || M.mine.some((x) => x.model)), on = new Set(((plan && plan.parts) || aboutParts(M)).filter((x) => x.on && !x.off).map((x) => x.id));
    const own = { story: () => (L.length > 1 ? S('imageText', { title: '', text: T(L.slice(1).map((x) => x.en).filter(Boolean).join('\n\n'), L.slice(1).map((x) => x.ar).filter(Boolean).join('\n\n')), media: '', bullets: [], button: btn('', NONE()) }) : null),
      values: () => (M.values.length ? S(st === 'street' ? 'wallCards' : st + 'Cards', { title: M.W.values, items: M.values.map((v) => ({ ...v, media: '', noPic: true, button: btn('', NONE()) })) }) : null), numbers: () => numbers(M),
      services: () => serviceParts(M, st, 0, M.W.all), steps: () => steps(M, 'bignum'), work: () => workPart(M, st, M.W.work), logos: () => logoRow(M), find: () => (M.b.own && (M.cfg.branches || []).some((x) => x && !x.hidden) ? S('branches', { title: UI.find }) : null) };
    return [booth ? S('modelHero', { title: M.W.about, text: first, layout: 'side', model: file(M.creative ? 'agency-speech-bubble' : 'curved-popup-backdrop'), sway: true, start: -20, decor: 'none', button: M.goal }) : S(st + (st === 'street' ? 'Hero' : 'Intro'), { title: M.W.about, text: first, button: M.goal }),
      ...ABOUT.filter(([id]) => on.has(id)).flatMap(([id]) => own[id]()), contact(M, st)]; },
  start: (M, st) => [S('brief', { eyebrow: '', title: M.W.ask[0], text: M.W.askText, services: M.services.map((c) => c.id), anchor: 'brief' }), S(st + 'Contact', { title: T('Or just talk to us', 'أو تحدّث معنا'), text: '', showForm: false, showWhatsapp: true, showCall: true, showEmail: false })],
};

/* ---------- the whole site ---------- */
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** The brief's colours on a site: one dark (or white) ground and up to three strong colours. */
export function paint(theme, b, style) {
  const [c1, c2, c3] = b.colours, pop = c3 || c1, dark = mix(c1, '#05070d', 0.86), paper = b.dark ? dark : '#ffffff';
  theme.accent = pop; theme.ink = dark; theme.panel = mix(dark, c1, 0.22); theme.fg = '#eef3fa'; theme.heading = '#ffffff'; theme.header = { ...(theme.header || {}), bg: dark, text: '', link: '', accent: '' };
  /* sizes and weights set for the other site's pages do not suit these openings: back to as designed (its fonts and Arabic font stay) */
  theme.type = { ...(theme.type || {}), titleSize: 1, headingSize: 1, subSize: 1, bodySize: 1, titleWeight: 700, headingWeight: 700, scale: { ...((theme.type || {}).scale || {}), preset: '' } };
  theme.sections = { ...(theme.sections || {}), bg: dark, titleSize: 1, subSize: 1, pad: 1, width: 1240 }; theme.light = { ...(theme.light || {}), ink: '#ffffff', panel: mix('#ffffff', c1, 0.07), fg: dark, heading: dark, accent: c1, sectionBg: '#ffffff', headerBg: '#ffffff' };
  theme.swatches = [['Main colour', c1], ['Second colour', c2], ['Third colour', c3], ['Dark', dark]].filter((x) => x[1]).map(([name, h]) => ({ name, hex: h }));
  STYLES.forEach((s) => { theme[s.id] = { ...(isObj(theme[s.id]) ? theme[s.id] : {}), pop, paper, deep: b.dark ? mix(dark, c1, 0.14) : dark, ground: c1, ...(s.id === 'wall' && c2 ? { extra: c2 } : {}), font: s.id === style ? '' : (theme[s.id] || {}).font || '' }; });
  theme.mood = ''; delete theme.paletteBase; delete theme.paletteTune; return theme;
}
/** Every id named anywhere in a tree of settings. */
function named(v, ids, out = new Set()) { if (typeof v === 'string') { if (ids.has(v)) out.add(v); } else if (Array.isArray(v)) v.forEach((x) => named(x, ids, out)); else if (isObj(v)) Object.values(v).forEach((x) => named(x, ids, out)); return out; }

/**
 * The settings of the new site.
 * @param {any} cfg the site it is made from (not changed)
 * @param {any} brief
 * @param {any} home one of makeHomes()
 * @param {{ pages?: Array<{ id: string, title?: any, on?: boolean }>, only?: string[], uid?: () => string }} [o] pages: planPages() with the editor's ticks and names; only: just these pages (previews)
 */
export function buildWebsite(cfg, brief, home, { pages = null, only = null, uid = null } = {}) {
  const M = matter(cfg, brief), { b } = M, plan = (pages || planPages(cfg, b)).filter((p) => p.on !== false && (p.id !== 'work' || M.work.length >= WORK_MIN)), on = new Set(plan.map((p) => p.id)), st = home.style;
  const out = clone({ ...cfg, pages: [], modals: [], flows: [], posts: [], products: [], needs: [], blocks: [], campaigns: [], adCarousels: [], catalogues: [], surpriseRefs: [], libIgnore: [], catMoved: {}, styles: [], media: [], davinci: { sections: [], styles: [], no: ((cfg.davinci || {}).no) || [] } }); // the same taste: thumbs down stay down there too
  const makePage = (p) => { const list = p.id === 'home' ? homeSections(M, home) : p.id.startsWith('svc-') ? servicePage(M, st, M.all.find((c) => 'svc-' + c.id === p.id)) : PAGES[p.id](M, st, p);
    const pg = { id: p.id, title: tx(p.title), nav: ['home', 'services', 'work', 'about'].includes(p.id), layout: 'cinematic', sections: list.filter(Boolean), ...(p.id.startsWith('svc-') ? { parent: p.under && on.has(p.under) ? p.under : 'services', category: p.id.slice(4) } : {}) };
    applyPageTheme(pg, st); pg.deco = { ...(pg.deco || {}), btnLook: 'solid' }; return pg; };
  out.pages = plan.filter((p) => p.id !== 'articles' && (!only || only.includes(p.id))).map(makePage);
  /* the blog page, and the latest articles on Home (they show once there is one) */
  const blogRow = !only && plan.find((p) => p.id === 'articles');
  if (blogRow) { const made = addBlog(out, uid || undefined), pg = out.pages.find((p) => p.id === made.id); if (pg) { pg.title = tx(blogRow.title); pg.sections = [{ ...pg.sections[0], title: tx(blogRow.title) }, contact(M, st)]; applyPageTheme(pg, st); pg.deco = { ...(pg.deco || {}), btnLook: 'solid' }; } }
  /* its own services tree: the company, then its services straight under it */
  const asRoot = (c) => { const x = { ...clone(c), parent: undefined, kind: 'service', page: 'services' }; delete x.parent; return x; };
  const roots = M.divs.length ? M.divs.map((d) => asRoot(d.root)) : [asRoot(M.root)], root = roots[0], rootOf = (id) => (M.divs.length ? (companyOf(cfg, id) || root).id : root.id);
  const mineCat = (c, up = rootOf(c.id)) => { const x = { ...clone(c), parent: up }; delete x.hideDesc; delete x.page; delete x.opens; if (on.has('svc-' + c.id)) { x.page = 'svc-' + c.id; x.opens = 'page'; } return x; };
  const lone = M.services.length === 1 && M.services[0].id === b.root;
  out.categories = [...roots, ...(lone ? [] : M.services.flatMap((c) => [mineCat(c), ...(b.depth === 'all' ? [] : descend(cfg, c).map((k) => mineCat(k, k.parent)))])), ...clone((cfg.categories || []).filter((c) => c && c.kind !== 'service' && !c.parent && (['backgrounds', '3d-models', 'unclassified', 'voiceover', b.logos].includes(c.id))))];
  if (!out.categories.some((c) => c.id === '3d-models') && b.level !== 'none') out.categories.push({ id: '3d-models', label: '3D models' });
  /* links to pages that were left out: the service opens as a pop-up, any other goes to the services page */
  const fix = (v) => { if (Array.isArray(v)) v.forEach(fix); else if (isObj(v)) { if (v.type === 'page' && v.target && !on.has(v.target)) { if (String(v.target).startsWith('svc-')) { v.type = 'modal'; v.target = '_svc-' + v.target.slice(4); } else v.target = 'services'; } Object.values(v).forEach(fix); } };
  fix(out.pages);
  /* site: name, contact, menu, colours */
  const same = b.own; out.site = { ...out.site, brand: b.name, homePage: 'home', cta: M.goal, languages: b.languages, defaultLang: b.languages === 'both' ? b.defaultLang : b.languages, showNumbers: false, showStudioLink: false,
    footer: T('© ' + new Date().getFullYear() + ' ' + (b.name.en || b.name.ar), b.name.ar ? '© ' + b.name.ar + ' ' + new Date().getFullYear() : ''), seo: { ...(isObj(out.site.seo) ? out.site.seo : {}), siteUrl: '', image: '', pages: {}, description: b.line }, quoteAsk: { ...(out.site.quoteAsk || {}), page: 'start', off: false }, kit: { from: 'da-vinci', type: 'davinci', made: new Date().toISOString().slice(0, 10), placeholders: false, home: home.key } };
  if (!same) { out.branches = []; out.site.contact = { phone: '', whatsapp: '', email: '' }; out.site.quoteEmail = ''; out.site.logoMode = 'text'; out.site.logo = ''; out.site.logoLight = ''; if (isObj(out.waButton)) out.waButton = { ...out.waButton, show: false, number: '' }; }
  /* an agency's own site leaves out the print shop's address, when it has another */
  if (same && M.creative) { const print = (x) => /print|طباع|مطبع/i.test([tx(x.what).en, tx(x.what).ar, tx(x.title).en, tx(x.title).ar].join(' ')), L = (out.branches || []).filter((x) => x && !print(x)); if (L.some((x) => !x.hidden)) out.branches = L; }
  if (isObj(out.waButton) && same) out.waButton.message = T('Hello ' + (b.name.en || b.name.ar), b.name.ar ? 'مرحباً ' + b.name.ar : '');
  if (isObj(out.bottomBar) && Array.isArray(out.bottomBar.items)) out.bottomBar.items = out.bottomBar.items.filter((it) => !(it && it.action && (it.action.type === 'modal' || it.action.type === 'flow' || (it.action.type === 'page' && !on.has(it.action.target)) || (!same && ['call', 'whatsapp', 'email'].includes(it.action.type)))));
  out.theme = paint(out.theme || {}, b, st); out.colorMode = { ...(out.colorMode || {}), default: b.dark ? 'dark' : 'light', toggle: true };
  if (isObj(out.motion)) out.motion = { ...out.motion, level: 'standard', pageChange: { ...(out.motion.pageChange || {}), plate1: b.colours[0], plate2: b.colours[1] || b.colours[0] } };
  if (isObj(out.loader)) out.loader = { ...out.loader, text: P(b.name).toUpperCase().slice(0, 24) };
  /* its own company fact sheet: part of this company keeps the sheet, another company starts with what the brief says */
  out.company = { ...sheetBlanks(), ...(same ? clone(cfg.company || {}) : {}), audience: P(b.audience) || (same ? sheetOf(cfg).audience : ''), ...(same && P(b.name) === P((cfg.site || {}).brand) ? {} : { short: T(''), what: tx(b.line) }) };
  if (!same) out.site.facts = factBlanks();
  if (isObj(out.ai)) out.ai = { ...out.ai, brand: [P(b.name) + '. ' + P(b.line), has(b.audience) ? 'For: ' + P(b.audience) + '.' : '', b.note].filter(Boolean).join('\n'), refs: [] };
  /* its own Library: what the pages show, the pictures of its services, its logos and the scenes */
  const cats = new Set(out.categories.map((c) => c.id)), src = (cfg.media || []).filter(Boolean), byId = new Set(src.map((m) => m.id)), used = named([out.pages, out.categories, out.site, out.theme, out.loader], byId);
  const inside = new Set(b.root === ALL ? roots.flatMap((c) => [...catFamily(cfg, c.id)]) : b.root ? [...catFamily(cfg, b.root)] : []);
  out.media = clone(src.filter((m) => used.has(m.id) || m.kind === 'scene' || (cats.has(m.category) && (inside.has(m.category) || m.category === b.logos)))).map((m) => (cats.has(m.category) ? m : { ...m, category: inside.has(m.category) ? rootOf(m.category) : 'unclassified' }));
  if (!cats.has('unclassified')) out.categories.push({ id: 'unclassified', label: 'Unclassified' });
  /* the 3D models it uses become items of its Library, so their artwork can be changed there */
  if (uid) { const settle = (v) => { if (Array.isArray(v)) v.forEach(settle); else if (isObj(v)) { if (typeof v.model === 'string' && readyModel(v.model)) { let m = out.media.find((x) => x.path === v.model); if (!m) { m = readyItem(readyModel(v.model), uid()); out.media.push(m); } v.model = m.id; } Object.values(v).forEach(settle); } }; settle(out.pages); }
  /* the pages keep following their service: a new name, text or picture there shows on its page too */
  out.pages.forEach((p) => { if (p.category) adoptService(out, p, p.category); });
  return out;
}
