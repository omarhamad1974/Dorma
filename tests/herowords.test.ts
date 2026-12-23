import { describe, it, expect } from 'vitest';
import { slidePlaces, titleHidden, WORD_KEYS_CAROUSEL } from '../src/studio/herowords';
import { SECTION_TYPES } from '../src/studio/data';

describe('where the words of a carousel sit', () => {
  it('starts as designed, and the flow follows the words', () => {
    expect(slidePlaces({}, {})).toEqual({ words: 'start', flow: 'start', height: 'bottom', beside: '' });
    expect(slidePlaces({ wordsAlign: 'center' }, {})).toEqual({ words: 'center', flow: 'center', height: 'bottom', beside: '' });
    expect(slidePlaces({ wordsAlign: 'odd' }, null)).toEqual({ words: 'start', flow: 'start', height: 'bottom', beside: '' });
  });
  it('a slide beats the carousel, and the flow can sit elsewhere', () => {
    expect(slidePlaces({ wordsAlign: 'center' }, { wordsAlign: 'end' })).toEqual({ words: 'end', flow: 'end', height: 'bottom', beside: '' });
    expect(slidePlaces({ flowAlign: 'center' }, {})).toEqual({ words: 'start', flow: 'center', height: 'bottom', beside: '' });
    expect(slidePlaces({ flowAlign: 'center' }, { flowAlign: 'start', wordsAlign: 'center' })).toEqual({ words: 'center', flow: 'start', height: 'bottom', beside: '' });
  });
  it('sits in the middle or at the top, and can hide the title', () => {
    expect(slidePlaces({ wordsHeight: 'middle' }, {}).height).toBe('middle');
    expect(slidePlaces({ wordsHeight: 'middle' }, { wordsHeight: 'bottom' }).height).toBe('bottom');
    expect([titleHidden({}, {}), titleHidden({ hideSlideTitle: true }, {}), titleHidden({}, { hideTitle: true })]).toEqual([false, true, true]);
  });
  it('puts the flow beside the words only when the slide has both', () => {
    expect(slidePlaces({ flowPlace: 'after' }, {}).beside).toBe('after');
    expect(slidePlaces({ flowPlace: 'after' }, { flowPlace: 'under' }).beside).toBe('');
    expect(slidePlaces({}, { flowPlace: 'before' }).beside).toBe('before');
    expect(slidePlaces({ flowPlace: 'after' }, {}, { hasFlow: false }).beside).toBe('');
    expect(slidePlaces({ flowPlace: 'after' }, {}, { hasWords: false }).beside).toBe('');
    expect(slidePlaces({ flowPlace: 'after', layout: 'side' }, {}).beside).toBe('');
  });
  it('has every setting in the studio, for the carousel and for a slide', () => {
    const f = SECTION_TYPES.heroCarousel.fields as any[], keys = f.map((x) => x[0]), slide = f.find((x) => x[0] === 'slides')[3].fields.map((x: any) => x[0]);
    WORD_KEYS_CAROUSEL.forEach((k) => expect(keys).toContain(k));
    ['wordsAlign', 'flowAlign', 'wordsHeight', 'flowPlace', 'hideTitle', 'hideSub', 'hideText'].forEach((k) => expect(slide.filter((x: string) => x === k)).toEqual([k]));
  });
});
