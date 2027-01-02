/* Builds the Gemini request for the studio's "Write with AI" and reads its answer.
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */
// @ts-ignore (Deno wants the extension)
import { arabicStyle } from './arabicstyle.ts';
// @ts-ignore (Deno wants the extension)
import { callIt, whoIs, whoFor, arabicName, sheetBlock, type Company } from './company.ts';

export type Lang = 'en' | 'ar';
export type Action = 'write' | 'improve' | 'shorten' | 'lengthen' | 'translate' | 'describe';
export type Kind = 'text' | 'area' | 'prose' | 'strings';

export interface WriteRequest {
  action: Action;
  langs: Lang[];
  /** the text in the box now, per language */
  text: Partial<Record<Lang, string>>;
  /** translate: the language to translate from */
  from?: Lang;
  /** what the editor wants it to say */
  brief?: string;
  field: { label: string; group?: string; kind: Kind; key?: string };
  /** other text from the same part of the studio (section title, nearby fields…) */
  context?: string;
  /** Studio → Content → AI writing */
  brand?: string;
  arabic?: string;
  avoid?: string;
  /** allow general industry knowledge (printing processes, materials, marketing practice…) beyond the site's own text */
  general?: boolean;
  /** a picture to describe (describe action), base64 without the data: prefix */
  image?: { mime: string; data: string } | null;
  /** length and style choices (Content → AI writing defaults, a preset, or the window) */
  tune?: Tune;
  /** reference websites the studio asked for (read by the edge function, see fetchref.ts) */
  refUrls?: string[];
  /** their text, filled in by the edge function before the prompt is built */
  refs?: RefPage[];
  /** Content → AI glossary: the rules block, built by the edge function (glossary.ts glossaryPrompt) */
  glossary?: string;
  /** Writing help → Service references: the brief, notes and house rules of the service this text is about (built in the studio, svcrefs.js) */
  svcRef?: string;
  /** Writing help → AI writer → Lengths and style: the word ranges set for this kind of box (a service description, a carousel slide title…) */
  words?: Words;
  /** the site's company fact sheet (company.ts) */
  company?: Company;
}

/** Word ranges per language: [fewest, most]. */
export type Words = Partial<Record<Lang, [number, number]>>;

/** One [fewest, most] range of 1 to 500 words, or undefined. */
export function cleanRange(v: unknown): [number, number] | undefined {
  if (!Array.isArray(v) || v.length < 2) return undefined;
  const lo = Math.round(Number(v[0])), hi = Math.round(Number(v[1]));
  if (!(lo >= 1 && lo <= 500 && hi >= lo && hi <= 500)) return undefined;
  return [lo, hi];
}

/** Word ranges for English and Arabic, or undefined when neither is usable. */
export function cleanWords(v: unknown): Words | undefined {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, out: Words = {};
  (['en', 'ar'] as Lang[]).forEach((l) => { const r = cleanRange(o[l]); if (r) out[l] = r; });
  return Object.keys(out).length ? out : undefined;
}

/** "3 to 8 words" (or "5 words"). */
export const wordsText = (r: [number, number]): string => (r[0] === r[1] ? `${r[0]} words` : `${r[0]} to ${r[1]} words`);

/** The LENGTH rule for the languages written, e.g. "English: 3 to 8 words. Arabic: 2 to 6 words." */
export function wordsRule(w: Words | undefined, langs: Lang[]): string {
  if (!w) return '';
  const parts = langs.filter((l) => w[l]).map((l) => `${LANG_NAME[l]}: ${wordsText(w[l]!)}`);
  return parts.length ? 'LENGTH (set by the editor for this kind of box; it comes before any other length choice): ' + parts.join('. ') + '.' : '';
}

export interface RefPage { url: string; title: string; text: string }

/* ---------- tuning: length and style ----------
   Each choice is [value, label in the studio, instruction for the AI]. "auto" adds no instruction.
   The studio (aitext.js) imports these lists, so the choices and the rules stay in one place. */
