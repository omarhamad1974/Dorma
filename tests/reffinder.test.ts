import { describe, expect, it } from 'vitest';
import { cleanFindRefs, findRefsBody, readFindRefs, judgePage, type FindRequest } from '../supabase/functions/ai-write/findrefs';
import { urlKey } from '../supabase/functions/ai-write/urlkey';
import { cleanTopics, topicsBody } from '../supabase/functions/ai-write/articlewrite';
import { cleanCompany } from '../supabase/functions/ai-write/company';
import { joinFound, keepFound, roomFor, findRequest, wikiUrl, readWiki, requestFile, readAnswer, withoutLinks } from '../src/studio/reffinder';
import { knows, setKnows } from '../src/studio/aiknow';
import { articleRequest, topicsRequest, FORM_BLANK } from '../src/studio/articlemodel';

const cfg = (): any => ({
  site: { brand: { en: 'Northlight Foods', ar: '' } },
  categories: [
    { id: 'print', kind: 'service', label: { en: 'Printing', ar: 'الطباعة' } },
    { id: 'offset', parent: 'print', label: { en: 'Offset printing', ar: 'طباعة الأوفست' }, ref: { brief: 'Explain plates.', links: [{ url: 'https://a.org/offset', label: 'A' }], notes: '' } },
    { id: 'uv', parent: 'print', label: { en: 'UV printing', ar: '' } },
  ],
});
const ans = (o: unknown) => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(o) }] } }] });
const ask = (b = {}): FindRequest => { const r = cleanFindRefs({ action: 'findRefs', name: { en: 'Offset printing' }, ...b }); if (typeof r === 'string') throw new Error(r); return r; };
const page = (title: string, text: string, url = 'https://x.org/p') => ({ url, title, text });

describe('the free AI names pages, the function opens them', () => {
  it('needs a subject, and keeps only public addresses it already has', () => {
    expect(cleanFindRefs({ action: 'findRefs', name: {} })).toMatch(/Choose/);
    expect(ask({ have: ['http://localhost/x', 'https://a.org/b'] }).have).toEqual(['https://a.org/b']);
  });
  it('writes for the site\'s own company and never invents addresses', () => {
    const r = ask({ have: ['https://a.org/b'] }); r.company = cleanCompany({ name: 'Northlight Foods' });
    const t = JSON.stringify(findRefsBody(r, 'gemini-2.5-flash'));
    expect(t).toContain('Northlight Foods'); expect(t).not.toMatch(/dorma/i); expect(t).toContain('never make up an address'); expect(t).toContain('https://a.org/b');
  });
  it('reads the answer: no repeats, no private or kept pages, 8 at most', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ url: 'https://s' + i + '.org/p', title: 'T' }));
    const got = readFindRefs(ask({ have: ['https://a.org/b'] }), ans({ terms: ['plate', 'ok'], pages: [{ url: 'http://www.a.org/b/' }, { url: 'http://10.0.0.1/x' }, { url: 'javascript:1' }, ...many] }));
    if ('error' in got) throw new Error('x');
    expect(got.pages).toHaveLength(8); expect(got.pages[0].url).toBe('https://s0.org/p'); expect(got.terms).toEqual(['plate']);
    expect(readFindRefs(ask(), ans({ pages: [] }))).toEqual({ error: 'empty' });
  });
  it('judges an opened page', () => {
    const f = { url: 'https://x.org/p', title: 'Said so', why: 'w', publisher: '' };
    expect(judgePage(f, page('Offset', 'A plate carries the ink'), ['plate'])).toMatchObject({ ok: true, title: 'Offset' });
    expect(judgePage(f, page('Shoes', 'Buy shoes'), ['plate'])).toMatchObject({ ok: false, note: expect.stringContaining('something else') });
    expect(judgePage(f, page('404 Page not found', 'plate'), ['plate']).ok).toBe(false);
    expect(judgePage(f, page('X', 'plate', 'https://x.org/'), ['plate']).note).toContain('home page');
    expect(judgePage(f, 'answered 404')).toMatchObject({ ok: false, note: 'answered 404' });
    expect(urlKey('https://www.X.org/p/')).toBe(urlKey('http://x.org/p'));
  });
});

