/* AI services for "Write with AI", in the order the studio asks for (Content → AI writing → "When Gemini is busy").
   Gemini goes first. When it is busy (429, 5xx, no answer in time) the same request goes to Groq, OpenRouter, then Mistral,
   using only their free plans. A service without a key is skipped.

   Groq, OpenRouter and Mistral speak the OpenAI "chat completions" format. Rather than writing every prompt three times,
   the Gemini request body (prompt.ts / command.ts) is turned into a chat request here, and the chat answer is turned
   back into Gemini's shape, so readReply / readBatch / readCommand and the studio's glossary checks work unchanged.
   Pure: no Deno, no network (index.ts does the fetch), so it is tested in tests/aiproviders.test.ts. */

export type ProviderId = 'gemini' | 'groq' | 'openrouter' | 'mistral';
export const PROVIDER_IDS: ProviderId[] = ['gemini', 'groq', 'openrouter', 'mistral'];
export const PROVIDER_NAME: Record<ProviderId, string> = { gemini: 'Gemini', groq: 'Groq', openrouter: 'OpenRouter', mistral: 'Mistral' };
/** The edge function secrets holding each key (and an optional model name to try first). */
export const PROVIDER_ENV: Record<ProviderId, { key: string; model: string }> = {
  gemini: { key: 'GEMINI_API_KEY', model: 'GEMINI_MODEL' },
  groq: { key: 'GROQ_API_KEY', model: 'GROQ_MODEL' },
  openrouter: { key: 'OPENROUTER_API_KEY', model: 'OPENROUTER_MODEL' },
  mistral: { key: 'MISTRAL_API_KEY', model: 'MISTRAL_MODEL' },
};
export const DEFAULT_ORDER: ProviderId[] = ['gemini', 'groq', 'openrouter', 'mistral'];

/* Free models, checked December 2026 (console.groq.com/docs/models, openrouter.ai/collections/free-models).
   Groq: gpt-oss-120b writes the best Arabic of Groq's free production models; Llama 3.3 70B is the spare.
   Groq has no picture model on its production list, so "Describe this picture" skips Groq.
   OpenRouter: its free list changes every few weeks, so "openrouter/free" lets OpenRouter pick a free model that can
   do what the request needs (pictures included). Only ":free" models or the free router are ever used: no charges.
   Mistral: its free plan needs a phone number, no card, and is limited by requests, not by model. "-latest" names follow
   its newest release. Not used for pictures. */
export const CHAT_MODELS: Record<Exclude<ProviderId, 'gemini'>, string[]> = {
  groq: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile'],
  openrouter: ['openrouter/free'],
  mistral: ['mistral-large-latest', 'mistral-small-latest'],
};
export const CHAT_URL: Record<Exclude<ProviderId, 'gemini'>, string> = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  mistral: 'https://api.mistral.ai/v1/chat/completions',
};
/** Seconds to wait for each service before trying the next one (the whole function must finish within ~150 s). */
export const WAIT_S: Record<ProviderId, number> = { gemini: 45, groq: 30, openrouter: 45, mistral: 45 };

/** The order to try, from the studio's setting (array or "gemini,groq"), keeping only services that have a key. */
export function providerOrder(raw: unknown, have: Partial<Record<ProviderId, boolean>>, opts: { image?: boolean } = {}): ProviderId[] {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
  const seen = new Set<ProviderId>();
  for (const x of list) { const id = String(x).trim().toLowerCase() as ProviderId; if (PROVIDER_IDS.includes(id)) seen.add(id); }
  const order = seen.size ? [...seen] : DEFAULT_ORDER;
  return order.filter((p) => have[p] && !(opts.image && (p === 'groq' || p === 'mistral')));
}

/** Only free OpenRouter models: the free router, or an id ending in ":free". Anything else is dropped. */
export const freeOnly = (model: string): boolean => model === 'openrouter/free' || /:free$/.test(model);

/** Models to try for one service: the optional secret first, then the defaults. */
export function modelsFor(p: Exclude<ProviderId, 'gemini'>, envModel?: string): string[] {
  const list = [...(envModel ? [envModel.trim()] : []), ...CHAT_MODELS[p]].filter(Boolean);
  const out = [...new Set(list)];
  return p === 'openrouter' ? out.filter(freeOnly) : out;
}

type Schema = { type?: string; properties?: Record<string, Schema>; items?: Schema; enum?: string[]; required?: string[] };

/** The answer shape in words, for services that can't be given Gemini's schema, e.g. {"en": "text", "ar": "text"}. */
export function schemaShape(s: Schema | undefined): string {
  if (!s) return '"text"';
  switch (String(s.type || '').toUpperCase()) {
    case 'OBJECT': return '{' + Object.entries(s.properties || {}).map(([k, v]) => `"${k}": ${schemaShape(v)}`).join(', ') + '}';
    case 'ARRAY': return '[' + schemaShape(s.items) + ', …]';
    case 'BOOLEAN': return 'true or false';
    case 'NUMBER': case 'INTEGER': return 'a number';
    default: return s.enum?.length ? 'one of ' + s.enum.map((e) => `"${e}"`).join(' | ') : '"text"';
  }
}

