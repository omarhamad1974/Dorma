/* ================= REFERENCE FINDER (pure) =================
   Pages proposed as writing references for a service or a Library folder; the editor ticks the ones to keep and they
   join c.ref.links (svcrefs.js), where they are only read by later AI writing and never pasted.
   A proposal comes from: 'ai' (ai-write findRefs: pages the free AI knows, each one opened there), 'wiki' (Wikipedia's own search,
   from the browser, no AI), or 'file' (a request answered outside by Claude or ChatGPT, which can search the web).
   Google's free web search is NOT used: its terms don't allow collecting links from it. UI: reffinderui.js. */
import { MAX_LINKS, cleanRef, hostOf, hasRef, matchEntries, serviceCats, splitHeading } from './svcrefs.js';
import { catChain, labelOf } from './libcats.js';
import { companyFor } from './factsheet.js';
import { cleanUrls } from '../../supabase/functions/ai-write/prompt';
import { urlKey } from '../../supabase/functions/ai-write/urlkey';

const str = (v) => (typeof v === 'string' ? v : '');
const line = (v, n = 240) => str(v).replace(/\s+/g, ' ').trim().slice(0, n);
export const FROM = { ai: 'Free AI', wiki: 'Wikipedia', file: 'Your file' };
export const MAX_SHOWN = 24;
/** Words of a service in one language, from its label. */
const nameIn = (c, l) => { const v = c && c.label; return line(typeof v === 'string' ? (l === 'en' ? v : '') : (v || {})[l], 120); };
const keptLinks = (c) => (cleanRef(c && c.ref) || { links: [] }).links;

/** One proposal, tidied; null when its address can't be used. ok: true opened, false did not, null not tried. */
export function cleanFound(x, from) {
  const url = cleanUrls([x && x.url], 1)[0]; if (!url) return null;
  const f = FROM[from || (x && x.from)] ? from || x.from : 'file';
  return { url, title: line(x.title, 160), why: line(x.why), publisher: line(x.publisher, 80), from: f, ok: typeof x.ok === 'boolean' ? x.ok : null, note: line(x.note, 120), on: x.on === true };
}
/** New proposals added to a service's list: once each, none it already keeps. A later, opened copy replaces one not tried. */
export function joinFound(c, have, more) {
  const kept = new Set(keptLinks(c).map((l) => urlKey(l.url))), out = [];
  [...(have || []), ...(more || [])].forEach((x) => {
    const f = cleanFound(x); if (!f || kept.has(urlKey(f.url))) return;
    const i = out.findIndex((o) => urlKey(o.url) === urlKey(f.url));
    if (i < 0) out.push(f); else if (out[i].ok == null && f.ok != null) out[i] = { ...f, on: out[i].on, why: out[i].why || f.why, title: f.title || out[i].title, from: out[i].from };
  });
  return out.slice(0, MAX_SHOWN);
}
/** Room left for links. */
export const roomFor = (c) => Math.max(0, MAX_LINKS - keptLinks(c).length);
/** Keeps the ticked ones as links of the service. Returns { added, left (ticked but no room), undo }. */
export function keepFound(c, list) {
  const was = c.ref, have = new Set(keptLinks(c).map((l) => urlKey(l.url)));
  const ticked = list.filter((x) => x.on && !have.has(urlKey(x.url))), take = ticked.slice(0, roomFor(c));
  if (take.length) {
    const base = was && typeof was === 'object' ? was : { brief: '', links: [], notes: '' };
    c.ref = { ...base, links: [...keptLinks(c), ...take.map((x) => ({ url: x.url, label: x.title || x.publisher || hostOf(x.url) }))] };
  }
  return { added: take.length, left: ticked.length - take.length, undo: () => { if (was === undefined) delete c.ref; else c.ref = was; } };
}

/* ---------- asking ---------- */
/** The request to the free AI for one service or folder. */
export function findRequest(cfg, c, { order, model } = {}) {
  const r = cleanRef(c.ref) || { brief: '', links: [] };
  const up = catChain(cfg, c.id).filter((x) => x !== c).map((x) => labelOf(x)).filter(Boolean);
  return { action: 'findRefs', name: { en: nameIn(c, 'en'), ar: nameIn(c, 'ar') }, under: up.join(', '), brief: r.brief, have: r.links.map((l) => l.url), order, model };
}
/** Wikipedia's search address (its public API; it allows any website to ask). */
export function wikiUrl(words, lang = 'en', n = 5) {
  const q = new URLSearchParams({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: line(words, 120), gsrlimit: String(n), prop: 'info|description', inprop: 'url' });
  return `https://${lang === 'ar' ? 'ar' : 'en'}.wikipedia.org/w/api.php?${q}`;
}
export function readWiki(json) {
  const p = json && json.query && json.query.pages; if (!p || typeof p !== 'object') return [];
  return Object.values(p).sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((x) => cleanFound({ url: x.fullurl, title: x.title, why: x.description, publisher: 'Wikipedia', ok: true }, 'wiki')).filter(Boolean);
}