export type TuneKey = 'length' | 'tone' | 'purpose' | 'formality' | 'level' | 'sentences' | 'arabicStyle' | 'cta';
export const TUNE: Record<TuneKey, { label: string; options: [string, string, string][] }> = {
  length: { label: 'Length', options: [
    ['auto', 'Fits the box', ''],
    ['short', 'Short', 'Keep it short: about half of what this kind of box usually holds.'],
    ['medium', 'Medium', 'A medium length for this kind of box.'],
    ['long', 'Long', 'Make it fuller and more detailed than usual for this kind of box, without padding.'],
    ['words', 'Exact number of words', ''],
  ] },
  tone: { label: 'Tone', options: [
    ['auto', 'The company’s own voice', ''],
    ['professional', 'Professional', 'Tone: professional and businesslike.'],
    ['friendly', 'Friendly', 'Tone: friendly and approachable.'],
    ['confident', 'Confident', 'Tone: confident and direct, without boasting.'],
    ['warm', 'Warm', 'Tone: warm and human.'],
    ['bold', 'Bold', 'Tone: bold and energetic, with strong verbs.'],
    ['calm', 'Calm', 'Tone: calm, reassuring and precise.'],
    ['premium', 'Premium', 'Tone: refined and premium, understated rather than loud.'],
  ] },
  purpose: { label: 'Purpose', options: [
    ['auto', 'Fits the box', ''],
    ['marketing', 'Marketing (persuade)', 'Purpose: persuade. Lead with the benefit to the client.'],
    ['informative', 'Informative (explain)', 'Purpose: inform. Explain clearly what it is and how it works.'],
    ['technical', 'Technical (specs and process)', 'Purpose: technical. Be specific about process, materials and options, with correct terms.'],
    ['story', 'Storytelling', 'Purpose: tell it as a short story: the situation, what was done, the outcome (only real facts).'],
    ['social', 'Social media post', 'Purpose: a social media post. A strong first line that makes people stop, short paragraphs, one clear idea. No hashtags (the Social tab adds them).'],
    ['seo', 'Search engines (SEO)', 'Purpose: search engines. Use the words people search for naturally, near the start, without keyword stuffing.'],
  ] },
  formality: { label: 'Formality', options: [
    ['auto', 'Fits the box', ''],
    ['formal', 'Formal', 'Formality: formal.'],
    ['neutral', 'Neutral', 'Formality: neutral.'],
    ['conversational', 'Conversational', 'Formality: conversational, as if speaking to the client.'],
  ] },
  level: { label: 'Reading level', options: [
    ['auto', 'Fits the box', ''],
    ['simple', 'Simple (anyone)', 'Reading level: simple. Everyday words, explain any trade term.'],
    ['standard', 'Standard (business readers)', 'Reading level: standard business reader.'],
    ['expert', 'Expert (trade buyers)', 'Reading level: expert. Trade terms are fine without explanation.'],
  ] },
  sentences: { label: 'Sentences', options: [
    ['auto', 'Fits the box', ''],
    ['short', 'Short and punchy', 'Sentences: short and punchy.'],
    ['varied', 'Varied rhythm', 'Sentences: mix short and longer sentences for rhythm.'],
    ['bullets', 'Bullet points where it fits', 'Where the box allows lists, prefer short bullet points over paragraphs.'],
  ] },
  arabicStyle: { label: 'Arabic style', options: [
    ['auto', 'Modern Standard Arabic', ''],
    ['formal', 'Formal MSA (official)', 'Arabic style: formal Modern Standard Arabic, suitable for official and corporate documents.'],
    ['modern', 'Modern MSA (marketing)', 'Arabic style: modern, fluent Modern Standard Arabic as used in Gulf marketing, easy to read.'],
    ['gulf', 'Light Gulf flavour', 'Arabic style: Modern Standard Arabic with a light Gulf flavour in word choice; no slang and no dialect spelling.'],
  ] },
  cta: { label: 'Call to action', options: [
    ['auto', 'Only if it fits', ''],
    ['yes', 'End with one', 'End with a short call to action (for example to get in touch or request a quote).'],
    ['no', 'Never', 'Do not add a call to action.'],
  ] },
};
export const TUNE_KEYS = Object.keys(TUNE) as TuneKey[];
export interface Tune extends Partial<Record<TuneKey, string>> { words?: number; audience?: string; extra?: string }

/** Keeps only known choices; words between 3 and 1500. */
export function cleanTune(t: unknown): Tune {
  const o = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>, out: Tune = {};
  TUNE_KEYS.forEach((k) => { const v = o[k]; if (typeof v === 'string' && v !== 'auto' && TUNE[k].options.some((x) => x[0] === v)) out[k] = v; });
  if (out.length === 'words') {
    const w = Math.round(Number(o.words));
    if (w >= 3 && w <= 1500) out.words = w; else delete out.length;
  }
  const aud = cut(o.audience, 200).trim(), ex = cut(o.extra, 600).trim();
  if (aud) out.audience = aud;
  if (ex) out.extra = ex;
  return out;
}

/** The STYLE lines for a tune (empty when everything is automatic). */
export function tuneRules(t: Tune | undefined, kind: Kind, langs: Lang[]): string[] {
  if (!t) return [];
  const out: string[] = [];
  TUNE_KEYS.forEach((k) => {
    const v = t[k]; if (!v) return;
    if (k === 'arabicStyle' && !langs.includes('ar')) return;
    if (k === 'length' && v === 'words') { out.push(`Length: about ${t.words} words${langs.length > 1 ? ' in each language' : ''}.`); return; }
    if (k === 'length' && kind === 'text' && v !== 'long') return; // a one-line box is short anyway
    const line = TUNE[k].options.find((x) => x[0] === v)?.[2]; if (line) out.push(line);
  });
  if (t.audience) out.push(`Audience: ${t.audience}.`);
  if (t.extra) out.push(`Extra instructions from the editor: ${t.extra}`);
  return out;
}

