/* "Create an article" (studio → Pages and content → News and articles): one article at a time, written from a type, a tone,
   a length, a category (its own writing reference), the main link and the global reference links.
   mode "write": the title, the short text and the paragraphs in ONE language (English first).
   mode "translate": the English article put into Arabic, with the same number of paragraphs, so each section lines up.
   layout "headings": the studio's article template (an opening, headings with short text and bullet lists, a closing line that
   invites the reader to get in touch, tags). The AI answers in parts; flattenParts turns them into the same list of
   blocks ("## Heading", "- item" lines, plain text) that "plain" articles use, so the studio handles both alike.
   action "articleTopics": a few article ideas for a service that the site hasn't covered yet.
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */
// @ts-ignore Deno needs the .ts ending; the studio's TypeScript check (which also reads this file for the tests) doesn't allow it
import { arabicStyle } from './arabicstyle.ts';
// @ts-ignore (Deno wants the extension)
import { callIt, whoFor, whoIs, arabicName, sheetBlock, type Company } from './company.ts';
// @ts-ignore (Deno wants the extension)
import { cut, cleanUrls, TUNE, factsRule, generalRule, svcRefRule, refLines, tidy, LIMITS, GAP, GAP_AR, type RefPage } from './prompt.ts';

export const ARTICLE_TYPES = ['news', 'announcement', 'howto', 'case', 'event'] as const;
export type ArticleType = typeof ARTICLE_TYPES[number];
export const ARTICLE_LENGTHS = ['short', 'medium', 'long'] as const;
export type ArticleLength = typeof ARTICLE_LENGTHS[number];

/** How many paragraphs (sections) and roughly how many words each length means. */
export const LENGTH_PLAN: Record<ArticleLength, { paras: number; words: [number, number] }> = {
  short: { paras: 3, words: [120, 180] },
  medium: { paras: 5, words: [280, 380] },
  long: { paras: 7, words: [500, 700] },
};

/** How many headings each length gets in the "headings" layout. */
export const HEADING_PLAN: Record<ArticleLength, [number, number]> = { short: [2, 2], medium: [3, 4], long: [4, 6] };
export const ARTICLE_LAYOUTS = ['plain', 'headings'] as const;
export type ArticleLayout = typeof ARTICLE_LAYOUTS[number];

/** The same types for the "headings" layout. */
const TYPE_HEADINGS: Record<ArticleType, string> = {
  news: 'NEWS STORY. The opening gives the news itself (what happened, for whom, when and where if given). The headings cover the details, the background and why it matters to clients.',
  announcement: 'ANNOUNCEMENT. The opening says what is new. The headings cover the details, who it helps and how to use it.',
  howto: 'HOW-TO GUIDE. The opening names the reader\'s decision or problem. The headings go through it in the order the reader would, with practical checks they can do themselves.',
  case: 'CASE STUDY. The headings tell the situation, what was done and what came of it, using ONLY the facts in the topic, the notes and the reference. Where a fact (the client, the numbers, the result) was not given, write the placeholder instead of inventing it.',
  event: 'EVENT RECAP. The opening says what the event was and where or when it was, if given. The headings cover what happened, the highlights and what comes next.',
};

/** What each type of article does, paragraph by paragraph. */
const TYPE_PLAN: Record<ArticleType, string> = {
  news: 'NEWS STORY. Paragraph 1 gives the news itself in two sentences (what happened, for whom, when and where if given). The next paragraphs give the details, the background and why it matters to clients. The last one says what happens next.',
  announcement: 'ANNOUNCEMENT. Paragraph 1 says what is new. The next paragraphs give the details, who it helps and how. The last one tells the reader what to do next (for example ask for a quote).',
  howto: 'HOW-TO GUIDE. Paragraph 1 says what the reader will be able to do and why it matters. Then ONE step per paragraph, in order, each starting with a plain word such as "First", "Next" or "Then" (no numbered lists, no bullet points). The last paragraph gives a practical tip and where to get help.',
  case: 'CASE STUDY. Tell it as the situation, what was done, and what came of it, using ONLY the facts in the topic, the notes and the reference. Where a fact (the client, the numbers, the result) was not given, write the placeholder instead of inventing it.',
  event: 'EVENT RECAP. Paragraph 1 says what the event was and where or when it was, if given. The next paragraphs cover what happened and the highlights. The last one thanks people and says what comes next.',
};