describe('proposals and keeping them', () => {
  it('joins lists once each, without kept ones, and takes over a later check', () => {
    const c = cfg().categories[1];
    const l = joinFound(c, [{ url: 'https://b.org/1', from: 'file', why: 'mine' }], [{ url: 'https://a.org/offset', from: 'ai' }, { url: 'https://b.org/1', from: 'ai', ok: true, title: 'B' }, { url: 'nope' }]);
    expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ ok: true, title: 'B', why: 'mine', from: 'file' });
  });
  it('adds ticked pages to the links, up to the room left, and can undo', () => {
    const c = cfg().categories[1], was = c.ref; expect(roomFor(c)).toBe(5);
    const r = keepFound(c, Array.from({ length: 7 }, (_, i) => ({ url: 'https://b.org/' + i, title: 'B' + i, on: true })));
    expect(r).toMatchObject({ added: 5, left: 2 }); expect(c.ref.links).toHaveLength(6); expect(c.ref.links[0].url).toBe('https://a.org/offset'); expect(c.ref.brief).toBe('Explain plates.');
    r.undo(); expect(c.ref).toBe(was);
    const uv = cfg().categories[2], k = keepFound(uv, [{ url: 'https://b.org/1', title: '', on: true }, { url: 'https://b.org/2', on: false }]);
    expect(uv.ref.links).toEqual([{ url: 'https://b.org/1', label: 'b.org' }]); k.undo(); expect('ref' in uv).toBe(false);
  });
  it('asks with the service, what it is under, its brief and kept links', () => {
    const D = cfg(); expect(findRequest(D, D.categories[1])).toMatchObject({ name: { en: 'Offset printing' }, under: 'Printing', brief: 'Explain plates.', have: ['https://a.org/offset'] });
  });
  it('reads Wikipedia in its own order', () => {
    expect(wikiUrl('طباعة', 'ar')).toMatch(/^https:\/\/ar\.wikipedia\.org.*origin=\*/);
    const r = readWiki({ query: { pages: { 9: { index: 2, title: 'Litho', fullurl: 'https://en.wikipedia.org/wiki/L' }, 4: { index: 1, title: 'Offset printing', fullurl: 'https://en.wikipedia.org/wiki/Offset_printing', description: 'printing technique' } } } });
    expect(r.map((x: any) => x.title)).toEqual(['Offset printing', 'Litho']); expect(r[0]).toMatchObject({ from: 'wiki', ok: true, why: 'printing technique' });
    expect(readWiki({ batchcomplete: '' })).toEqual([]);
  });
});

describe('the request file and its answer', () => {
  it('names each subject with its id, and only the chosen ones', () => {
    const D = cfg(), t = requestFile(D, withoutLinks(D));
    expect(t).toContain('## UV printing {#uv}'); expect(t).not.toContain('{#offset}'); expect(t).not.toMatch(/dorma/i);
    expect(requestFile(D, [D.categories[1]])).toContain('do not repeat: https://a.org/offset');
  });
  it('reads links with brackets in them, plain addresses, a missing id and an unknown subject', () => {
    const got = readAnswer(cfg(), ['```', '## UV printing {#uv}', '- [UV **curing**](https://en.wikipedia.org/wiki/UV_(ink)): how ink dries', '2. https://c.org/x. – a guide', '', '### Offset printing | طباعة الأوفست', '* [O](https://o.org/p) — plates', '## Baking', '- https://d.org/b', '```'].join('\n'));
    expect(got.map((x: any) => [x.id, x.found.length])).toEqual([['uv', 2], ['offset', 1], ['', 1]]);
    expect(got[0].found[0]).toMatchObject({ url: 'https://en.wikipedia.org/wiki/UV_(ink)', title: 'UV curing', why: 'how ink dries', ok: null });
    expect(got[0].found[1]).toMatchObject({ url: 'https://c.org/x', why: 'a guide' }); expect(got[1].found[0].why).toBe('plates');
  });
  it('a request brought back unanswered holds nothing', () => { const D = cfg(); expect(readAnswer(D, requestFile(D, [D.categories[2]])).filter((x: any) => x.id)).toEqual([]); });
});

describe('where facts come from', () => {
  it('follows the main choice until one is made, each kept where its writer looks', () => {
    const ai: any = { general: true }; expect(['write', 'fill', 'service', 'article', 'slides', 'topics'].every((k) => knows(ai, k))).toBe(true);
    ai.general = false; expect(knows(ai, 'article')).toBe(false); expect(knows(ai, 'topics')).toBe(true);
    setKnows(ai, 'service', true); setKnows(ai, 'topics', false); setKnows(ai, 'article', true); setKnows(ai, 'fill', true);
    expect(ai).toMatchObject({ general: false, svcWrite: { general: true }, fill: { general: true }, know: { topics: false, article: true } });
    expect(articleRequest(FORM_BLANK(), { ai }).general).toBe(true); expect(topicsRequest({}, { ai }).general).toBe(false);
  });
  it('topics from the references only', () => {
    const b = (general?: boolean) => { const r = cleanTopics({ action: 'articleTopics', category: { en: 'X' }, general }); if (typeof r === 'string') throw new Error(r); return JSON.stringify(topicsBody(r, 'm')); };
    expect(b(false)).toContain('Do not use outside knowledge'); expect(b(true)).not.toContain('outside knowledge'); expect(b()).not.toContain('outside knowledge');
  });
});
