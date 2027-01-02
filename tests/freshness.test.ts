import { beforeEach, describe, expect, it } from 'vitest';
import { numbersRight, oldNumbers, partsAgain, stalePosts, staleServices, startFacts, stillRight, watchFacts } from '../src/studio/freshness';
import { applyWritten } from '../src/studio/svcrefs';
import { normalize } from '../src/studio/data';
type Any = any;
let D: Any, bread: Any;
beforeEach(() => {
  D = { site: { facts: { clients: '150+', founded: '1998' } }, categories: [
    { id: 'bread', kind: 'service', label: { en: 'Bread', ar: 'خبز' }, ref: { brief: 'Baked at night.' }, text: { en: 'Fresh bread.', ar: '' }, desc: { en: 'Long text.', ar: 'نص طويل.' } },
    { id: 'cake', kind: 'service', label: { en: 'Cake', ar: '' } }], posts: [{ id: 'p', category: 'bread', title: 'On bread', body: 'Words' }, { id: 'q', category: '', title: 'Other', body: 'Words' }] };
  bread = D.categories[0]; startFacts(D);
});
const names = () => [staleServices(D).map((x: Any) => x.c.id), stalePosts(D).map((x: Any) => x.p.id)];

describe('texts whose facts changed', () => {
  it('marks the service and its articles, says what changed, and forgets it when the fact goes back', () => {
    watchFacts(D); expect(names()).toEqual([[], []]);
    bread.ref.brief = 'Baked at noon.'; D.categories[1].ref = { brief: 'New' }; watchFacts(D);
    expect(names()).toEqual([['bread'], ['p']]); expect(staleServices(D)[0].why).toBe('Its brief changed'); expect(stalePosts(D)[0].why).toBe('Bread: brief changed');
    bread.ref.brief = 'Baked at night.'; watchFacts(D); expect(names()).toEqual([[], []]); expect('wrote' in bread).toBe(false);
  });
  it('links, spaces and capitals are not a change of facts', () => { bread.ref.links = [{ url: 'https://example.org', label: '' }]; bread.ref.brief = ' baked at  night'; watchFacts(D); expect(names()).toEqual([[], []]); });
  it('only the texts still from before are written again; filling a missing language does not count', () => {
    bread.label = { en: 'Breads and rolls', ar: 'خبز' }; watchFacts(D); expect(partsAgain(bread)).toEqual(['brief', 'desc']);
    for (const ar of ['خ', 'خبز', 'خبز طازج']) { bread.text = { en: 'Fresh bread.', ar }; watchFacts(D); } expect(partsAgain(bread)).toEqual(['brief', 'desc']);
    const a = applyWritten(D, [{ id: 'bread', part: 'brief', en: 'New line', ar: 'سطر', use: true }]); watchFacts(D); expect(partsAgain(bread)).toEqual(['desc']);
    const b = applyWritten(D, [{ id: 'bread', part: 'desc', en: 'New long', ar: 'جديد', use: true }]); watchFacts(D); expect(staleServices(D)).toEqual([]);
    b.undo(); watchFacts(D); expect(partsAgain(bread)).toEqual(['desc']); a.undo(); watchFacts(D); expect(partsAgain(bread)).toEqual(['brief', 'desc']);
    stillRight(bread); watchFacts(D); expect(staleServices(D)).toEqual([]);
  });
  it('a draft that was just opened is never marked, and a mark survives loading', () => {
    bread.ref.brief = 'Other'; watchFacts(D); const again = normalize(JSON.parse(JSON.stringify(D))); watchFacts(again);
    expect(staleServices(again).map((x: Any) => x.c.id)).toEqual(['bread']); expect(stalePosts(again)).toHaveLength(1);
  });
  it('finds texts that still state an older company number', () => {
    const rows = [{ en: 'Over 150 clients', ar: '' }, { en: '', ar: 'أكثر من ١٥٠ عميلاً' }, { en: 'Room 1500', ar: '' }] as Any[];
    D.site.facts.clients = '2'; watchFacts(D); D.site.facts.clients = '200+'; watchFacts(D);
    expect(oldNumbers(D, rows).map((x: Any) => [rows.indexOf(x.row), x.was, x.now])).toEqual([[0, '150', '200+'], [1, '150', '200+']]);
    numbersRight(D); watchFacts(D); expect(oldNumbers(D, rows)).toEqual([]);
    D.site.facts.clients = '150+'; watchFacts(D); expect(D.site.factsWas.clients).toEqual(['200']);
  });
});