export interface ArticleFrom { title: string; excerpt: string; paragraphs: string[] }
export interface ArticleRequest {
  action: 'articleWrite';
  mode: 'write' | 'translate';
  type: ArticleType; tone: string; length: ArticleLength; lang: 'en' | 'ar';
  category: { en: string; ar: string };
  topic: string; notes: string;
  layout: ArticleLayout;
  /** Writing help → AI writer → Lengths and style: how many words this length means (the plan's own when not set) */
  words?: [number, number];
  /** the category's own writing reference (brief and notes), from the studio */
  svcRef: string;
  general: boolean;
  brand: string; arabic: string; avoid: string; glossary?: string; company?: Company;
  /** main link first, then the category's links, then the global ones (3 at most) */
  refUrls: string[]; refs?: RefPage[];
  from?: ArticleFrom;
}
export type ArticleAnswer = { title: string; excerpt: string; paragraphs: string[]; tags?: string[] };

const one = (v: unknown, n: number) => cut(v, n).replace(/\s+/g, ' ').trim();

/** A [fewest, most] range of 40 to 2000 words, or undefined. */
function articleRange(v: unknown): [number, number] | undefined {
  if (!Array.isArray(v) || v.length < 2) return undefined;
  const lo = Math.round(Number(v[0])), hi = Math.round(Number(v[1]));
  return lo >= 40 && hi >= lo && hi <= 2000 ? [lo, hi] : undefined;
}

/** Checks and trims a request. Returns an error message, or the cleaned request. */
export function cleanArticle(body: unknown): ArticleRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'articleWrite') return 'Unknown action.';
  const mode = b.mode === 'translate' ? 'translate' : 'write';
  const type = ARTICLE_TYPES.includes(b.type as ArticleType) ? (b.type as ArticleType) : 'news';
  const length = ARTICLE_LENGTHS.includes(b.length as ArticleLength) ? (b.length as ArticleLength) : 'medium';
  const tone = typeof b.tone === 'string' && TUNE.tone.options.some((o) => o[0] === b.tone) ? (b.tone as string) : 'auto';
  const c = (b.category && typeof b.category === 'object' ? b.category : {}) as Record<string, unknown>;
  const category = { en: one(c.en, 120), ar: one(c.ar, 120) };
  const topic = one(b.topic, 300), notes = cut(b.notes, LIMITS.brief).trim();
  const out: ArticleRequest = {
    action: 'articleWrite', mode, type, tone, length, lang: b.lang === 'ar' ? 'ar' : 'en', category, topic, notes,
    svcRef: cut(b.svcRef, LIMITS.svcRef), general: b.general === true,
    brand: cut(b.brand, LIMITS.brand), arabic: cut(b.arabic, LIMITS.short), avoid: cut(b.avoid, LIMITS.short),
    refUrls: cleanUrls(b.refs), layout: b.layout === 'headings' ? 'headings' : 'plain', words: articleRange(b.words),
  };
  if (mode === 'translate') {
    const f = (b.from && typeof b.from === 'object' ? b.from : {}) as Record<string, unknown>;
    const paragraphs = (Array.isArray(f.paragraphs) ? f.paragraphs : []).map((p) => cut(p, 3000).trim()).filter(Boolean).slice(0, 60);
    const from = { title: one(f.title, 200), excerpt: cut(f.excerpt, 600).trim(), paragraphs };
    if (!from.title && !from.excerpt && !paragraphs.length) return 'There is nothing to translate yet. Write the English article first.';
    out.from = from; out.lang = 'ar'; out.refUrls = [];
    return out;
  }
  if (!topic) return 'What is the article about? Write the topic in a few words.';
  return out;
}

