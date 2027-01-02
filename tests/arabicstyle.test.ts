import { describe, expect, it } from 'vitest';
import { STOCK_AR, arabicStyle } from '../supabase/functions/ai-write/arabicstyle';
import { cleanRequest, systemPrompt, cleanBatch, batchSystem } from '../supabase/functions/ai-write/prompt';
import { cleanArticle, articleSystem } from '../supabase/functions/ai-write/articlewrite';
import { cleanService, serviceSystem } from '../supabase/functions/ai-write/servicewrite';
import { cleanSlideIdeas, slideIdeasSystem } from '../supabase/functions/ai-write/slideideas';
import { cleanCommand, commandSystem } from '../supabase/functions/ai-write/command';

const ok = (r: any): any => { if (typeof r === 'string') throw new Error(r); return r; };
const has = (s: string) => s.split(arabicStyle()).length - 1;
const write = (langs: string[], more = {}) => systemPrompt(ok(cleanRequest({ action: 'write', langs, field: { label: 'Title', kind: 'text' }, brief: 'Signs', ...more })));
const article = (b: object) => articleSystem(ok(cleanArticle({ action: 'articleWrite', topic: 'Signs', type: 'news', length: 'short', ...b })));

describe('natural Arabic: the stock phrases to leave out', () => {
  it('stays a short list that names the phrases and never invites new claims', () => {
    expect(new Set(STOCK_AR).size).toBe(STOCK_AR.length);
    expect(STOCK_AR).toContain('علاوة على ذلك'); expect(STOCK_AR).toContain('من المهم الإشارة إلى');
    STOCK_AR.forEach((p) => expect(arabicStyle()).toContain(p));
    expect(arabicStyle().length).toBeLessThan(1000);
    expect(arabicStyle()).toMatch(/never add a fact/);
  });
  it('goes once with every request that writes Arabic, and not with English only', () => {
    expect([write(['ar']), write(['en', 'ar']), write(['en'])].map(has)).toEqual([1, 1, 0]);
    expect(has(batchSystem(ok(cleanBatch({ action: 'translateBatch', items: [{ id: 'a', kind: 'text', label: 'T', text: 'Signs' }] }))))).toBe(1);
    expect(has(article({ mode: 'write', lang: 'ar' }))).toBe(1);
    expect(has(article({ mode: 'write', lang: 'en' }))).toBe(0);
    expect(has(article({ mode: 'translate', lang: 'ar', from: { title: 'T', excerpt: 'E', paragraphs: ['One.', 'Two.'] } }))).toBe(1);
    expect(has(serviceSystem(ok(cleanService({ action: 'serviceWrite', service: { en: 'Signs' }, want: ['brief'] }))))).toBe(1);
    const ideas = (arabic: boolean) => slideIdeasSystem(ok(cleanSlideIdeas({ action: 'slideIdeas', arabic, services: [{ id: 's', name: 'Signs' }] })));
    expect([has(ideas(true)), has(ideas(false))]).toEqual([1, 0]);
    expect(has(commandSystem(ok(cleanCommand({ action: 'command', said: 'x' }))))).toBe(1);
  });
  it('comes before the editor\'s own notes, which win', () => {
    const s = write(['ar'], { arabic: 'MY NOTES' });
    expect(s.indexOf('MY NOTES')).toBeGreaterThan(s.indexOf(arabicStyle()));
  });
});
