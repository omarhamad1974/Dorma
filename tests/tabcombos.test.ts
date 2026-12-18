import { describe, it, expect } from 'vitest';
import { COMBOS, comboOf, partsShown, tabRow } from '../src/studio/tabcombos';

describe('tabs that share one place (tabcombos.js)', () => {
  it('puts every part in exactly one shared tab', () => {
    const keys = COMBOS.flatMap((c) => c.parts.map((p) => p[0]));
    expect(new Set(keys).size).toBe(keys.length);
    expect(comboOf('langcheck')!.id).toBe('check');
    expect(comboOf('pages')).toBeNull();
    COMBOS.forEach((c) => expect(c.say.length).toBeLessThan(90));
  });

  it('shows a shared tab once, where its first part stands, opening the last part used', () => {
    const keys = ['pipeline', 'inbox', 'inboxSet', 'clients', 'rfq', 'rfqSet'];
    const row = tabRow(keys);
    expect(row.map((r) => r.key)).toEqual(['pipeline', 'inbox', 'clients', 'rfq']);
    expect(row[1].label).toBe('Messages');
    expect(tabRow(keys, () => true, { messages: 'inboxSet' })[1].key).toBe('inboxSet');
  });

  it('leaves out parts a person cannot open, and a lone part keeps its own name', () => {
    const ok = (k: string) => k !== 'rfqSet';
    const row = tabRow(['rfq', 'rfqSet'], ok);
    expect(row).toEqual([{ key: 'rfq', label: null, combo: null, keys: ['rfq'] }]);
    expect(partsShown(comboOf('rfq'), ok).map((p) => p[0])).toEqual(['rfq']);
  });

  it('only counts parts that are in the list (a workspace may show fewer)', () => {
    const row = tabRow(['socialTemplates', 'blog']);
    expect(row[0]).toMatchObject({ key: 'socialTemplates', label: null });
  });
});