/** Only public web pages: http(s), no user:password, no IP-literal or local host names (fetchref.ts checks the address too). */
export function cleanUrls(v: unknown, max = 3): string[] {
  const out: string[] = [];
  (Array.isArray(v) ? v : []).forEach((x) => {
    if (out.length >= max || typeof x !== 'string') return;
    let u: URL; try { u = new URL(x.trim()); } catch { return; }
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !['80', '443'].includes(u.port))) return;
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || /(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/i.test(u.hostname)) return;
    u.hash = '';
    if (!out.includes(u.href)) out.push(u.href);
  });
  return out;
}

export const ACTIONS: Action[] = ['write', 'improve', 'shorten', 'lengthen', 'translate', 'describe'];
export const KINDS: Kind[] = ['text', 'area', 'prose', 'strings'];
export const GAP = '[To be supplied]';
export const GAP_AR = '[تُضاف لاحقاً]';
/** Is a placeholder in this text? Older texts name the company inside it: "[To be supplied by …]". */
export const hasGap = (s: unknown): boolean => /\[To be supplied[^\]]*\]/i.test(String(s || ''));

/** Studio model choice → Gemini models to try in order (a retired name falls through to the "latest" alias). */
export const MODELS: Record<string, string[]> = {
  flash: ['gemini-2.5-flash', 'gemini-flash-latest'],
  lite: ['gemini-2.5-flash-lite', 'gemini-flash-lite-latest'],
};

export const LIMITS = { text: 4000, brief: 1500, context: 4000, brand: 4000, short: 600, svcRef: 4000 };
export const cut = (s: unknown, n: number): string => (typeof s === 'string' ? s.slice(0, n) : '');

/** Checks and trims what the studio sent. Returns an error message, or the cleaned request. */
export function cleanRequest(body: unknown): WriteRequest | string {
  if (!body || typeof body !== 'object') return 'Nothing to write.';
  const b = body as Record<string, unknown>;
  const action = b.action as Action;
  if (!ACTIONS.includes(action)) return 'Unknown action.';
  const langs = (Array.isArray(b.langs) ? b.langs : ['en']).filter((l): l is Lang => l === 'en' || l === 'ar');
  if (!langs.length) return 'Pick a language.';
  const t = (b.text && typeof b.text === 'object' ? b.text : {}) as Record<string, unknown>;
  const text: Partial<Record<Lang, string>> = {};
  (['en', 'ar'] as Lang[]).forEach((l) => { const v = cut(t[l], LIMITS.text); if (v.trim()) text[l] = v; });
  const f = (b.field && typeof b.field === 'object' ? b.field : {}) as Record<string, unknown>;
  const kind = KINDS.includes(f.kind as Kind) ? (f.kind as Kind) : 'area';
  const req: WriteRequest = {
    action, langs, text,
    from: b.from === 'ar' ? 'ar' : b.from === 'en' ? 'en' : undefined,
    brief: cut(b.brief, LIMITS.brief).trim(),
    field: { label: cut(f.label, 200) || 'Text', group: cut(f.group, 200), kind, key: cut(f.key, 60) },
    context: cut(b.context, LIMITS.context),
    brand: cut(b.brand, LIMITS.brand),
    arabic: cut(b.arabic, LIMITS.short),
    avoid: cut(b.avoid, LIMITS.short),
    general: b.general === true,
    image: null,
    tune: cleanTune(b.tune),
    refUrls: cleanUrls(b.refs),
    svcRef: cut(b.svcRef, LIMITS.svcRef),
    words: cleanWords(b.words),
  };
  const img = b.image as Record<string, unknown> | null | undefined;
  if (img && typeof img.data === 'string' && /^image\/(jpeg|png|webp)$/.test(String(img.mime))) {
    if (img.data.length > 1_500_000) return 'That picture is too large to send.';
    req.image = { mime: String(img.mime), data: img.data };
  }
  if (action === 'translate') {
    const from = req.from || (text.en ? 'en' : 'ar');
    if (!text[from]) return 'There is no text to translate yet.';
    req.from = from;
  }
  if ((action === 'improve' || action === 'shorten' || action === 'lengthen') && !req.langs.some((l) => text[l])) return 'There is no text to work on yet. Write something first, or use Write.';
  if (action === 'write' && !req.brief && !req.langs.some((l) => text[l]) && !req.context) return 'Say in a few words what it should be about.';
  if (action === 'describe' && !req.image) return 'There is no picture to describe.';
  return req;
}

