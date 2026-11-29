import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { seoPages, pageMeta, pathFor, buildPlan, sitemapXml, needsRebuild, siteUrl, clip, plainText, headTags, jsonLd } from '../src/studio/seo';

const NOW = Date.parse('2026-12-01T10:00:00Z');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function site(): any {
  const c = normalize(null);
  c.posts = [
    { id: 'p1', slug: 'live-post', title: { en: 'Live post', ar: 'مقال' }, excerpt: 'A post that is live now and long enough to describe.', published: true, publishAt: '2026-11-01T08:00:00Z' },
    { id: 'p2', slug: 'later', title: 'Later', published: true, publishAt: '2027-01-01T08:00:00Z' },
    { id: 'p3', slug: 'gone', title: 'Gone', published: true, hideAt: '2026-11-20T08:00:00Z' },
    { id: 'p4', slug: 'draft', title: 'Draft', published: false },
  ];
  const old = JSON.parse(JSON.stringify(c.pages.find((p: { id: string }) => p.id === 'about')));
  old.id = 'about-previous'; old.nav = false; c.pages.push(old);
  c.pages.push({ id: 'for/acme', title: 'Private', sections: [] });
  return c;
}

describe('static pages: which pages', () => {
  it('includes the home page, menu pages and live posts; leaves out pages nothing opens', () => {
    const list = seoPages(site(), NOW), by = (id: string) => list.find((e) => e.id === id);
    expect(by('home')?.route).toBe('');
    expect(by('about')?.include).toBe(true);
    expect(by('about-previous')?.include).toBe(false);
    expect(by('post/live-post')?.include).toBe(true);
    expect(by('post/later')).toBeUndefined();
    expect(by('post/gone')).toBeUndefined();
    expect(by('post/draft')).toBeUndefined();
  });
  it('never lists client presentations', () => {
    expect(seoPages(site(), NOW).some((e) => e.id.startsWith('for'))).toBe(false);
  });
  it('follows the per-page choice', () => {
    const c = site(); c.site.seo = { pages: { 'about-previous': { index: 'yes' }, about: { index: 'no' } } };
    const list = seoPages(c, NOW);
    expect(list.find((e) => e.id === 'about-previous')?.include).toBe(true);
    expect(list.find((e) => e.id === 'about')?.include).toBe(false);
  });
});

describe('static pages: addresses and meta', () => {
  it('puts the second language under its code', () => {
    const c = site(), e = seoPages(c, NOW).find((x) => x.id === 'about')!;
    expect(pathFor(c, e, 'en')).toBe('about/');
    expect(pathFor(c, e, 'ar')).toBe('ar/about/');
    c.site.languages = 'en'; expect(pathFor(c, e, 'en')).toBe('about/');
  });
  it('builds title, description, canonical and language links', () => {
    const c = site(), e = seoPages(c, NOW).find((x) => x.id === 'about')!;
    const m = pageMeta(c, e, 'ar');
    expect(m.url).toBe('https://omarhamad1974.github.io/Dorma/ar/about/');
    expect(m.dir).toBe('rtl');
    expect(m.alternates.map((a) => a.lang)).toEqual(['en', 'ar', 'x-default']);
    expect(m.description.length).toBeGreaterThan(20);
    expect(m.description.length).toBeLessThanOrEqual(160);
    c.site.seo = { description: 'x', pages: { about: { description: 'Own words for About' } } };
    expect(pageMeta(c, e, 'en').description).toBe('Own words for About');
  });
  it('uses the site address from the studio', () => {
    const c = site(); c.site.seo = { siteUrl: 'www.dorma.example' };
    expect(siteUrl(c)).toBe('https://www.dorma.example/');
  });
  it('escapes text in the head and the structured data', () => {
    const c = site(), e = seoPages(c, NOW).find((x) => x.id === 'post/live-post')!;
    const m = pageMeta(c, e, 'en'); m.title = 'A "quoted" <b>';
    const html = headTags(m, jsonLd(c, e, m));
    expect(html).toContain('&quot;quoted&quot; &lt;b&gt;');
    expect(html).not.toContain('</b>');
    expect(jsonLd(c, e, m)['@graph'].some((g: { '@type': string }) => g['@type'] === 'BlogPosting')).toBe(true);
  });
  it('plans every page in every language, and nothing when turned off', () => {
    const c = site(), plan = buildPlan(c, NOW);
    expect(plan.rows.length).toBe(plan.entries.length * 2);
    c.site.seo = { prerender: false };
    expect(buildPlan(c, NOW).rows.length).toBe(0);
  });
  it('lists only included pages in the sitemap', () => {
    const c = site(), xml = sitemapXml(c, seoPages(c, NOW), '2026-11-29T13:57:10Z');
    expect(xml).toContain('<loc>https://omarhamad1974.github.io/Dorma/about/</loc>');
    expect(xml).toContain('hreflang="ar"');
    expect(xml).not.toContain('about-previous');
    expect(xml).toContain('<lastmod>2026-11-29</lastmod>');
  });
  it('cleans and shortens text', () => {
    expect(plainText('**Bold** and [a link](http://x) <i>here</i>')).toBe('Bold and a link here');
    expect(clip('word '.repeat(60), 40).endsWith('…')).toBe(true);
  });
});

describe('static pages: when to rebuild', () => {
  const c = site(), built = { built_at: '2026-11-29T10:00:00Z', updated_at: '2026-11-29T09:00:00Z' };
  it('rebuilds after a new Publish', () => {
    expect(needsRebuild(built, '2026-11-29T11:00:00Z', c, NOW).yes).toBe(true);
    expect(needsRebuild(null, '2026-11-29T09:00:00Z', c, NOW).yes).toBe(true);
  });
  it('rebuilds when a scheduled post time passed since the build', () => {
    c.posts[1].publishAt = '2026-11-30T08:00:00Z';
    expect(needsRebuild(built, '2026-11-29T09:00:00+00:00', c, NOW).why).toMatch(/scheduled/);
  });
  it('stays put otherwise', () => {
    const quiet = { ...c, posts: [] };
    expect(needsRebuild(built, '2026-11-29T09:00:00.000Z', quiet, NOW).yes).toBe(false);
  });
});
