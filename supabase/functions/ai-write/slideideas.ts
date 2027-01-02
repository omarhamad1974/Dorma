/* "Slide ideas" (studio → a hero carousel → Slide ideas): 3 to 10 ideas for new slides about the services the editor picked.
   Each idea is a small label, a title and a short paragraph in English (and Arabic), the service it is about, and up to three
   related services for its buttons, chosen only from the site's own list. The studio picks the pictures.
   action "slideIdeas"; one use per press. Pure code (no Deno or network), so it runs in the edge function and in vitest alike. */
// @ts-ignore Deno needs the .ts ending; the studio's TypeScript check (which also reads this file for the tests) doesn't allow it
import { arabicStyle } from './arabicstyle.ts';
// @ts-ignore (Deno wants the extension)
import { whoFor, arabicName, sheetBlock, type Company } from './company.ts';
// @ts-ignore (Deno wants the extension)
import { cut, factsRule, generalRule, svcRefRule, tidy, LIMITS } from './prompt.ts';

export interface SlideService { id: string; name: string }
export interface SlideNow { label: string; title: string; text: string }
export interface SlideIdeasRequest {
  action: 'slideIdeas'; count: number; arabic: boolean; angle: string;
  /** the services the slides are about */
  services: SlideService[];
  /** services a button may open */
  buttons: SlideService[];
  /** slides the carousel has (and ideas already shown), to match and not to repeat */
  now: SlideNow[];
  words: { title: { en: [number, number]; ar: [number, number] }; text: { en: [number, number]; ar: [number, number] } };
  svcRef: string; brand: string; arabicNotes: string; avoid: string; general: boolean; glossary?: string; company?: Company;
}
type Pair = { en: string; ar: string };
export interface SlideIdea { service: string; label: Pair; title: Pair; text: Pair; related: string[] }

const obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
const one = (v: unknown, n: number) => cut(v, n).replace(/\s+/g, ' ').trim();
const list = (v: unknown) => (Array.isArray(v) ? v as unknown[] : []);
function range(v: unknown, def: [number, number]): [number, number] {
  const [a, b] = list(v).map((x) => Math.round(Number(x)));
  return a >= 1 && b >= a && b <= 400 ? [a, b] : def;
}
const services = (v: unknown, max: number): SlideService[] => {
  const seen = new Set<string>(), out: SlideService[] = [];
  list(v).forEach((x) => { const o = obj(x), id = one(o.id, 80), name = one(o.name, 120); if (id && name && !seen.has(id) && out.length < max) { seen.add(id); out.push({ id, name }); } });
  return out;
};

export function cleanSlideIdeas(body: unknown): SlideIdeasRequest | string {
  const b = obj(body);
  if (b.action !== 'slideIdeas') return 'Unknown action.';
  const svc = services(b.services, 12);
  if (!svc.length) return 'Choose at least one service first, so the ideas are about it.';
  const w = obj(b.words), t = obj(w.title), x = obj(w.text);
  const ten = range(t.en, [3, 8]), xen = range(x.en, [12, 25]);
  return {
    action: 'slideIdeas', count: Math.max(3, Math.min(10, Math.round(Number(b.count)) || 5)), arabic: b.arabic === true, angle: one(b.angle, 400),
    services: svc, buttons: services(b.buttons, 60),
    now: list(b.now).map((s) => { const o = obj(s); return { label: one(o.label, 80), title: one(o.title, 160), text: one(o.text, 300) }; }).filter((s) => s.title || s.text).slice(0, 40),
    words: { title: { en: ten, ar: range(t.ar, ten) }, text: { en: xen, ar: range(x.ar, xen) } },
    svcRef: cut(b.svcRef, LIMITS.svcRef), brand: cut(b.brand, LIMITS.brand), arabicNotes: cut(b.arabicNotes, LIMITS.short), avoid: cut(b.avoid, LIMITS.short), general: b.general === true,
  };
}

const span = (r: [number, number]) => (r[0] === r[1] ? String(r[0]) : `${r[0]} to ${r[1]}`);