const LANG_NAME: Record<Lang, string> = { en: 'English', ar: 'Arabic' };

/** The rules every answer follows: the company's voice, no invented facts, the field's format. */
export function systemPrompt(r: WriteRequest): string {
  const rules = [
    `You write website copy for ${whoFor(r.company)}.`,
    'You are helping the site editor fill in one box in their website studio. Your text goes into that box after the editor reads and edits it.',
    '',
    r.general ? generalRule(r.company) : factsRule('the brand notes, the existing text, the brief, the picture, the reference pages and the page context below'),
    `VOICE. Clear, practical and confident. Short sentences. Speak to the reader as "you". Say what ${callIt(r.company)} does and how, instead of piling up adjectives. ` +
      'No hype, no clichés, no emojis, no hashtags, no exclamation marks.',
    'ARABIC. Modern Standard Arabic that reads naturally to business readers. Never translate word for word: say the same thing the way an Arabic copywriter would. ' +
      (arabicName(r.company) ? arabicName(r.company) + ' ' : '') + 'Keep the same meaning, facts and length as the English.',
  ];
  if (r.langs.includes('ar')) rules.push(arabicStyle());
  const len = sized(r) ? wordsRule(r.words, r.action === 'translate' ? r.langs.filter((l) => l !== r.from) : r.langs) : '';
  const style = tuneRules(resize(r) || len ? { ...r.tune, length: undefined, words: undefined } : r.tune, r.field.kind, r.langs);
  if (style.length) rules.push('STYLE (the editor\'s choices for this text; they override the general voice above):\n- ' + style.join('\n- '));
  if (len) rules.push(len);
  if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
  if (r.arabic) rules.push(`ARABIC NOTES from the editor: ${r.arabic}`);
  if (r.glossary) rules.push(r.glossary);
  if (r.svcRef) rules.push('', svcRefRule(), r.svcRef, '');
  rules.push('FORMAT. ' + formatRule(r.field.kind));
  rules.push('Answer with JSON only: ' + r.langs.map((l) => `"${l}" (${LANG_NAME[l]})`).join(' and ') + '. Each value is the finished text for the box, with nothing before or after it.');
  const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
  if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  return rules.join('\n');
}

/** The strict FACTS rule: only what the editor gave (sources named in plain words). */
/** How to use the service reference the editor keeps for each service (Writing help → Service references). */
export function svcRefRule(): string {
  return 'SERVICE REFERENCE (the editor\'s own notes for the service this text is about; follow its brief and house rules). ' +
    'Use the reference pages and links for terms, typical applications and what buyers consider, and write original copy in your own words. ' +
    'Never present a supplier\'s or another company\'s equipment, prices, certifications, turnaround times, guarantees, clients or results as this company\'s own. ' +
    'Editorial notes and the links themselves are for you only: never put them in the text. Where a production option is not confirmed, leave it out or use the placeholder.';
}

export function factsRule(sources: string): string {
  return `FACTS. Use only facts found in the company fact sheet, ${sources}. ` +
    'Never invent clients, brand names, project names, results, statistics, numbers, years, awards, testimonials, quotes, prices, locations, team members or contact details. ' +
    `When the text needs a fact you were not given, write ${GAP} in English and ${GAP_AR} in Arabic instead of making one up.`;
}

/* "Use general industry knowledge": general explanations are fine, but anything about the company itself still needs a source. */
export function generalRule(c?: Company): string {
  const it = callIt(c);
  return `FACTS. You may use accurate, widely accepted general knowledge about ${it === 'the company' ? 'the company' : it}'s trade to explain things: ` +
    'methods, materials, equipment, common uses and good practice. Keep it correct and practical, and avoid exact figures, prices, lead times or statistics unless they are given. ' +
    `Facts about ${it} itself must still come only from the company fact sheet, the brand notes, the existing text, the brief, the picture and the page context below: ` +
    'never invent its clients, projects, results, numbers, years, awards, testimonials, quotes, prices, locations, equipment, team or contact details, ' +
    `and never say ${it} offers a service, machine or method unless that source says so. Write general knowledge as general ("This method suits long runs"), not as a claim about ${it}. ` +
    `When the text needs a fact about the company you were not given, write ${GAP} in English and ${GAP_AR} in Arabic instead of making one up.`;
}

function formatRule(kind: Kind): string {
  switch (kind) {
    case 'text': return 'A single line with no line breaks, no quotation marks around it and no full stop at the end unless it is a full sentence. Keep it short: a title or label is usually 2 to 8 words.';
    case 'strings': return 'A list: one item per line, no bullets, no numbering, no blank lines.';
    case 'prose': return 'Markdown as the site uses it: a blank line between paragraphs, "## " for headings, "- " for list items, **bold** and *italic*. ' +
      'Keep every [[...]] picture token and every link exactly as it is, in the same place.';
    default: return 'Plain text: one to three short paragraphs separated by a blank line, no Markdown, no headings.';
  }
}

