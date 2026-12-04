import { describe, expect, it } from 'vitest';
import { normalize, SECTION_TYPES } from '../src/studio/data';
import { sectionFromTemplate } from '../src/studio/blocks';
import { sectionDesigns, restyle, fits, lookOf, facetsOf, flowDesigns, restyleFlow, modalDesigns, designSettings, lookSig } from '../src/studio/restyle';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };
const A = (type = 'none', target = '') => ({ type, target });

/** A cards section with real words in English and Arabic, a picture, a linked button and its own timing. */
function cards(): Any {
  const s: Any = sectionFromTemplate('cards-3');
  s.title = { en: 'What we print', ar: 'ماذا نطبع' };
  s.timing = { title: 0.4 };
  s.hideSub = true;
  s.items = [
    { title: { en: 'Banners', ar: 'لافتات' }, text: { en: 'Large format', ar: 'طباعة كبيرة' }, media: 'm-1', icon: '', kicker: '', tag: '', button: { label: '', action: A('page', 'printing') }, whole: true },
    { title: { en: 'Signs', ar: 'لوحات' }, text: { en: 'Shop signs', ar: 'لوحات محلات' }, media: '', icon: '', kicker: '', tag: '', button: { label: '', action: A() }, whole: false }
  ];
  return s;
}

describe('restyle a section', () => {
  it('keeps the id, every word in both languages, pictures, links, hide switches and timing', () => {
    const s = cards();
    const out: Any = restyle(s, 'cards', lookOf(sectionFromTemplate('cards-overlay')));
    expect(out.id).toBe(s.id);
    expect(out.title).toEqual(s.title);
    expect(out.items).toEqual(s.items);
    expect(out.timing).toEqual({ title: 0.4 });
    expect(out.hideSub).toBe(true);
    expect(out.style).toBe('overlay');
  });
  it('never brings the template sample words in', () => {
    const s = cards(); s.eyebrow = '';
    const out: Any = restyle(s, 'cards', lookOf(sectionFromTemplate('cards-4-icons')));
    expect(JSON.stringify(out)).not.toContain('Why work with us');
    expect(out.cols).toBe(4);
  });
  it('to another kind: content moves to where that kind keeps it, and comes back unchanged', () => {
    const s: Any = sectionFromTemplate('image-left');
    s.title = { en: 'Booths', ar: 'أجنحة' }; s.text = { en: 'We build booths.', ar: 'نبني الأجنحة.' }; s.media = 'm-booth'; s.bullets = []; s.button = { label: { en: 'Ask', ar: 'اسأل' }, action: A('modal', 'md-quote') };
    expect(fits(s, 'hero')).toBe(true);
    const hero: Any = restyle(s, 'hero', lookOf(sectionFromTemplate('hero-page')));
    expect(hero.type).toBe('hero');
    expect(hero.lede).toEqual(s.text);
    expect(hero.media).toBe('m-booth');
    expect(hero.button).toEqual(s.button);
    const back: Any = restyle(hero, 'imageText', lookOf(sectionFromTemplate('image-left')));
    expect(back.text).toEqual(s.text);
    expect(back.title).toEqual(s.title);
    expect(back.side).toBe('left');
  });
  it('cards with pictures never become a list that can\'t show pictures', () => {
    const s = cards();
    expect(facetsOf(s).has('item:media')).toBe(true);
    expect(fits(s, 'faq')).toBe(false);
    expect(fits(s, 'features')).toBe(false);
    expect(fits(s, 'division')).toBe(true); // pictures and links: a division's linked items show both
    const d: Any = restyle(s, 'division', lookOf(sectionFromTemplate('division-intro')));
    expect(d.items[0].image).toBe('m-1');
    expect(d.items[0].action).toEqual(A('page', 'printing'));
    expect(d.items[0].button).toEqual(s.items[0].button); // kept for going back
  });
  it('words-only cards can become steps, features or questions', () => {
    const s = cards(); s.items.forEach((it: Any) => { it.media = ''; it.button = { label: '', action: A() }; });
    ['steps', 'features', 'faq'].forEach((t) => expect(fits(s, t)).toBe(true));
    expect(fits(s, 'imageText')).toBe(false); // the items have nowhere to go
  });
});

