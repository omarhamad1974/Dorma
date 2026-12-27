/* Design references for the studio's Da Vinci tab (action "designRef" of the ai-write function).
   The editor gives a site they like (a link) or a screenshot of one. The AI looks at its layout and feel only and
   answers with a "lean": lists of the studio's OWN option ids (moods, section kinds, page order, effects) that come
   closest. The studio then mixes in that direction with the site's own colours, fonts, words and pictures.
   Nothing is copied from the reference: no words, brand names, colours, logos or pictures come back.
   For a link, the page is read safely (fetchref.ts) and turned into a short outline of its structure (htmlOutline).
   Pure code (no Deno or network), so it runs in the edge function and in the vitest tests alike. */

export interface DesignRefRequest {
  action: 'designRef';
  url: string;
  image: { mime: string; data: string } | null;
  note: string;
  /** option ids per key, sent by the studio (surprisewow.js CHOICES), so the two never drift apart */
  choices: Record<string, string[]>;
  /** what the editor turned down before (thumbs down), in a few words each */
  dislikes?: string[];
  /** filled in by the function after reading the link */
  outline?: string;
}
export interface DesignLean { summary: string; name: string; lean: Record<string, string[] | string> }

const cut = (v: unknown, n: number) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, n);
const KEY_RE = /^[a-zA-Z0-9]{1,20}$/, ID_RE = /^[a-zA-Z0-9_-]{1,30}$/;

export function cleanDesignRef(body: unknown): DesignRefRequest | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.action !== 'designRef') return 'Unknown action.';
  const url = cut(b.url, 500).trim();
  const img = b.image as Record<string, unknown> | null | undefined;
  let image: DesignRefRequest['image'] = null;
  if (img && typeof img.data === 'string' && /^image\/(jpeg|png|webp)$/.test(String(img.mime))) {
    if (img.data.length > 1_500_000) return 'That screenshot is too large to send.';
    image = { mime: String(img.mime), data: img.data };
  }
  const note = cut(b.note, 300).trim();
  if (!url && !image && !note) return 'Say what you have in mind, or give a link to a site or a picture of one.';
  const choices: Record<string, string[]> = {};
  const c = (b.choices && typeof b.choices === 'object' ? b.choices : {}) as Record<string, unknown>;
  Object.keys(c).slice(0, 30).forEach((k) => {
    if (!KEY_RE.test(k) || !Array.isArray(c[k])) return;
    const ids = (c[k] as unknown[]).map(String).filter((x) => ID_RE.test(x)).slice(0, 60);
    if (ids.length) choices[k] = ids;
  });
  if (!choices.kind || !choices.mood) return 'The studio did not send its options.';
  const dislikes = (Array.isArray(b.dislikes) ? b.dislikes : []).map((x) => cut(x, 320).replace(/\s+/g, ' ').trim().slice(0, 160)).filter(Boolean).slice(0, 12);
  return { action: 'designRef', url, image, note, choices, ...(dislikes.length ? { dislikes } : {}) };
}