/** The editor's request for this one box. */
export function userPrompt(r: WriteRequest): string {
  const out: string[] = [];
  const where = r.field.group && r.field.group !== r.field.label ? `${r.field.group} › ${r.field.label}` : r.field.label;
  out.push(`BOX: ${where}`);
  if (r.context) out.push('', 'PAGE CONTEXT (other boxes near this one, for facts and tone):', r.context);
  const now = (['en', 'ar'] as Lang[]).filter((l) => r.text[l]);
  if (now.length) { out.push('', 'TEXT IN THE BOX NOW:'); now.forEach((l) => out.push(`[${LANG_NAME[l]}]`, r.text[l] as string)); }
  if (r.brief) out.push('', 'BRIEF FROM THE EDITOR:', r.brief);
  if (r.refs?.length) out.push('');
  refLines(out, r.refs);
  out.push('', 'TASK: ' + task(r));
  return out.join('\n');
}

/** The reference pages read for this request, with the rule on how to use them. */
export function refLines(out: string[], refs?: RefPage[]): void {
  if (!refs?.length) return;
  out.push('REFERENCE PAGES the editor chose, to keep the text focused and accurate. Use them for general and industry facts and terms. ' +
    'Write in your own words; never copy sentences. Unless a page is this company\'s own website, its clients, projects, numbers and claims are NOT this company\'s: never present them as its own.');
  refs.forEach((p, i) => out.push(`[Reference ${i + 1}] ${p.title ? p.title + ' — ' : ''}${p.url}`, p.text));
  out.push('');
}

/** The set word ranges apply when writing, improving and translating (Shorten, Make it longer and Describe set their own length). */
const sized = (r: WriteRequest) => !!r.words && (r.action === 'write' || r.action === 'improve' || r.action === 'translate');

/** Shorten and Make it longer set the length themselves, so the Length style choice is left out for them. */
const resize = (r: WriteRequest) => r.action === 'shorten' || r.action === 'lengthen';

function task(r: WriteRequest): string {
  const both = r.langs.length > 1 ? ' Write the English and the Arabic so they say the same thing.' : '';
  switch (r.action) {
    case 'write': return (r.brief ? 'Write new text for this box following the brief.' : 'Write text for this box that fits the page context.') +
      (Object.keys(r.text).length ? ' The text in the box now may be used as a starting point.' : '') + both;
    case 'improve': return 'Rewrite the text in the box so it reads more clearly and fits the company\'s voice. Keep its meaning, facts and roughly its length.' +
      (r.brief ? ' Follow the brief too.' : '') + both + missing(r);
    case 'shorten': return 'Make the text in the box about half as long. Keep the main point and every real fact; drop repetition and filler.' + both + missing(r);
    case 'lengthen': return 'Make the text in the box a bit longer: about one and a half times as long, never more than double. ' +
      'Keep its meaning, its facts and its voice. Add depth by explaining what is already said more fully (how it is done, why it helps the reader), not by repeating it or adding filler. ' +
      'Add no new facts about the company: no clients, projects, numbers, years or results that are not already given; where a fact would help but is missing, use the placeholder.' +
      (r.brief ? ' Follow the brief too.' : '') + both + missing(r);
    case 'translate': {
      const from = r.from || 'en', to = r.langs.filter((l) => l !== from);
      return `Translate the ${LANG_NAME[from]} text into ${to.map((l) => LANG_NAME[l]).join(' and ') || LANG_NAME[from]}, as a native copywriter would write it. ` +
        `Return the ${LANG_NAME[from]} text exactly as it is under "${from}".`;
    }
    case 'describe': return describeTask(r.field.key || '') + ' Describe only what is visible in the picture. Do not guess brands, places or people\'s names unless they are clearly written in it.' + both;
  }
}

/* improving one language and the other is empty: write the missing one from the one that exists */
const missing = (r: WriteRequest): string => (r.langs.length > 1 && r.langs.some((l) => !r.text[l]) ? ' Where one language is empty, write it from the other.' : '');

function describeTask(key: string): string {
  switch (key) {
    case 'title': return 'Write a short title for this picture (3 to 7 words).';
    case 'caption': return 'Write a one-sentence caption for this picture that a visitor would find useful.';
    case 'description': return 'Write a description of this picture for search engines: one or two plain sentences (under 160 characters) saying what it shows and how it relates to the company\'s work.';
    default: return 'Write alt text for this picture: one plain sentence under 125 characters saying what it shows, for people who cannot see it. Do not start with "Image of" or "Picture of".';
  }
}

