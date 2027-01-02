/* "Write every service" (studio → Writing help → Service references): one service at a time, its short name,
   short description and longer description in English and Arabic (and an Arabic name when it has none),
   from the service's own reference (brief, notes, links) and the house rules.
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */
// @ts-ignore Deno needs the .ts ending; the studio's TypeScript check (which also reads this file for the tests) doesn't allow it
import { arabicStyle } from './arabicstyle.ts';
// @ts-ignore (Deno wants the extension)
import { whoFor, arabicName, sheetBlock, type Company } from './company.ts';
// @ts-ignore (Deno wants the extension)
import { cut, cleanUrls, cleanTune, tuneRules, factsRule, generalRule, svcRefRule, refLines, tidy, LIMITS, type RefPage, type Tune } from './prompt.ts';

export const SVC_FIELDS = ['short', 'brief', 'desc', 'nameAr'] as const;
export type SvcField = typeof SVC_FIELDS[number];
export interface SvcRequest {
  action: 'serviceWrite';
  service: { en: string; ar: string; level: number; up: string; kids: string[] };
  want: SvcField[];
  /** what the service already says (kept as a starting point and for facts) */
  now: { brief: { en: string; ar: string }; desc: { en: string; ar: string } };
  words: { brief: [number, number]; desc: [number, number] };
  /** the Arabic ranges (Writing help → AI writer → Lengths and style); the English ones when not sent */
  wordsAr: { brief: [number, number]; desc: [number, number] };
  svcRef: string; note: string; tune: Tune; general: boolean;
  brand: string; arabic: string; avoid: string; glossary?: string; company?: Company;
  refUrls: string[]; refs?: RefPage[];
}
export type SvcAnswer = { short?: { en: string; ar: string }; brief?: { en: string; ar: string }; desc?: { en: string; ar: string }; nameAr?: string };

const pair = (v: unknown) => { const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>; return { en: cut(o.en, 2000), ar: cut(o.ar, 2000) }; };
const range = (v: unknown, d: [number, number]): [number, number] => {
  const a = Array.isArray(v) ? v.map((x) => Math.round(+x)) : [];
  const lo = a[0] > 0 && a[0] <= 400 ? a[0] : d[0], hi = a[1] >= lo && a[1] <= 500 ? a[1] : Math.max(lo, d[1]);
  return [lo, hi];
};

/** Checks and trims a request. Returns an error message, or the cleaned request. */
export function cleanService(body: unknown): SvcRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'serviceWrite') return 'Unknown action.';
  const s = (b.service && typeof b.service === 'object' ? b.service : {}) as Record<string, unknown>;
  const service = { en: cut(s.en, 200).trim(), ar: cut(s.ar, 200).trim(), level: [0, 1, 2].includes(s.level as number) ? (s.level as number) : 2,
    up: cut(s.up, 300), kids: (Array.isArray(s.kids) ? s.kids : []).map((k) => cut(k, 120)).filter(Boolean).slice(0, 20) };
  if (!service.en && !service.ar) return 'Which service?';
  const want = (Array.isArray(b.want) ? b.want : []).filter((w): w is SvcField => SVC_FIELDS.includes(w as SvcField));
  if (!want.length) return 'Tick at least one thing to write.';
  const n = (b.now && typeof b.now === 'object' ? b.now : {}) as Record<string, unknown>;
  const w = (b.words && typeof b.words === 'object' ? b.words : {}) as Record<string, unknown>;
  const wa = (b.wordsAr && typeof b.wordsAr === 'object' ? b.wordsAr : {}) as Record<string, unknown>;
  const words = { brief: range(w.brief, [25, 40]), desc: range(w.desc, [100, 150]) };
  return { action: 'serviceWrite', service, want: [...new Set(want)], now: { brief: pair(n.brief), desc: pair(n.desc) },
    words, wordsAr: { brief: range(wa.brief, words.brief), desc: range(wa.desc, words.desc) },
    svcRef: cut(b.svcRef, LIMITS.svcRef), note: cut(b.note, LIMITS.brief).trim(), tune: cleanTune(b.tune), general: b.general === true,
    brand: cut(b.brand, LIMITS.brand), arabic: cut(b.arabic, LIMITS.short), avoid: cut(b.avoid, LIMITS.short), refUrls: cleanUrls(b.refs) };
}

const LEVEL = ['a company (a main part of the business)', 'a service group', 'a single service'];

