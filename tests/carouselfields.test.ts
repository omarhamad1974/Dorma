import { describe, it, expect } from 'vitest';
import { CAROUSEL_FOLDS, carouselFolds, carouselPlace, placeNow } from '../src/studio/carouselfields';
import { SECTION_TYPES } from '../src/studio/data';
import { TILES } from '../src/studio/quickmodel';
import { HOWTO } from '../src/studio/howto';
import { stillThere, goKey } from '../src/studio/navmodel';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const cfg: Any = { site: { homePage: 'home' }, pages: [
  { id: 'about', sections: [{ id: 'c2', type: 'heroCarousel', slides: [] }] },
  { id: 'home', sections: [{ id: 't', type: 'text' }, { id: 'c1', type: 'heroCarousel', slides: [] }] },
] };

describe('Carousels are edited on their page (carouselfields.js)', () => {
  it('puts every carousel setting in exactly one fold, and a new one in Layout', () => {
    const fields = (SECTION_TYPES as Any).heroCarousel.fields, folds = carouselFolds(fields);
    const placed = Object.values(folds).flat().map((f: Any) => f[0]);
    expect([...placed].sort()).toEqual(fields.map((f: Any) => f[0]).sort());
    expect(Object.values(CAROUSEL_FOLDS).flat().sort()).toEqual([...placed].sort()); // no fold names a setting that is gone
    expect(carouselFolds([['brandNew', 'text', 'New']]).layout).toHaveLength(1);
  });
  it('finds a carousel on its page, the home one first', () => {
    expect(carouselPlace(cfg, 'c2')).toEqual({ panel: 'pages', sel: 'about', section: 'c2' });
    expect(carouselPlace(cfg)).toEqual({ panel: 'pages', sel: 'home', section: 'c1' });
    expect(carouselPlace(cfg, 'gone')).toBeNull();
    expect(carouselPlace({ pages: [] })).toBeNull();
  });
  it('brings old places up to date and leaves the others alone', () => {
    expect(placeNow(cfg, { panel: 'carousels', sel: 'c1', open: 'Slide' })).toEqual({ panel: 'pages', sel: 'home', section: 'c1', open: 'Slide' });
    expect(placeNow(cfg, { panel: 'carousels' })).toEqual({ panel: 'carousels' });
    expect(placeNow(cfg, { panel: 'pages', first: 'heroCarousel' })).toEqual({ panel: 'pages', sel: 'home', section: 'c1' });
    expect(placeNow({ pages: [] }, { panel: 'pages', first: 'heroCarousel' })).toEqual({ panel: 'pages' });
    expect(placeNow(cfg, { panel: 'flows', sel: 'f' })).toEqual({ panel: 'flows', sel: 'f' });
    expect(stillThere(cfg, [{ label: 'x', go: { panel: 'carousels', sel: 'c1' } }] as Any)).toHaveLength(1);
    expect(goKey({ panel: 'pages', sel: 'home', section: 'c1' } as Any)).toBeTruthy();
  });
  it('the Hero slides tile and how-to open the carousel on its page', () => {
    expect(TILES.find((t) => t.id === 'heroSlides')).toMatchObject({ panel: 'pages', first: 'heroCarousel' });
    expect(HOWTO.find((x: Any) => x.id === 'hero-slides')!.go).toMatchObject({ panel: 'pages', first: 'heroCarousel' });
  });
});