/** Gemini's generateContent body for this request. */
export function geminiBody(r: WriteRequest, model: string): Record<string, unknown> {
  const parts: Record<string, unknown>[] = [{ text: userPrompt(r) }];
  if (r.image) parts.push({ inline_data: { mime_type: r.image.mime, data: r.image.data } });
  const properties: Record<string, unknown> = {};
  r.langs.forEach((l) => { properties[l] = { type: 'STRING' }; });
  const generationConfig: Record<string, unknown> = {
    temperature: r.action === 'translate' ? 0.3 : 0.7,
    maxOutputTokens: 4096,
    responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', properties, required: r.langs },
  };
  // 2.5 models think by default; plain copywriting doesn't need it and it would eat the free allowance.
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: systemPrompt(r) }] }, contents: [{ role: 'user', parts }], generationConfig };
}

/** Reads Gemini's answer. Returns the text per language, or an error code. */
export function readReply(r: WriteRequest, json: unknown): { text: Partial<Record<Lang, string>> } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!raw) return { error: 'empty' };
  let parsed: Record<string, unknown> | null = null;
  try { parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  const text: Partial<Record<Lang, string>> = {};
  if (parsed && typeof parsed === 'object') r.langs.forEach((l) => { const v = parsed![l]; if (typeof v === 'string' && v.trim()) text[l] = tidy(v, r.field.kind); });
  else if (r.langs.length === 1) text[r.langs[0]] = tidy(raw, r.field.kind);
  if (r.action === 'translate' && r.from && r.text[r.from]) text[r.from] = r.text[r.from]; // the source is never changed
  return Object.keys(text).length ? { text } : { error: 'empty' };
}

export function tidy(s: string, kind: Kind): string {
  let t = s.replace(/\r\n?/g, '\n').trim();
  if (kind === 'text') t = t.replace(/\s*\n+\s*/g, ' ').replace(/^["“'«]+|["”'»]+$/g, '').trim();
  if (kind === 'strings') t = t.split('\n').map((x) => x.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean).join('\n');
  return t;
}

/* ---------- one-click Arabic for a whole page or modal ----------
   The studio sends the filled English boxes of one page or modal in small batches (one request = one use of the
   daily allowance). Links, picture tokens and similar are swapped for ⟦1⟧ markers by the studio before sending
   (src/studio/translate.js) and put back after, so they can't be changed. */
export interface BatchItem { id: string; kind: Kind; label: string; text: string; words?: [number, number] }
export interface BatchRequest { action: 'translateBatch'; items: BatchItem[]; context: string; brand: string; arabic: string; avoid: string; glossary?: string; company?: Company }
export const BATCH_LIMITS = { items: 30, chars: 9000 };

/** Checks and trims a batch. Returns an error message, or the cleaned batch. */
export function cleanBatch(body: unknown): BatchRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'translateBatch') return 'Unknown action.';
  const raw = Array.isArray(b.items) ? b.items : [];
  if (!raw.length) return 'There is nothing to translate.';
  if (raw.length > BATCH_LIMITS.items) return `Send at most ${BATCH_LIMITS.items} boxes at a time.`;
  const items: BatchItem[] = []; let total = 0;
  for (const x of raw) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const id = cut(o.id, 40), text = cut(o.text, LIMITS.text);
    if (!id || !text.trim()) continue;
    total += text.length;
    const it: BatchItem = { id, kind: KINDS.includes(o.kind as Kind) ? (o.kind as Kind) : 'area', label: cut(o.label, 200) || 'Text', text };
    const w = cleanRange(o.words); if (w) it.words = w;
    items.push(it);
  }
  if (!items.length) return 'There is nothing to translate.';
  if (total > BATCH_LIMITS.chars) return 'That batch is too long. Send fewer boxes at a time.';
  return { action: 'translateBatch', items, context: cut(b.context, 300), brand: cut(b.brand, LIMITS.brand), arabic: cut(b.arabic, LIMITS.short), avoid: cut(b.avoid, LIMITS.short) };
}

const KIND_RULE: Record<Kind, string> = {
  text: 'one line (a title, label or button)',
  area: 'plain paragraphs; keep the same paragraph breaks',
  prose: 'Markdown; keep every "## ", "- ", **bold** and *italic* marker in the same place',
  strings: 'a list; keep exactly the same number of lines, one item per line',
};

