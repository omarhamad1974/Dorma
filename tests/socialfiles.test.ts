import { describe, it, expect } from 'vitest';
// @ts-ignore
import { isSocialFile, socialCats, withoutSocial, countSocial, opensSocial } from '../src/studio/socialfiles';
// @ts-ignore
import { rulePool } from '../src/studio/smartfill';

const cfg: any = {
  categories: [
    { id: 'printing', label: 'Printing' },
    { id: 'social-media', label: 'Social media' },
    { id: 'reels', label: 'Reels', parent: 'social-media' },
    { id: 'music', label: 'Music' },
  ],
  media: [
    { id: 'p1', kind: 'image', category: 'printing', tags: [] },
    { id: 's1', kind: 'video', category: 'social-media', tags: ['social'] },
    { id: 's2', kind: 'image', category: 'reels', tags: [] },
    { id: 's3', kind: 'image', category: 'printing', tags: ['Social'] },
    { id: 'pdf', kind: 'pdf', category: 'social-media', tags: ['social'] },
    { id: 'mu', kind: 'audio', category: 'music', tags: ['social'] },
  ],
};
const ids = (l: any[]) => l.map((m) => m.id);

describe('social files', () => {
  it('knows a social file by its label or its category (music excepted)', () => {
    const fam = socialCats(cfg);
    expect(fam.has('reels')).toBe(true);
    expect(ids(cfg.media.filter((m: any) => isSocialFile(m, fam)))).toEqual(['s1', 's2', 's3', 'pdf']);
  });
  it('leaves them out by default', () => {
    expect(ids(withoutSocial(cfg, cfg.media))).toEqual(['p1', 'mu']);
    expect(countSocial(cfg, cfg.media)).toBe(4);
  });
  it('shows them when asked or when the social category is opened', () => {
    expect(withoutSocial(cfg, cfg.media, { show: true })).toHaveLength(6);
    expect(withoutSocial(cfg, cfg.media, { cat: 'social-media' })).toHaveLength(6);
    expect(withoutSocial(cfg, cfg.media, { cat: 'reels' })).toHaveLength(6);
    expect(ids(withoutSocial(cfg, cfg.media, { cat: 'printing' }))).toEqual(['p1', 'mu']);
    expect(opensSocial(cfg, ['printing', 'reels'])).toBe(true);
  });
  it('works when the site has no social category yet', () => {
    const c = { categories: [], media: [{ id: 'a', kind: 'image', tags: ['social'] }, { id: 'b', kind: 'image', category: 'social-media' }, { id: 'c', kind: 'image' }] };
    expect(ids(withoutSocial(c, c.media))).toEqual(['c']);
  });
  it('keeps them out of automatic pictures unless the rule names the social category', () => {
    expect(ids(rulePool(cfg, { cats: [] }))).toEqual(['p1']);
    expect(ids(rulePool(cfg, { cats: ['printing'] }))).toEqual(['p1']);
    expect(ids(rulePool(cfg, { cats: ['social-media'] }))).toEqual(['s2']);
    expect(ids(rulePool(cfg, { cats: ['social-media'], kinds: 'video' }))).toEqual(['s1']);
  });
});
