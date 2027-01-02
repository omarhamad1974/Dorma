/* findRefs: reference pages for one service or Library folder (Writing help → Service facts for AI → Find references).
   The free AI has no web search: it names pages it knows, and index.ts then opens every one of them (fetchref.ts checkPages),
   because a model may remember an address that is gone or never was. The editor ticks the ones to keep; they are only
   read by later AI writing and never copied. checkRefs: opens links that came from a file, without any AI.
   Pure, so tests/reffinder.test.ts can check it. */
// @ts-ignore (Deno wants the extension)
import { cut, cleanUrls, type RefPage } from './prompt.ts';
// @ts-ignore (Deno wants the extension)
import { whoFor, type Company } from './company.ts';
// @ts-ignore (Deno wants the extension)
import { urlKey } from './urlkey.ts';

export interface FindRequest { action: 'findRefs'; name: { en: string; ar: string }; under: string; brief: string; have: string[]; count: number; company?: Company }
export interface FoundRef { url: string; title: string; why: string; publisher: string }
/** asked = the address that was tried; url = where it led */
export interface CheckedRef extends FoundRef { ok: boolean; note: string; asked?: string }

export const MAX_FIND = 8;
const one = (v: unknown, n: number) => cut(v, n).replace(/\s+/g, ' ').trim();
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>;

export function cleanFindRefs(body: unknown): FindRequest | string {
  const b = obj(body); if (b.action !== 'findRefs') return 'Unknown action.';
  const n = obj(b.name), name = { en: one(n.en, 120), ar: one(n.ar, 120) };
  if (!name.en && !name.ar) return 'Choose a service or folder first.';
  return { action: 'findRefs', name, under: one(b.under, 200), brief: one(b.brief, 1200), have: cleanUrls(b.have, 30), count: MAX_FIND };
}

export function findRefsBody(r: FindRequest, model: string): Record<string, unknown> {
  const STR = { type: 'STRING' };
  const rules = [
    `You help an editor choose reference pages for the website of ${whoFor(r.company)}.`,
    `Name up to ${r.count} public web pages that explain the subject well: how it is done, its materials and methods, its terms, standards, and what buyers compare.`,
    'Prefer standards bodies, trade associations, encyclopedias, universities, museums, and the learning pages of material or equipment makers. Avoid shops, price lists, forums, social networks, video sites and local competitors.',
    'Give only addresses you are confident exist, as full https links to the page itself and not only a home page. A short, well known address is better than a long one you are unsure of. Fewer pages is fine; never make up an address.',
    'Use at most two pages from the same website, and mix English and Arabic pages when you know good Arabic ones.',
    '"why" is one short plain sentence: what this page helps to explain. "publisher" is who runs the website.',
    '"terms" is 4 to 8 single words, in English and Arabic, that a page about this subject would surely contain.',
    'Answer with JSON only: {"terms": [string, …], "pages": [{"url": string, "title": string, "why": string, "publisher": string}, …]}.',
  ];
  const user = [`SUBJECT: ${[r.name.en, r.name.ar].filter(Boolean).join(' | ')}`];
  if (r.under) user.push(`PART OF: ${r.under}`);
  if (r.brief) user.push(`WHAT THE EDITOR WANTS TO EXPLAIN: ${r.brief}`);
  if (r.have.length) user.push('ALREADY KEPT (do not repeat):', ...r.have.map((x) => '- ' + x));
  const generationConfig: Record<string, unknown> = { temperature: 0.2, maxOutputTokens: 2048, responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', required: ['terms', 'pages'], properties: { terms: { type: 'ARRAY', items: STR },
      pages: { type: 'ARRAY', items: { type: 'OBJECT', required: ['url', 'title', 'why', 'publisher'], properties: { url: STR, title: STR, why: STR, publisher: STR } } } } } };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: rules.join('\n') }] }, contents: [{ role: 'user', parts: [{ text: user.join('\n') }] }], generationConfig };
}

export function readFindRefs(r: FindRequest, json: unknown): { pages: FoundRef[]; terms: string[] } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  const c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  let p: Record<string, unknown> = {};
  try { p = obj(JSON.parse((c?.content?.parts || []).map((x) => x.text || '').join('').trim().replace(/^```(?:json)?\s*|\s*```$/g, ''))); } catch { /* not JSON */ }
  const seen = new Set(r.have.map(urlKey)), pages: FoundRef[] = [];
  (Array.isArray(p.pages) ? p.pages : []).forEach((x) => {
    const o = obj(x), url = cleanUrls([o.url], 1)[0];
    if (!url || seen.has(urlKey(url)) || pages.length >= r.count) return;
    seen.add(urlKey(url)); pages.push({ url, title: one(o.title, 160), why: one(o.why, 240), publisher: one(o.publisher, 80) });
  });
  const terms = (Array.isArray(p.terms) ? p.terms : []).map((x) => one(x, 40)).filter((x) => x.length > 2).slice(0, 10);
  return pages.length ? { pages, terms } : { error: 'empty' };
}

const GONE = /\b(404|page (was )?not found|not found|page (isn.t|is not) available|no longer (exists|available)|access denied|just a moment|attention required)\b/i;
/** What opening a page showed: kept with the page's own title, or not, with the reason in plain words.
    got = the page read, or why it couldn't be read. terms: words a page about the subject would hold ([] = not checked). */
export function judgePage(f: FoundRef, got: RefPage | string, terms: string[] = []): CheckedRef {
  if (typeof got === 'string') return { ...f, ok: false, note: got };
  const title = one(got.title, 160), at = { ...f, url: got.url, title: title || f.title };
  if (GONE.test(title)) return { ...f, ok: false, note: 'the page is gone or closed to readers' };
  let home = false; try { home = new URL(got.url).pathname.length <= 1 && new URL(f.url).pathname.length > 1; } catch { /* keep */ }
  if (home) return { ...f, ok: false, note: 'only leads to the home page now' };
  const text = (title + ' ' + got.text).toLowerCase();
  if (terms.length && !terms.some((t) => text.includes(t.toLowerCase()))) return { ...at, ok: false, note: 'opens, but seems to be about something else' };
  return { ...at, ok: true, note: '' };
}
