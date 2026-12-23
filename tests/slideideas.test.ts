import { describe, expect, it } from 'vitest';
import { cleanSlideIdeas, slideIdeasSystem, slideIdeasUser, slideIdeasBody, readSlideIdeas, type SlideIdeasRequest } from '../supabase/functions/ai-write/slideideas';
import { ideaServices, buttonServices, ideasRequest, withPictures, ideaButtons, addIdeas } from '../src/studio/slideideas';

const reply = (o: unknown) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(o) }] } }] });
const req = (b: Record<string, unknown> = {}): SlideIdeasRequest => {
  const r = cleanSlideIdeas({ action: 'slideIdeas', arabic: true, services: [{ id: 'uv', name: 'UV printing' }], buttons: [{ id: 'uv', name: 'UV printing' }, { id: 'signs', name: 'Signs' }], ...b });
  if (typeof r === 'string') throw new Error(r);
  return r;
};
const idea = (o: Record<string, unknown> = {}) => ({ service: 'uv', label: { en: 'Print', ar: 'طباعة' }, title: { en: 'Print on any surface', ar: 'اطبع على أي سطح' }, text: { en: 'Pick the material first.', ar: 'اختر الخامة أولاً.' }, related: ['signs'], ...o });
const site = (): any => ({
  site: { languages: 'both' }, ai: {}, pages: [{ id: 'uv-page', sections: [] }], modals: [], flows: [{ id: 'old', items: [] }], icons: [],
  categories: [
    { id: 'print', label: 'Printing', kind: 'service' }, { id: 'uv', label: { en: 'UV printing', ar: 'طباعة UV' }, parent: 'print', page: 'uv-page' },
    { id: 'signs', label: 'Signs', parent: 'print', text: 'Signs for shops' }, { id: 'bare', label: 'Bare', parent: 'print' }, { id: 'gone', label: 'Gone', parent: 'print', off: true }, { id: 'folder', label: 'Office photos' },
  ],
  media: [{ id: 'm1', kind: 'image', category: 'uv', added: '2026-02-01' }, { id: 'm2', kind: 'image', category: 'uv', added: '2026-01-01' }],
});

describe('slide ideas: what the AI is asked', () => {
  it('needs a service and keeps the count between 3 and 10', () => {
    expect(cleanSlideIdeas({ action: 'other' })).toBe('Unknown action.');
    expect(cleanSlideIdeas({ action: 'slideIdeas', services: [] })).toMatch(/at least one service/);
    expect([req({ count: 1 }).count, req({ count: 40 }).count, req({ count: 6 }).count]).toEqual([3, 10, 6]);
  });
  it('states the lengths, the services, the angle and the slides already there', () => {
    const r = req({ words: { title: { en: [2, 5], ar: [2, 4] }, text: { en: [10, 20] } }, angle: 'Ramadan', now: [{ label: '', title: 'Old slide', text: '' }] });
    const s = slideIdeasSystem(r), u = slideIdeasUser(r);
    expect(s).toContain('2 to 5 words in English and 2 to 4 words in Arabic'); expect(s).toContain('10 to 20 words in English'); expect(s).toMatch(/Never mention clients, prices/);
    expect(u).toContain('- uv: UV printing'); expect(u).toContain('Ramadan'); expect(u).toContain('- Old slide');
  });
  it('leaves Arabic out for an English only site', () => {
    const b = slideIdeasBody(req({ arabic: false }), 'gemini-2.5-flash') as any;
    expect(b.generationConfig.responseSchema.properties.slides.items.properties.title.required).toEqual(['en']);
    expect(slideIdeasSystem(req({ arabic: false }))).not.toContain('words in Arabic');
  });
});

describe('slide ideas: reading the answer', () => {
  it('drops empty and repeated slides, and services that are not on the lists', () => {
    const got = readSlideIdeas(req({ now: [{ title: 'Old slide' }] }), reply({ slides: [idea({ related: ['signs', 'signs', 'uv', 'made-up'] }), idea(), idea({ title: { en: 'Old slide.' } }), idea({ title: { en: '' } }), idea({ service: 'nope', title: { en: 'Second one.' } })] })) as any;
    expect(got.slides.map((s: any) => [s.service, s.title.en, s.related])).toEqual([['uv', 'Print on any surface', ['signs']], ['uv', 'Second one', ['signs']]]);
  });
  it('says when nothing usable came back', () => {
    expect(readSlideIdeas(req(), reply({ slides: [] }))).toEqual({ error: 'empty' });
    expect(readSlideIdeas(req(), { promptFeedback: { blockReason: 'X' } })).toEqual({ error: 'blocked' });
  });
});

describe('slide ideas: in the studio', () => {
  it('lists the services that are on, and buttons only for the ones that open something', () => {
    const cfg = site();
    expect(ideaServices(cfg).map((s) => s.id)).toEqual(['print', 'uv', 'signs', 'bare']);
    const ids = buttonServices(cfg).map((s) => s.id);
    expect(ids).toContain('uv'); expect(ids).toContain('signs'); expect(ids).not.toContain('bare');
  });
  it('sends the current slides and the ideas already shown', () => {
    const b = ideasRequest(site(), { slides: [{ title: { en: 'One', ar: '' } }] }, { services: ['uv'], count: 4, shown: [idea()] as any });
    expect(b.services).toEqual([{ id: 'uv', name: 'UV printing' }]); expect(b.arabic).toBe(true);
    expect(b.now.map((s: any) => s.title)).toEqual(['One', 'Print on any surface']);
  });
  it('picks a different picture for each idea, not one the carousel uses', () => {
    const cfg = site(), got = withPictures(cfg, { slides: [{ media: 'm1' }] }, [idea()]);
    expect(got[0].media).toBe('m2');
    const two = withPictures(cfg, { slides: [] }, [idea(), idea()]);
    expect(two.map((x: any) => x.media)).toEqual(['m1', 'm2']);
  });
  it('adds hidden slides with working buttons, and Undo takes them out', () => {
    const cfg = site(), sec: any = { slides: [{ title: 'Keep' }] };
    const r = addIdeas(cfg, sec, [{ ...idea(), media: 'm1' }]);
    const s = sec.slides[1], flow = cfg.flows.find((f: any) => f.id === s.flowId);
    expect(s.hidden).toBe(true); expect(s.media).toBe('m1'); expect(s.title.ar).toBe('اطبع على أي سطح'); expect(s.eyebrow).toEqual({ en: 'Print', ar: 'طباعة' });
    expect(flow.items.map((i: any) => i.action.type)).toEqual(['page', 'modal']); expect(flow.items[0].action.target).toBe('uv-page');
    expect(ideaButtons(cfg, idea({ related: ['bare'] }) as any).map((c: any) => c.id)).toEqual(['uv']);
    r.undo();
    expect(sec.slides).toHaveLength(1); expect(cfg.flows.map((f: any) => f.id)).toEqual(['old']);
  });
});
