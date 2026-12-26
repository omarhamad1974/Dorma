import { describe, it, expect } from 'vitest';
import { normalize } from '../src/studio/data';
import { runHealth } from '../src/studio/health';
import { matter, jobsFor, newSections, stylePageOf, previewCopy, PREVIEW_PAGE, davinciEntries, keptSection, davinciDesigns } from '../src/studio/davincigallery';
import { keepDesign, pour, materialOf } from '../src/studio/davinci';
import { makeStyles } from '../src/studio/davincistyle';

const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
let n = 0; const uid = () => 'u' + (++n);
function site(): any {
  const c: any = normalize(null);
  c.categories = [{ id: 'print', kind: 'service', label: { en: 'Print', ar: 'الطباعة' }, text: { en: 'Everything we print.', ar: 'كل ما نطبعه.' } },
    ...['Signage', 'Packaging', 'Stands', 'Banners'].map((en, i) => ({ id: 'k' + i, parent: 'print', label: { en, ar: 'خدمة ' + i }, text: { en: 'What it is good for.', ar: 'فائدة الخدمة.' }, cover: 'm' + i }))];
  c.media = Array.from({ length: 8 }, (_, i) => ({ id: 'm' + i, kind: 'image', url: 'x' + i + '.jpg', category: 'k' + (i % 4) }));
  return c;
}
const wordsOf = (s: any) => JSON.stringify(s.boxes.map((b: any) => b.text || b.label || null));

describe('Da Vinci: where its designs show', () => {
  it('takes the words of a category, and a service with no page opens its automatic pop-up', () => {
    const c = site(), M = matter(c, { category: 'print' });
    expect(M.items.length).toBe(4);
    expect(M.items[0].action).toEqual({ type: 'modal', target: '_svc-k0' });
    expect(jobsFor(M)).toContain('services');
  });
  it('an automatic pop-up is a good link for the health check, a made-up one is not', () => {
    const c = site(), M = matter(c, { category: 'print' }), d = newSections(c, M, 'services', { n: 1, rng: seeded(3) })[0];
    const s: any = pour(c, d.spec, M, { uid }); expect(JSON.stringify(s)).toContain('_svc-k0');
    const home = c.pages.find((p: any) => p.id === 'home'); home.sections.push(s);
    expect(runHealth(c).issues.filter((i: any) => i.check === 'links' && i.level === 'error')).toEqual([]);
    home.sections.push(JSON.parse(JSON.stringify(s).split('_svc-k0').join('_svc-gone').split('"id":"' + s.id + '"').join('"id":"other"')));
    expect(runHealth(c).issues.filter((i: any) => i.check === 'links' && i.level === 'error').length).toBeGreaterThan(0);
  });
  it('previews on a copy: the draft stays as it is', () => {
    const c = site(), M = matter(c, { category: 'print' }), was = JSON.stringify(c), page = stylePageOf(c, '');
    const d = newSections(c, M, 'open', { n: 1, rng: seeded(5) })[0], a = previewCopy(c, d, { M } as any), b = previewCopy(c, makeStyles({ n: 1, rng: seeded(5) })[0], { page });
    expect(JSON.stringify(c)).toBe(was);
    expect(a.pages.find((p: any) => p.id === PREVIEW_PAGE).sections).toHaveLength(1);
    expect(b.pages.find((p: any) => p.id === PREVIEW_PAGE).sections).toHaveLength(page.sections.length);
  });
  it('a kept design is in the + gallery and arrives with the words of the page’s category, or sample words', () => {
    const c = site(), M = matter(c, { category: 'print' }), e = keepDesign(c, newSections(c, M, 'services', { n: 1, rng: seeded(7) })[0], uid);
    expect(davinciEntries(c)).toMatchObject([{ id: e.id, group: 'davinci', label: e.name }]);
    expect(wordsOf(keptSection(c, e.id, { category: 'print', uid } as any))).toContain('Signage');
    const plain = keptSection(c, e.id, { category: 'nothing', uid } as any); expect(plain).toBeTruthy(); expect(wordsOf(plain)).not.toContain('Signage');
    expect(keptSection(c, 'gone', { uid } as any)).toBeNull();
  });
  it('the magic word offers other designs for a section made here and keeps every word', () => {
    const c = site(), M = matter(c, { category: 'print' }), d = newSections(c, M, 'services', { n: 1, rng: seeded(9) })[0], s: any = pour(c, d.spec, M, { uid });
    const list = davinciDesigns(c, s, { rng: seeded(11) }); expect(list.length).toBeGreaterThan(0);
    list.forEach((x: any) => { const t: any = x.make(); expect(t.dvKey).not.toBe(s.dvKey); expect(materialOf(t)!.items.length).toBe(materialOf(s)!.items.length); });
  });
});
