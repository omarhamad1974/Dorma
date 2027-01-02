import { describe, expect, it } from 'vitest';
import { addBlog, articlePiece, blogState, placeArticles, publishDays, toPlace, toRead, toWrite, writeForm } from '../src/studio/blogline';
import { cleanSetup, cleanTopic, ownSetup, READY_PILLARS, addPillars, pieceIssues } from '../src/studio/contentplan';
import { postState } from '../src/studio/schedule';
type Any = any;
const cfg = (languages = 'both'): Any => ({ site: { brand: { en: 'Northlight', ar: '' }, homePage: 'home', languages }, company: { audience: 'Hotels', tone: 'Warm' }, posts: [], categories: [{ id: 'bread', kind: 'service', label: { en: 'Bread', ar: 'خبز' } }],
  pages: [{ id: 'home', title: 'Home', nav: true, theme: 'press', sections: [{ id: 'a', type: 'hero' }, { id: 'z', type: 'pressContact' }] }, { id: 'about', title: 'About', nav: true, sections: [] }] });
const setup = () => { const s: Any = cleanSetup(null, ownSetup(cfg(), 'north')); addPillars(s, 'company', READY_PILLARS as Any); return s; };
const topic = (id: string, o: Any = {}): Any => cleanTopic({ division: 'company', pillar: 'p', status: 'approved', formats: ['article'], services: ['gone', 'bread'], title: { en: 'Topic ' + id, ar: '' }, brief: { en: 'Brief', ar: '' }, ...o }, id);
const en = { title: 'Good bread', excerpt: 'Short.', body: '## One\n\nText', tags: ['bread', 'hotel'] }, ar = { title: 'خبز جيد', excerpt: 'قصير', body: '## واحد\n\nنص' };

describe('the blog line', () => {
  it('writes approved article topics that have none, and marks those waiting for facts', () => {
    const done = topic('p-02'); done.pieces.push(articlePiece('company', en, ar));
    const L = toWrite([topic('p-01', { needs: 'The real photos' }), done, topic('p-03', { status: 'idea' }), topic('p-04', { formats: ['linkedin'] }), topic('p-05')], 'company');
    expect(L.map((x: Any) => [x.t.id, x.needs])).toEqual([['p-01', 'The real photos'], ['p-05', '']]);
  });
  it('fills the article form from the topic, its first service on the site and the company', () => {
    const f: Any = writeForm(cfg(), setup(), topic('p-01', { audience: 'Chefs' }), { length: 'short' });
    expect([f.topic, f.category, f.length]).toEqual(['Topic p-01', 'bread', 'short']); expect(f.notes).toContain('Brief'); expect(f.notes).toContain('Readers: Chefs'); expect(f.notes.length).toBeLessThanOrEqual(3800);
  });
  it('an article with a gap or without Arabic can not be approved in one go', () => {
    const t = topic('p-01'), s = setup(); t.pieces = [articlePiece('company', en, ar)]; expect(toRead(s, [t], 'company')[0].stop).toEqual([]);
    t.pieces = [articlePiece('company', en, null)]; expect(toRead(s, [t], 'company')[0].stop.length).toBeGreaterThan(0);
    for (const g of ['[To be supplied]', '[تُضاف لاحقاً]', '[يضاف لاحقًا]', '[يُستكمل لاحقًا]']) expect(pieceIssues(articlePiece('company', en, { ...ar, body: 'نص ' + g }), []).stop.join()).toContain(g);
  });
  it('makes drafts, or one article every few days, once each, with service and cover', () => {
    const c = cfg(), a = topic('p-01'), b = topic('p-02'); for (const t of [a, b]) { t.pieces.push(articlePiece('company', en, ar)); t.pieces[0].status = 'approved'; }
    const rows = toPlace(c, [a, b], 'company'), made = placeArticles(c, rows, { mode: 'dates', start: '2030-01-30', every: 3, today: '2029-12-01', id: (i: number) => 'p' + i, cover: (k: string) => 'pic-' + k });
    expect(made.map((m: Any) => [m.post.category, m.post.cover, m.post.published, m.post.date, postState(m.post)])).toEqual([['bread', 'pic-bread', true, '2030-01-30', 'scheduled'], ['bread', 'pic-bread', true, '2030-02-02', 'scheduled']]);
    expect(new Set(c.posts.map((p: Any) => p.slug)).size).toBe(2); expect(toPlace(c, [a, b], 'company')).toEqual([]);
    const d = cfg(), one = placeArticles(d, toPlace(d, [a], 'company'), { today: '2029-12-01', id: () => 'x' })[0].post; expect([one.published, one.publishAt, one.cover]).toEqual([false, '', '']);
    expect(publishDays(2, '2030-01-31', 1).map((x) => new Date(x).getDate())).toEqual([31, 1]);
  });
  it('adds the blog page and the Home part once, and takes them back', () => {
    const c = cfg(), was = JSON.stringify(c.pages), r = addBlog(c); expect(c.pages.map((p: Any) => p.id)).toEqual(['home', 'articles', 'about']);
    expect(c.pages[1]).toMatchObject({ nav: true, theme: 'press', title: { en: 'Articles', ar: 'مقالات' } }); expect(c.pages[0].sections.map((s: Any) => s.type)).toEqual(['hero', 'blog', 'pressContact']); expect(c.pages[0].sections[1].hideEmpty).toBe(true);
    expect(blogState(c)).toEqual({ page: 'articles', home: true, homeId: 'home' }); expect(addBlog(c)).toMatchObject({ page: false, home: false }); r.undo(); expect(JSON.stringify(c.pages)).toBe(was);
    const e = cfg('en'); addBlog(e); expect(e.pages[1].title).toBe('Articles');
  });
});
