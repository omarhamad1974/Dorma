import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { styleGuideCfg, styleSections, isStylePage, STYLE_PAGE, SG, SG_GROUPS, defaultsSummary, sampleLinks, samplePics } from '../src/studio/styleguide';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cfg = (): Any => normalize(null);

describe('style preview page ("How your site looks")', () => {
  it('adds the page, sample flows and sample modals to a copy, leaving the draft as it was', () => {
    const D = cfg(), before = JSON.stringify(D);
    const out: Any = styleGuideCfg(D);
    expect(JSON.stringify(D)).toBe(before);
    expect(out.pages.filter((p: Any) => p.id === STYLE_PAGE)).toHaveLength(1);
    expect(out.pages.find((p: Any) => p.id === STYLE_PAGE).nav).toBe(false);
    expect(out.flows.map((f: Any) => f.id)).toEqual(expect.arrayContaining([SG.row, SG.tabs, SG.reveal]));
    expect(out.modals.map((m: Any) => m.id)).toEqual(expect.arrayContaining([SG.media, SG.sections]));
    expect(out.pages.length).toBe(D.pages.length + 1);
  });
  it('starts every group with its label, in order', () => {
    const labels = styleSections(cfg()).filter((s: Any) => s._sg).map((s: Any) => s._sg.key);
    expect(labels).toEqual(SG_GROUPS.map((g) => g.key));
  });
  it('has nothing set to Custom, so every part follows the defaults', () => {
    const out: Any = styleGuideCfg(cfg());
    const page = out.pages.find((p: Any) => p.id === STYLE_PAGE);
    page.sections.forEach((s: Any) => { expect(s.style && s.style.custom).toBeFalsy(); expect(s.look && s.look.custom).toBeFalsy(); });
    out.flows.filter((f: Any) => f.id.startsWith('_sg')).forEach((f: Any) => { expect(f.custom.anim).toBe(false); expect(f.custom.colors).toBe(false); });
    out.modals.filter((m: Any) => m.id.startsWith('_sg')).forEach((m: Any) => expect(m.look && m.look.custom).toBeFalsy());
  });
  it('links in the samples open only the sample modals', () => {
    const out: Any = styleGuideCfg(cfg());
    const acts: Any[] = [];
    const walk = (v: Any) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.action && v.action.type) acts.push(v.action); Object.values(v).forEach(walk); } };
    walk(out.pages.find((p: Any) => p.id === STYLE_PAGE).sections);
    walk(out.modals.filter((m: Any) => m.id.startsWith('_sg')));
    expect(acts.length).toBeGreaterThan(3);
    acts.filter((a) => a.type !== 'none').forEach((a) => { expect(a.type).toBe('modal'); expect(String(a.target)).toMatch(/^_sg/); });
    expect(sampleLinks({ action: { type: 'page', target: 'home' } }).action).toEqual({ type: 'modal', target: SG.media });
  });
  it('fills empty pictures from the Library (images first), and knows its route', () => {
    const D = cfg(); D.media.push({ id: 'img-1', kind: 'image', url: 'x.jpg' });
    expect(samplePics(D)[0]).toBe('img-1');
    const hc: Any = styleSections(D).find((s: Any) => s.type === 'heroCarousel');
    expect(hc.slides[0].media).toBe('img-1');
    expect(isStylePage('_style')).toBe(true); expect(isStylePage('_style/x')).toBe(true); expect(isStylePage('home')).toBe(false);
  });
  it('lists the defaults at a glance, with "follows" for empty colours', () => {
    const D = cfg(); D.theme.heading = ''; D.motion.slideDuration = 12;
    const S = defaultsSummary(D);
    const row = (g: string, k: string) => S.find((x) => x.group === g)!.rows.find((r) => r[0] === k)!;
    expect(row('Colours', 'Headings')[1]).toBe('follows Text');
    expect(row('Carousels', 'Slide on screen')[1]).toBe('12 s');
    expect(S.every((g) => g.panel && g.rows.length)).toBe(true);
  });
});