export function serviceSystem(r: SvcRequest): string {
  const rules = [
    `You write website copy for ${whoFor(r.company)}.`,
    'The site editor is filling in the services on the website. You write the texts for ONE service, in English and in natural Modern Standard Arabic.',
    '',
    r.general ? generalRule(r.company) : factsRule('the brand notes, the service reference and the texts the service already has'),
    'VOICE. Clear, practical and confident. Short sentences. Speak to the reader as "you". Lead with a concrete customer need, explain the service and give one practical example. ' +
      'No hype, no clichés, no emojis, no hashtags, no exclamation marks.',
    'ARABIC. Write the Arabic for Arabic readers (natural Modern Standard Arabic), not a word-for-word translation of the English; both say the same thing and the same facts.' + (arabicName(r.company) ? ' ' + arabicName(r.company) : ''),
    arabicStyle(),
  ];
  const style = tuneRules({ ...r.tune, length: undefined, words: undefined }, 'area', ['en', 'ar']); // the word counts below set the length
  if (style.length) rules.push('STYLE (the editor\'s choices):\n- ' + style.join('\n- '));
  if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
  if (r.arabic) rules.push(`ARABIC NOTES from the editor: ${r.arabic}`);
  if (r.glossary) rules.push(r.glossary);
  if (r.svcRef) rules.push('', svcRefRule(), r.svcRef);
  const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
  if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  rules.push('', 'Answer with JSON only, with these keys: ' + r.want.map((k) => k === 'nameAr' ? '"nameAr" (string)' : `"${k}" ({"en","ar"})`).join(', ') + '.');
  return rules.join('\n');
}

/** "25 to 40 words in each language", or "25 to 40 words in English and 20 to 30 words in Arabic". */
export function svcWords(r: SvcRequest, k: 'brief' | 'desc'): string {
  const en = r.words[k], ar = (r.wordsAr || r.words)[k];
  return en[0] === ar[0] && en[1] === ar[1] ? `${en[0]} to ${en[1]} words in each language` : `${en[0]} to ${en[1]} words in English and ${ar[0]} to ${ar[1]} words in Arabic`;
}

export function serviceUser(r: SvcRequest): string {
  const s = r.service, out: string[] = [];
  out.push(`SERVICE: ${[s.en, s.ar].filter(Boolean).join(' | ')} — ${LEVEL[s.level]}${s.up ? ', part of ' + s.up : ''}.`);
  if (s.kids.length) out.push(`What it holds: ${s.kids.join(', ')}. Explain how these fit together.`);
  else if (s.level === 2) out.push('Focus on what the customer receives.');
  const now = [['Short description now', r.now.brief], ['Longer description now', r.now.desc]] as const;
  now.forEach(([k, v]) => { if (v.en || v.ar) out.push(`${k}: ${[v.en, v.ar].filter(Boolean).join(' / ')}`); });
  if (r.note) out.push('', 'NOTE FROM THE EDITOR:', r.note);
  out.push('');
  refLines(out, r.refs);
  out.push('WRITE:');
  if (r.want.includes('short')) out.push('- short: a short name for tight spaces (menus, tabs, small cards), 1 to 3 words. Keep a well-known abbreviation (SEO, UV) where people use one; otherwise a shorter form of the name. Arabic too.');
  if (r.want.includes('brief')) out.push(`- brief: a short description, ${svcWords(r, 'brief')}, one or two sentences, plain text.`);
  if (r.want.includes('desc')) out.push(`- desc: a longer description, ${svcWords(r, 'desc')}, one or two plain paragraphs separated by a blank line, no headings or lists.`);
  if (r.want.includes('nameAr')) out.push('- nameAr: the service\'s name in Arabic, as an Egyptian business buyer would search for it (2 to 6 words, no full stop).');
  return out.join('\n');
}

export function serviceBody(r: SvcRequest, model: string): Record<string, unknown> {
  const P = { type: 'OBJECT', properties: { en: { type: 'STRING' }, ar: { type: 'STRING' } }, required: ['en', 'ar'] };
  const properties: Record<string, unknown> = {};
  r.want.forEach((k) => { properties[k] = k === 'nameAr' ? { type: 'STRING' } : P; });
  const generationConfig: Record<string, unknown> = { temperature: 0.6, maxOutputTokens: 4096, responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties, required: r.want } };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: serviceSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: serviceUser(r) }] }], generationConfig };
}

/** Reads the answer: only the fields asked for, tidied. */
export function readService(r: SvcRequest, json: unknown): { fields: SvcAnswer } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  let p: Record<string, unknown> | null = null;
  try { p = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  if (!p || typeof p !== 'object') return { error: 'empty' };
  const fields: SvcAnswer = {};
  r.want.forEach((k) => {
    if (k === 'nameAr') { const v = typeof p![k] === 'string' ? tidy(p![k] as string, 'text') : ''; if (v) fields.nameAr = v; return; }
    const v = pair(p![k]), kind = k === 'short' ? 'text' : 'area';
    const en = v.en.trim() ? tidy(v.en, kind) : '', ar = v.ar.trim() ? tidy(v.ar, kind) : '';
    if (en || ar) fields[k] = { en, ar };
  });
  return Object.keys(fields).length ? { fields } : { error: 'empty' };
}