/* ---------- a link: a short outline of the page's structure ---------- */
const FEATURES: Array<[string, RegExp]> = [
  ['3D or swipe slider (Swiper, Slick, carousel)', /swiper|slick|splide|glide|embla|carousel|slider/i],
  ['scroll animation (GSAP, ScrollTrigger, AOS)', /gsap|scrolltrigger|data-aos|aos\.js|framer-motion|animate-on-scroll/i],
  ['smooth scrolling (Lenis, Locomotive)', /lenis|locomotive/i],
  ['split text animation', /splittext|splitting|split-type|data-splitting/i],
  ['Lottie animation', /lottie|bodymovin/i],
  ['WebGL or 3D (three.js, OGL, canvas)', /three(\.module)?\.js|ogl|webgl|<canvas/i],
  ['moving strip (marquee, ticker)', /marquee|ticker/i],
  ['parallax', /parallax|data-speed|rellax/i],
  ['masks and clip paths', /clip-path|mask-image|-webkit-mask/i],
  ['blur or glass panels', /backdrop-filter|glass/i],
  ['blend modes', /mix-blend-mode/i],
  ['background video', /<video/i],
  ['sticky parts', /position:\s*sticky|sticky/i],
  ['tile or bento grid', /bento|masonry|mosaic/i],
  ['tabs', /role=["']tab|tabs?\b/i],
  ['accordion or questions', /accordion|<details/i],
  ['timeline or steps', /timeline|steps?\b|process/i],
  ['custom cursor', /cursor/i],
  ['grain or noise', /grain|noise/i],
  ['gradients', /gradient/i],
];
const attr = (tag: string, a: string) => (tag.match(new RegExp(`\\b${a}=["']([^"']{1,120})["']`, 'i'))?.[1] || '').replace(/\s+/g, ' ').trim();
const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

/** The page as a list of its main parts (top to bottom) with their class names, first heading and what is in them. */
export function htmlOutline(html: string, max = 4000): string {
  const title = strip(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').slice(0, 120);
  const feats = FEATURES.filter(([, re]) => re.test(html)).map(([n]) => n);
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ');
  const re = /<(section|header|footer|main|article)\b[^>]*>/gi, marks: Array<{ at: number; tag: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) && marks.length < 40) marks.push({ at: m.index, tag: m[0] });
  const lines: string[] = [];
  marks.forEach((k, i) => {
    const part = body.slice(k.at, i + 1 < marks.length ? marks[i + 1].at : body.length);
    const head = strip(part.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i)?.[1] || '').slice(0, 60);
    const n = (r: RegExp) => (part.match(r) || []).length;
    const what = [[n(/<img\b/gi), 'pictures'], [n(/<video\b/gi), 'videos'], [n(/<h[2-4]\b/gi), 'headings'], [n(/<(a|button)\b[^>]*(btn|button|cta)/gi), 'buttons'], [n(/<li\b/gi), 'list items']]
      .filter(([c]) => +c > 0).map(([c, w]) => `${c} ${w}`).join(', ');
    const cls = [k.tag.match(/^<(\w+)/)![1], attr(k.tag, 'class'), attr(k.tag, 'id')].filter(Boolean).join(' · ');
    lines.push(`${i + 1}. ${cls}${head ? ` · heading "${head}"` : ''}${what ? ` · ${what}` : ''}`);
  });
  const out = [`Page title: ${title || '(none)'}`, `Seen in the code: ${feats.join('; ') || 'nothing special'}`, 'Parts from top to bottom:', ...(lines.length ? lines : ['(no clear parts found)'])].join('\n');
  return out.length > max ? out.slice(0, max) + ' …' : out;
}

/* ---------- the AI request and its answer ---------- */
const WORDS: Record<string, string> = {
  mood: 'overall feel', kind: 'section kinds the reference uses most', in: 'how sections enter', head: 'title styles', headIn: 'how titles arrive', hover: 'card hover',
  reveal: 'how pictures reveal', shape: 'picture shapes', feather: 'soft picture edges', imgHover: 'picture hover', bgfx: 'background effects', edge: 'section edge shapes',
  moving: 'moving shapes behind the words', line: 'drawn lines', cardStyle: 'card styles', slider: '3D slider effects', hero3d: 'moving picture hero effects', flowDesign: 'flow designs', density: 'spacing',
};
export function designRefSystem(r: DesignRefRequest): string {
  return [
    'You help a design studio find a direction for new website sections. You look at a reference website (a screenshot, or an outline of its page structure) and describe its LAYOUT and USER EXPERIENCE only, using the studio\'s own option ids listed below.',
    'Rules:',
    '- Never copy: do not return any words, names, brands, slogans, colours, fonts, logos or pictures from the reference. Colours and fonts are ignored: the studio keeps its own.',
    '- Use only ids from the lists. For each list give 1 to 5 ids that come closest to the reference, best first. Leave a list empty when nothing fits.',
    '- "order": the reference\'s main parts from top to bottom, as section kind ids (3 to 8).',
    '- "level": tidy (calm, simple, few effects), bold (lively) or wow (lots of motion, masks, 3D, effects).',
    '- "summary": one or two short plain English sentences about the layout and feel, for a non-technical editor, with no brand or site name.',
    '- "name": 2 to 4 plain words naming the style (for example "Big pictures, calm motion"), no brand or site name.',
    'Option ids:',
    ...Object.keys(r.choices).map((k) => `- ${k} (${WORDS[k] || k}): ${r.choices[k].join(', ')}`),
  ].join('\n');
}
export function designRefBody(r: DesignRefRequest, model: string): Record<string, unknown> {
  const parts: Record<string, unknown>[] = [{ text: [
    r.image ? 'The screenshot of the reference site is attached.' : '',
    r.outline ? `Outline of the reference page:\n${r.outline}` : '',
    r.note ? `${r.image || r.outline ? 'What the editor likes about it' : 'There is no reference this time, only what the editor has in mind'}: ${r.note}` : '',
    r.dislikes && r.dislikes.length ? `The editor turned these down before, so do not lead towards them:\n${r.dislikes.map((x) => '- ' + x).join('\n')}` : '',
    'Answer with the JSON object.',
  ].filter(Boolean).join('\n\n') }];
  if (r.image) parts.push({ inline_data: { mime_type: r.image.mime, data: r.image.data } });
  const properties: Record<string, unknown> = { summary: { type: 'STRING' }, name: { type: 'STRING' }, level: { type: 'STRING' }, order: { type: 'ARRAY', items: { type: 'STRING' } } };
  Object.keys(r.choices).forEach((k) => { properties[k] = { type: 'ARRAY', items: { type: 'STRING' } }; });
  const generationConfig: Record<string, unknown> = {
    temperature: 0.4, maxOutputTokens: 2048, responseMimeType: 'application/json',
    responseSchema: { type: 'OBJECT', properties, required: ['summary', 'name', 'level', 'order', 'mood', 'kind'] },
  };
  if (/^gemini-2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return { systemInstruction: { parts: [{ text: designRefSystem(r) }] }, contents: [{ role: 'user', parts }], generationConfig };
}
/** Reads the answer: only ids the studio offered survive. */
export function readDesignRef(r: DesignRefRequest, json: unknown): DesignLean | { error: 'blocked' | 'empty' } {
  const j = json as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
  if (j?.promptFeedback?.blockReason) return { error: 'blocked' };
  const c = j?.candidates?.[0];
  if (!c) return { error: 'empty' };
  if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') return { error: 'blocked' };
  const raw = (c.content?.parts || []).map((p) => p.text || '').join('').trim();
  let o: Record<string, unknown> | null = null;
  try { o = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { /* not JSON */ }
  if (!o || typeof o !== 'object') return { error: 'empty' };
  const lean: Record<string, string[] | string> = {};
  Object.keys(r.choices).forEach((k) => {
    const v = Array.isArray(o![k]) ? (o![k] as unknown[]) : [];
    const ok = [...new Set(v.map(String).filter((x) => r.choices[k].includes(x)))].slice(0, 5);
    if (ok.length) lean[k] = ok;
  });
  const order = (Array.isArray(o.order) ? o.order : []).map(String).filter((x) => r.choices.kind.includes(x)).slice(0, 8);
  if (order.length >= 3) lean.order = order;
  if (o.level === 'tidy' || o.level === 'bold' || o.level === 'wow' || o.level === 'wild') lean.level = o.level as string;
  if (!Object.keys(lean).length) return { error: 'empty' };
  const plain = (v: unknown, n: number) => cut(v, n).replace(/\s+/g, ' ').trim();
  return { summary: plain(o.summary, 300), name: plain(o.name, 60) || 'Reference style', lean };
}