export function batchSystem(r: BatchRequest): string {
  const rules = [
    `You translate website copy for ${whoIs(r.company)}, from English into Arabic.`,
    'Each box is translated on its own, as a native Arabic copywriter would write it: Modern Standard Arabic that reads naturally to business readers, never word for word.',
    'KEEP EXACTLY AS THEY ARE:',
    '- every marker like ⟦1⟧ (it stands for a link or picture), in the same place;',
    '- every number, year, percentage, price, phone number, measurement and date, written with Western digits 0-9;',
    '- every brand, client, product, company and person name, in Latin letters as written. The exceptions are any name the GLOSSARY below gives an Arabic form for;' + (arabicName(r.company) ? ' ' + arabicName(r.company) : ''),
    '- web addresses, email addresses and hashtags;',
    '- *stars* and **double stars** around words (they highlight words on the site): put them around the matching Arabic words.',
    'NEVER add, drop or change facts, clients, results or claims. Do not explain, do not add notes, do not answer questions in the text: only translate.',
    'A box that is only a name or a code is returned unchanged.',
    `The placeholder ${GAP}, or any other "[To be supplied …]", is always written ${GAP_AR}.`,
    arabicStyle(),
  ];
  if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
  if (r.arabic) rules.push(`ARABIC NOTES from the editor: ${r.arabic}`);
  if (r.glossary) rules.push(r.glossary);
  if (r.brand) rules.push('', 'BRAND NOTES (for names and terms only):', r.brand);
  rules.push('', 'Answer with JSON only: {"items":[{"id":"…","ar":"…"}]}, one entry for every box, with the same ids.');
  return rules.join('\n');
}

export function batchUser(r: BatchRequest): string {
  const out: string[] = [];
  if (r.context) out.push(`WHERE: ${r.context}`, '');
  out.push(`BOXES (${r.items.length}):`);
  r.items.forEach((it) => out.push('', `[id ${it.id}] ${it.label} — ${KIND_RULE[it.kind]}${it.words ? `; the Arabic in ${wordsText(it.words)} (set by the editor: keep the meaning, say it in that many words)` : ''}`, it.text));
  return out.join('\n');
}

export function batchBody(r: BatchRequest, model: string): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    temperature: 0.2,
    maxOutputTokens: 8192,
    responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, ar: { type: 'STRING' } }, required: ['id', 'ar'] } } }, required: ['items'] },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: batchSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: batchUser(r) }] }], generationConfig };
}

/** Reads Gemini's answer to a batch: the Arabic per id (ids the studio didn't send are dropped). */
export function readBatch(r: BatchRequest, json: unknown): { items: Record<string, string> } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  let parsed: { items?: Array<{ id?: unknown; ar?: unknown }> } | null = null;
  try { parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  const kinds = new Map(r.items.map((it) => [it.id, it.kind]));
  const items: Record<string, string> = {};
  (parsed?.items || []).forEach((x) => {
    const id = String(x?.id ?? ''), ar = typeof x?.ar === 'string' ? x.ar : '';
    if (kinds.has(id) && ar.trim()) items[id] = tidy(ar, kinds.get(id)!);
  });
  return Object.keys(items).length ? { items } : { error: 'empty' };
}

/* ---------- "Fill missing content": empty English boxes of one page, section or pop-up, in one request ----------
   The studio (src/studio/fillmissing.js) sends the empty English boxes of one place with the words already there
   around them. Each box is either written new (from the page's own text, the brief and the brand notes) or, when
   only its Arabic is filled, put into English from that Arabic. One request = one use of the daily allowance.
   The Arabic side is filled afterwards by the existing translateBatch action.
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */

export interface FillItem { id: string; kind: Kind; label: string; where: string; near: string; ar: string; words?: [number, number] }
export interface FillRequest {
  action: 'writeBatch'; items: FillItem[]; context: string; brief: string; tune: Tune; general: boolean;
  brand: string; arabic: string; avoid: string; glossary?: string; company?: Company;
  svcRef?: string; refUrls?: string[]; refs?: RefPage[];
}
export const FILL_LIMITS = { items: 20, chars: 12000, context: 5000, near: 600 };

/** Checks and trims a fill request. Returns an error message, or the cleaned request. */
export function cleanFill(body: unknown): FillRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'writeBatch') return 'Unknown action.';
  const raw = Array.isArray(b.items) ? b.items : [];
  if (!raw.length) return 'There is nothing to fill.';
  if (raw.length > FILL_LIMITS.items) return `Send at most ${FILL_LIMITS.items} boxes at a time.`;
  const items: FillItem[] = []; let total = 0;
  for (const x of raw) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const id = cut(o.id, 40); if (!id) continue;
    const it: FillItem = { id, kind: KINDS.includes(o.kind as Kind) ? (o.kind as Kind) : 'area', label: cut(o.label, 200) || 'Text',
      where: cut(o.where, 300), near: cut(o.near, FILL_LIMITS.near), ar: cut(o.ar, LIMITS.text) };
    const w = cleanRange(o.words); if (w) it.words = w;
    total += it.near.length + it.ar.length + it.label.length + it.where.length;
    items.push(it);
  }
  if (!items.length) return 'There is nothing to fill.';
  const context = cut(b.context, FILL_LIMITS.context);
  if (total + context.length > FILL_LIMITS.chars) return 'That batch is too long. Send fewer boxes at a time.';
  return { action: 'writeBatch', items, context, brief: cut(b.brief, LIMITS.brief).trim(), tune: cleanTune(b.tune), general: b.general === true,
    brand: cut(b.brand, LIMITS.brand), arabic: cut(b.arabic, LIMITS.short), avoid: cut(b.avoid, LIMITS.short),
    svcRef: cut(b.svcRef, LIMITS.svcRef), refUrls: cleanUrls(b.refs) };
}

