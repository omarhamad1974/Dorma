/* The company fact sheet (Pages and content → Site basics): who this site's company is, written once, so every AI text is
   written as that company and states only what stands here. Kept in `cfg.company`, one per site. Numbers (`site.facts`), the name
   (`site.brand`) stay where they always were and are only read. Everything here is public with the settings: nothing private.
   Pure: no page, no store. The other end is supabase/functions/ai-write/company.ts. */
import { FACTS } from './companyfacts';

const T = (en = '', ar = '') => ({ en, ar });
const tx = (v) => (v && typeof v === 'object' ? T(String(v.en || '').trim(), String(v.ar || '').trim()) : T(String(v || '').trim()));
const s = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

export const sheetBlanks = () => ({ short: T(), what: T(), audience: '', place: '', tone: '', facts: [], never: '', cta: '', sheetOnly: false });

/** A number of the sheet as text (older ones may be kept per language). */
const num = (cfg, k) => { const v = (((cfg && cfg.site) || {}).facts || {})[k]; return s(v && typeof v === 'object' ? v.en || v.ar : v); };

/** The parts of the sheet: key, heading (form and file), kind (both = English and Arabic), what to write. */
export const PARTS = [
  ['short', 'Short name', 'both', 'What you call the company inside a sentence, for example the first word of a long name.'],
  ['what', 'What the company is', 'both', 'One sentence without the name, for example: a family bakery that also supplies hotels.'],
  ['audience', 'Who it serves', 'line', 'The customers you write for.'],
  ['place', 'Where it works', 'line', 'Cities or countries.'],
  ['tone', 'Tone of voice', 'line', 'A few words, for example: friendly, short, practical.'],
  ['facts', 'Facts the AI may state', 'list', 'True things you can prove, one per line.'],
  ['never', 'Never say or promise', 'line', 'For example: no prices, no delivery dates, no client names.'],
  ['cta', 'What readers should do next', 'line', 'For example: ask for a quote on WhatsApp.'],
];

/** The sheet of a site, every part present (reads, never writes). */
export function sheetOf(cfg) {
  const c = (cfg && cfg.company) || {}, b = sheetBlanks();
  return { ...b, ...c, short: tx(c.short), what: tx(c.what), facts: (Array.isArray(c.facts) ? c.facts : []).map(s).filter(Boolean) };
}
/** What goes to the AI with every request. */
export function companyFor(cfg) {
  const site = (cfg && cfg.site) || {}, c = sheetOf(cfg), name = tx(site.brand);
  const numbers = FACTS.filter(([k]) => k !== 'founded' && num(cfg, k)).map(([k, label]) => label + ': ' + num(cfg, k));
  return { name: name.en || name.ar, nameAr: name.ar, short: c.short.en, shortAr: c.short.ar, what: (c.what.en || c.what.ar).replace(/[.\s]+$/, ''), since: num(cfg, 'founded'), audience: s(c.audience), tone: s(c.tone), cta: s(c.cta), never: s(c.never),
    facts: [...(s(c.place) ? ['Where it works: ' + s(c.place)] : []), ...numbers, ...c.facts] };
}
/** A request to the writing function, with the company added; the long notes stay home when the sheet is enough. */
export function withCompany(cfg, body) {
  if (!cfg || !body || body.action === 'status') return body;
  const out = { ...body, company: companyFor(cfg) };
  if (out.brand && sheetOnly(cfg)) out.brand = '';
  return out;
}
/** Parts still empty that matter most. */
export const sheetMissing = (cfg) => { const c = sheetOf(cfg); return [!c.what.en && !c.what.ar ? 'What the company is' : '', !s(c.audience) ? 'Who it serves' : '', !c.facts.length ? 'Facts the AI may state' : ''].filter(Boolean); };
/** "The sheet is enough" counts only once the sheet says something. */
export const sheetOnly = (cfg) => !!(cfg && cfg.company && cfg.company.sheetOnly) && !sheetMissing(cfg).length;
/** Letters sent with each request, and about how many tokens that is (4 letters each, English). */
export function sheetSize(cfg) { const n = Object.values(companyFor(cfg)).flat().join(' ').trim().length; return { letters: n, tokens: Math.ceil(n / 4) }; }