describe('three other designs', () => {
  it('gives three different looks, none like the current one, all with the same words', () => {
    const D: Any = normalize(null), s = cards();
    const list = sectionDesigns(D, s, { rng: seq(0.3, 0.7, 0.1) });
    expect(list.length).toBe(3);
    expect(new Set(list.map((o: Any) => o.sig)).size).toBe(3);
    list.forEach((o: Any) => { expect(o.sig).not.toBe(lookSig(s)); expect(o.section.title).toEqual(s.title); expect(o.section.id).toBe(s.id); });
  });
  it('"3 more" shows ones not seen yet first', () => {
    const D: Any = normalize(null), s = cards();
    const first = sectionDesigns(D, s, { rng: seq(0.5) });
    const seen = new Set(first.map((o: Any) => o.sig));
    const next = sectionDesigns(D, s, { seen, rng: seq(0.5) });
    next.forEach((o: Any) => expect(seen.has(o.sig)).toBe(false));
  });
  it('saved blocks count as templates; switching mixing off keeps the same kind', () => {
    const D: Any = normalize(null), s = cards();
    const b: Any = sectionFromTemplate('cards-overlay'); b.cols = 2; b.ratio = '1/1';
    D.blocks = [{ id: 'b-mine', name: 'My overlay cards', group: 'mine', section: b }];
    const all = sectionDesigns(D, s, { n: 999 });
    expect(all.some((o: Any) => o.key === 'b:b-mine')).toBe(true);
    const same = sectionDesigns(D, s, { n: 999, mix: false });
    same.forEach((o: Any) => expect(o.type).toBe('cards'));
    expect(all.length).toBeGreaterThan(same.length);
  });
  it('a kind with nothing else saved gives none', () => {
    const D: Any = normalize(null);
    expect(sectionDesigns(D, { id: 's-x', type: 'banner', caption: [], media: 'm-ocean' })).toEqual([]);
  });
  it('when templates run short, its own settings make up three (one changed at a time)', () => {
    const D: Any = normalize(null), s: Any = sectionFromTemplate('division-intro');
    s.items.forEach((it: Any) => { it.image = 'm-1'; }); s.media = 'm-2';
    const list = sectionDesigns(D, s, { types: SECTION_TYPES, rng: seq(0.4) });
    expect(list.length).toBe(3);
    expect(list.some((o: Any) => o.from === 'variation')).toBe(true);
    list.forEach((o: Any) => { expect(o.section.items).toEqual(s.items); expect(o.section.media).toBe('m-2'); });
  });
  it('the studio switch is on by default', () => {
    expect(designSettings(normalize(null))).toEqual({ on: true, mix: true });
    const D: Any = normalize(null); D.site.otherDesigns = { on: false, mix: false };
    expect(designSettings(D)).toEqual({ on: false, mix: false });
  });
});

describe('flows and modals', () => {
  it('a flow keeps its items and what they do; only the look changes', () => {
    const D: Any = normalize(null), f = D.flows[0];
    const list = flowDesigns(D, f, { rng: seq(0.2) });
    expect(list.length).toBe(3);
    list.forEach((o: Any) => { expect(o.flow.items).toEqual(f.items); expect(o.flow.display).toBe(f.display); expect(o.flow.id).toBe(f.id); });
    const r: Any = restyleFlow(f, { size: 'l', separator: 'line', anim: { mode: 'items', preset: 'pop' } });
    expect(r.custom.anim).toBe(true);
    expect(r.anim.preset).toBe('pop');
  });
  it('a modal keeps its words and sections; offers other openings', () => {
    const D: Any = normalize(null), m = D.modals[0];
    const list = modalDesigns(D, m, { opens: [['fade', 'Fade'], ['iris', 'Circle'], ['drop', 'Drop'], ['line', 'Scan line']] });
    expect(list.length).toBe(3);
    list.forEach((o: Any) => { expect(o.modal.title).toEqual(m.title); expect(o.modal.sections).toEqual(m.sections); });
  });
});
