import { describe, expect, test } from 'vitest';
import { joinSystem, readSheet, readSiteFile, startWith } from '../src/studio/newsite.js';
import { follow, ownParts } from '../src/studio/fromsystem.js';
import { buildBackup } from '../src/studio/backup.js';
import { buildFromKit } from '../src/studio/sitekits.js';
import { normalize } from '../src/studio/data.js';
type Any = any;
const T = (en: string, ar = '') => ({ en, ar });
const sys = (): Any => ({ site: {}, media: [{ id: 'm1', kind: 'image', category: 'boxes', assetId: 'f/1.webp' }], ai: {}, glossary: { terms: [] }, categories: [
  { id: 'print', kind: 'service', label: T('Print', 'طباعة') }, { id: 'boxes', parent: 'print', label: T('Boxes', 'علب'), text: T('{company} makes boxes.'), lines: [{ id: 'l1', text: T('Open me') }] }] });
const site = (): Any => ({ site: { brand: T('North', 'نورث') }, pages: [{ id: 'home', sections: [] }], categories: [{ id: 'print', kind: 'service', label: T('Print', 'طباعة') }, { id: 'boxes', parent: 'print', label: T('Boxes', 'علب'), text: T('North makes boxes.'), lines: [{ id: 'l1', text: T('Ours') }] }], media: [] });

describe('a site from its file', () => {
  test('a downloaded copy and bare settings are both read; the address is free', () => {
    const r: Any = readSiteFile(JSON.stringify(buildBackup({ draft: site(), live: null, brand: "North" } as Any)), ['north']); expect(r).toMatchObject({ ok: true, name: 'North', pages: 1, files: 0 }); expect(r.id).not.toBe('north'); expect(r.cfg).toEqual(site());
    expect(readSiteFile(JSON.stringify(site()))).toMatchObject({ ok: true, id: 'north' });
  });
  test('anything else is refused in words', () => { expect(readSiteFile('hello').ok).toBe(false); expect(readSiteFile('{"a":1}').error).toBeTruthy(); expect(readSiteFile(JSON.stringify({ ...site(), pages: [] })).error).toMatch(/no pages/); });
  test('the same services follow Dorma X and no word changes', () => {
    const c = site(), s = sys(), words = JSON.stringify(c.categories.map((x: Any) => [x.label, x.text, x.lines])); expect(joinSystem(c, s)).toMatchObject({ linked: 2 }); expect(JSON.stringify(c.categories.map((x: Any) => [x.label, x.text, x.lines]))).toBe(words);
    expect(follow(c, s)).toBe(0); const boxes = c.categories[1]; expect(ownParts(boxes)).toEqual(['lines']); s.categories[1].text.en = '{company} folds boxes.'; s.categories[1].lines[0].text.en = 'Lift me'; follow(c, s);
    expect(boxes.text.en).toBe('North folds boxes.'); expect(boxes.lines[0].text.en).toBe('Ours'); expect(joinSystem(c, s)).toBe(null); expect(joinSystem(site(), null)).toBe(null);
  });
});
describe('a new site with parts from Dorma X', () => {
  const kit = () => normalize(buildFromKit(normalize(null), { categories: [], media: [] } as Any, { kit: 'company', brand: { name: 'South' } } as Any)) as Any;
  const lists = (c: Any) => c.pages.flatMap((p: Any) => p.sections).filter((s: Any) => s.source === 'tree');
  test('lists of made-up services show the real ones, and the sheet is filled in', () => {
    const c = kit(), sheet: Any = readSheet('# Company fact sheet\n## Who it serves\nhotels\n## Numbers\nYears: '); expect(lists(c)).toEqual([]);
    const r = startWith(c, sys(), { ids: ['print', 'boxes'], sheet: sheet.got }); expect(r.lists).toBeGreaterThan(0); expect(lists(c).every((s: Any) => s.category === 'print')).toBe(true); expect(JSON.stringify(c.pages)).not.toMatch(/\[Service 1/);
    expect(c.company.audience).toBe('hotels'); expect(c.categories.find((x: Any) => x.id === 'boxes').text.en).toBe('South makes boxes.');
  });
  test('nothing ticked leaves the kit as it is', () => { const c = kit(), was = JSON.stringify(c); startWith(c, sys(), {}); expect(JSON.stringify(c)).toBe(was); expect(readSheet('nothing')).toBe(null); });
});