/* ---------- the same sheet as a file (.md) ---------- */
/** The sheet to fill in outside and bring back. blank = without what is written now. */
export function sheetMarkdown(cfg, { blank = false } = {}) {
  const c = blank ? sheetOf({}) : sheetOf(cfg), name = tx(((cfg && cfg.site) || {}).brand);
  const out = ['# Company fact sheet' + (blank || !name.en ? '' : ': ' + name.en), '', '<!-- Write under each heading. Leave a part empty when there is nothing true to say: empty parts change nothing.', '     This goes on a public website: no costs, passwords or private client details. -->', ''];
  PARTS.forEach(([k, head, kind, hint]) => {
    out.push('## ' + head, '<!-- ' + hint + ' -->');
    if (kind === 'both') out.push('EN: ' + c[k].en, 'AR: ' + c[k].ar);
    else if (kind === 'list') out.push(...(c[k].length ? c[k].map((x) => '- ' + x) : ['- ']));
    else out.push(s(c[k]));
    out.push('');
  });
  out.push('## Numbers', '<!-- Only numbers you can prove. Numbers sections on the site can read them. -->', ...FACTS.map(([k, label]) => label + ': ' + (blank ? '' : num(cfg, k))), '');
  return out.join('\n');
}
const fold = (x) => String(x).toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
/** Reads a filled sheet: { parts: {short, what, …}, numbers: {founded…}, unknown: [headings nobody knows] }. Only what is written. */
export function parseSheet(md) {
  const text = String(md || '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, ''), parts = {}, numbers = {}, unknown = [];
  text.split(/^##\s+/m).slice(1).forEach((chunk) => {
    const at = chunk.indexOf('\n'), head = (at < 0 ? chunk : chunk.slice(0, at)).trim(), lines = (at < 0 ? '' : chunk.slice(at + 1)).split('\n').map((x) => x.trim()).filter(Boolean);
    if (fold(head) === 'numbers') { lines.forEach((l) => { const m = /^[-*]?\s*([^:]+):\s*(.+)$/.exec(l), f = m && FACTS.find(([, label]) => fold(label) === fold(m[1])); if (f) numbers[f[0]] = m[2].trim(); }); return; }
    const p = PARTS.find(([, label]) => fold(label) === fold(head)); if (!p) { unknown.push(head); return; }
    const [k, , kind] = p;
    if (kind === 'both') {
      const v = T(); let lang = 'en';
      lines.forEach((l) => { const m = /^[-*]?\s*(EN|AR)\s*:\s*(.*)$/i.exec(l); if (m) lang = m[1].toLowerCase(); const add = m ? m[2] : l; if (add) v[lang] = (v[lang] + ' ' + add).trim(); });
      if (v.en || v.ar) parts[k] = v;
    } else if (kind === 'list') { const L = lines.map((l) => l.replace(/^[-*•]\s*/, '').trim()).filter((l) => l && !/^[-*•]$/.test(l)); if (L.length) parts[k] = L; }
    else if (lines.length) parts[k] = lines.join(' ');
  });
  return { parts, numbers, unknown };
}
/** What a filled sheet would change: [{ key, label, from, to }] in words. */
export function sheetChanges(cfg, got) {
  const c = sheetOf(cfg), out = [], say = (v) => (Array.isArray(v) ? v.join(' · ') : typeof v === 'object' ? [v.en, v.ar].filter(Boolean).join(' / ') : s(v));
  PARTS.forEach(([k, label, kind]) => { if (!(k in got.parts)) return; const to = kind === 'both' ? T(got.parts[k].en || c[k].en, got.parts[k].ar || c[k].ar) : got.parts[k]; if (say(to) !== say(c[k])) out.push({ key: k, label, from: say(c[k]), to: say(to), value: to }); });
  FACTS.forEach(([k, label]) => { if (got.numbers[k] && got.numbers[k] !== num(cfg, k)) out.push({ key: k, label, from: num(cfg, k), to: got.numbers[k], value: got.numbers[k], number: true }); });
  return out;
}
/** Writes the changes into the site (in place) and answers how to take them back. */
export function applySheet(cfg, changes) {
  const was = JSON.stringify([cfg.company || null, cfg.site.facts || null]);
  cfg.company = { ...sheetBlanks(), ...(cfg.company || {}) }; cfg.site.facts = { ...(cfg.site.facts || {}) };
  changes.forEach((c) => { if (c.number) cfg.site.facts[c.key] = c.value; else cfg.company[c.key] = c.value; });
  return () => { const [a, b] = JSON.parse(was); cfg.company = a || sheetBlanks(); cfg.site.facts = b || {}; };
}
