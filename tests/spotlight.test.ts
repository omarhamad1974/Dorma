import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { coverOf, hiddenBy, insteadNow, isSpot, makeSpot, moveHolding, seesSite, spotClashes, spotCopy, spotDue, spotGate, spotNow, spotState, suggestPictures, untilWords } from '../src/studio/spotlight';
import { spotPlan } from '../src/studio/spotbuild';
import { needsRebuild, seoPages } from '../src/studio/seo';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const NOW = Date.parse('2026-12-23T12:00:00Z'), D = (n: number) => new Date(NOW + n * 864e5).toISOString();
function site(): Any {
  const c: Any = normalize(null);
  c.media.push({ id: 'pic1', kind: 'image', url: 'https://x.test/1.jpg', label: 'One', category: 'secret-client', tags: ['secret'] }, { id: 'pic2', kind: 'image', url: 'https://x.test/2.jpg', forSite: true, label: 'Two' });
  c.posts = [{ id: 'p', slug: 'secret-post', title: 'Secret post', published: true, publishAt: '2020-01-01T00:00:00Z' }];
  return c;
}
function add(c: Any, design: string, spot: Any = {}): Any { const p: Any = makeSpot(c, design, 's-' + c.pages.length); Object.assign(p.spot, { on: true }, spot); c.pages.push(p); return p; }

describe('Spotlight pages: when', () => {
  it('follows the switch and the dates', () => {
    const c = site(), p = add(c, 'offer', { from: D(1), to: D(3) });
    expect(spotState(p, NOW)).toBe('scheduled'); expect(spotNow(c, NOW)).toBe(null);
    expect(spotState(p, NOW + 2 * 864e5)).toBe('live'); expect(spotState(p, NOW + 3 * 864e5)).toBe('ended');
    p.spot.on = false; expect(spotState(p, NOW + 2 * 864e5)).toBe('off');
    expect(spotState({ id: 'about' }, NOW)).toBe('off');
  });
  it('shows one at a time: private first, then instead, then the latest start', () => {
    const c = site(), a = add(c, 'season', { from: D(-9) }), b = add(c, 'offer', { from: D(-1) });
    expect(spotNow(c, NOW)).toBe(b); expect(insteadNow(c, NOW)).toBe(null);
    a.spot.mode = 'instead'; expect(insteadNow(c, NOW)).toBe(a); expect(hiddenBy(c, NOW)).toBe(null);
    const soon = add(c, 'soon'); expect(spotNow(c, NOW)).toBe(soon); expect(hiddenBy(c, NOW)).toBe(soon);
    expect(spotClashes(c, b, NOW).map((x: Any) => [x.page.id, x.wins])).toEqual([[a.id, true], [soon.id, true]]);
    expect(spotClashes(c, soon, NOW).every((x: Any) => !x.wins)).toBe(true);
    a.spot.to = D(1); b.spot.from = D(2); expect(spotClashes(c, b, NOW).map((x: Any) => x.page.id)).toEqual([soon.id]);
  });
  it('how often one visitor sees it', () => {
    expect(spotDue('day', 0, NOW)).toBe(true); expect(spotDue('day', NOW - 1000, NOW)).toBe(false); expect(spotDue('day', NOW - 864e5, NOW)).toBe(true);
    expect(spotDue('week', NOW - 864e5, NOW)).toBe(false); expect(spotDue('once', 1, NOW)).toBe(false);
    expect(spotDue('visit', 1, NOW)).toBe(true); expect(spotDue('visit', 1, NOW, true)).toBe(false);
  });
});

describe('Spotlight pages: who and where', () => {
  it('instead of the site covers every address, but never the team', () => {
    const c = site(), p = add(c, 'soon');
    ['', 'home', 'about', 'post/secret-post'].forEach((id) => expect(spotGate(c, { id, now: NOW })).toBe(p));
    expect(spotGate(c, { id: 'about', now: NOW, team: true })).toBe(null);
    expect(seesSite({})).toBe(false); expect(seesSite({ canEdit: false, perms: {} })).toBe(false);
    expect(seesSite({ canEdit: false, perms: { dish: 'edit' } })).toBe(false);
    expect(seesSite({ canEdit: false, perms: { words: 'view' } })).toBe(true); expect(seesSite({ canEdit: true })).toBe(true);
  });
  it('before the site shows on the home page, until the visitor goes on', () => {
    const c = site(), p = add(c, 'offer');
    expect(spotGate(c, { id: '', now: NOW })).toBe(p); expect(spotGate(c, { id: 'home', now: NOW })).toBe(p);
    expect(spotGate(c, { id: 'about', now: NOW })).toBe(null); p.spot.where = 'any'; expect(spotGate(c, { id: 'about', now: NOW })).toBe(p);
    expect(spotGate(c, { id: '', now: NOW, passed: true })).toBe(null); expect(spotGate(c, { id: '', now: NOW, due: () => false })).toBe(null);
    expect(spotGate(c, { id: p.id, now: NOW })).toBe(null); // opened by its own address: drawn as itself
  });
  it('the stripped copy always shows the page, even after its time', () => {
    const c = site(), p = add(c, 'soon', { to: D(1) });
    expect(spotGate(normalize(spotCopy(c, p)), { id: 'about', now: NOW + 9 * 864e5, copy: true })!.id).toBe(p.id);
  });
});