export function slideIdeasSystem(r: SlideIdeasRequest): string {
  const rules = [
    `You write the big slides of a website carousel for ${whoFor(r.company)}.`,
    '',
    r.general ? generalRule(r.company) : factsRule('the brand notes, the service reference and the slides the carousel already has'),
    'EACH IDEA is one slide with a point of its own: a customer\'s situation, a choice they face, or something they can plan. Give every slide a different angle, and spread them evenly over the services listed.',
    '"label": 1 to 4 words, the small line above the title.',
    `"title": ${span(r.words.title.en)} words in English${r.arabic ? ` and ${span(r.words.title.ar)} words in Arabic` : ''}, no full stop.`,
    `"text": ${span(r.words.text.en)} words in English${r.arabic ? ` and ${span(r.words.text.ar)} words in Arabic` : ''}, plain text.`,
    '"service": the id of the service the slide is about, exactly as listed under SERVICES.',
    '"related": the ids of 2 or 3 OTHER services that a customer of this slide would also need, exactly as listed under BUTTONS. Only real matches; an empty list is fine.',
    'VOICE. Clear, practical and confident. Speak to the reader as "you". No hype, no clichés, no emojis, no exclamation marks, no quotation marks. Never mention clients, prices, numbers or results.',
  ];
  if (r.arabic) rules.push('ARABIC. Natural Modern Standard Arabic for Arabic readers, not a word-for-word translation; both languages say the same thing.' + (arabicName(r.company) ? ' ' + arabicName(r.company) : ''));
  if (r.now.length) rules.push('Match the tone of the slides the carousel already has, and never repeat or reword one of them.');
  if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
  if (r.arabic) rules.push(arabicStyle());
  if (r.arabic && r.arabicNotes) rules.push(`ARABIC NOTES from the editor: ${r.arabicNotes}`);
  if (r.glossary) rules.push(r.glossary);
  if (r.svcRef) rules.push('', svcRefRule(), r.svcRef);
  const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
  if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  const p = r.arabic ? '{"en","ar"}' : '{"en"}';
  rules.push('', `Answer with JSON only: {"slides": [{"service": string, "label": ${p}, "title": ${p}, "text": ${p}, "related": [string]}, …]}.`);
  return rules.join('\n');
}

export function slideIdeasUser(r: SlideIdeasRequest): string {
  const out = ['SERVICES (id: name):', ...r.services.map((s) => `- ${s.id}: ${s.name}`)];
  if (r.buttons.length) out.push('', 'BUTTONS (id: name):', ...r.buttons.map((s) => `- ${s.id}: ${s.name}`));
  if (r.angle) out.push('', `THE EDITOR HAS IN MIND: ${r.angle}`);
  if (r.now.length) out.push('', 'SLIDES THE CAROUSEL ALREADY HAS:', ...r.now.map((s) => '- ' + [s.label, s.title, s.text].filter(Boolean).join(' | ')));
  out.push('', `Write ${r.count} slides now.`);
  return out.join('\n');
}

export function slideIdeasBody(r: SlideIdeasRequest, model: string): Record<string, unknown> {
  const STR = { type: 'STRING' };
  const P = { type: 'OBJECT', required: r.arabic ? ['en', 'ar'] : ['en'], properties: r.arabic ? { en: STR, ar: STR } : { en: STR } };
  const generationConfig: Record<string, unknown> = {
    temperature: 0.9, maxOutputTokens: 8192, responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', required: ['slides'], properties: { slides: { type: 'ARRAY', items: { type: 'OBJECT', required: ['service', 'label', 'title', 'text', 'related'],
      properties: { service: STR, label: P, title: P, text: P, related: { type: 'ARRAY', items: STR } } } } } },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: slideIdeasSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: slideIdeasUser(r) }] }], generationConfig };
}

const plainWords = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function readPair(v: unknown, kind: 'text' | 'area', arabic: boolean): Pair {
  const o = obj(typeof v === 'string' ? { en: v } : v);
  const get = (k: string) => { const s = typeof o[k] === 'string' ? one(o[k], 600) : ''; return s ? tidy(s, kind) : ''; };
  return { en: get('en'), ar: arabic ? get('ar') : '' };
}

/** Reads the ideas: only services that were listed, no empty titles, nothing the carousel already says. */
export function readSlideIdeas(r: SlideIdeasRequest, json: unknown): { slides: SlideIdea[] } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  const c = j?.candidates?.[0];
  if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  let p: Record<string, unknown> | null = null;
  try { p = JSON.parse((c?.content?.parts || []).map((x) => x.text || '').join('').trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  const seen = new Set(r.now.map((s) => plainWords(s.title))), slides: SlideIdea[] = [];
  const known = new Set(r.services.map((s) => s.id)), can = new Set(r.buttons.map((s) => s.id));
  list(p?.slides).forEach((x, i) => {
    const o = obj(x), title = readPair(o.title, 'text', r.arabic), key = plainWords(title.en);
    title.en = title.en.replace(/[.。]+$/, ''); title.ar = title.ar.replace(/[.。]+$/, '');
    if (!key || seen.has(key)) return;
    seen.add(key);
    const said = one(o.service, 80), service = known.has(said) ? said : r.services[i % r.services.length].id;
    const related = [...new Set(list(o.related).map((v) => one(v, 80)))].filter((id) => can.has(id) && id !== service).slice(0, 3);
    slides.push({ service, label: readPair(o.label, 'text', r.arabic), title, text: readPair(o.text, 'area', r.arabic), related });
  });
  return slides.length ? { slides: slides.slice(0, r.count) } : { error: 'empty' };
}