/** The answer comes in parts (opening, sections, closing, tags) rather than as a list of paragraphs. */
const inParts = (r: ArticleRequest) => r.mode === 'write' && r.layout === 'headings';

export function articleSystem(r: ArticleRequest): string {
  const langName = r.lang === 'ar' ? 'natural Modern Standard Arabic' : 'English';
  const rules = [
    `You write news and blog articles for the website of ${r.mode === 'translate' ? whoIs(r.company) : whoFor(r.company)}.`,
    'The site editor will read, tune and publish what you write. Write ONE article.',
    '',
  ];
  if (r.mode === 'translate') {
    rules.push(
      'You translate the article below into natural Modern Standard Arabic for Arabic readers: not word for word, but saying the same thing with the same facts.',
      'Some paragraphs carry marks. Keep them: a paragraph that starts with "## " is a heading and stays one line starting with "## "; a list keeps one line per item, each starting with "- ", with the same number of items; keep the web address of a [link](address) unchanged; keep **bold** and > quote marks.',
      `Keep EXACTLY the same number of paragraphs, in the same order, so the sections line up one to one. Keep every placeholder such as ${GAP} as ${GAP_AR}.`,
      'Keep brand and product names as written. Do not add or remove information.' + (arabicName(r.company) ? ' ' + arabicName(r.company) : ''),
      arabicStyle());
  } else {
    rules.push(r.general ? generalRule(r.company) : factsRule('the topic, the notes, the brand notes, the category reference and the reference pages'));
    rules.push(`LANGUAGE. Write in ${langName}.`);
    const plan = LENGTH_PLAN[r.length], words = r.words || plan.words, [h0, h1] = HEADING_PLAN[r.length];
    if (r.layout === 'headings') {
      rules.push(TYPE_HEADINGS[r.type]);
      rules.push(`SHAPE. An opening, then ${h0 === h1 ? h0 : `${h0} to ${h1}`} sections, then a closing: about ${words[0]} to ${words[1]} words in all.
- opening: one paragraph of 2 to 4 sentences that names the reader's situation and says what will help. No heading. Do not start with "In today's world" or similar.
- sections: each has a heading of 2 to 7 words in sentence case that says something specific (never "Introduction", "Overview" or "Conclusion"), and one or two paragraphs of 2 or 3 sentences.
- bullets: in one or two of the sections, where the reader has things to check, compare or prepare, 3 to 5 short items; the last paragraph before them leads into the list and ends with a colon. In the other sections leave bullets empty.
- after: optional, one short paragraph after the list; otherwise empty.
- closing: one or two sentences that tell the reader what to share with ${callIt(r.company)} (the details that matter for this topic) and what ${callIt(r.company)} will help them decide.`);
      rules.push('TEXT. Plain text only inside every part: no #, no *, no dashes at the start of a bullet, no emojis, no hashtags, no exclamation marks. TAGS: 3 to 5 short topics in English, each one to three words, capitalised like "Large Format".');
    } else {
    rules.push(TYPE_PLAN[r.type]);
    rules.push(`LENGTH. Exactly ${plan.paras} paragraphs, about ${words[0]} to ${words[1]} words in all. Each paragraph is 2 to 4 sentences of plain text: no headings, no lists, no bold, no emojis, no hashtags, no exclamation marks. Each paragraph stands on its own, so the editor can place a picture between any two of them.`);
    }
    rules.push('TITLE. At most 70 characters, clear and specific, no clickbait, no quotation marks, no full stop. SHORT TEXT: one or two sentences of 25 to 40 words that tell the reader what the article gives them; it is shown on the list of articles and under the title.');
    const tone = TUNE.tone.options.find((o) => o[0] === r.tone);
    rules.push(tone && tone[2] ? tone[2] : 'Tone: clear, practical and confident. Short sentences. Speak to the reader as "you". Lead with a concrete client need.');
    rules.push('SOURCES. Quotes: never invent a quote or attribute words to a person. Reference pages are for facts and terms only: write in your own words and never present another company\'s claims, clients, prices or results as this company\'s own.');
    if (r.lang === 'ar') rules.push(arabicStyle());
    if (r.lang === 'ar') rules.push('ARABIC. Write for Arabic readers, in natural Modern Standard Arabic, with Arabic punctuation.' + (arabicName(r.company) ? ' ' + arabicName(r.company) : ''));
    if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
    if (r.arabic && r.lang === 'ar') rules.push(`ARABIC NOTES from the editor: ${r.arabic}`);
    if (r.glossary) rules.push(r.glossary);
    if (r.svcRef) rules.push('', svcRefRule(), r.svcRef);
    const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
    if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  }
  rules.push('', inParts(r)
    ? 'Answer with JSON only: {"title": string, "excerpt": string, "opening": string, "sections": [{"heading": string, "paragraphs": [string, …], "bullets": [string, …], "after": string}, …], "closing": string, "tags": [string, …]}.'
    : 'Answer with JSON only: {"title": string, "excerpt": string, "paragraphs": [string, …]}.');
  return rules.join('\n');
}

