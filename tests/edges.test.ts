import { describe, it, expect } from 'vitest';
import { siteEdges, edgesFor, pageEdges, edgePath, edgeLine, edgeMask, stripeSvg, edgeWords, EDGE_SHAPES } from '../src/studio/edges';
import { ownLook, lookStatus, makeDefault, resetLook } from '../src/studio/sitestyle';
import { overridePlaces } from '../src/studio/overrides';
import { copyLook, pasteLook, lookSummary } from '../src/studio/pagetools';
import { normalize } from '../src/studio/data';

const cfg = (sections = {}) => ({ theme: { sections } });

describe('section edge shapes', () => {
  it('fills gaps with straight edges', () => {
    const G = siteEdges({});
    expect(G.top).toBe('none'); expect(G.bottom).toBe('none'); expect(G.size).toBe(70); expect(G.flip).toBe(false);
    expect(G.stripes).toHaveLength(3);
  });
  it('a section follows the site unless it has its own', () => {
    const c = cfg({ edgeBottom: 'wave', edgeSize: 90 });
    expect(edgesFor(c, {}).bottom).toBe('wave');
    expect(edgesFor(c, {}).own).toBe(false);
    const own = edgesFor(c, { edgeBottom: 'none', edgeTop: 'slant', edgeSize: '40', edgeFlip: 'true' });
    expect(own).toMatchObject({ top: 'slant', bottom: 'none', size: 40, flip: true, own: true });
    expect(edgesFor(c, { edgeBottom: 'nonsense' }).bottom).toBe('none');
    expect(edgesFor(c, { type: 'block', edgeTop: 'wave' }).top).toBe('none');
  });
  it('page edges: no top edge on the first section, last bottom does not slide over the footer, Arabic mirrors', () => {
    const c = cfg({ edgeTop: 'curve', edgeBottom: 'wave' });
    const E = pageEdges(c, [{}, {}, {}]);
    expect(E[0].top).toBe('none'); expect(E[1].top).toBe('curve');
    expect(E[0].overBottom).toBe(true); expect(E[2].overBottom).toBe(false); expect(E[2].bottom).toBe('wave');
    expect(E[1].mirror).toBe(false);
    expect(pageEdges(c, [{}, {}], { rtl: true })[1].mirror).toBe(true);
    expect(pageEdges(cfg({ edgeBottom: 'slant', edgeFlip: true }), [{}], { rtl: true })[0].mirror).toBe(false);
  });
  it('every shape draws a closed path inside the box', () => {
    EDGE_SHAPES.forEach(([k]) => {
      const pts = edgeLine(k);
      expect(pts[0][0]).toBe(0); expect(pts[pts.length - 1][0]).toBe(1200);
      pts.forEach(([, y]) => { expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(100); });
      expect(edgePath(k)).toMatch(/^M0,0H1200V.*Z$/);
      expect(edgeMask(k, 'top', true)).toContain('data:image/svg+xml');
    });
    expect(edgeLine('torn')).toEqual(edgeLine('torn'));
    expect(stripeSvg('cmyk', 'bottom', false, ['#111111', '#222222', '#333333'])).toContain('#222222');
    expect(stripeSvg('wave', 'bottom', false)).toBe('');
  });
  it('words for the studio', () => {
    expect(edgeWords({ top: 'none', bottom: 'none' })).toBe('Straight');
    expect(edgeWords({ top: 'none', bottom: 'wave' })).toBe('Wave at the bottom');
    expect(edgeWords({ top: 'curve', bottom: 'curve' })).toBe('Curve at the top and bottom');
  });
  it('fits Site style or custom: badge, make default, reset', () => {
    const c: any = { theme: { sections: { edgeBottom: 'none' } }, motion: {} };
    const sec: any = { type: 'cards', edgeBottom: 'wave', edgeSize: 50 };
    const rows = ownLook(c, { kind: 'section', sec });
    expect(rows.map((r) => r.id)).toEqual(['edgeBottom', 'edgeSize']);
    expect(lookStatus(c, { kind: 'section', sec }).words).toContain('edge shape');
    makeDefault(c, { kind: 'section', sec }, ['edgeBottom']);
    expect(c.theme.sections.edgeBottom).toBe('wave'); expect(sec.edgeBottom).toBeUndefined(); expect(sec.edgeSize).toBe(50);
    expect(resetLook(c, { kind: 'section', sec })).toBe(1); expect(sec.edgeSize).toBeUndefined();
  });
  it('lists sections with their own edges, and copies them with the look', () => {
    const c: any = { pages: [{ id: 'home', title: 'Home', sections: [{ id: 'a', type: 'cards', edgeTop: 'zigzag' }, { id: 'b', type: 'cards' }] }] };
    expect(overridePlaces(c, 'sectionEdges').map((x: any) => x.section)).toEqual(['a']);
    const clip = copyLook(c.pages[0].sections[0]);
    expect(lookSummary(clip)).toContain('edge shapes');
    const b = c.pages[0].sections[1]; pasteLook(b, clip); expect(b.edgeTop).toBe('zigzag');
  });
  it('starter and older saves have site edge defaults', () => {
    expect(normalize(null).theme.sections.edgeTop).toBe('none');
    expect(siteEdges(normalize({ theme: { sections: { pad: 1 } } })).bottom).toBe('none');
  });
});
