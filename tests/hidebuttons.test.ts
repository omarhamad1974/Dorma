import { describe, expect, it } from 'vitest';
import { hideButtons, buttonHiddenAt, slideFlowHidden, addButtonSwitches, buttonKeys } from '../src/studio/hidebuttons';
import { SECTION_TYPES, normalize } from '../src/studio/data';
import { connections } from '../src/studio/connections';
import { runHealth } from '../src/studio/health';
import { languageGaps } from '../src/studio/langcheck';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const T = SECTION_TYPES as Any;
const btn = (label: string, target = 'contact') => ({ label, action: { type: 'page', target } });

describe('Hide the buttons switches in the studio', () => {
  it('every list item with a button gets one switch, after its other hide switches', () => {
    const chapters = T.chapters.fields.find((f: Any) => f[0] === 'items')[3].fields;
    const keys = chapters.map((f: Any) => f[0]);
    expect(keys.filter((k: string) => k === 'hideButtons').length).toBe(1);
    expect(keys.indexOf('hideButtons')).toBe(keys.indexOf('hideText') + 1);
    addButtonSwitches(T); // running again adds nothing
    expect(chapters.filter((f: Any) => f[0] === 'hideButtons').length).toBe(1);
    const slides = T.heroCarousel.fields.find((f: Any) => f[0] === 'slides')[3].fields;
    expect(slides.some((f: Any) => f[0] === 'hideButtons')).toBe(true);
    const walk = (fields: Any[]): void => fields.forEach((f: Any) => {
      if (f[1] !== 'list' || !f[3] || !f[3].fields) return;
      if (buttonKeys(f[3].fields).length) expect(f[3].fields.some((g: Any) => g[0] === 'hideButtons')).toBe(true);
      walk(f[3].fields);
    });
    Object.values(T).forEach((t: Any) => walk(t.fields));
  });
});

describe('what visitors get', () => {
  it('a section hides its own buttons, the button block and its cards\' buttons; the saved words stay', () => {
    const sec: Any = { id: 's', type: 'division', title: 'Print', button: btn('Request a quote'), hideButtons: true,
      ctaBlock: { show: true, button: btn('Get in touch') } };
    const out: Any = hideButtons(sec, T);
    expect(out.button.label).toBe('');
    expect(out.ctaBlock.show).toBe(false);
    expect(sec.button.label).toBe('Request a quote');
    expect(sec.ctaBlock.show).toBe(true);
    const cta: Any = hideButtons({ type: 'cta', title: 'Hi', button: btn('Go'), hideButtons: true }, T);
    expect(cta.button.label).toBe('');
  });
  it('one card hides only its own button', () => {
    const sec: Any = { type: 'chapters', items: [{ title: 'A', more: btn('More') }, { title: 'B', more: btn('More'), hideButtons: true }] };
    const out: Any = hideButtons(sec, T);
    expect(out.items[0].more.label).toBe('More');
    expect(out.items[1].more.label).toBe('');
    expect(sec.items[1].more.label).toBe('More');
  });
  it('nothing switched on: the same section comes back', () => {
    const sec: Any = { type: 'chapters', items: [{ title: 'A', more: btn('More') }] };
    expect(hideButtons(sec, T)).toBe(sec);
  });
  it('a slide hides the flow buttons under its text; the carousel switch hides them on every slide', () => {
    const sec: Any = { type: 'heroCarousel', flowId: 'f1', slides: [{ title: 'A' }, { title: 'B', hideButtons: true }] };
    const out: Any = hideButtons(sec, T);
    expect(slideFlowHidden(out, out.slides[0])).toBe(false);
    expect(slideFlowHidden(out, out.slides[1])).toBe(true);
    const all: Any = hideButtons({ ...sec, hideButtons: true }, T);
    expect(all.slides.every((s: Any) => slideFlowHidden(all, s))).toBe(true);
  });
});

describe('checks skip hidden buttons', () => {
  const site = () => {
    const D: Any = normalize(null);
    D.site.languages = 'both';
    const p = D.pages[0];
    p.sections = [{ id: 'q', type: 'cta', title: { en: 'Talk to us', ar: 'تحدث إلينا' }, button: { label: { en: 'Request a quote', ar: '' }, action: { type: 'page', target: 'nowhere' } } }];
    return { D, sec: p.sections[0] };
  };
  it('path test: a button under a holder that hides its buttons', () => {
    const sec: Any = { hideButtons: true, button: btn('Go') };
    expect(buttonHiddenAt([{ k: 'pages', v: [] }, { k: 'sections', v: [sec] }, { k: 0, v: sec }, { k: 'button', v: sec.button }, { k: 'action', v: sec.button.action }])).toBe(true);
    sec.hideButtons = false;
    expect(buttonHiddenAt([{ k: 'pages', v: [] }, { k: 0, v: sec }, { k: 'button', v: sec.button }, { k: 'action', v: sec.button.action }])).toBe(false);
  });
  it('health, connections and the language check leave a hidden button out', () => {
    const { D, sec } = site();
    const broken = () => runHealth(D).issues.filter((i: Any) => i.check === 'links' && /no longer exists/.test(i.title)).length;
    const missingAr = () => languageGaps(D, T).rows.filter((r: Any) => r.key === 'label').length;
    expect(broken()).toBe(1);
    expect(missingAr()).toBe(1);
    sec.hideButtons = true;
    expect(broken()).toBe(0);
    expect(missingAr()).toBe(0);
    const l = connections(D).groups.flatMap((g: Any) => g.links).find((x: Any) => x.target === 'nowhere');
    expect(l.from.hidden).toBe(true);
  });
});