export function articleUser(r: ArticleRequest): string {
  const out: string[] = [];
  if (r.mode === 'translate' && r.from) {
    out.push('ARTICLE TO TRANSLATE:', `Title: ${r.from.title}`, `Short text: ${r.from.excerpt}`, `Paragraphs (${r.from.paragraphs.length}):`);
    r.from.paragraphs.forEach((p, i) => out.push(`[${i + 1}] ${p}`));
    out.push('', `Return exactly ${r.from.paragraphs.length} paragraphs.`);
    return out.join('\n');
  }
  const cat = [r.category.en, r.category.ar].filter(Boolean).join(' | ');
  out.push(`TOPIC: ${r.topic}`);
  if (cat) out.push(`CATEGORY: ${cat}`);
  if (r.notes) out.push('', 'NOTES FROM THE EDITOR (facts to use):', r.notes);
  out.push('');
  refLines(out, r.refs);
  out.push('WRITE the article now.');
  return out.join('\n');
}

const STR = { type: 'STRING' }, STRS = { type: 'ARRAY', items: STR };
const PARTS_SCHEMA = {
  type: 'OBJECT', required: ['title', 'excerpt', 'opening', 'sections', 'closing', 'tags'],
  properties: { title: STR, excerpt: STR, opening: STR,
    sections: { type: 'ARRAY', items: { type: 'OBJECT', required: ['heading', 'paragraphs', 'bullets'], properties: { heading: STR, paragraphs: STRS, bullets: STRS, after: STR } } },
    closing: STR, tags: STRS },
};

export function articleBody(r: ArticleRequest, model: string): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    temperature: r.mode === 'translate' ? 0.3 : 0.6, maxOutputTokens: 8192, responseMimeType: 'application/json',
    responseSchema: inParts(r) ? PARTS_SCHEMA : { type: 'OBJECT', properties: { title: { type: 'STRING' }, excerpt: { type: 'STRING' }, paragraphs: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['title', 'excerpt', 'paragraphs'] },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: articleSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: articleUser(r) }] }], generationConfig };
}

