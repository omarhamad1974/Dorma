import { describe, it, expect } from 'vitest';

describe('words for a swipe post', () => {
  it('uses the slides when what they came from is gone', async () => {
    const { captionSource, normalizeCarousel } = await import('../src/studio/carousel.js');
    const C = normalizeCarousel({ name: 'Mine', slides: [{ role: 'cover', title: { en: 'Boxes', ar: 'علب' }, text: { en: 'Made here.', ar: '' } }, { role: 'step', title: { en: 'Cut', ar: '' } }, { role: 'end', title: { en: 'Ask', ar: '' } }] });
    const s = captionSource({ pages: [], flows: [], posts: [] }, C);
    expect([s.label, s.title.ar, s.points.map((x: any) => x.en)]).toEqual(['Mine', 'علب', ['Cut']]);
    expect(C.post).toEqual({ captions: {}, nets: {}, date: '', time: '', links: {}, linked: null });
  });
});
