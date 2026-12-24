import { describe, it, expect } from 'vitest';
import { normalizeBranches, shownBranches, readMap, mapSrc, directionsHref, mapNote, branchIssues, branchPlaces, pinBranches } from '../src/studio/branches';
import { normalize, SECTION_TYPES, SECTION_BLANK, STARTER } from '../src/studio/data';
import { TEMPLATES } from '../src/studio/blocks';
import { siteTexts } from '../src/studio/langcheck';
import { kitFromSite } from '../src/studio/sitekits';
import { spotCopy, makeSpot } from '../src/studio/spotlight';
import { holdUnmarked } from '../src/studio/markfill';

const EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3610.1!2d55.2708!3d25.2048!2m3!1f0!2f0!3f0!3m2!1i1024!2i768';
const cfg = (): any => ({ branches: [
  { id: 'a', title: { en: 'Main office', ar: 'المكتب الرئيسي' }, address: { en: '1 Sample Street\nSample City', ar: 'شارع ١' }, phone: '+971 4 000 0000' },
  { id: 'b', title: 'Print house', address: '', map: '25.2, 55.27' },
  { id: 'c', title: 'Old', address: 'X', hidden: true },
  { id: 'd' },
] });

describe('company branches', () => {
  it('fills gaps and keeps ids unique', () => {
    const c: any = normalizeBranches({ branches: [{ id: 'a' }, { id: 'a' }, {}, null, 'x'] });
    expect(new Set(c.branches.map((b: any) => b.id)).size).toBe(3);
    expect(c.branches[0]).toMatchObject({ title: '', map: '', zoom: 15, hidden: false });
    expect((normalize(JSON.parse(JSON.stringify(STARTER))) as any).branches).toEqual([]);
  });
  it('shows filled, unhidden branches; a section can pick some, and a deleted pick counts as none', () => {
    const ids = (sec?: any) => shownBranches(cfg(), sec).map((b: any) => b.id);
    expect(ids()).toEqual(['a', 'b']);
    expect(ids({ only: ['b'] })).toEqual(['b']);
    expect(ids({ only: ['gone'] })).toEqual(['a', 'b']);
    expect(ids({ only: ['c'] })).toEqual([]);
  });
  it('reads what people paste from Google Maps', () => {
    expect(readMap('')).toEqual({ kind: 'empty' });
    expect(readMap('25.2048, 55.2708')).toEqual({ kind: 'point', lat: 25.2048, lng: 55.2708 });
    expect(readMap(`<iframe src="${EMBED}" width="600"></iframe>`)).toEqual({ kind: 'embed', src: EMBED });
    // the pin (!3d!4d), not the middle of the screen (@)
    expect(readMap('https://www.google.com/maps/place/Shop/@25.1,55.1,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d25.2048!4d55.2708')).toMatchObject({ kind: 'point', lat: 25.2048, lng: 55.2708 });
    expect(readMap('https://www.google.ae/maps/@25.1,55.1,17z')).toMatchObject({ kind: 'point', lat: 25.1, lng: 55.1 });
    expect(readMap('https://maps.google.com/?q=25.2,55.3')).toMatchObject({ kind: 'point', lat: 25.2, lng: 55.3 });
    expect(readMap('https://www.google.com/maps/place/Sample+Tower')).toMatchObject({ kind: 'place', q: 'Sample Tower' });
    expect(readMap('Sample Tower\nhttps://maps.app.goo.gl/abc123')).toEqual({ kind: 'short', url: 'https://maps.app.goo.gl/abc123' });
  });
  it('never puts another website in the map', () => {
    ['https://evil.example/maps/embed?pb=1', 'https://google.com.evil.example/maps/embed', 'https://www.google.com/search?q=x', 'javascript:alert(1)', '<iframe src="https://evil.example"></iframe>', 'hello', '95, 10'].forEach((v) => {
      expect(readMap(v).kind, v).toBe('bad'); expect(mapSrc({ map: v }), v).toBe('');
    });
  });
  it('makes the map and the Directions link from the best thing it has', () => {
    const [a, b]: any[] = cfg().branches;
    expect(mapSrc(a, 'ar')).toBe('https://www.google.com/maps?q=1%20Sample%20Street%2C%20Sample%20City&z=15&hl=ar&output=embed');
    expect(mapSrc({ ...b, zoom: 99 })).toContain('q=25.2%2C55.27&z=20');
    expect(directionsHref(b)).toBe('https://www.google.com/maps/dir/?api=1&destination=25.2%2C55.27');
    expect(directionsHref({ map: EMBED })).toContain('destination=25.2048,55.2708');
    expect(directionsHref({ ...a, map: 'https://maps.app.goo.gl/abc' })).toBe('https://maps.app.goo.gl/abc');
    expect(mapSrc({ ...a, map: 'https://maps.app.goo.gl/abc' })).toContain('Sample%20Street');
    const ar = { ...(pinBranches(cfg()) as any).branches[0], address: 'شارع ١' }; // as the Arabic page gets it
    expect(mapSrc(ar, 'ar')).toBe(mapSrc(a, 'ar'));
    expect(mapSrc({}) + directionsHref({})).toBe('');
  });
  it('tells the editor what is missing', () => {
    expect(mapNote({ map: 'https://maps.app.goo.gl/abc' })[0]).toBe(false);
    expect(branchIssues({ title: 'A', address: 'B', phone: '12', email: 'x' })).toHaveLength(2);
    expect(branchIssues({ title: 'A', address: 'B' })).toEqual([]);
  });
  it('lists branches with an address for search engines, never hidden ones', () => {
    const p: any[] = branchPlaces(cfg(), 'ar');
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ '@type': 'Place', name: 'المكتب الرئيسي', address: 'شارع ١', telephone: '+971 4 000 0000' });
  });
  it('has a section, templates with every setting, and its texts in Missing texts', () => {
    const keys = SECTION_TYPES.branches.fields.map((f: any) => f[0]);
    const blank: any = (SECTION_BLANK as any).branches();
    keys.forEach((k: string) => expect(blank, k).toHaveProperty(k));
    TEMPLATES.filter((t: any) => t.type === 'branches').forEach((t: any) => expect(Object.keys(t.make()).sort()).toEqual(Object.keys(blank).sort()));
    const c = normalize({ ...JSON.parse(JSON.stringify(STARTER)), ...cfg() });
    const rows = siteTexts(c, SECTION_TYPES, {}).filter((r: any) => r.go.panel === 'branches');
    expect(rows.length).toBeGreaterThan(2);
  });
  it('stays with its own business and off the Coming soon page', () => {
    expect((kitFromSite({ ...cfg() }) as any).branches).toEqual([]);
    const c: any = normalize({ ...JSON.parse(JSON.stringify(STARTER)), ...cfg() });
    expect((spotCopy(c, makeSpot(c, 'soon', 'spot-soon')) as any).branches).toBeUndefined();
  });
  it('an unmarked photo of a branch is left out, not swapped, under "Only marked"', () => {
    const img = (id: string, forSite: boolean) => ({ id, kind: 'image', url: 'x', category: 'g', forSite });
    const c: any = { motion: { deco: { picsMarked: 'strict' } }, categories: [{ id: 'g', label: 'G' }], media: [img('m1', false), img('m2', true)], pages: [], branches: [{ id: 'a', title: 'A', media: 'm1' }] };
    expect((holdUnmarked(c).cfg as any).branches[0].media).toBe('');
  });
});
