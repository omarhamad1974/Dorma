/* ================= DA VINCI · KEEPING WHAT YOU LIKE (pure) =================
   Thumbs up turns any design into a template of this site (cfg.davinci):
     sections  new layouts ({ spec }, davinci.js) and mixes ({ mix }: a section, a carousel or a flow made of ordinary parts)
     styles    page styles (davincistyle.js)
     pages     whole pages ({ mix })
     popups    looks of a pop-up ({ look })
     homes     home pages of the website maker ({ home })
     videos    looks of a video ({ video }, videolooks.js)
   A template keeps the look. Its words and pictures come from the service it is used for: pourMix() fills it from the
   page's category, as pour() does for the new layouts. Without a category it keeps the words it was liked with.
   A flow liked on a page also joins the looks for flows, a section the looks for sections (restyle.js), a pop-up the looks
   for pop-ups. No DOM. Tested in tests/davincikeep.test.ts. */
import { makeSection, makeFlow, makeCarousel, mixSig, NAME } from './surprise';
import { restyle, restyleFlow, lookOf } from './restyle';
import { LOOK_KEYS } from './pagetools';
import { keepDesign } from './davinci';
import { keepStyle } from './davincistyle';
import { modelForWords } from './modelsections';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => (isObj(v) ? !!(v.en || v.ar) : !!v);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const KEPT = ['sections', 'styles', 'pages', 'popups', 'homes', 'videos'];
const shelf = (cfg, k) => { const o = isObj(cfg.davinci) ? cfg.davinci : (cfg.davinci = {}); if (!Array.isArray(o[k])) o[k] = []; return o[k]; };
const read = (cfg, k) => ((cfg && isObj(cfg.davinci) && Array.isArray(cfg.davinci[k]) && cfg.davinci[k]) || []).filter((x) => isObj(x) && x.id);
const nameFor = (list, name) => { const all = String(name || '').replace(/\s+/g, ' ').trim(), base = (all.length > 48 ? all.slice(0, 48).replace(/[\s,.:;·-]+\S*$/, '') : all) || 'Da Vinci design'; let n = base, k = 2; while (list.some((x) => x && x.name === n)) n = base + ' ' + k++; return n; };

/** What a whole page wears (its page theme, pagethemes.js). */
const wears = (p) => Object.fromEntries(['pageTheme', 'skin', 'rhythm', 'deco', 'backdrop', 'motionLevel'].filter((k) => p[k] !== undefined).map((k) => [k, clone(p[k])]));
const mixOk = (m) => isObj(m) && (m.kind === 'page' ? isObj(m.page) && Array.isArray(m.page.sections) && m.page.sections.length > 0 : m.kind === 'flow' ? isObj(m.flow) && Array.isArray(m.flow.items) : isObj(m.section) && !!m.section.type);
/** Kept mixes: sections, carousels and flows. */
export const myMixes = (cfg) => read(cfg, 'sections').filter((x) => mixOk(x.mix));
export const myPages = (cfg) => read(cfg, 'pages').filter((x) => mixOk(x.mix));
export const myPopups = (cfg) => read(cfg, 'popups').filter((x) => isObj(x.look));
export const myHomes = (cfg) => read(cfg, 'homes').filter((x) => isObj(x.home) && x.home.style && x.home.open);
export const mixById = (cfg, id) => [...myMixes(cfg), ...myPages(cfg)].find((x) => x.id === id) || null;

