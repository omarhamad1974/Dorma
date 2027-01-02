/* ================= A WHOLE WEBSITE FROM ONE PLAN (pure) =================
   Design → Da Vinci → Make a whole website → Start from a plan (siteplanpanel.js). One list of questions (PARTS) is the form,
   the file to fill in outside (.md or .json) and what the site is built from:
   1. planFile / planJson  the template, blank or filled; readPlan reads either back (and a company fact sheet too).
   2. planCheck            what must be there first, and what will be left out.
   3. planSource           the settings the website maker starts from: a neutral site with this company's services. Services that
                           Dorma X has too are taken from it (texts, pictures) and follow it; the plan's own words win.
   4. makeFromPlan         buildWebsite plus what only a plan has: projects, articles, questions, words on the main button.
   Nothing is invented: an empty part is left out. Nothing of the site it is made in comes along. Tests: tests/siteplan.test.ts. */
import { blankSection } from './blocks';
import { FACTS } from './companyfacts';
import { parseSheet } from './factsheet';
import { applyBrand } from './sitekits';
import { applyPageTheme } from './pagethemes';
import { styleOf } from './stylekit';
import { slugFor } from './articlemodel';
import { offers, take } from './fromsystem';
import { FEELS, GOALS, LEVELS_3D, MAKER_STYLES, briefFrom, buildWebsite, cleanBrief, hasGroups, leftOut, mainServices, planPages } from './sitemaker';
import { UI } from './sitemakerwords';
import { serviceModel } from './modelsections';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (v) => (Array.isArray(v) ? v : []);
const clone = (v) => JSON.parse(JSON.stringify(v));
const T = (en = '', ar = '') => ({ en, ar });
const str = (v, n = 20000) => String(v ?? '').replace(/\r/g, '').trim().slice(0, n);
const tx = (v, n) => (isObj(v) ? T(str(v.en, n), str(v.ar, n)) : T(str(v, n)));
const P = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));
const has = (v) => (isObj(v) ? !!(v.en || v.ar) : Array.isArray(v) ? v.some(has) : !!v);
/** Words compared without case, marks and "and". */
const fold = (v) => String(v ?? '').toLowerCase().replace(/&/g, ' and ').normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[^a-z0-9\u0621-\u064a]+/g, ' ').replace(/\band\b/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- the questions ---------- */
export const LANGUAGES = [['both', 'English and Arabic'], ['en', 'English only'], ['ar', 'Arabic only']];
const STYLE_LIST = [['', 'Show me three styles'], ...MAKER_STYLES.map((id) => [id, styleOf(id).label])];
/** Fields: [key, label, kind, hint, options]. both / bothlong = English and Arabic; line, long, list, one (pick one), some (pick several), colours. */
export const PARTS = [
  { id: 'company', title: 'Company', hint: 'Who this website is for.', fields: [
    ['name', 'Name', 'both', 'The name as it stands on the website.'], ['short', 'Short name', 'both', 'What you call the company inside a sentence. Empty = the name.'],
    ['line', 'One line', 'both', 'One sentence under the big title on the home page.'], ['what', 'What the company is', 'both', 'One sentence without the name, for example: a family bakery that also supplies hotels.'],
    ['story', 'Story', 'bothlong', 'For the About page. An empty line starts a new paragraph.'], ['audience', 'Who it serves', 'line', 'The customers you write for.'], ['place', 'Where it works', 'line', 'Cities or countries.'],
    ['tone', 'Tone of voice', 'line', 'A few words, for example: friendly, short, practical.'], ['facts', 'Facts the AI may state', 'list', 'True things you can prove, one per line.'], ['never', 'Never say or promise', 'line', 'For example: no prices, no delivery dates.'] ] },
  { id: 'contact', title: 'Contact', hint: 'These show on the website. Leave out private numbers.', fields: [
    ['phone', 'Phone', 'line', 'With the country code.'], ['whatsapp', 'WhatsApp', 'line', 'With the country code.'], ['email', 'Email', 'line', 'The address visitors write to.'] ] },
  { id: 'branches', title: 'Branches', one: 'Branch', hint: 'Each address visitors can go to.', fields: [['title', 'Name', 'both', 'For example: Head office.'], ['address', 'Address', 'both', 'Street, area and city.'], ['phone', 'Phone', 'line', 'Only if it has its own.'], ['map', 'Map link', 'line', 'The link from Google Maps.']] },
  { id: 'look', title: 'Look', hint: 'Everything here can be changed later.', fields: [
    ['style', 'Style', 'one', 'Empty = you see three home pages in three styles.', STYLE_LIST], ['feel', 'Feeling', 'some', 'Up to three.', FEELS], ['colours', 'Colours', 'colours', 'Up to three, the main one first, as #0072bc.'],
    ['ground', 'Background', 'one', '', [['dark', 'Dark'], ['light', 'Light']]], ['level', '3D objects', 'one', '', LEVELS_3D], ['languages', 'Languages', 'one', '', LANGUAGES], ['first', 'First language', 'one', 'What visitors see first.', [['en', 'English'], ['ar', 'Arabic']]],
    ['goal', 'What a visitor should do', 'one', 'The main button of the website.', GOALS], ['button', 'Words on the main button', 'both', 'Empty = Start a project.'] ] },
  { id: 'services', title: 'Services', one: 'Service', hint: 'Each one gets a page of its own.', fields: [
    ['name', 'Name', 'both', ''], ['group', 'Group', 'both', 'Services with the same group stand together. Empty = no groups.'], ['text', 'Short description', 'both', 'One or two sentences, for cards and lists.'], ['desc', 'Full text', 'bothlong', 'For its page. An empty line starts a new paragraph.'],
    ['from', 'Same service in Dorma X', 'line', 'A service with the same name is found by itself. Write its name here when it is called something else there, or “none” to leave it alone.'] ] },
  { id: 'projects', title: 'Projects', one: 'Project', hint: 'Only real ones, with permission to show them. Pictures are added in the studio.', fields: [['title', 'Title', 'both', ''], ['service', 'Service', 'line', 'The name of one of the services above.'], ['text', 'What was done', 'both', 'One to three sentences.']] },
  { id: 'articles', title: 'Articles', one: 'Article', hint: 'They make the blog page.', fields: [['title', 'Title', 'both', ''], ['service', 'Service', 'line', 'The name of one of the services above.'], ['summary', 'Summary', 'both', 'One or two sentences for the list.'], ['body', 'Text', 'bothlong', 'Headings start with ##, points with a dash.'], ['tags', 'Labels', 'line', 'Words with commas between them.']] },
  { id: 'values', title: 'Mission, vision and values', hint: 'Shown on the About page when at least two are written.', fields: [['mission', 'Mission', 'both', ''], ['vision', 'Vision', 'both', ''], ['values', 'Values', 'both', '']] },
  { id: 'numbers', title: 'Numbers', hint: 'Only numbers you can prove, for example 150+.', fields: FACTS.map(([k, label]) => [k, label, 'line', '']) },
  { id: 'questions', title: 'Questions and answers', one: 'Question', hint: 'What customers ask before they buy.', fields: [['q', 'Question', 'both', ''], ['a', 'Answer', 'both', '']] },
  { id: 'notes', title: 'Notes', hint: 'Anything to remember or to avoid. Kept for Write with AI, not shown on the website.', fields: [['text', 'Notes', 'long', '']] },
];
const PART = Object.fromEntries(PARTS.map((p) => [p.id, p]));
const MOST = { services: 60, projects: 40, articles: 40, questions: 30, branches: 20 };
const blankValue = (kind) => (/^both/.test(kind) ? T() : kind === 'list' || kind === 'some' || kind === 'colours' ? [] : '');
export const blankRecord = (id) => Object.fromEntries(PART[id].fields.map(([k, , kind]) => [k, blankValue(kind)]));
export const blankPlan = () => Object.fromEntries(PARTS.map((p) => [p.id, p.one ? [] : blankRecord(p.id)]));

const optionOf = (options, v) => { const f = fold(v); if (!f) return ''; const hit = options.find(([k, l]) => fold(k) === f || fold(l) === f) || options.find(([, l]) => f.length > 2 && fold(l).startsWith(f)); return hit ? hit[0] : ''; };
const hexes = (v) => (String(v).match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || []).map((x) => (x.length === 4 ? '#' + [...x.slice(1)].map((c) => c + c).join('') : x).toLowerCase());
const lines = (v) => (Array.isArray(v) ? v.map((x) => str(P(x), 400)) : String(v ?? '').split('\n').map((l) => l.replace(/^\s*[-*•]\s*/, '').trim())).filter(Boolean);
function clean(field, v) {
  const [, , kind, , options] = field;
  if (kind === 'both') return tx(v, 2000); if (kind === 'bothlong') return tx(v, 30000);
  if (kind === 'list') return lines(v).slice(0, 40); if (kind === 'colours') return hexes(Array.isArray(v) ? v.join(' ') : v).slice(0, 3);
  if (kind === 'one') return optionOf(options, P(v));
  if (kind === 'some') return [...new Set((Array.isArray(v) ? v : String(v ?? '').split(/[,;\n]/)).map((x) => optionOf(options, P(x))).filter(Boolean))].slice(0, 3);
  return str(P(v), kind === 'long' ? 4000 : 600);
}
const cleanRecord = (part, v) => Object.fromEntries(part.fields.map((f) => [f[0], clean(f, isObj(v) ? v[f[0]] : '')]));
const filled = (rec) => Object.values(rec).some(has);
/** A plan that can be used, whatever it was read from; empty records go. */
export function cleanPlan(v) {
  const p = isObj(v) ? v : {};
  return Object.fromEntries(PARTS.map((part) => [part.id, part.one ? arr(p[part.id]).map((r) => cleanRecord(part, r)).filter(filled).slice(0, MOST[part.id]) : cleanRecord(part, p[part.id])]));
}
/** How many answers a part has (records for a list). */
export const answered = (plan, id) => (PART[id].one ? arr(plan[id]).filter(filled).length : Object.values(plan[id] || {}).filter(has).length);
export const planEmpty = (plan) => PARTS.every((p) => !answered(plan, p.id));

/* ---------- the same plan as a file ---------- */
const HOW = (names) => ['This is the plan of a whole website. Fill it in and bring it back in the studio: Design, Da Vinci, Make a whole website, Start from a plan.',
  'For a person or an AI filling it in:', '- Keep the headings and the words before each colon as they are. Write after the colon; longer texts can go on over the next lines.',
  '- EN is English, AR is Arabic. Write natural, clear Arabic for business, not a word for word translation.', '- Write only what is true. Leave a part empty when you do not know: an empty part is left out of the website. Never make up clients, projects, results or numbers.',
  '- Copy a whole block (from ### to the next one) to add another service, project, article, question or branch.', '- Everything here ends up on a public website: no costs, passwords or private details.',
  ...(names.length ? ['- These services already have texts and pictures in Dorma X. Use the same name and only write what should be different: ' + names.join('; ') + '.'] : [])];
const choices = (options) => options.filter(([k]) => k).map(([, l]) => l).join(' / ');
const note = (f) => [f[3], f[4] ? 'Choose: ' + choices(f[4]) + '.' : ''].filter(Boolean).join(' ');
const say = (f, v) => (f[2] === 'one' ? (f[4].find(([k]) => k && k === v) || ['', ''])[1] : f[2] === 'some' ? arr(v).map((x) => (f[4].find(([k]) => k === x) || ['', ''])[1]).join(', ') : f[2] === 'colours' ? arr(v).join(', ') : String(v ?? ''));
function writeFields(part, rec, notes) {
  return part.fields.flatMap((f) => { const v = rec[f[0]], top = notes && note(f) ? ['<!-- ' + note(f) + ' -->'] : [];
    if (/^both/.test(f[2])) return [...top, f[1] + ' EN: ' + v.en, f[1] + ' AR: ' + v.ar];
    if (f[2] === 'list') return [...top, f[1] + ':', ...(v.length ? v.map((x) => '- ' + x) : ['- '])];
    return [...top, f[1] + ': ' + say(f, v)]; });
}
/** The plan as Markdown. names = services of Dorma X, for the notes at the top. */
export function planFile(plan = blankPlan(), { names = [] } = {}) {
  const p = cleanPlan(plan), out = ['# Website plan', '', '<!--', ...HOW(names), '-->', ''];
  PARTS.forEach((part) => { out.push('## ' + part.title, '<!-- ' + part.hint + ' -->');
    if (!part.one) { out.push(...writeFields(part, p[part.id], true), ''); return; }
    const L = p[part.id].length ? p[part.id] : [blankRecord(part.id)]; L.forEach((r, i) => out.push('', '### ' + part.one + ' ' + (i + 1), ...writeFields(part, r, i === 0))); out.push(''); });
  return out.join('\n');
}
/** The plan as JSON, with the same notes. */
export function planJson(plan = blankPlan(), { names = [] } = {}) {
  const p = cleanPlan(plan), full = Object.fromEntries(PARTS.map((part) => [part.id, part.one && !p[part.id].length ? [blankRecord(part.id)] : p[part.id]]));
  const words = (part) => Object.fromEntries(part.fields.map((f) => [f[0], [f[1], note(f)].filter(Boolean).join('. ')]));
  return JSON.stringify({ kind: 'website-plan', how: HOW(names), fields: Object.fromEntries(PARTS.map((part) => [part.id, words(part)])), plan: full }, null, 2);
}

/** Labels of a part, longest first: { label folded, field, lang }. */
const labelsOf = (part) => part.fields.flatMap((f) => (/^both/.test(f[2]) ? [['en', ' en'], ['ar', ' ar'], ['en', ' english'], ['ar', ' arabic'], ['en', '']] : [['', '']]).map(([lang, tail]) => ({ at: fold(f[1]) + tail, f, lang })));
const LABELS = Object.fromEntries(PARTS.map((p) => [p.id, labelsOf(p)]));
/** "Name EN: text" → its field, the language and the text; null for an ordinary line. */
function fieldLine(part, line) {
  const m = /^\s*(?:[-*•]\s+)?\**\s*([^:：]{2,48}?)\s*\**\s*[:：]\s*\**\s*(.*)$/.exec(line); if (!m) return null;
  const at = fold(m[1]), hit = LABELS[part.id].find((l) => l.at === at); return hit ? { ...hit, rest: m[2] } : null;
}
function readMarkdown(text) {
  const raw = {}, unknown = []; let part = null, rec = null, now = null, body = [], seen = new Set();
  const shut = () => { if (!now || !rec) return; const v = body.join('\n').replace(/^\s+|\s+$/g, ''), k = now.f[0]; if (now.lang) rec[k] = { ...(rec[k] || T()), [now.lang]: v }; else rec[k] = v; now = null; body = []; };
  const open = (p) => { rec = {}; seen = new Set(); if (p.one) (raw[p.id] = raw[p.id] || []).push(rec); else rec = raw[p.id] = raw[p.id] || {}; };
  const L = text.split('\n');
  L.forEach((line, i) => {
    const h = /^(#{1,4})\s+(.+?)\s*#*\s*$/.exec(line), title = h ? h[2].replace(/\*/g, '') : '', long = now && /long$/.test(now.f[2]);
    if (h && h[1].length <= 2) { const f = fold(title), hit = PARTS.find((p) => fold(p.title) === f);
      if (hit) { shut(); part = hit; rec = null; if (!hit.one) open(hit); return; }
      if (fold(title).startsWith('website plan')) return;
      if (!long) { shut(); part = null; rec = null; unknown.push(title); return; } } // in a longer text it is a heading of that text
    if (!part) return;
    if (h && h[1].length >= 3 && part.one) {
      const mark = new RegExp('^' + part.one + '\\b\\s*\\d*\\s*[:.–-]?\\s*(.*)$', 'i').exec(title), next = L.slice(i + 1).find((x) => x.trim()) || '';
      if (mark || (!long && fieldLine(part, next)) || !rec) { shut(); open(part); const own = mark ? mark[1] : title; if (own) { const [en, ar] = own.split('|').map((x) => x.trim()); rec[part.fields[0][0]] = ar ? T(en, ar) : /[\u0621-\u064a]/.test(en) ? T('', en) : T(en); } return; } }
    const f = fieldLine(part, line), id = f && f.f[0] + f.lang;
    if (f && !(seen.has(id) && long)) { if (!rec) open(part); shut(); seen.add(id); now = f; body = [f.rest]; return; }
    if (now) body.push(line); else if (part.id === 'notes' && line.trim()) { rec.text = ((rec.text || '') + '\n' + line).trim(); }
  });
  shut(); return { raw, unknown };
}
/** Reads a filled plan (.md or .json, also pasted with a code fence around it), or a company fact sheet.
    { ok, plan, unknown: [headings nobody knows] } or { ok: false, error }. */
export function readPlan(input) {
  let text = String(input ?? '').replace(/^\uFEFF/, '').replace(/\r/g, '').trim(); const fence = /^[^`{#]*```(?:json|markdown|md)?\s*\n([\s\S]*)\n```\s*[^`]*$/i.exec(text); if (fence) text = fence[1].trim();
  if (!text) return { ok: false, error: 'This file is empty.' };
  if (text[0] === '{') {
    let j; try { j = JSON.parse(text); } catch { return { ok: false, error: 'This JSON file can’t be read: a comma, quote or bracket is missing somewhere. Ask the AI that wrote it for valid JSON, or use the .md template.' }; }
    const src = isObj(j.plan) ? j.plan : j; if (isObj(src.site) && Array.isArray(src.pages)) return { ok: false, error: 'This is a finished website, not a plan. Bring it in under Site care → Other sites → New site from a file.' };
    const plan = cleanPlan(src); return planEmpty(plan) ? { ok: false, error: 'Nothing is filled in yet, or the names of the parts were changed. Keep them as in the template.' } : { ok: true, plan, unknown: Object.keys(src).filter((k) => !PART[k] && !['kind', 'how', 'fields'].includes(k)) };
  }
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  const { raw, unknown } = readMarkdown(text), plan = cleanPlan(raw);
  const sheet = parseSheet(text);
  if (Object.keys(sheet.parts).length && !answered(plan, 'company')) { // the headings of a fact sheet
    const name = /^#\s+Company fact sheet:\s*(.+)$/im.exec(text); return { ok: true, sheet: true, unknown: [], plan: cleanPlan({ company: { ...sheet.parts, name: name ? T(name[1]) : '' }, numbers: sheet.numbers }) };
  }
  if (!planEmpty(plan)) return { ok: true, plan, unknown };
  return { ok: false, error: 'Nothing is filled in yet, or the headings were changed. Keep the headings and the words before each colon as in the template.' };
}
/** Two plans as one: what the new one says replaces that answer, what it leaves empty stays; its lists replace the lists. */
export function joinPlans(old, got) {
  const a = cleanPlan(old), b = cleanPlan(got), mix = (x, y) => (isObj(y) ? T(y.en || x.en, y.ar || x.ar) : has(y) ? y : x);
  return Object.fromEntries(PARTS.map((p) => [p.id, p.one ? (b[p.id].length ? b[p.id] : a[p.id]) : Object.fromEntries(p.fields.map(([k]) => [k, mix(a[p.id][k], b[p.id][k])]))]));
}

/* ---------- looking it over ---------- */
/** The services (and groups) of a plan that Dorma X has: Map(name folded → id there). */
export function sameInSystem(plan, sys) {
  const out = new Map(); if (!sys) return out; const all = offers(sys, {}).filter((o) => o.service), by = new Map();
  all.forEach((o) => [P(o.label), (o.label || {}).ar, o.id].forEach((n) => { const f = fold(n); if (f && !by.has(f)) by.set(f, o.id); }));
  const used = new Set(), add = (name, want) => { const key = fold(P(name)), id = by.get(fold(want)) || [name.en, name.ar].map((n) => by.get(fold(n))).find(Boolean); if (key && id && !out.has(key) && !used.has(id)) { out.set(key, id); used.add(id); } };
  plan.services.forEach((s) => { if (fold(s.from) !== 'none') add(s.name, s.from); }); plan.services.forEach((s) => { if (has(s.group)) add(s.group, ''); }); return out;
}
/** { must: [what stops it], later: [what will be left out or should be written], good: [what was found] }. */
export function planCheck(input, sys = null) {
  const plan = cleanPlan(input), must = [], later = [], good = [], S = plan.services.filter((s) => has(s.name)), same = sameInSystem(plan, sys), L = plan.look.languages || 'both', names = new Set(S.flatMap((s) => [fold(s.name.en), fold(s.name.ar)]).filter(Boolean));
  const list = (L2) => L2.slice(0, 6).join(', ') + (L2.length > 6 ? ' and ' + (L2.length - 6) + ' more' : '');
  if (!has(plan.company.name)) must.push('Company: write the name.'); if (!S.length) must.push('Services: add at least one, with its name.');
  const taken = S.filter((s) => same.has(fold(P(s.name)))); if (taken.length) good.push((taken.length === 1 ? '1 service is' : taken.length + ' services are') + ' also in Dorma X, so the texts and pictures come from there: ' + list(taken.map((s) => P(s.name))) + '.');
  if (!has(plan.contact.phone) && !has(plan.contact.whatsapp) && !has(plan.contact.email)) later.push('Contact: no phone, WhatsApp or email, so those buttons stay empty.');
  else if ({ whatsapp: !plan.contact.whatsapp, call: !plan.contact.phone }[plan.look.goal]) later.push('Contact: the main button needs the ' + (plan.look.goal === 'call' ? 'phone' : 'WhatsApp') + ' number.');
  if (!has(plan.company.line) && !has(plan.company.what)) later.push('Company: no line about it, so the home page opens without one.');
  const bare = S.filter((s) => !has(s.text) && !has(s.desc) && !same.has(fold(P(s.name)))); if (bare.length) later.push('No text yet for: ' + list(bare.map((s) => P(s.name))) + '. Writing help can write them later.');
  const v = ['mission', 'vision', 'values'].filter((k) => has(plan.values[k])); if (v.length === 1) later.push('Mission, vision and values: write at least two to show them.');
  const lost = [...plan.projects, ...plan.articles].filter((x) => x.service && !names.has(fold(x.service))); if (lost.length) later.push('These name a service that is not in the plan: ' + list(lost.map((x) => P(x.title) || x.service)) + '.');
  const idea = plan.articles.filter((a) => has(a.title) && !has(a.body)); if (idea.length) later.push((idea.length === 1 ? '1 article has' : idea.length + ' articles have') + ' no text. ' + (idea.length === 1 ? 'It waits' : 'They wait') + ' in Blog, hidden from visitors.');
  if (L === 'both') { let n = 0; const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (isObj(x)) { if ('en' in x && 'ar' in x) { if (!!x.en !== !!x.ar) n++; } else Object.values(x).forEach(walk); } }; walk(plan); if (n) later.push((n === 1 ? '1 text is' : n + ' texts are') + ' in one language only. Site care → Missing texts can translate them later.'); }
  return { must, later, good };
}

/* ---------- 3D objects ---------- */
/* Most ready objects carry Dorma's own print. On another company's site only these may stand; two have a plain twin, any other is left out. */
const PLAIN = /^3d-models\/(agency-[a-z-]+|plain-[a-z-]+|cmyk-ribbons)\.glb$/, TWIN = { '3d-models/branded-paper-bag.glb': '3d-models/plain-paper-bag.glb', '3d-models/premium-rigid-gift-box.glb': '3d-models/plain-gift-box.glb' };
/** Is the plan for Dorma itself? */
export const isDorma = (plan) => /dorma|دورما/i.test(P((plan.company || {}).name) + ' ' + ((plan.company || {}).name || {}).ar);
/** The object another company's site may show in place of this one ('' = none). ref = a file or a Library id. */
const plainModel = (cfg, ref) => { const m = arr(cfg.media).find((x) => x && x.id === ref), path = m ? m.path || '' : String(ref || ''); return PLAIN.test(path) ? ref : TWIN[path] || ''; };

/* ---------- from the plan to a site ---------- */
const ROOT = 'company';
const idFor = (name, used) => { const base = /[a-z0-9]/i.test(P(name)) ? slugFor(P(name), []).slice(0, 40).replace(/-+$/, '') : 'service'; let id = base; for (let n = 2; used.has(id); n++) id = base + '-' + n; used.add(id); return id; };
const over = (rec, k, v) => { if (has(v)) { const was = tx(rec[k]); rec[k] = T(v.en || (v.ar ? '' : was.en), v.ar || (v.en ? '' : was.ar)); } };
/** A name of the plan on a service of Dorma X: the other language stays while it is the same name. */
const rename = (c, name) => { const was = tx(c.label), same = fold(name.en || was.en) === fold(was.en) || (name.ar && fold(name.ar) === fold(was.ar)); c.label = T(name.en || (same ? was.en : ''), name.ar || (same ? was.ar : '')); };
/**
 * The settings the website maker starts from.
 * @param {any} planIn @param {any} starter normalize(null) @param {any} [sys] settings of Dorma X
 */
export function planSource(planIn, starter, sys = null) {
  const plan = cleanPlan(planIn), cfg = clone(starter), C = plan.company, look = plan.look, line = has(C.line) ? C.line : C.what;
  Object.assign(cfg, { pages: [], modals: [], flows: [], posts: [], products: [], needs: [], blocks: [], campaigns: [], adCarousels: [], catalogues: [], styles: [], libIgnore: [], catMoved: {}, branches: [], libLinks: [] });
  cfg.media = arr(cfg.media).filter((m) => m && m.kind === 'scene');
  applyBrand(cfg, { name: C.name.en || C.name.ar, nameAr: C.name.ar, line: line.en || line.ar, lineAr: line.ar, colour: look.colours[0], colour2: look.colours[1], languages: look.languages || 'both', defaultLang: look.first || 'en', phone: plan.contact.phone, whatsapp: plan.contact.whatsapp, email: plan.contact.email });
  cfg.site.brand = T(C.name.en || C.name.ar, C.name.ar); cfg.site.kit = null;
  if (isObj(cfg.glossary)) cfg.glossary = { ...cfg.glossary, terms: [], closings: [] };
  cfg.company = { ...cfg.company, short: C.short, what: has(C.what) ? C.what : line, audience: C.audience, place: C.place, tone: C.tone, facts: C.facts, never: C.never, cta: P(look.button) };
  cfg.site.facts = { ...plan.numbers };
  if (isObj(cfg.waButton)) cfg.waButton = { ...cfg.waButton, show: !!plan.contact.whatsapp, number: '' };
  if (isObj(cfg.bottomBar)) cfg.bottomBar = { ...cfg.bottomBar, items: arr(cfg.bottomBar.items).filter((it) => it && it.action && (it.action.type in plan.contact ? plan.contact[it.action.type] : true)).map((it) => (it.action.type in plan.contact ? { ...it, action: { ...it.action, target: '' } } : it)) };
  cfg.branches = plan.branches.filter((b) => has(b.title) || has(b.address)).map((b, i) => ({ id: 'br-' + (i + 1), title: has(b.title) ? b.title : clone(C.name), what: '', address: b.address, phone: b.phone, phone2: '', whatsapp: '', email: '', hours: '', map: /^https:\/\//i.test(b.map) ? b.map : '', zoom: 15, media: '', hidden: false }));
  /* services: the plan's own tree; one that Dorma X has keeps its id there and follows it */
  cfg.categories = []; const S = plan.services.filter((s) => has(s.name)), same = sameInSystem(plan, sys);
  if (same.size) take(cfg, sys, { ids: [...same.values()], words: true, writer: true });
  const keep = new Set(same.values()), got = new Map(cfg.categories.filter((c) => keep.has(c.id)).map((c) => [c.id, c])), used = new Set([ROOT, 'home', 'services', 'about', 'start', 'work', 'projects', 'articles', ...keep, 'unclassified', 'backgrounds', '3d-models']), made = new Map();
  cfg.media = cfg.media.filter((m) => m.kind === 'scene' || keep.has(m.category));
  const at = (name, parent) => { const key = fold(P(name)); let c = made.get(key); if (!c) { const sid = same.get(key); c = (sid && got.get(sid)) || { id: idFor(name, used), label: clone(name) }; c.parent = parent; delete c.kind; delete c.off; delete c.hidden; rename(c, name); made.set(key, c); } return c; };
  const root = { id: ROOT, kind: 'service', label: clone(cfg.site.brand), text: clone(line), desc: has(C.story) ? C.story : clone(line) };
  const groups = new Set(S.filter((s) => has(s.group) && fold(P(s.group)) !== fold(P(s.name))).map((s) => fold(P(s.group))));
  S.forEach((s) => { const own = groups.has(fold(P(s.name))), g = !own && groups.has(fold(P(s.group))) ? at(s.group, ROOT) : null, c = at(s.name, g ? g.id : ROOT); over(c, 'text', s.text); over(c, 'desc', s.desc); });
  cfg.categories = [root, ...made.values(), { id: 'backgrounds', label: 'Backgrounds & Textures' }];
  if (!isDorma(plan)) { made.forEach((c) => { c.model = plainModel(cfg, serviceModel(cfg, c.id)) || 'none'; }); cfg.media = cfg.media.filter((m) => m.kind !== 'model' || PLAIN.test(m.path || '')); }
  const values = [['mission', T('Mission', 'رسالتنا')], ['vision', T('Vision', 'رؤيتنا')], ['values', T('Values', 'قيمنا')]].filter(([k]) => has(plan.values[k])).map(([k, title]) => ({ title, text: plan.values[k] }));
  cfg.pages = values.length > 1 ? [{ id: 'about', title: T('About'), sections: [{ id: 'values', type: 'features', items: values }] }] : []; // where sitemaker.js looks for them
  return cfg;
}
/** The maker's brief for that site. */
export function planBrief(cfg, planIn) {
  const plan = cleanPlan(planIn), { company: C, look } = plan, depth = hasGroups(cfg, ROOT) ? 'tree' : 'all';
  return cleanBrief(cfg, { ...briefFrom(cfg, ROOT), depth, services: mainServices(cfg, ROOT, depth).map((c) => c.id), name: cfg.site.brand, own: true, audience: T(C.audience), goal: look.goal || 'brief', line: has(C.line) ? C.line : C.what, style: look.style, feel: look.feel.length ? look.feel : ['friendly', 'precise'],
    colours: [look.colours[0] || '#0072bc', look.colours[1] || '', look.colours[2] || ''], dark: look.ground !== 'light', level: look.level || 'some', languages: look.languages || 'both', defaultLang: look.first || 'en', facts: true, values: true, logos: '', note: plan.notes.text });
}

let N = 0;
const sec = (type, o) => ({ id: 'pln-' + (++N).toString(36), ...clone(blankSection(type) || {}), type, eyebrow: '', ...clone(o) });
const written = (plan) => plan.articles.filter((a) => has(a.title) && has(a.body));
const EXTRA = { projects: T('Projects', 'مشروعاتنا'), articles: T('Articles', 'مقالات') };
/** The page list of the maker, with the pages only a plan has. */
export function planRows(cfg, brief, planIn) {
  const plan = cleanPlan(planIn), rows = planPages(cfg, brief), P2 = plan.projects.filter((p) => has(p.title)).length, A = written(plan).length, many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const more = [...(P2 ? [{ id: 'projects', title: { ...EXTRA.projects }, on: true, must: false, note: many(P2, 'project') + '. Add a picture to each in the studio.' }] : []), ...(A ? [{ id: 'articles', title: { ...EXTRA.articles }, on: true, must: false, note: many(A, 'article') + ', the blog page.' }] : [])];
  const i = rows.findIndex((r) => r.id === 'about'); rows.splice(i < 0 ? rows.length : i, 0, ...more); return rows.filter((r) => r.id !== 'work' && (r.id !== 'articles' || more.includes(r)));
}
/** What is left out of the new site, in the words of a plan. */
export const planLeft = (cfg, brief, plan, sys) => { const bare = leftOut(cfg, brief).filter((x) => /^No text yet/.test(x)), c = planCheck(plan, sys); return [...c.later.filter((x) => !/^No text yet/.test(x)), ...bare]; };

/**
 * The settings of the new site: every page of the maker, then projects, articles and questions.
 * @param {any} cfg planSource() @param {any} brief @param {any} home @param {any} planIn
 * @param {{ pages?: any[] | null, only?: string[] | null, uid?: (() => string) | null, today?: string }} [o]
 */
export function makeFromPlan(cfg, brief, home, planIn, { pages = null, only = null, uid = null, today = new Date().toISOString().slice(0, 10) } = {}) {
  const plan = cleanPlan(planIn), rows = pages || planRows(cfg, brief, plan), on = (id) => rows.some((r) => r.id === id && r.on !== false), out = buildWebsite(cfg, brief, home, { pages: rows.filter((r) => !EXTRA[r.id]), only, uid }), st = home.style, page = (id) => out.pages.find((p) => p.id === id);
  /* openings that start with one of Dorma's objects open with words alone */
  if (!isDorma(plan)) out.pages.forEach((p) => p.sections.forEach((s, i) => { if (typeof s.model !== 'string' || !s.model || plainModel(out, s.model) === s.model) return; s.model = ''; s.decor = 'none'; if (s.type === 'modelHero') p.sections[i] = sec(st + (st === 'street' ? 'Hero' : 'Intro'), { title: s.title, text: s.text, button: s.button, ...(st === 'show' ? { model: '', decor: 'none' } : {}) }); }));
  if (!isDorma(plan)) out.media = out.media.filter((m) => m.kind !== 'model' || PLAIN.test(m.path || ''));
  const svc = new Map(out.categories.filter((c) => c.parent).flatMap((c) => [[fold((c.label || {}).en), c], [fold((c.label || {}).ar), c]])); svc.delete(''); const find = (name) => svc.get(fold(name)) || null;
  const none = { label: '', action: { type: 'none', target: '' } }, go = (id, label) => ({ label, action: { type: 'page', target: id } }), B = brief.colours;
  const add = (id, sections, before) => { const pg = { id, title: tx((rows.find((r) => r.id === id) || {}).title || EXTRA[id]), nav: true, layout: 'cinematic', sections }; applyPageTheme(pg, st); pg.deco = { ...(pg.deco || {}), btnLook: 'solid' }; const i = out.pages.findIndex((p) => p.id === before); out.pages.splice(i < 0 ? out.pages.length : i, 0, pg); };
  const contact = () => { const s = (page('about') || page('home') || { sections: [] }).sections.find((x) => /Contact$/.test(x.type)); return s ? [{ ...clone(s), id: 'pln-' + (++N).toString(36) }] : []; };
  const beforeEnd = (p, ...list) => { if (!p) return; const i = p.sections.findIndex((x) => /Contact$/.test(x.type)); p.sections.splice(i < 0 ? p.sections.length : i, 0, ...list); };
  /* projects: real ones in words; each leads to its service. A picture is never borrowed for them. */
  const work = plan.projects.filter((p) => has(p.title)), cards = (L, title, button = none) => sec('cards', { title, cols: Math.min(3, L.length), fresh: 'solid', freshPaint: 'own', freshA: B[0], freshB: B[2] || B[0], freshC: B[1] || B[0], button,
    items: L.map((p) => { const c = find(p.service); return { media: '', icon: (c && c.icon) || '', kicker: c ? c.label : '', title: p.title, text: p.text, tag: '', whole: !!c, button: c && on('svc-' + c.id) ? go('svc-' + c.id, UI.more) : none }; }) });
  if (work.length && on('projects')) { if (!only || only.includes('projects')) add('projects', [cards(work, tx((rows.find((r) => r.id === 'projects') || {}).title || EXTRA.projects)), ...contact()], 'about');
    beforeEnd(page('home'), cards(work.slice(0, 3), EXTRA.projects, work.length > 3 ? go('projects', T('All projects', 'كل المشروعات')) : none)); }
  /* articles: a text makes one that shows; a title alone waits, hidden */
  plan.articles.filter((a) => has(a.title)).forEach((a) => { const c = find(a.service), id = 'post-' + (out.posts.length + 1); out.posts.push({ id, slug: slugFor(P(a.title), out.posts.map((p) => p.slug)), kind: 'article', title: a.title, date: today, category: c ? c.id : '', tags: a.tags.split(/[,;،]/).map((x) => x.trim()).filter(Boolean), author: clone(out.site.brand),
    cover: c && c.cover && out.media.some((m) => m.id === c.cover) ? c.cover : '', excerpt: a.summary, body: a.body, published: has(a.body), publishAt: '', hideAt: '' }); });
  if (written(plan).length && on('articles')) { if (!only || only.includes('articles')) add('articles', [sec('blog', { title: tx((rows.find((r) => r.id === 'articles') || {}).title || EXTRA.articles), style: 'magazine', limit: 0 }), ...contact()], 'about');
    beforeEnd(page('home'), sec('blog', { title: EXTRA.articles, style: 'grid', limit: 3, filters: false })); }
  const asked = plan.questions.filter((q) => has(q.q) && has(q.a)); if (asked.length) { const p = page('start'); if (p) beforeEnd(p, sec('faq', { title: T('Questions and answers', 'أسئلة وأجوبة'), items: asked.map((q) => ({ title: q.q, text: q.a })) })); }
  /* the words on the main button, everywhere it stands */
  if (has(plan.look.button)) { const w = T(plan.look.button.en || plan.look.button.ar, plan.look.button.ar), walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (isObj(v)) { if (isObj(v.action) && isObj(v.label) && v.label.en === UI.start.en) v.label = clone(w); Object.values(v).forEach(walk); } }; walk(out.pages); walk(out.site); const s = page('start'); if (s && s.title.en === UI.start.en) s.title = clone(w); }
  out.site.kit = { ...out.site.kit, from: 'plan' };
  return out;
}
