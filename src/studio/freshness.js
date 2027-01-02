/* ================= TEXTS WHOSE FACTS CHANGED =================
   A service's texts and the articles about it are written from facts: its name and its reference (brief, notes). When a fact
   changes after the text was written, the service or the article gets a mark, so only those are written again.
   - `wrote` on a service (categories) or an article (posts) = { f, t }: short prints of the facts and of the text as they were.
     It is there only while a text needs a look: it goes when those texts are changed, the facts go back, or someone says it is still right.
   - `site.factsWas` = { key: [older values] }: company numbers that changed. Any text on the site that still states an older one is listed.
   Nothing is marked for what changed before the studio was opened with this in place: there is nothing to compare with.
   Pure: no page, no store. `watchFacts` runs on every change in the studio (admin.js touch). */
import { foldText } from './searchtext';
import { labelOf } from './libcats';
import { cleanRef, serviceCats, KEY } from './svcrefs';
import { offCategories } from './serviceoff';
import { FACTS } from './companyfacts';
import { pairOf } from './servicecheck';

const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
/** A short print of a text: the same words give the same print, whatever their case, spaces or marks. */
export function print(v) {
  const s = foldText(String(v || '').replace(/[^\p{L}\p{N}]+/gu, ' ')).trim(); if (!s) return '-';
  let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const factsOf = (c) => { const r = cleanRef(c.ref) || { brief: '', briefAr: '', notes: '' }; return [labelOf(c), r.brief + ' ' + r.briefAr, r.notes].map(print).join('.'); };
const textOf = (o, keys) => keys.flatMap((k) => { const p = pairOf(o[k]); return [p.en, p.ar]; }).map(print).join('.');
const SVC = Object.values(KEY), POST = ['body'];
const WHAT = ['name', 'brief', 'notes'];

/** Everything that can be marked: [{ o, f, t }]. */
function things(cfg) {
  const svc = serviceCats(cfg), by = new Map(svc.map((c) => [c.id, factsOf(c)]));
  return [...svc.map((c) => ({ o: c, id: 's:' + c.id, f: by.get(c.id), t: textOf(c, SVC) })),
    ...arr(cfg.posts).filter((p) => by.has(p.category)).map((p) => ({ o: p, id: 'p:' + p.id + ':' + p.category, f: by.get(p.category), t: textOf(p, POST) }))];
}
const empty = (t) => /^[-.]*$/.test(t);
/** Which texts are still the ones written before: a text counts as new once one of its languages changed. Filling a missing
    language leaves it old, because the words that were there are still there. */
const oldOnes = (was, now) => { const a = was.split('.'), b = now.split('.'), out = []; for (let i = 0; i < a.length; i += 2) if ((a[i] !== '-' || a[i + 1] !== '-') && [0, 1].every((l) => a[i + l] === '-' || a[i + l] === b[i + l])) out.push(i / 2); return out; };

const digits = (v) => String(v || '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1');
/** The number of a fact ("150+" → "150"); one digit alone says too little to look for. */
const figure = (v) => (/\d{2,}/.exec(digits(typeof v === 'object' && v ? v.en || v.ar : v)) || [''])[0];

let base = null; // { of: the draft, facts: Map(id → {f,t}), nums }
/** Starts comparing from the draft as it is now (a draft just opened, or after Undo). */
export function startFacts(cfg) { if (!cfg) { base = null; return; } base = { of: cfg, facts: new Map(things(cfg).map((x) => [x.id, { f: x.f, t: x.t }])), nums: { ...((cfg.site || {}).facts || {}) } }; }

/** Starts only when another draft is open than the one being compared. */
export function sameFacts(cfg) { if (cfg && (!base || base.of !== cfg)) startFacts(cfg); }

/** Marks and unmarks after a change. Returns how many marks came or went. */
export function watchFacts(cfg) {
  if (!cfg) return 0; if (!base || base.of !== cfg) { startFacts(cfg); return 0; }
  let n = 0;
  things(cfg).forEach(({ o, id, f, t }) => {
    const was = base.facts.get(id), w = o.wrote;
    if (w && w.f) {
      if (w.f === f || !oldOnes(w.t, t).length) { delete o.wrote; n++; }
    } else if (was && was.f !== f && oldOnes(was.t, t).length) { o.wrote = { f: was.f, t: was.t }; n++; }
    base.facts.set(id, { f, t });
  });
  const site = cfg.site || {}, now = site.facts || {};
  FACTS.forEach(([k]) => {
    const old = figure(base.nums[k]), cur = figure(now[k]), list = ((site.factsWas || {})[k] || []);
    const next = [...new Set([...list, ...(old && old !== cur ? [old] : [])])].filter((v) => v !== cur);
    if (next.join() === list.join()) return;
    site.factsWas = { ...(site.factsWas || {}) }; if (next.length) site.factsWas[k] = next; else delete site.factsWas[k];
    if (!Object.keys(site.factsWas).length) delete site.factsWas; n++;
  });
  return n;
}

/** What changed since the text was written, in words. */
export function changedWords(o, facts) {
  const a = String(o.wrote.f).split('.'), b = facts.split('.'), L = WHAT.filter((w, i) => a[i] !== b[i]);
  return 'Its ' + (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0] || 'facts') + ' changed';
}
/** Services (shown ones) whose texts were written before their facts changed: [{ c, why }]. */
export function staleServices(cfg) { const off = offCategories(cfg); return serviceCats(cfg).filter((c) => c.wrote && !off.has(c.id) && !empty(textOf(c, SVC)) && c.wrote.f !== factsOf(c)).map((c) => ({ c, why: changedWords(c, factsOf(c)) })); }
/** Articles written before the facts of their service changed: [{ p, c, why }]. */
export function stalePosts(cfg) {
  const by = new Map(serviceCats(cfg).map((c) => [c.id, c]));
  return arr(cfg.posts).filter((p) => p.wrote && by.has(p.category)).map((p) => ({ p, c: by.get(p.category) })).filter((x) => x.p.wrote.f !== factsOf(x.c)).map((x) => ({ ...x, why: changedWords(x.p, factsOf(x.c)).replace(/^Its/, labelOf(x.c) + ':') }));
}
/** Texts that still state an older company number: [{ row, key, label, was, now }]. rows = siteTexts of langcheck.js. */
export function oldNumbers(cfg, rows) {
  const site = cfg.site || {}, was = site.factsWas || {}, out = [];
  const L = FACTS.flatMap(([key, label]) => (was[key] || []).map((v) => ({ key, label, was: v, now: pairOf((site.facts || {})[key]).en, re: new RegExp('(?<!\\d)' + v + '(?![\\d])') })));
  if (L.length) rows.forEach((row) => { const t = digits(row.en + '\n' + row.ar); L.forEach((x) => { if (x.re.test(t)) out.push({ row, key: x.key, label: x.label, was: x.was, now: x.now }); }); });
  return out;
}
export const staleCount = (cfg) => staleServices(cfg).length + stalePosts(cfg).length;
/** "Still right": the texts stand as they are. */
export const stillRight = (o) => { delete o.wrote; };
export function numbersRight(cfg) { delete cfg.site.factsWas; if (base && base.of === cfg) base.nums = { ...(cfg.site.facts || {}) }; }
/** The texts of a service to write again: those still from before (parts of svcrefs.js WRITE_PARTS). */
export const partsAgain = (c) => (c.wrote ? oldOnes(c.wrote.t, textOf(c, SVC)).map((i) => Object.keys(KEY)[i]) : []);
