import { describe, it, expect, beforeAll, vi } from 'vitest';
// @ts-ignore
import { readFileSync } from 'node:fs';

let lastRowPlan: any, cardGroupOpts: any, OPT: any, SERVICE_LAYOUTS: any, LOOK_KEYS: any;
beforeAll(async () => {
  vi.stubGlobal('innerWidth', 1200); vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('addEventListener', () => {});
  await import('../src/studio/site' as string).catch(() => {});
  ({ lastRowPlan, cardGroupOpts } = await import('../src/studio/cardgroup' as string));
  ({ OPT } = await import('../src/studio/data' as string));
  ({ SERVICE_LAYOUTS } = await import('../src/studio/mediasections' as string));
  ({ LOOK_KEYS } = await import('../src/studio/pagetools' as string));
});

describe('card group', () => {
  it('defaults to start and equal height', () => {
    expect(cardGroupOpts({})).toEqual({ align: 'start', same: true });
    expect(cardGroupOpts({ cardAlign: 'center', cardHeight: 'own' })).toEqual({ align: 'center', same: false });
  });
  it('centres and ends a partial last row differently', () => {
    expect(JSON.stringify(lastRowPlan(5, 3, 'center'))).not.toBe(JSON.stringify(lastRowPlan(5, 3, 'end')));
  });
});
describe('card look options', () => {
  it('every service layout has a menu entry', () => {
    const ids = OPT.servicesLayouts.map((o: string[]) => o[0]);
    SERVICE_LAYOUTS.forEach((l: string) => expect(ids).toContain(l));
  });
  it('look keys exist in defaults, lists and the copy-look list', () => {
    const src = readFileSync('src/studio/extras.js', 'utf8');
    ['cardLook', 'cardRound', 'cardSpace'].forEach((k) => {
      expect(src).toContain(k + ':""');
      expect(OPT[k][0][0]).toBe('');
      expect(LOOK_KEYS).toContain(k);
    });
  });
});
