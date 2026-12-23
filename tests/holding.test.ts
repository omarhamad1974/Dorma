import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { holdingOf, holdingOn, holdingCopy, seesSite, suggestPictures } from '../src/studio/holding';
import { holdingPlan } from '../src/studio/holdingbuild';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function site(): any {
  const c = normalize(null);
  c.media.push({ id: 'pic1', kind: 'image', url: 'https://x.test/1.jpg', label: 'One', category: 'secret-client', tags: ['secret'] }, { id: 'pic2', kind: 'image', url: 'https://x.test/2.jpg', forSite: true });
  c.posts = [{ id: 'p', slug: 'secret-post', title: 'Secret post', published: true, publishAt: '2020-01-01T00:00:00Z' }];
  c.site.holding = { on: true, pictures: ['pic1'] };
  return c;
}

describe('Coming soon page', () => {
  it('is off for older saves and fills in what is missing', () => {
    expect(holdingOn(normalize(null))).toBe(false);
    expect(holdingOn({ site: {} })).toBe(false);
    expect(holdingOf({ site: { holding: { on: true, seconds: 0, dim: 'x', pictures: [null, 'a'] } } })).toMatchObject({ on: true, title: { en: 'Coming soon' }, seconds: 2, dim: 60, pictures: ['a'] });
  });
  it('keeps the words typed for the WhatsApp button, also in the static copy', () => {
    expect(holdingOf({ site: { holding: { on: true } } }).whatsappText).toEqual({ en: 'Get in touch', ar: 'تواصل معنا' });
    const c = site(); c.site.holding.whatsappText = { en: 'Chat', ar: 'دردشة' };
    expect((holdingCopy(c) as { site: { holding: { whatsappText: unknown } } }).site.holding.whatsappText).toEqual({ en: 'Chat', ar: 'دردشة' });
  });
  it('shows the real site to the team only', () => {
    expect(seesSite({})).toBe(false);
    expect(seesSite({ canEdit: false, perms: {} })).toBe(false); // signed in as a client
    expect(seesSite({ canEdit: false, perms: { words: 'view' } })).toBe(true);
    expect(seesSite({ canEdit: true })).toBe(true);
  });
  it('the static copy holds none of the site', () => {
    const c = holdingCopy(site()), s = JSON.stringify(c);
    ['pages', 'modals', 'flows', 'posts', 'categories', 'ai', 'blocks', 'products'].forEach((k) => expect(c[k as keyof typeof c]).toBeUndefined());
    expect(s).not.toContain('ecret');
    expect((c as { media: { id: string }[] }).media.map((m) => m.id)).toContain('pic1');
    expect((c as { media: { id: string }[] }).media.map((m) => m.id)).not.toContain('pic2');
    expect(holdingOn(normalize(c))).toBe(true);
  });
  it('covers every address, in both languages, out of search and without its real title', () => {
    const c = site(), plan = holdingPlan(c), paths = plan.rows.map((r) => r.path);
    expect(paths).toEqual(expect.arrayContaining(['', 'ar/', 'about/', 'ar/about/', 'post/secret-post/']));
    plan.rows.forEach((r) => { expect(r.head).toContain('noindex'); expect(r.head).not.toContain('Secret'); });
    expect(holdingPlan(holdingCopy(c)).rows.map((r) => r.path)).toEqual(['', 'ar/']);
  });
  it('picks pictures from the home slides, then the marked ones', () => {
    const c = site(); c.pages.find((p: { id: string }) => p.id === 'home').sections = [{ type: 'heroCarousel', slides: [{ media: 'pic1' }, { media: 'gone' }] }];
    expect(suggestPictures(c)).toEqual(['pic1', 'pic2']);
  });
});