const strs = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === 'string' ? [v] : []).filter((x): x is string => typeof x === 'string');
/** Plain text of one part: no stray heading or list marks at the start, blank lines closed up. */
const plainPart = (v: unknown) => (typeof v === 'string' ? tidy(v, 'area').replace(/\s*\n+\s*/g, ' ').replace(/^(?:#{1,6}|[-*•]|\d+[.)])\s+/, '').trim() : '');

/** The parts of a "headings" answer → the article's blocks, in order. */
export function flattenParts(p: Record<string, unknown>): string[] {
  const out: string[] = [];
  const add = (v: unknown) => { const t = plainPart(v); if (t) out.push(t); };
  strs(p.opening).forEach(add);
  (Array.isArray(p.sections) ? p.sections : []).forEach((x) => {
    const s = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const heading = plainPart(s.heading).replace(/[.:。]+$/, ''), paras = strs(s.paragraphs).map(plainPart).filter(Boolean), bullets = strs(s.bullets).map(plainPart).filter(Boolean);
    if (!paras.length && !bullets.length) return;
    if (heading) out.push('## ' + heading);
    out.push(...paras);
    if (bullets.length) out.push(bullets.map((b) => '- ' + b).join('\n'));
    add(s.after);
  });
  strs(p.closing).forEach(add);
  return out;
}

/** Up to 5 short tags, each once. */
export function cleanTags(v: unknown): string[] {
  const out: string[] = [];
  strs(v).forEach((x) => { const t = one(x, 40).replace(/^#+/, '').replace(/[,\s]+/g, ' ').trim(); if (t && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t); });
  return out.slice(0, 5);
}

/** What kind of block a line of the article is; a translation must keep it. */
const markOf = (b: string) => (/^##\s/.test(b) ? 'heading' : /^-\s/.test(b) ? 'list' : 'text');
/** Puts back a heading or list mark that a translation dropped. */
function keepMark(from: string, to: string): string {
  const want = markOf(from); if (want === markOf(to)) return to;
  if (want === 'heading') return '## ' + plainPart(to);
  if (want === 'list') return to.split('\n').map((l) => l.replace(/^\s*(?:[-*•–]|[\d٠-٩]+[.)])\s*/, '').trim()).filter(Boolean).map((l) => '- ' + l).join('\n');
  return to.replace(/^#{1,6}\s+/, '');
}

/** Reads the answer: a title, a short text and the paragraphs, tidied. A translation must keep the paragraph count. */
export function readArticle(r: ArticleRequest, json: unknown): { article: ArticleAnswer } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  let p: Record<string, unknown> | null = null;
  try { p = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  if (!p || typeof p !== 'object') return { error: 'empty' };
  const title = typeof p.title === 'string' ? tidy(p.title.trim().replace(/[.。]+$/, ''), 'text') : '';
  const excerpt = typeof p.excerpt === 'string' ? tidy(p.excerpt, 'area') : '';
  if (inParts(r)) {
    const blocks = flattenParts(p);
    if (!title || blocks.length < 4 || !blocks.some((b) => b.startsWith('## '))) return { error: 'empty' };
    return { article: { title, excerpt, paragraphs: blocks, tags: cleanTags(p.tags) } };
  }
  let paragraphs = (Array.isArray(p.paragraphs) ? p.paragraphs : []).map((x) => (typeof x === 'string' ? tidy(x, 'area').replace(/\n{2,}/g, '\n') : '')).filter(Boolean);
  if (!title || !paragraphs.length) return { error: 'empty' };
  if (r.mode === 'translate' && r.from && paragraphs.length !== r.from.paragraphs.length) return { error: 'empty' };
  if (r.mode === 'translate' && r.from) paragraphs = paragraphs.map((x, i) => keepMark(r.from!.paragraphs[i], x));
  if (r.mode === 'write' && (paragraphs.length < 2 || paragraphs.length > 10)) return { error: 'empty' };
  return { article: { title, excerpt, paragraphs } };
}

/* ---------- topic ideas ---------- */
export interface TopicsRequest {
  action: 'articleTopics'; count: number; category: { en: string; ar: string }; hint: string;
  /** titles already on the site, not to be repeated */
  have: string[];
  /** other services of the site, when no service was picked */
  services: string[];
  svcRef: string; brand: string; avoid: string; company?: Company;
  /** false = only questions the notes, the service reference and the fact sheet can answer */
  general: boolean;
}
export interface TopicIdea { topic: string; why: string; type: ArticleType }

export function cleanTopics(body: unknown): TopicsRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'articleTopics') return 'Unknown action.';
  const c = (b.category && typeof b.category === 'object' ? b.category : {}) as Record<string, unknown>;
  const category = { en: one(c.en, 120), ar: one(c.ar, 120) };
  const services = strs(b.services).map((x) => one(x, 80)).filter(Boolean).slice(0, 40);
  if (!category.en && !category.ar && !services.length) return 'Choose a service first, so the ideas are about it.';
  return { action: 'articleTopics', count: Math.max(3, Math.min(8, Math.round(Number(b.count)) || 5)), category, hint: one(b.hint, 300),
    have: strs(b.have).map((x) => one(x, 160)).filter(Boolean).slice(0, 60), services,
    svcRef: cut(b.svcRef, LIMITS.svcRef), brand: cut(b.brand, LIMITS.brand), avoid: cut(b.avoid, LIMITS.short), general: b.general !== false };
}

export function topicsBody(r: TopicsRequest, model: string): Record<string, unknown> {
  const rules = [
    `You plan blog articles for the website of ${whoFor(r.company)}.`,
    `Suggest ${r.count} different article topics in English.`,
    'Each topic is one specific line of 5 to 14 words that answers a real question a buyer has before ordering (choosing, comparing, preparing, planning, avoiding a mistake). No clickbait and no quotation marks.',
    'Each "why" is one short sentence saying who it helps and with which decision.',
    'Each "type" is "howto" for advice, or "announcement" only when the editor\'s hint is about something new. Never suggest news, events or case studies: you do not know of any.',
    'Never mention clients, prices, numbers or results, and never say the company offers something the notes do not say.',
    'Do not repeat or reword an article the site already has.',
  ];
  if (!r.general) rules.push('Suggest only topics that the service reference, the company fact sheet and the brand notes below already give enough to write about. Do not use outside knowledge; fewer topics is fine.');
  if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
  if (r.svcRef) rules.push('', svcRefRule(), r.svcRef);
  const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
  if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  rules.push('', 'Answer with JSON only: {"topics": [{"topic": string, "why": string, "type": string}, …]}.');
  const user: string[] = [];
  const cat = [r.category.en, r.category.ar].filter(Boolean).join(' | ');
  if (cat) user.push(`SERVICE: ${cat}`); else user.push('SERVICES (choose a different one for each topic):', ...r.services.map((x) => '- ' + x));
  if (r.hint) user.push(`THE EDITOR HAS IN MIND: ${r.hint}`);
  if (r.have.length) user.push('', 'ARTICLES THE SITE ALREADY HAS:', ...r.have.map((x) => '- ' + x));
  user.push('', 'Suggest the topics now.');
  const generationConfig: Record<string, unknown> = {
    temperature: 0.9, maxOutputTokens: 2048, responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', required: ['topics'], properties: { topics: { type: 'ARRAY', items: { type: 'OBJECT', required: ['topic', 'why', 'type'], properties: { topic: STR, why: STR, type: { type: 'STRING', enum: ['howto', 'announcement'] } } } } } },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: rules.join('\n') }] }, contents: [{ role: 'user', parts: [{ text: user.join('\n') }] }], generationConfig };
}

const words = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Reads the ideas: no empty ones, none the site already has. */
export function readTopics(r: TopicsRequest, json: unknown): { topics: TopicIdea[] } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  const c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  let p: Record<string, unknown> | null = null;
  try { p = JSON.parse((c?.content?.parts || []).map((x) => x.text || '').join('').trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  const seen = new Set(r.have.map(words)), topics: TopicIdea[] = [];
  (Array.isArray(p?.topics) ? p!.topics as unknown[] : []).forEach((x) => {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const topic = typeof o.topic === 'string' ? tidy(one(o.topic, 300), 'text').replace(/[.。]+$/, '') : '';
    if (!topic || seen.has(words(topic))) return;
    seen.add(words(topic));
    topics.push({ topic, why: typeof o.why === 'string' ? one(o.why, 240) : '', type: o.type === 'announcement' ? 'announcement' : 'howto' });
  });
  return topics.length ? { topics: topics.slice(0, r.count) } : { error: 'empty' };
}
