import { describe, expect, it } from 'vitest';
import { providerOrder, modelsFor, chatBody, fromChat, jsonText, outcomeOf, viaLine, schemaShape, hasImage, freeOnly } from '../supabase/functions/ai-write/providers';
import { aiOrder, providersLine, viaNote, requestBody } from '../src/studio/aitext';
import { cleanRequest, geminiBody, readReply, cleanBatch, batchBody, readBatch, type WriteRequest } from '../supabase/functions/ai-write/prompt';

const req = (b: Record<string, unknown>): WriteRequest => {
  const r = cleanRequest({ field: { label: 'Title', kind: 'text' }, langs: ['en', 'ar'], ...b });
  if (typeof r === 'string') throw new Error(r);
  return r;
};
const all = { gemini: true, groq: true, openrouter: true };

describe('AI fallback order', () => {
  it('defaults to Gemini, Groq, OpenRouter and skips services without a key', () => {
    expect(providerOrder(undefined, all)).toEqual(['gemini', 'groq', 'openrouter']);
    expect(providerOrder('', { gemini: true, openrouter: true })).toEqual(['gemini', 'openrouter']);
    expect(providerOrder(undefined, { groq: true })).toEqual(['groq']);
  });
  it('follows the studio setting, ignores unknown names and repeats', () => {
    expect(providerOrder('gemini,openrouter,groq', all)).toEqual(['gemini', 'openrouter', 'groq']);
    expect(providerOrder(['GROQ', 'gemini', 'groq', 'paid-thing'], all)).toEqual(['groq', 'gemini']);
    expect(providerOrder('gemini', all)).toEqual(['gemini']);
  });
  it('skips Groq for pictures', () => {
    expect(providerOrder(undefined, all, { image: true })).toEqual(['gemini', 'openrouter']);
  });
});

describe('free models only', () => {
  it('uses the secret first and never a paid OpenRouter model', () => {
    expect(modelsFor('groq', 'qwen/qwen3.8-27b')[0]).toBe('qwen/qwen3.8-27b');
    expect(modelsFor('openrouter')).toEqual(['openrouter/free']);
    expect(modelsFor('openrouter', 'some/model:free')).toEqual(['some/model:free', 'openrouter/free']);
    expect(modelsFor('openrouter', 'openai/gpt-5')).toEqual(['openrouter/free']);
    expect(freeOnly('x/y')).toBe(false);
  });
});