const lookFp = (m) => (m.kind === 'page' ? m.page.sections.map(mixSig).join('/') : m.kind === 'flow' ? JSON.stringify([m.flow.design, m.flow.look, m.flow.size, m.flow.separator, m.flow.display, m.flow.anim, m.flow.items.map((x) => x.kind)]) : mixSig(m.section) + JSON.stringify(lookOf(m.section)));
function put(cfg, k, same, e, uid) {
  const L = shelf(cfg, k), old = L.find((x) => isObj(x) && same(x)); if (old) return old;
  const x = { id: uid('dv'), name: nameFor(L, e.name), say: String(e.say || '').slice(0, 160), by: ['ai', 'claude'].includes(e.by) ? e.by : 'rules', at: new Date().toISOString(), ...e.data }; L.push(x); return x;
}
/** Keeps a mix (one result of surprise.js, or a part of a page: { kind, section | flow, flows }). */
export function keepMix(cfg, d, uid) {
  const m = clone(d.mix), mix = { kind: m.kind === 'block' ? 'section' : m.kind, flows: m.flows || [] };
  if (mix.kind === 'page') mix.page = { title: m.page.title, category: m.page.category || '', sections: m.page.sections, ...wears(m.page) }; else if (mix.kind === 'flow') { mix.flow = m.flow; if (m.strip) mix.strip = m.strip; } else mix.section = m.section; 
  if (mix.kind === 'section' && m.job) mix.job = m.job; if (m.fam) { mix.fam = m.fam; mix.idea = m.idea; } // "Make three" offers it again for the same job, and nothing of the same family beside it
  [mix.section, ...((mix.page && mix.page.sections) || [])].forEach((s) => { if (s) ['std', 'was', 'hidden', 'anchor', 'name'].forEach((k) => delete s[k]); });
  if (!mixOk(mix)) return null; const fp = lookFp(mix);
  return put(cfg, mix.kind === 'page' ? 'pages' : 'sections', (x) => mixOk(x.mix) && x.mix.kind === mix.kind && lookFp(x.mix) === fp, { ...d, data: { mix } }, uid);
}
export const keepPopup = (cfg, d, uid) => put(cfg, 'popups', (x) => JSON.stringify(x.look) === JSON.stringify(d.look), { ...d, data: { look: clone(d.look) } }, uid);
export const keepHome = (cfg, d, uid) => put(cfg, 'homes', (x) => isObj(x.home) && x.home.key === d.home.key && x.home.order === d.home.order, { ...d, data: { home: clone(d.home) } }, uid);

export const keepVideo = (cfg, d, uid) => { const { id, hint, by, mine, name, ...look } = d.video, fp = (s) => ['layout', 'anim', 'motion', 'textAnim', 'style'].map((k) => s[k]).join('|'); return put(cfg, 'videos', (x) => isObj(x.video) && isObj(x.video.set) && fp(x.video.set) === fp(look.set), { ...d, data: { video: clone(look) } }, uid); };

/** Thumbs up, for every kind of design: { spec } | { style } | { mix } | { look } (pop-up) | { home }. Returns { id, name, where }. */
export function keepLiked(cfg, d, uid) {
  const e = d.video ? keepVideo(cfg, d, uid) : d.spec ? keepDesign(cfg, d, uid) : d.style ? keepStyle(cfg, d, uid) : d.mix ? keepMix(cfg, d, uid) : d.home ? keepHome(cfg, d, uid) : d.look ? keepPopup(cfg, d, uid) : null; if (!e) return null;
  const where = d.video ? 'Video templates, Video maker and Make a post' : d.style ? 'Page theme on any page' : d.home ? 'Make a whole website, “Show the ones you liked”' : d.look ? 'Da Vinci on any pop-up' : d.mix && d.mix.kind === 'page' ? 'New page, “A page you liked”' : '＋ Add section, under Made by Da Vinci';
  return { id: e.id, name: e.name, where };
}
/** Every template kept here, in any list: rename and remove. */
export const allKept = (cfg) => KEPT.flatMap((k) => read(cfg, k));
export function renameLiked(cfg, id, name) { const e = allKept(cfg).find((x) => x.id === id), n = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (e && n) e.name = n; return !!(e && n); }
export function removeLiked(cfg, id) { let gone = false; KEPT.forEach((k) => { const L = read(cfg, k); if (L.some((x) => x.id === id)) { cfg.davinci[k] = cfg.davinci[k].filter((x) => !x || x.id !== id); gone = true; } }); return gone; }