const FILL_KIND_RULE: Record<Kind, string> = {
  text: 'one line: a title, label or button, usually 2 to 8 words, no full stop',
  area: 'plain text: one or two short paragraphs, no Markdown',
  prose: 'Markdown: paragraphs separated by a blank line, "## " headings and "- " lists only when they help',
  strings: 'a list: one short item per line, 3 to 6 lines, no bullets or numbers',
};

export function fillSystem(r: FillRequest): string {
  const rules = [
    `You write website copy for ${whoFor(r.company)}.`,
    'The site editor pressed "Fill missing content": some boxes on one page, section or pop-up are empty in English. Fill each one so the page reads as one piece.',
    '',
    r.general ? generalRule(r.company) : factsRule('the brand notes, the brief, the words already on the page and the words near each box'),
    `VOICE. Clear, practical and confident. Short sentences. Speak to the reader as "you". Say what ${callIt(r.company)} does and how, instead of piling up adjectives. ` +
      'No hype, no clichés, no emojis, no hashtags, no exclamation marks.',
    'FIT. Match what each box is for: a title names the topic, a short paragraph explains it, a list gives concrete points. ' +
      'Use the words near the box (the same card, slide or section) to know its topic. Do not repeat what the page already says word for word.',
    `A box that comes with ARABIC is not written new: put that Arabic into natural English with the same meaning and facts, keeping names, numbers and links as they are.`,
    `When you cannot tell what a box should say, answer ${GAP} for that box rather than guessing.`,
  ];
  const style = tuneRules(r.tune, 'area', ['en']);
  if (style.length) rules.push('STYLE (the editor\'s choices; they override the general voice above, and length choices apply to paragraphs, not titles or labels):\n- ' + style.join('\n- '));
  if (r.avoid) rules.push(`AVOID these words and phrases: ${r.avoid}`);
  if (r.glossary) rules.push(r.glossary);
  if (r.svcRef) rules.push('', svcRefRule(), r.svcRef);
  const sheet = sheetBlock(r.company); if (sheet) rules.push('', sheet);
  if (r.brand) rules.push('', 'BRAND NOTES (from the editor):', r.brand);
  rules.push('', 'Answer with JSON only: {"items":[{"id":"…","en":"…"}]}, one entry for every box, with the same ids, in English only.');
  return rules.join('\n');
}

export function fillUser(r: FillRequest): string {
  const out: string[] = [];
  if (r.brief) out.push('BRIEF FROM THE EDITOR:', r.brief, '');
  if (r.context) out.push('WORDS ALREADY ON THE PAGE (for facts and tone):', r.context, '');
  refLines(out, r.refs);
  out.push(`BOXES TO FILL (${r.items.length}):`);
  r.items.forEach((it) => {
    out.push('', `[id ${it.id}] ${it.where ? it.where + ' › ' : ''}${it.label} — ${FILL_KIND_RULE[it.kind]}${it.words ? `; LENGTH: ${wordsText(it.words)} (set by the editor)` : ''}`);
    if (it.near) out.push(`Near it: ${it.near}`);
    if (it.ar) out.push(`ARABIC (put into English): ${it.ar}`);
  });
  return out.join('\n');
}

export function fillBody(r: FillRequest, model: string): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    temperature: 0.6,
    maxOutputTokens: 8192,
    responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, en: { type: 'STRING' } }, required: ['id', 'en'] } } }, required: ['items'] },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: fillSystem(r) }] }, contents: [{ role: 'user', parts: [{ text: fillUser(r) }] }], generationConfig };
}

/** Reads the answer: the English per id (ids the studio didn't send are dropped). */
export function readFill(r: FillRequest, json: unknown): { items: Record<string, string> } | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  let parsed: { items?: Array<{ id?: unknown; en?: unknown }> } | null = null;
  try { parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  const kinds = new Map(r.items.map((it) => [it.id, it.kind]));
  const items: Record<string, string> = {};
  (parsed?.items || []).forEach((x) => {
    const id = String(x?.id ?? ''), en = typeof x?.en === 'string' ? x.en : '';
    if (kinds.has(id) && en.trim()) items[id] = tidy(en, kinds.get(id)!);
  });
  return Object.keys(items).length ? { items } : { error: 'empty' };
}
