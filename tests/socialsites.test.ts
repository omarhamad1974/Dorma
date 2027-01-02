import { describe, expect, it } from 'vitest';
import { buildCaption, hashtagsFor, normalizeSocial, postLink, socialSources, startSocial, SOCIAL_DEFAULTS } from '../src/studio/social';
import { normalize } from '../src/studio/data';
type Any = any;
const cfg = (): Any => ({ site: { brand: { en: 'Nile Bakery', ar: 'مخبز النيل' }, seo: {} }, categories: [{ id: 'nb', kind: 'service', label: { en: 'Nile Bakery', ar: '' } }, { id: 'bread', parent: 'nb', label: { en: 'Bread & rolls', ar: 'خبز وفطائر' } }, { id: 'old', parent: 'nb', off: true, label: 'Old' }, { id: 'news', label: 'News' }] });

describe('Social on another site', () => {
  it('starts from the company: its address, hashtags and services, nothing of Dorma', () => {
    const S: Any = startSocial(cfg(), 'https://x.test/?site=nile-bakery'); expect(JSON.stringify(S)).not.toMatch(/dorma|دورما/i);
    expect(S.hashtags.map((x: Any) => x.id)).toEqual(['h-brand', 'h-bread', 'h-process', 'h-blog']); expect(S.hashtags[0].tags).toEqual({ en: '#NileBakery', ar: '#مخبز_النيل' });
    expect(hashtagsFor(S, { topic: 'x', cats: ["bread"], lang: "en" } as Any)).toEqual(['#NileBakery', '#BreadRolls']);
    expect(postLink(S, 'articles', '')).toBe('https://x.test/?site=nile-bakery#articles'); const c = cfg(); c.site.seo.siteUrl = 'https://nile.test/'; expect((startSocial(c, 'y') as Any).siteUrl).toBe('https://nile.test/');
  });
  it('keeps what was saved, fills gaps from its own start, and leaves Dorma as it was', () => {
    const base = startSocial(cfg(), 'u'), S: Any = normalizeSocial({ weeks: 6, hashtags: [] }, base); expect([S.weeks, S.hashtags.length, S.siteUrl]).toEqual([6, 0, 'u']);
    expect(normalizeSocial(null)).toEqual(SOCIAL_DEFAULTS); expect((base as Any).hashtags).toHaveLength(4);
  });
  it('writes a caption with the site\'s link and tags', () => {
    const c: Any = normalize(null); c.site.brand = 'Nile Bakery'; const S = startSocial(c, 'https://x.test/?site=n'), src = socialSources(c).find((s: Any) => s.type === 'page');
    const t = (buildCaption(c, S, src, 'facebook', 'en') as Any).text; expect(t).toContain('https://x.test/?site=n#'); expect(t).toContain('#NileBakery'); expect(t).not.toContain('#DormaAdvertising');
  });
  it('a site without categories or a name still starts', () => { expect((startSocial({}, '') as Any).hashtags[0].tags).toEqual({ en: '', ar: '' }); });
});
