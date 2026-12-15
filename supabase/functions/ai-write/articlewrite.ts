/* "Create an article" (studio → Pages and content → News and articles): one article at a time, written from a type, a tone,
   a length, a category (its own writing reference), the main link and the global reference links.
   mode "write": the title, the short text and the paragraphs in ONE language (English first).
   mode "translate": the English article put into Arabic, with the same number of paragraphs, so each section lines up.
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */
// @ts-ignore Deno needs the .ts ending; the studio's TypeScript check (which also reads this file for the tests) doesn't allow it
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
  /** the category's own writing reference (brief and notes), from the studio */
  svcRef: string;
  general: boolean;
  brand: string; arabic: string; avoid: string; glossary?: string;
  /** main link first, then the category's links, then the global ones (3 at most) */
  refUrls: string[]; refs?: RefPage[];
  from?: ArticleFrom;
}
export type ArticleAnswer = { title: string; excerpt: string; paragraphs: string[] };

const one = (v: unknown, n: number) => cut(v, n).replace(/\s+/g, ' ').trim();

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
    refUrls: cleanUrls(b.refs),
  };
  if (mode === 'translate') {
    const f = (b.from && typeof b.from === 'object' ? b.from : {}) as Record<string, unknown>;
    const paragraphs = (Array.isArray(f.paragraphs) ? f.paragraphs : []).map((p) => cut(p, 3000).trim()).filter(Boolean).slice(0, 12);
    const from = { title: one(f.title, 200), excerpt: cut(f.excerpt, 600).trim(), paragraphs };
    if (!from.title && !from.excerpt && !paragraphs.length) return 'There is nothing to translate yet. Write the English article first.';
    out.from = from; out.lang = 'ar'; out.refUrls = [];
    return out;
  }
  if (!topic) return 'What is the article about? Write the topic in a few words.';
  return out;
}

export function articleSystem(r: ArticleRequest): string {
  const langName = r.lang === 'ar' ? 'natural Modern Standard Arabic' : 'English';
  const rules = [
    'You write news and blog articles for the website of Dorma Advertising, an advertising agency with in-house printing and production, established in 2000, for business buyers in Egypt.',
    'The site editor will read, tune and publish what you write. Write ONE article.',
    '',
  ];
  if (r.mode === 'translate') {
    rules.push(
      'You translate the article below into natural Modern Standard Arabic for Arabic readers: not word for word, but saying the same thing with the same facts.',
      `Keep EXACTLY the same number of paragraphs, in the same order, so the sections line up one to one. Keep every placeholder such as ${GAP} as ${GAP_AR}.`,
      'Keep brand and product names as written. Do not add or remove information.');
  } else {
    rules.push(r.general ? generalRule() : factsRule('the topic, the notes, the brand notes, the category reference and the reference pages'));
    rules.push(`LANGUAGE. Write in ${langName}.`);
    const plan = LENGTH_PLAN[r.length];
    rules.push(TYPE_PLAN[r.type]);
    rules.push(`LENGTH. Exactly ${plan.paras} paragraphs, about ${plan.words[0]} to ${plan.words[1]} words in all. Each paragraph is 2 to 4 sentences of plain text: no headings, no lists, no bold, no emojis, no hashtags, no exclamation marks. Each paragraph stands on its own, so the editor can place a picture between any two of them.`);
    rules.push('TITLE. At most 70 characters, clear and specific, no clickbait, no quotation marks, no full stop. SHORT TEXT: one or two sentences of 25 to 40 words that tell the reader what the article gives them; it is shown on the list of articles and under the title.');
    const tone = TUNE.tone.options.find((o) => o[0] === r.tone);
    rules.push(tone && tone[2] ? tone[2] : 'Tone: clear, practical and confident. Short sentences. Speak to the reader as "you". Lead with a concrete client need.');
    rules.push('SOURCES. Quotes: never invent a quote or attribute words to a person. Reference pages are for facts and terms only: write in your own words and never present another company\'s claims, clients, prices or results as Dorma\'s.');
    if (r.lang === 'ar') rules.push('ARABIC. Write for Arabic readers, in natural Modern Standard Arabic, with Arabic punctuation.');
    if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
    if (r.arabic && r.lang === 'ar') rules.push(`ARABIC NOTES from the editor: ${r.arabic}`);
    if (r.glossary) rules.push(r.glossary);
    if (r.svcRef) rules.push('', svcRefRule(), r.svcRef);
    if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  }
  rules.push('', 'Answer with JSON only: {"title": string, "excerpt": string, "paragraphs": [string, …]}.');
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

export function articleBody(r: ArticleRequest, model: string): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    temperature: r.mode === 'translate' ? 0.3 : 0.6, maxOutputTokens: 8192, responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', properties: { title: { type: 'STRING' }, excerpt: { type: 'STRING' }, paragraphs: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['title', 'excerpt', 'paragraphs'] },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: articleSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: articleUser(r) }] }], generationConfig };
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
  const paragraphs = (Array.isArray(p.paragraphs) ? p.paragraphs : []).map((x) => (typeof x === 'string' ? tidy(x, 'area').replace(/\n{2,}/g, '\n') : '')).filter(Boolean);
  if (!title || !paragraphs.length) return { error: 'empty' };
  if (r.mode === 'translate' && r.from && paragraphs.length !== r.from.paragraphs.length) return { error: 'empty' };
  if (r.mode === 'write' && (paragraphs.length < 2 || paragraphs.length > 10)) return { error: 'empty' };
  return { article: { title, excerpt, paragraphs } };
}