/* ---------- the same through a file, for an AI that can search the web ---------- */
const headOf = (c) => [nameIn(c, 'en'), nameIn(c, 'ar')].filter(Boolean).join(' | ') || c.id;
/** The request file for the chosen services and folders. */
export function requestFile(cfg, cats) {
  const co = companyFor(cfg), who = [co.name, co.what].filter(Boolean).join(', ');
  const out = ['# Find reference pages', '',
    'Search the web and choose reference pages for each subject below. They will be read for facts and terms when texts are written; nothing is copied from them.', '',
    ...(who ? ['The website they are for: ' + who, ''] : []),
    '## Rules', '',
    '- Open every page before you list it. Leave out pages that do not open, need a sign-in or have little text.',
    '- 3 to 6 pages for each subject: standards bodies, trade associations, encyclopedias, universities, museums, or the learning pages of material and equipment makers.',
    '- No shops, price lists, forums, social networks, videos or local competitors. At most two pages from one website.',
    '- Include a good Arabic page when there is one.',
    '- Answer with the subjects only, in exactly this form, and keep each {#id} as it is:', '',
    '```', '## Subject name {#id}', '- [Title of the page](https://full-address): one short sentence on what it helps to explain', '```', '',
    '# Subjects', ''];
  cats.forEach((c) => {
    const r = cleanRef(c.ref);
    out.push(`## ${headOf(c)} {#${c.id}}`);
    if (r && r.brief) out.push('To explain: ' + line(r.brief, 600));
    if (r && r.links.length) out.push('Already kept, do not repeat: ' + r.links.map((l) => l.url).join(' , '));
    out.push('');
  });
  return out.join('\n');
}
/** Reads an answer: [{ id, head, found }]. id '' = no service or folder of this site fits its heading. */
export function readAnswer(cfg, md) {
  const text = str(md).replace(/\r\n?/g, '\n'), cats = (cfg.categories || []).filter(Boolean), out = [];
  let cur = null;
  text.split('\n').forEach((raw) => {
    const t = raw.trim(), h = /^#{2,6}\s+(.+?)\s*#*$/.exec(t);
    if (h) {
      const id = /\{#([\w-]+)\}/.exec(h[1]), head = line(h[1].replace(/\{#[\w-]+\}/, '').replace(/\*\*/g, ''), 200);
      cur = { id: id && cats.some((c) => c.id === id[1]) ? id[1] : '', head, found: [] }; out.push(cur); return;
    }
    if (!cur) return;
    const list = t.replace(/^(?:[-*+]|\d+[.)])\s+/, ''), m = /\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/.exec(list);
    const bare = m ? null : list !== t && /<?(https?:\/\/[^\s<>]+)>?/.exec(list);
    if (!m && !bare) return;
    const after = m ? list.slice(m.index + m[0].length) : list.replace(bare[0], '');
    const f = cleanFound({ url: m ? m[2] : bare[1].replace(/[.,;:]+$/, ''), title: m ? m[1].replace(/\*\*/g, '') : '', why: after.replace(/\*\*/g, '').replace(/^[\s:：–—-]+|[\s:：–—-]+$/g, '') }, 'file');
    if (f) cur.found.push(f);
  });
  const got = out.filter((x) => x.found.length), open = got.filter((x) => !x.id);
  /* no id came back: find the service by its name, as the references file does */
  matchEntries(cfg, open.map((x) => ({ ...splitHeading(x.head), level: 2 }))).forEach((m, i) => { if (m.id && !got.some((x) => x.id === m.id)) open[i].id = m.id; });
  return got;
}

/** Services whose reference has no links yet, hidden ones left out. */
export const withoutLinks = (cfg) => serviceCats(cfg).filter((c) => !keptLinks(c).length && !(hasRef(c) && c.ref.off));
