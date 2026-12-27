import { describe, it, expect } from 'vitest';
import { CHANGES, changeOf, momentAt, nextMoment, oneLine, stepScene, stepsStay, timeline } from '../src/studio/stepslides';
import { OPT, SECTION_BLANK } from '../src/studio/data';
import { treeSlides } from '../src/studio/servicesfill';
import { TEMPLATES } from '../src/studio/blocks';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const cfg: Any = {
  media: [{ id: 'm1', kind: 'image', category: 'flags' }, { id: 'm2', kind: 'image', category: 'signs' }, { id: 'm3', kind: 'image', category: 'x' }], motion: {},
  pages: [{ id: 'signs-page' }], modals: [{ id: 'mod', text: 'A pop-up.', media: 'm3' }],
  categories: [{ id: 'co', kind: 'service', label: 'Print' }, { id: 'out', parent: 'co', label: 'Outside', text: 'Seen from the street.' },
    { id: 'flags', parent: 'out', label: 'Flags', text: 'Seen above the crowd.' }, { id: 'signs', parent: 'out', label: 'Signs', page: 'signs-page', text: 'Lit letters.' }],
};

describe('steps that stay on the slide (stepslides.js)', () => {
  it('leaves older carousels as they were', () => {
    expect(stepsStay({})).toBe(false); expect(changeOf({ transition: 'zoom' }, {})).toBe('zoom'); expect(changeOf({}, {})).toBe('wipe');
    expect(changeOf({ transition: 'zoom' }, { change: 'dots' })).toBe('dots'); expect(changeOf({ transition: 'zoom' }, { change: 'gone' })).toBe('zoom');
    const blank = (SECTION_BLANK as Any).heroCarousel(); expect(blank.change || '').toBe(''); expect(blank.steps || '').toBe('');
    expect(CHANGES.slice(1).map((c) => c[0]).filter((c) => c !== 'walk').sort()).toEqual((OPT as Any).transition.map((c: Any) => c[0]).sort());
  });
  it('a step takes its picture and line from the service it opens, its own ones first', () => {
    expect(stepScene(cfg, { label: 'Flags', action: { type: 'modal', target: '_svc-flags' } })).toMatchObject({ line: 'Seen above the crowd.', media: 'm1' });
    expect(stepScene(cfg, { label: 'Signs', action: { type: 'page', target: 'signs-page' }, detail: 'Own words.', media: 'm3' })).toMatchObject({ line: 'Own words.', media: 'm3' });
    expect(stepScene(cfg, { label: 'X', detail: 'Long '.repeat(60), action: { type: 'modal', target: '_svc-flags' } }).line).toBe('Seen above the crowd.');
    expect(stepScene(cfg, { label: 'P', action: { type: 'modal', target: 'mod' } })).toMatchObject({ line: 'A pop-up.', media: 'm3' });
    expect(stepScene(cfg, { label: 'N', action: { type: 'none' } })).toMatchObject({ line: '', media: '', action: null });
  });
  it('keeps one line short, in both languages', () => {
    expect(oneLine('**Bold** and short')).toBe('Bold and short');
    expect(oneLine('This first sentence is long enough. ' + 'More words '.repeat(30))).toBe('This first sentence is long enough.');
    expect(oneLine('كلمات كثيرة '.repeat(40)).length).toBeLessThanOrEqual(151);
  });
  it('plays the slide, its steps, then the next slide', () => {
    expect(nextMoment(0, -1, [2, 0])).toEqual({ slide: 0, step: 0 }); expect(nextMoment(0, 1, [2, 0])).toEqual({ slide: 1, step: -1 }); expect(nextMoment(1, -1, [2, 0])).toEqual({ slide: 0, step: -1 });
  });
  it('knows what is on screen at any second', () => {
    const tl = timeline([{ steps: 2, first: 4, step: 5, stay: 7, change: 1.5 }, { steps: 0, first: 4, step: 5, stay: 7, change: 1 }] as Any);
    expect(tl.moments.map((m: Any) => m.at)).toEqual([0, 4, 10.5, 17]); expect(tl.length).toBe(25);
    expect(momentAt(tl, 0)).toEqual({ slide: 0, step: -1, from: null, p: 1 });
    expect(momentAt(tl, 4.75)).toEqual({ slide: 0, step: 0, from: { slide: 0, step: -1 }, p: .5 });
    expect(momentAt(tl, 9)).toMatchObject({ slide: 0, step: 0, p: 1, from: null }); expect(momentAt(tl, 99)).toMatchObject({ slide: 1, step: -1 });
  });
  it('fills itself from the services tree: a slide per group, its services as steps', () => {
    const r: Any = treeSlides(cfg, { id: 's', type: 'heroCarousel', source: 'tree', steps: 'stay', linkTo: 'page' });
    expect(r.slides.map((s: Any) => s.title)).toEqual(['Outside']);
    expect(r.flows[0].items.map((x: Any) => [x.label, x.media, x.action.type])).toEqual([['Flags', 'm1', 'modal'], ['Signs', 'm2', 'page']]);
    expect([...r.popups]).toEqual(['flags']);
    expect((treeSlides(cfg, { id: 's', type: 'heroCarousel', source: 'tree', linkTo: 'page' }) as Any).slides).toHaveLength(2);
    expect((TEMPLATES as Any).find((t: Any) => t.id === 'hero-steps-dots').make()).toMatchObject({ change: 'dots', steps: 'stay' });
  });
});