describe('Spotlight pages: static files', () => {
  it('a private site leaves none of its pages in the copy', () => {
    const c = site(), p = add(c, 'soon'); p.sections[0].pictures = ['pic1'];
    const copy: Any = spotCopy(c, p), s = JSON.stringify(copy);
    expect(copy.pages.map((x: Any) => x.id)).toEqual([p.id]); expect(copy.modals).toEqual([]); expect(copy.flows).toEqual([]); expect(copy.posts).toEqual([]);
    ['categories', 'ai', 'needs'].forEach((k) => expect(copy[k]).toBeUndefined());
    expect(s).not.toContain('ecret'); expect(copy.media.map((m: Any) => m.id)).toEqual(['pic1']);
    expect(hiddenBy(normalize(copy), NOW)!.id).toBe(p.id);
  });
  it('keeps what its own sections open', () => {
    const c = site(), p = add(c, 'soon'), m = c.modals[0]; p.sections[0].button = { label: 'More', action: { type: 'modal', target: m.id } };
    expect((spotCopy(c, p) as Any).modals.map((x: Any) => x.id)).toContain(m.id);
  });
  it('covers every address, in both languages, out of search and without its real title', () => {
    const c = site(), p = add(c, 'soon'), plan = spotPlan(c, p), paths = plan.rows.map((r: Any) => r.path);
    expect(paths).toEqual(expect.arrayContaining(['', 'ar/', 'about/', 'ar/about/', 'post/secret-post/']));
    plan.rows.forEach((r: Any) => { expect(r.head).toContain('noindex'); expect(r.head).not.toContain('Secret'); expect(r.head).toContain(r.lang === 'ar' ? 'قريبًا' : 'Coming soon'); });
  });
  it('gets no static page of its own, and a rebuild when a private one starts or ends', () => {
    const c = site(), p = add(c, 'soon', { to: D(-0.5) }), built = { built_at: D(-1), updated_at: D(-2) };
    expect(seoPages(c).some((e: Any) => e.id === p.id)).toBe(false);
    expect(needsRebuild(built, D(-2), c, NOW).yes).toBe(true); p.spot.hide = false; expect(needsRebuild(built, D(-2), c, NOW).yes).toBe(false);
  });
});

describe('the first Coming soon page moves in', () => {
  const old = (h: Any) => { const c = site(); c.site.holding = { on: false, title: { en: 'Coming soon', ar: 'قريبًا' }, pictures: [], ...h }; return c; };
  it('keeps its words, pictures and switch, once', () => {
    const c: Any = normalize(old({ on: true, pictures: ['pic1'], dim: 40, signIn: false, title: { en: 'Soon!', ar: 'قريبًا' } })), p = c.pages.find(isSpot);
    expect(p).toMatchObject({ id: 'coming-soon', nav: false, spot: { on: true, mode: 'instead', hide: true, signIn: false } });
    expect(p.sections[0]).toMatchObject({ type: 'spotCover', pictures: ['pic1'], dim: 40, title: { en: 'Soon!' }, whatsappText: { en: 'Get in touch', ar: 'تواصل معنا' } });
    expect(c.site.holding).toBeUndefined(); expect(hiddenBy(c)).toBe(p);
    expect(normalize(c)).toEqual(c);
    c.site.holding = { on: true, pictures: ['pic2'] }; // an older studio window put it back
    expect((normalize(c) as Any).pages.filter(isSpot)).toEqual([p]);
  });
  it('drops an untouched one, and never takes a page’s address', () => {
    expect((normalize(old({})) as Any).pages.some(isSpot)).toBe(false);
    const c = old({ on: true }); c.pages.push({ id: 'coming-soon', title: 'Mine', sections: [] });
    expect((moveHolding(c) as Any).pages.find(isSpot).id).toBe('coming-soon-2');
  });
});

describe('the cover', () => {
  it('fills in what is missing', () => {
    expect(coverOf({ seconds: 0, dim: 'x', pictures: [null, 'a'] })).toMatchObject({ title: { en: 'Coming soon' }, seconds: 2, dim: 60, pictures: ['a'] });
  });
  it('says the last day', () => {
    expect(untilWords('', 'en')).toBe('');
    const mid = new Date(2027, 1, 1, 0, 0).toISOString(); expect(untilWords(mid, 'en')).toBe('Until 31 January 2027'); expect(untilWords(mid, 'ar')).toMatch(/^حتى 31 .*2027$/);
  });
  it('picks pictures from the home slides, then the marked ones', () => {
    const c = site(); c.pages.find((p: Any) => p.id === 'home').sections = [{ type: 'heroCarousel', slides: [{ media: 'pic1' }, { media: 'gone' }] }];
    expect(suggestPictures(c)).toEqual(['pic1', 'pic2']);
  });
});
