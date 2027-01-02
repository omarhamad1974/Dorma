/* ================= ONE PLACE FOR ANY .MD FILE: WHAT IS THIS FILE? =================
   Pages and content → Import from a file takes any text file the studio knows. This says what a file holds, by asking the
   readers that already exist (each keeps its own rules), so nobody has to know where a file belongs.
   Pure: no page, no store. The screen is anyfilepanel.js. */
import { splitBlocks, parseBlock } from './mdimport';
import { parsePlanFile, parsePillars } from './contentplan';
import { readAnswer } from './reffinder';
import { LIST_KEYS, readCosts } from './printcost';
import { parseSheet } from './factsheet';
import { answered, PARTS as PLAN_PARTS, readPlan } from './siteplan';
import { readSentences } from './sentencesfile';
import { parseRefs } from './svcrefs';

/** id, what it is called, the tab that reads it ('' = read right here by the import box, type = id). */
export const KINDS = [
  ['posts', 'Articles', ''], ['pages', 'Pages and sections', ''], ['slides', 'Carousel slides', ''], ['flows', 'Step buttons (flows)', ''], ['modals', 'Pop-ups', ''],
  ['library', 'Library names and tags', ''], ['colours', 'Colours and palettes', ''], ['icons', 'Icons', ''],
  ['sheet', 'Company fact sheet', 'site'], ['refs', 'Service facts for AI', 'svcRefs'], ['found', 'Reference pages found by an AI', 'svcRefs'], ['sentences', 'Short sentences', 'categories'],
  ['content', 'Content plan: topics, texts or pillars', 'contentPlan'], ['plan', 'Plan for a whole website', 'davinci'], ['costs', 'Print costs', 'printCosts'],
];
const KIND = Object.fromEntries(KINDS.map((k) => [k[0], k]));
export const kindLabel = (id) => (KIND[id] || ['', 'Not recognised'])[1];
export const kindTab = (id) => (KIND[id] || ['', '', ''])[2];

