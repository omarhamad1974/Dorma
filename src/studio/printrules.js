/* ================= PRINT ORDER FORMS · WHAT GOES WITH WHAT (pure) =================
   Rules on the choices of a print order form (printforms.js), set in Pages and content → Print order forms. All are off
   until an editor sets them, so older forms are unchanged. Tested in tests/printrules.test.ts.

   option.pages = { step, min, max }   how many pages this choice (such as stapling) can have; '' = no limit
   option.not   = ['<question id>:<choice id>']  choices it can't go with; it works both ways
   option.why   = { en, ar }           the reason shown to visitors ('' = a ready one)
   group.count  = 'in' | 'out'         the number of pages counts the cover, or not; '' = not said
   group.own    = { on, min, max }     visitors can set their own size; mm. The answer is OWN, the size itself job.own[group id]

   A choice that can't be made stays on the form with its reason. These rules never change a price: a job that breaks one
   isn't priced or sent until it is put right. Also here: a job in a link (packJobs, readJobs). */
import { ASK, OWN, cleanQtys, ownOf, shownGroups } from './printforms';
import { kindOf, parseSize, roleOf, sizeWords } from './printvisual';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n = 200) => String(v ?? '').trim().slice(0, n);
const whole = (v) => { const n = Math.round(+v); return v !== '' && v != null && n > 0 ? Math.min(n, 1e7) : 0; };
const same = (s) => s;
/** A label as the visitor reads it: already one language on the site, both for a standard product that isn't on the list yet. */
const say = (v, ar) => str(isObj(v) ? (ar ? v.ar || v.en : v.en || v.ar) : v);

export const COUNT = [['', 'Not said'], ['in', 'The cover counts as pages'], ['out', 'Inside pages only, without the cover']];

/* ---------- pages ---------- */
/** A page rule with only real numbers, or null when it limits nothing. */
export function pageRule(o) { const r = isObj(o && o.pages) ? o.pages : {}, x = { step: whole(r.step), min: whole(r.min), max: whole(r.max) }; if (x.step === 1) x.step = 0; return x.step || x.min || x.max ? x : null; }
/** The number of pages an option stands for; 0 when it isn't one number ("More than 48", "Not sure"). */
const optionPages = (o) => { const w = isObj(o && o.label) ? String(o.label.en || o.label.ar || '') : String((o && o.label) || ''); return /more|over|\+|أكثر/i.test(w) ? 0 : whole((w.match(/\d+/) || [''])[0]); };
const pagesGroup = (gs) => gs.find((g) => roleOf(g) === 'pages');
function pagesIn(g, job) { if (!g) return 0; const v = (job.picks || {})[g.id]; return g.kind === 'number' ? whole(v) : Array.isArray(v) && v.length === 1 ? optionPages((g.options || []).find((o) => o.id === v[0])) : 0; }
export const pagesFit = (r, n) => !r || !n || ((!r.step || n % r.step === 0) && (!r.min || n >= r.min) && (!r.max || n <= r.max));
/** The numbers that work, nearest first below then above: [8, 12] for 10 in fours. */
export function nearPages(r, n) {
  const step = r.step || 1, lo = Math.ceil((r.min || 1) / step) * step, hi = r.max ? Math.floor(r.max / step) * step : 9996; if (hi < lo) return [];
  const put = (x) => Math.max(lo, Math.min(hi, x)); return [...new Set([put(Math.floor(n / step) * step), put(Math.ceil(n / step) * step)])];
}
/** "Pages, cover included: 4, 8, 12…" */
export function pageWords(r, count, W = same, ar = false) {
  const step = r.step || 1, lo = Math.ceil((r.min || 1) / step) * step, hi = r.max ? Math.floor(r.max / step) * step : 0, sep = ar ? '، ' : ', ';
  const head = W(count === 'in' ? 'Pages, cover included' : count === 'out' ? 'Inside pages, without the cover' : 'Pages') + ': ';
  if (!r.step) return head + (r.min && r.max ? r.min + ' – ' + r.max : r.min ? r.min + ' ' + W('or more') : r.max + ' ' + W('or fewer'));
  const first = [lo, lo + step, lo + 2 * step].filter((x) => !hi || x <= hi); return head + first.join(sep) + (!hi ? '…' : hi > first[first.length - 1] ? ' … ' + hi : '');
}

const stop = (t) => (/…$/.test(t) ? t : t + '.');