/* ---------- filled from a service ---------- */
/** Section kinds the studio can write from a service by itself. */
const WRITES = (t) => !!NAME[t] && t !== 'flowStrip';
const line = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));
const HEADS = ['eyebrow', 'title', 'text'];
/** A kind made for a page's own look (site styles, print effects…): its words, pictures and services change, the rest stays. */
function plainFill(s, M) {
  const x = clone(s), text = 'lede' in x && !('text' in x) ? 'lede' : 'text';
  HEADS.forEach((k) => { const key = k === 'text' ? text : k; if (key in x && M[k]) x[key] = clone(M[k]); });
  if (typeof x.media === 'string' && x.media) x.media = M.media[0] || '';
  if ('category' in x || x.source === 'tree') x.category = M.catId;
  if (Array.isArray(x.categories)) x.categories = [M.catId];
  if (x.source !== 'tree' && Array.isArray(x.items) && x.items.length && M.items.length > 1) { const it = x.items[0]; x.items = M.items.slice(0, 8).map((m) => ({ ...clone(it), title: clone(m.title), text: clone(m.text || ''), ...('media' in it ? { media: m.media || '' } : {}), ...('icon' in it ? { icon: m.icon || '' } : {}), ...('model' in it ? { model: modelForWords(line(m.title)) || it.model, service: '' } : {}), ...(isObj(it.button) ? { button: { ...clone(it.button), action: clone(m.action) } } : 'action' in it ? { action: clone(m.action) } : {}) })); }
  if (Array.isArray(x.photos) && x.photos.length && M.media.length) x.photos = M.media.slice(0, 12).map((media) => ({ media, caption: '' }));
  return x;
}
function fillSection(s, M, o, flows) {
  if (s.type === 'flowStrip') return plainFill(s, M);
  if (s.type !== 'heroCarousel' && !WRITES(s.type)) return plainFill(s, M);
  const got = [], made = s.type === 'heroCarousel' ? makeCarousel(M, { rng: o.rng, uid: o.uid, withFlow: false, level: 'tidy' }).section : makeSection(M, s.type, { rng: o.rng, types: o.types, uid: o.uid, level: 'wow', flows: got });
  if (made.type !== s.type) return plainFill(s, M);
  const x = restyle(made, s.type, lookOf(s)); LOOK_KEYS.forEach((k) => { if (s[k] !== undefined) x[k] = clone(s[k]); else delete x[k]; });
  if ('cols' in made) x.cols = made.cols; // as many columns as this service has things to show
  ['flowUnder', 'ctaBlock', 'arrange'].forEach((k) => { if (s[k]) x[k] = clone(s[k]); else delete x[k]; });
  if (x.ctaBlock && M.button) x.ctaBlock.button = clone(M.button);
  if (s.type === 'heroCarousel' && s.flowId) x.flowId = s.flowId;
  flows.push(...got); return x;
}
/**
 * A kept mix ready to use: new ids, and the words and pictures of M (matter() of a category) when there is one.
 * The answer is a mix again, so surpriseScene() shows it and useSurprise() adds it.
 * @param {any} e @param {any} M @param {{ uid: any, types?: any, rng?: () => number }} o @returns {any}
 */
export function pourMix(e, M, { uid, types = null, rng = Math.random }) {
  const m = clone(e.mix), fill = !!(M && M.from === 'category'), o = { uid, types, rng }, map = {}, flows = [];
  const newFlow = (f) => { const id = uid('f'); map[f.id] = id; const x = fill ? restyleFlow(makeFlow(M, { rng, uid, level: 'tidy' }), { size: f.size, separator: f.separator, design: f.design || 'row', look: f.look || '', anim: f.anim }) : f; if (fill) x.display = f.display || 'row'; x.id = id; return x; };
  const old = [...(m.flows || [])]; if (m.kind === 'flow' && !old.some((f) => f.id === m.flow.id)) old.push(m.flow);
  const made = old.map(newFlow), one = (s) => { const x = fill ? fillSection(s, M, o, flows) : s; x.id = uid('s'); return x; };
  const out = { kind: m.kind, label: e.name, sub: e.say || '', sig: e.id, flows: [], ...(m.fam ? { fam: m.fam, idea: m.idea } : {}) };
  if (m.kind === 'page') out.page = { nav: false, layout: 'cinematic', title: clone(fill ? M.title : m.page.title), category: fill ? M.catId : m.page.category || '', ...wears(m.page), sections: m.page.sections.map(one) };
  else if (m.kind === 'flow') { out.flow = made.find((f) => f.id === map[m.flow.id]); if (m.strip) out.strip = { ...clone(m.strip), ...(fill && has(m.strip.title) ? { title: clone(M.title) } : {}) }; } else out.section = one(m.section);
  /* flows it points at by their new names; the ones nothing opens are left out */
  const body = m.kind === 'page' ? 'page' : 'section', all = [...made, ...flows];
  const turn = (v) => { if (Array.isArray(v)) v.forEach(turn); else if (isObj(v)) Object.keys(v).forEach((k) => { if (typeof v[k] === 'string' && map[v[k]]) v[k] = map[v[k]]; else turn(v[k]); }); };
  if (out[body]) { turn(out[body]); const text = JSON.stringify(out[body]); out.flows = all.filter((f) => text.includes('"' + f.id + '"')); } else out.flows = [out.flow];
  return out;
}