const many = (n, one, more = one + 's') => n + ' ' + (n === 1 ? one : more);
const clean = (t) => String(t ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const words = (t) => (String(t).match(/[\p{L}\p{N}]+/gu) || []).length;
const mostlyArabic = (t) => (t.match(/[\u0621-\u064a]/g) || []).length > (t.match(/[a-z]/gi) || []).length;

/* Files the studio makes for an AI: they hold questions, not answers. */
const ASKS = [[/^#\s+.*content generator brief/im, 'This is the file for the AI, not its answer. Give it to the AI, then bring in what it writes.'],
  [/^#\s+Find reference pages\s*$/im, 'This is the request for the AI, not its answer. Give it to Claude or ChatGPT, then bring in what it finds.']];

/** One article written as plain Markdown (a title, then the text; also with the small "title:, date:" head other tools put on top)
    as the block the article reader knows. '' when it isn't one. */
export function articleBlock(input, today = '') {
  let text = clean(input).trim(); const head = {}, fm = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (fm && /^title\s*:/im.test(fm[1]) && !/^(body|text|image|cover|items|page|section|name|file)[^:\n]*:/im.test(fm[1])) {
    fm[1].split('\n').forEach((l) => { const m = /^([A-Za-z]+)\s*:\s*(.*)$/.exec(l); if (m) head[m[1].toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, ''); });
    text = fm[2].trim();
  } else if (/^\s*-{3,}\s*$/m.test(text) && splitBlocks(text)?.some((b) => /^(title|name|page|section|file|image|my colours|palette)[^:\n]*:/im.test(b))) return '';
  const h1 = /^#\s+(.+?)\s*#*$/m.exec(text); let title = head.title || '';
  if (h1 && !text.slice(0, h1.index).trim()) { title = title || h1[1].replace(/\*\*/g, ''); text = text.slice(h1[0].length).trim(); }
  if (!title || words(text) < 40) return '';
  const body = text.replace(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/gm, '').replace(/^#\s+/gm, '## ').replace(/\n{3,}/g, '\n\n').trim(), ar = mostlyArabic(body) ? ' (Arabic)' : '';
  const date = /^\d{4}-\d{2}-\d{2}/.test(head.date || '') ? head.date.slice(0, 10) : today, tags = (head.tags || head.keywords || '').replace(/^\[|\]$/g, '').replace(/["']/g, ''), say = head.description || head.summary || head.excerpt || '';
  return ['---', `Title${ar}: ${title}`, date ? 'Date: ' + date : '', head.category ? 'Category: ' + head.category : '', tags ? 'Tags: ' + tags : '', say ? `Summary${ar}: ${say}` : '', `Body${ar}:`, body, ''].filter((l, i, L) => l || i === L.length - 1).join('\n');
}

/* which of the eight templates a file of blocks follows: the first line of a block mostly says it */
const TELL = [['colours', /^(my colou?rs|palette)$/], ['pages', /^(page|section|layout)$/], ['icons', /^svg$/], ['library', /^(file|kind)$/], ['posts', /^(body|published|author|excerpt|summary|tags|date)$/],
  ['modals', /^(type|media|captions|more|kicker|small label|modal|services)$/], ['flows', /^(separator|items)$/], ['slides', /^(image|phone image|seconds|flow|subtitle|eyebrow)$/]];
function blockKind(text) {
  const blocks = splitBlocks(text); if (!blocks) return null;
  const score = {}; let n = 0;
  blocks.forEach((b) => {
    const keys = [...new Set(parseBlock(b).entries.map((e) => e.key.replace(/\s*\(?\b(arabic|ar)\b\)?\s*/, '').trim()))]; if (!keys.length) return; n++;
    TELL.forEach(([id, re], i) => { const hits = keys.filter((k) => re.test(k)).length; if (hits) score[id] = (score[id] || 0) + hits + (TELL.length - i) / 100 + (i < 4 ? 3 : 0) + (id === 'posts' && keys.includes('body') ? 3 : 0); });
  });
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return best ? { kind: best[0], n } : null;
}

/** What a file is: { kind, say, text } (text = what to hand to its reader), or { kind: '', error }.
    cfg = the draft (to recognise its services and folders); today = the date for an article that has none. */
export function recognise(input, cfg = {}, today = '') {
  const text = clean(input), t = text.trim(); if (!t) return { kind: '', error: 'This file is empty.' };
  const is = (kind, say) => ({ kind, say, text });
  if (t[0] === '{' || /^```json/i.test(t)) {
    const r = readPlan(t); if (!r.ok) return { kind: '', error: r.error };
    return is('plan', planSays(r.plan));
  }
  for (const [re, error] of ASKS) if (re.test(t) && !(re.source.includes('Find') && readAnswer(cfg, t).some((x) => x.found.length))) return { kind: '', error };

  const pillars = parsePillars(t); if (pillars.length) return is('content', many(pillars.length, 'pillar'));
  if (/^\s*#{1,6}\s*\**\s*(TOPIC|CONTENT)\s*:?\s*`?[A-Za-z0-9-]+`?\s*\**\s*$/im.test(t)) { const p = parsePlanFile(t); if (p.topics.length + p.contents.length) return is('content', [p.topics.length ? many(p.topics.length, 'topic') : '', p.contents.length ? 'texts for ' + many(p.contents.length, 'topic') : ''].filter(Boolean).join(', ')); }

  const title = (/^#\s+(.+)$/m.exec(t) || ['', ''])[1];
  if (/^print costs/i.test(title)) { const r = readCosts(t); return is('costs', many(LIST_KEYS.filter((k) => r.counts[k]).length, 'list')); }
  if (/^company fact sheet/i.test(title)) return sheetSays(is, t);
  if (/^website plan/i.test(title)) { const r = readPlan(t); return r.ok ? is('plan', planSays(r.plan)) : { kind: '', error: r.error }; }

  const sent = readSentences(t), own = (id) => (cfg.categories || []).some((c) => c && c.id === id);
  if (/^short sentences/i.test(title) || sent.some((e) => e.id && own(e.id))) return sent.length ? is('sentences', 'sentences for ' + many(sent.length, 'service or folder', 'services and folders')) : { kind: '', error: 'This is the template for short sentences, but nothing is written in it yet.' };
  if (/\{#[\w-]+\}/.test(t)) { const f = readAnswer(cfg, t); if (f.length) return is('found', 'pages for ' + many(f.length, 'service or folder', 'services and folders')); }

  const b = blockKind(t), art = articleBlock(text, today);
  if (b && !(art && b.n < 2)) return is(b.kind, many(b.n, 'block'));

  const sheet = parseSheet(t); if (Object.keys(sheet.parts).length > 1) return sheetSays(is, t);
  const plan = readPlan(t); if (plan.ok && !plan.sheet && PLAN_PARTS.filter((p) => answered(plan.plan, p.id)).length > 1) return is('plan', planSays(plan.plan));
  const ent = parseRefs(t).entries.filter((e) => (e.num || e.ar) && (e.brief || e.briefAr || e.links.length || e.notes)); if (ent.length) return is('refs', 'facts for ' + many(ent.length, 'service'));
  if (sent.length && /^\s*(?:[-*+]\s+|\d+[.)]\s*)?(EN|AR)\s*[:：]/im.test(t)) return is('sentences', 'sentences for ' + many(sent.length, 'service or folder', 'services and folders'));
  const costs = readCosts(t); if (LIST_KEYS.some((k) => costs.counts[k])) return is('costs', many(LIST_KEYS.filter((k) => costs.counts[k]).length, 'list'));
  const loose = readAnswer(cfg, t).filter((x) => x.id); if (loose.length) return is('found', 'pages for ' + many(loose.length, 'service or folder', 'services and folders'));
  if (art) return { kind: 'posts', say: 'one article', text: art };
  return { kind: '', error: 'The studio doesn’t know this kind of file. Say what it is, or start from one of the templates below.' };
}
const planSays = (plan) => many(PLAN_PARTS.filter((p) => answered(plan, p.id)).length, 'part') + ' filled in';
const sheetSays = (is, t) => { const s = parseSheet(t), n = Object.keys(s.parts).length + Object.keys(s.numbers).length; return n ? is('sheet', many(n, 'part') + ' filled in') : { kind: '', error: 'This fact sheet is still empty. Write under its headings, then bring it in.' }; };

/* ---------- handing a file to the tab that reads it ---------- */
let waiting = null;
/** Leaves a file for the tab that reads its kind. */
export const handFile = (kind, text, name) => { waiting = { kind, text, name }; };
/** The file waiting for this kind, once. */
export function takeFile(kind) { if (!waiting || waiting.kind !== kind) return null; const w = waiting; waiting = null; return w; }
