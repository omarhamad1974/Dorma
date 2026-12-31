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
    const keys = ['proposals', 'inbox', 'inboxSet', 'wishlists', 'site', 'branches'];
    const row = tabRow(keys);
    expect(row.map((r) => r.key)).toEqual(['proposals', 'inbox', 'wishlists', 'site']);
    expect(row[1].label).toBe('Messages');
    expect(tabRow(keys, () => true, { messages: 'inboxSet' })[1].key).toBe('inboxSet');
  });

  it('joins Clients and leads with the Sales pipeline as Clients and deals (21 Dec)', () => {
    const row = tabRow(['clients', 'pipeline', 'inbox']);
    expect(row.map((r) => r.key)).toEqual(['clients', 'inbox']);
    expect(row[0].label).toBe('Clients and deals');
  });

  it('leaves out parts a person cannot open, and a lone part keeps its own name', () => {
    const ok = (k: string) => k !== 'inboxSet';
    const row = tabRow(['inbox', 'inboxSet'], ok);
    expect(row).toEqual([{ key: 'inbox', label: null, combo: null, keys: ['inbox'] }]);
    expect(partsShown(comboOf('inbox'), ok).map((p) => p[0])).toEqual(['inbox']);
  });

  it('only counts parts that are in the list (a workspace may show fewer)', () => {
    const row = tabRow(['socialTemplates', 'blog']);
    expect(row[0]).toMatchObject({ key: 'socialTemplates', label: null });
  });
});