type GeminiBody = {
  systemInstruction?: { parts?: Array<{ text?: string }> };
  contents?: Array<{ parts?: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }> }>;
  generationConfig?: { temperature?: number; maxOutputTokens?: number; responseMimeType?: string; responseSchema?: Schema };
};

/** Does this request carry a picture ("Describe this picture")? */
export const hasImage = (g: GeminiBody): boolean => !!g.contents?.some((c) => c.parts?.some((p) => p.inline_data));

/** Turns a Gemini request body into a chat completions body for Groq or OpenRouter. Same rules, glossary and text. */
export function chatBody(g: GeminiBody, p: Exclude<ProviderId, 'gemini'>, model: string): Record<string, unknown> {
  const gc = g.generationConfig || {};
  const json = gc.responseMimeType === 'application/json';
  let system = (g.systemInstruction?.parts || []).map((x) => x.text || '').join('\n');
  if (json) {
    const s = gc.responseSchema;
    system += `\n\nANSWER FORMAT: reply with one JSON object only, with no other words before or after it, in exactly this shape: ${schemaShape(s)}` +
      (s?.required?.length ? `. Always include: ${s.required.join(', ')}.` : '.');
  }
  const parts = g.contents?.[0]?.parts || [];
  const pics = parts.filter((x) => x.inline_data);
  const text = parts.map((x) => x.text || '').filter(Boolean).join('\n\n');
  const user = pics.length
    ? [{ type: 'text', text }, ...pics.map((x) => ({ type: 'image_url', image_url: { url: `data:${x.inline_data!.mime_type};base64,${x.inline_data!.data}` } }))]
    : text;
  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    temperature: gc.temperature ?? 0.7,
    max_tokens: gc.maxOutputTokens ?? 4096,
  };
  if (p === 'mistral' && json) body.response_format = { type: 'json_object' };
  if (p === 'groq') {
    if (json) body.response_format = { type: 'json_object' };
    if (/gpt-oss/.test(model)) body.reasoning_effort = 'low'; // plain copywriting needs little thinking; keeps it quick
  }
  return body;
}

/** Pulls the JSON object out of a chat answer: drops <think> notes, ``` fences and any words around the object. */
export function jsonText(raw: string): string {
  let t = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  t = t.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  if (!t.startsWith('{')) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) t = t.slice(a, b + 1); }
  return t;
}

/** Turns a chat completions answer into Gemini's answer shape, for the existing readers. */
export function fromChat(json: unknown, wantJson = true): Record<string, unknown> {
  const j = json as { choices?: Array<{ finish_reason?: string; message?: { content?: unknown } }> } | null;
  const c = j?.choices?.[0];
  if (!c) return {};
  const content = c.message?.content;
  const raw = typeof content === 'string' ? content
    : Array.isArray(content) ? content.map((x) => (x && typeof x === 'object' && typeof (x as { text?: unknown }).text === 'string' ? (x as { text: string }).text : '')).join('') : '';
  const finishReason = c.finish_reason === 'content_filter' ? 'SAFETY' : 'STOP';
  return { candidates: [{ finishReason, content: { parts: [{ text: wantJson ? jsonText(raw) : raw.trim() }] } }] };
}

export type Outcome = 'ok' | 'next_model' | 'busy' | 'bad_key' | 'error';

/** What an HTTP answer means for the fallback: use it, try the next model of this service, or move to the next service. */
export function outcomeOf(status: number, json: unknown): Outcome {
  const err = (json as { error?: { message?: string; code?: unknown } } | null)?.error;
  const msg = String(err?.message || (json as { message?: unknown } | null)?.message || ''); // Mistral puts the message at the top
  if (status === 404) return 'next_model'; // that model was retired or has no free host right now
  if (status === 401 || status === 403 || (status === 400 && /api key|api_key|unauthori[sz]ed/i.test(msg))) return 'bad_key';
  if (status === 429 || status === 408 || status >= 500) return 'busy';
  if (status === 400 && /json_validate|json|model.*(not|no longer)|decommission|does not exist|not found|invalid model/i.test(msg)) return 'next_model';
  if (status === 413) return 'next_model'; // the request was too big for this model
  if (status >= 400) return 'error';
  if (err) return /rate|limit|busy|overload|capacity|unavailable/i.test(msg) ? 'busy' : 'error'; // OpenRouter can answer 200 with an error
  return 'ok';
}

/** A short line for the studio, e.g. "Gemini was busy, so Groq wrote this." */
export function viaLine(used: ProviderId, skipped: Array<{ p: ProviderId; why: Outcome | 'timeout' | 'empty' }>): string {
  if (!skipped.length) return '';
  const why = (w: string) => (w === 'bad_key' ? 'did not accept its key' : w === 'empty' ? 'sent back an empty answer' : w === 'error' ? 'could not write this one' : 'was busy');
  return skipped.map((s) => `${PROVIDER_NAME[s.p]} ${why(s.why)}`).join(' and ') + `, so ${PROVIDER_NAME[used]} wrote this.`;
}