describe('Gemini request → chat request', () => {
  it('keeps the same rules and text and asks for the JSON shape', () => {
    const r = req({ action: 'write', brief: 'Intro line', glossary: undefined });
    r.glossary = 'GLOSSARY: Booth Production = إنتاج الأجنحة';
    const g = geminiBody(r, 'x');
    const c = chatBody(g as never, 'groq', 'openai/gpt-oss-120b') as { messages: Array<{ role: string; content: string }>; response_format?: unknown; reasoning_effort?: string };
    expect(c.messages[0].role).toBe('system');
    expect(c.messages[0].content).toContain('إنتاج الأجنحة');
    expect(c.messages[0].content).toContain('{"en": "text", "ar": "text"}');
    expect(c.messages[1].content).toContain('Intro line');
    expect(c.response_format).toEqual({ type: 'json_object' });
    expect(c.reasoning_effort).toBe('low');
    const o = chatBody(g as never, 'openrouter', 'openrouter/free') as Record<string, unknown>;
    expect(o.response_format).toBeUndefined();
  });
  it('sends pictures as image parts', () => {
    const g = { contents: [{ parts: [{ text: 'Describe' }, { inline_data: { mime_type: 'image/jpeg', data: 'AAAA' } }] }] };
    expect(hasImage(g)).toBe(true);
    const c = chatBody(g, 'openrouter', 'openrouter/free') as { messages: Array<{ content: unknown }> };
    expect(c.messages[1].content).toEqual([{ type: 'text', text: 'Describe' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } }]);
  });
  it('describes batch and enum schemas', () => {
    const b = cleanBatch({ action: 'translateBatch', items: [{ id: 'a', text: 'Hello' }] });
    if (typeof b === 'string') throw new Error(b);
    expect(chatBody(batchBody(b, 'x') as never, 'groq', 'm').messages).toBeDefined();
    expect(schemaShape({ type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' } } } } } })).toBe('{"items": [{"id": "text"}, …]}');
    expect(schemaShape({ type: 'STRING', enum: ['set', 'go'] })).toBe('one of "set" | "go"');
  });
});

describe('chat answer → Gemini answer', () => {
  it('works with the existing readers, even with fences or words around the JSON', () => {
    const r = req({ action: 'write', brief: 'Intro' });
    const json = fromChat({ choices: [{ finish_reason: 'stop', message: { content: 'Here you go:\n```json\n{"en":"Hello","ar":"مرحبا"}\n```' } }] });
    expect(readReply(r, json)).toEqual({ text: { en: 'Hello', ar: 'مرحبا' } });
    const b = cleanBatch({ action: 'translateBatch', items: [{ id: 'a', text: 'Hello' }] });
    if (typeof b === 'string') throw new Error(b);
    expect(readBatch(b, fromChat({ choices: [{ message: { content: '<think>hmm</think>{"items":[{"id":"a","ar":"مرحبا"}]}' } }] }))).toEqual({ items: { a: 'مرحبا' } });
  });
  it('reports filtered and empty answers', () => {
    const r = req({ action: 'write', brief: 'Intro' });
    expect(readReply(r, fromChat({ choices: [{ finish_reason: 'content_filter', message: { content: '' } }] }))).toEqual({ error: 'blocked' });
    expect(readReply(r, fromChat({ choices: [] }))).toEqual({ error: 'empty' });
    expect(jsonText('no json here')).toBe('no json here');
  });
});

describe('when to move on', () => {
  it('reads busy, bad key, retired model and success', () => {
    expect(outcomeOf(200, { choices: [] })).toBe('ok');
    expect(outcomeOf(429, null)).toBe('busy');
    expect(outcomeOf(503, null)).toBe('busy');
    expect(outcomeOf(401, null)).toBe('bad_key');
    expect(outcomeOf(400, { error: { message: 'API key not valid' } })).toBe('bad_key');
    expect(outcomeOf(404, null)).toBe('next_model');
    expect(outcomeOf(400, { error: { message: 'json_validate_failed' } })).toBe('next_model');
    expect(outcomeOf(200, { error: { message: 'Rate limit exceeded: free-models-per-day' } })).toBe('busy');
  });
  it('says who wrote it when Gemini was skipped', () => {
    expect(viaLine('gemini', [])).toBe('');
    expect(viaLine('groq', [{ p: 'gemini', why: 'busy' }])).toBe('Gemini was busy, so Groq wrote this.');
    expect(viaLine('openrouter', [{ p: 'gemini', why: 'timeout' }, { p: 'groq', why: 'bad_key' }])).toBe('Gemini was busy and Groq did not accept its key, so OpenRouter wrote this.');
  });
});

describe('studio side', () => {
  it('sends the chosen order and shows who answered', () => {
    expect(aiOrder({})).toBe('gemini,groq,openrouter,mistral');
    expect(aiOrder({ order: 'gemini' })).toBe('gemini');
    expect(aiOrder({ order: 'nonsense' })).toBe('gemini,groq,openrouter,mistral');
    expect(requestBody({ action: 'write', langs: ['en'], text: {}, brief: 'x', field: { label: 'T', kind: 'text' }, ai: { order: 'gemini,openrouter,groq' } }).order).toBe('gemini,openrouter,groq,mistral');
    expect(providersLine({ gemini: true, groq: true }, 'gemini,groq,openrouter')).toBe('Gemini ✓ · Groq ✓ · OpenRouter: no key yet · Mistral: no key yet');
    expect(viaNote({ provider: 'gemini', providerName: 'Gemini', via: '' })).toBe('');
    expect(viaNote({ provider: 'groq', providerName: 'Groq', via: 'Gemini was busy, so Groq wrote this.' })).toMatch(/Groq wrote/);
    expect(viaNote({ provider: 'groq', providerName: 'Groq', via: '' })).toBe('Written by Groq.');
  });
});

describe('Mistral, the last backup', () => {
  it('comes last, asks for JSON and never gets pictures', () => {
    const have = { ...all, mistral: true };
    expect(providerOrder(undefined, have)).toEqual(['gemini', 'groq', 'openrouter', 'mistral']);
    expect(providerOrder(undefined, have, { image: true })).not.toContain('mistral');
    const g = { contents: [{ parts: [{ text: 'Hi' }] }], generationConfig: { responseMimeType: 'application/json' } };
    expect(chatBody(g as never, 'mistral', 'mistral-small-latest')).toMatchObject({ model: 'mistral-small-latest', response_format: { type: 'json_object' } });
    expect(outcomeOf(400, { object: 'error', message: 'Invalid model: x' })).toBe('next_model');
    expect(outcomeOf(429, { message: 'Requests rate limit exceeded' })).toBe('busy');
  });
});