/* ---------- what can't be chosen, and why ---------- */
const picked = (gs, job) => gs.flatMap((g) => { const v = (job.picks || {})[g.id]; return Array.isArray(v) ? (g.options || []).filter((o) => v.includes(o.id)).map((o) => ({ g, o })) : []; });
const clash = (a, b) => (Array.isArray(a.o.not) && a.o.not.includes(b.g.id + ':' + b.o.id)) || (Array.isArray(b.o.not) && b.o.not.includes(a.g.id + ':' + a.o.id));
const reason = (a, b, W, ar) => { const own = Array.isArray(a.o.not) && a.o.not.includes(b.g.id + ':' + b.o.id) ? a.o : b.o; return say(own.why, ar) || W('Not together with') + ' ' + say(b.o.label, ar); };
/** Why this choice can't be made with the answers so far; '' = it can. */
export function blockedWhy(product, job, g, o, W = same, ar = false) {
  const gs = shownGroups(product), me = { g, o }, others = picked(gs, job).filter((x) => x.g.id !== g.id || (g.kind === 'many' && x.o.id !== o.id));
  const hit = others.find((x) => clash(me, x)); if (hit) return reason(me, hit, W, ar);
  const pg = pagesGroup(gs); if (!pg) return '';
  const r = pageRule(o), n = pagesIn(pg, job); if (r && pg.id !== g.id && !pagesFit(r, n)) return say(o.why, ar) || stop(pageWords(r, pg.count, W, ar)) + ' ' + W('You chose') + ' ' + n + '.';
  if (pg.id === g.id) { const m = optionPages(o), bad = others.find((x) => !pagesFit(pageRule(x.o), m)); if (bad) return W('Not together with') + ' ' + say(bad.o.label, ar) + '. ' + pageWords(pageRule(bad.o), pg.count, W, ar); }
  return '';
}
/** What has to be put right before a job can be priced or sent: [{ id: the question, text, use: [numbers that work] }]. */
export function jobProblems(product, job, W = same, ar = false) {
  const gs = shownGroups(product), on = picked(gs, job), out = [], pg = pagesGroup(gs), n = pagesIn(pg, job);
  const bad = n && on.find((x) => x.g.id !== pg.id && !pagesFit(pageRule(x.o), n));
  if (bad) { const r = pageRule(bad.o); out.push({ id: pg.id, text: say(bad.o.label, ar) + ' · ' + pageWords(r, pg.count, W, ar), use: pg.kind === 'number' ? nearPages(r, n) : [] }); }
  on.forEach((a, i) => { const b = on.slice(i + 1).find((x) => clash(a, x)); if (b) out.push({ id: b.g.id, text: say(b.o.label, ar) + ' · ' + reason(b, a, W, ar), use: [] }); });
  return out;
}

/* ---------- a size of the visitor's own ---------- */
const OWN_MM = { booklet: [70, 420], fold: [100, 1000], card: [40, 1000], folder: [150, 500], envelope: [80, 500], sticker: [20, 600], sign: [300, 12000] };
/** The lengths a visitor can set on this question, in cm for the sliders: [smallest, largest, step]; null = only the sizes on the list. */
export function ownRange(product, g) {
  if (!g || g.kind !== 'one' || roleOf(g) !== 'size' || !isObj(g.own) || !g.own.on) return null;
  const d = OWN_MM[kindOf(product)] || [20, 1000], lo = whole(g.own.min) || d[0], hi = whole(g.own.max) || d[1]; return hi > lo ? [lo / 10, hi / 10, 0.1] : null;
}
export const mmWords = (s, mm = 'mm') => sizeWords(Math.round(s.w * 10), Math.round(s.h * 10), mm);
/** A typed size inside the range, in cm; null when it isn't one. */
export function ownSize(range, text) { const s = range && parseSize(text); return s && [s.w, s.h].every((x) => x >= range[0] - 1e-6 && x <= range[1] + 1e-6) ? s : null; }

/* ---------- a job in a link ---------- */
const MAX = 6000;
/** The choices as a short code for an address. Only choices: no names, no contact details. */
export function packJobs(jobs) {
  const j = (jobs || []).slice(0, 10).map((x) => ({ p: x.product, ...(+x.qty > 0 ? { q: +x.qty } : {}), ...(str(x.other) ? { o: str(x.other, 40) } : {}), k: x.picks || {}, ...(Object.keys(ownOf(x)).length ? { w: ownOf(x) } : {}) }));
  const bytes = new TextEncoder().encode(JSON.stringify(j)); let s = ''; bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** The jobs of a code, keeping only what is on the forms today. Anything else in it is dropped. */
export function readJobs(products, code, mm = 'mm') {
  let list; try { if (typeof code !== 'string' || code.length > MAX) return []; list = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return []; }
  return (Array.isArray(list) ? list : []).slice(0, 10).map((x) => {
    const p = isObj(x) && products.find((y) => y.id === x.p); if (!p) return null;
    const job = { product: p.id, qty: null, other: '', picks: {}, own: {}, price: undefined }, k = isObj(x.k) ? x.k : {}, w = isObj(x.w) ? x.w : {};
    shownGroups(p).forEach((g) => { const v = Object.hasOwn(k, g.id) ? k[g.id] : null; if (v == null) return;
      if (g.kind === 'number') { if (whole(v)) job.picks[g.id] = String(whole(v)); return; }
      if (g.kind === 'text') { if (typeof v === 'string' && str(v)) job.picks[g.id] = str(v); return; }
      if (!Array.isArray(v)) return; const s = v.includes(OWN) ? ownSize(ownRange(p, g), w[g.id]) : null; if (s) { job.picks[g.id] = [OWN]; job.own[g.id] = mmWords(s, mm); return; }
      const ids = v.includes(ASK) ? [ASK] : [...new Set(v)].filter((id) => g.options.some((o) => o.id === id)); if (ids.length) job.picks[g.id] = g.kind === 'one' ? ids.slice(0, 1) : ids; });
    const q = whole(x.q), qtys = cleanQtys(p.qtys);
    if (qtys.includes(q)) job.qty = q; else if (p.otherQty !== false || !qtys.length) job.other = str(x.o, 40) || (q ? String(q) : '');
    return job;
  }).filter(Boolean);
}
export const LINK_KEY = 'print';
/** The address that opens these choices again. root = the site's own address, page = the page the form is on. */
export function jobLink(root, page, jobs) { const u = new URL(root); u.searchParams.set(LINK_KEY, packJobs(jobs)); u.hash = page || ''; return u.href; }
