import { describe, it, expect } from 'vitest';
// @ts-ignore
import { parseFact, syncFacts } from '../src/studio/companyfacts';

const cfg = (facts: any) => ({
  site: { facts },
  pages: [{ sections: [{ type: 'stats', items: [
    { label: { en: 'Clients (put the real number)', ar: 'عميل (ضع الرقم الحقيقي)' }, value: 0, suffix: '+', fact: 'clients' },
    { label: 'Founded', value: 1999, fact: 'founded' },
    { label: 'Mine', value: 7, suffix: '' },
  ] }] }],
  blocks: [{ type: 'stats', items: [{ label: 'Team', value: 3, fact: 'employees' }] }],
});

describe('company facts', () => {
  it('reads numbers with a suffix, commas and Arabic digits', () => {
    expect(parseFact('100+')).toEqual({ value: 100, suffix: '+', decimals: 0 });
    expect(parseFact('1,500')).toEqual({ value: 1500, suffix: '', decimals: 0 });
    expect(parseFact('١٥٠+')).toEqual({ value: 150, suffix: '+', decimals: 0 });
    expect(parseFact('many')).toBeNull();
    expect(parseFact('')).toBeNull();
  });
  it('fills linked figures everywhere and leaves typed ones alone', () => {
    const c: any = cfg({ founded: '2000', clients: '100+', employees: '150+' });
    expect(syncFacts(c)).toBe(3);
    const [clients, founded, mine] = c.pages[0].sections[0].items;
    expect(clients).toMatchObject({ value: 100, suffix: '+', label: { en: 'Clients', ar: 'عميل' } });
    expect(founded).toMatchObject({ value: 2000, year: true, suffix: '' });
    expect(mine.value).toBe(7);
    expect(c.blocks[0].items[0].value).toBe(150);
    expect(syncFacts(c)).toBe(0);
  });
  it('changes nothing while a fact is empty', () => {
    const c: any = cfg({ clients: '' });
    expect(syncFacts(c)).toBe(0);
    expect(c.pages[0].sections[0].items[0].value).toBe(0);
  });
});
