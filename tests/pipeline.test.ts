import { describe, it, expect } from 'vitest';
import { cleanDeal, fromEnquiry, fromWishlist, fromRfq, fromProposal, waiting, moveDeal, nextStage, boardColumns, pipelineTotals, valueWords, dueSteps } from '../src/studio/pipeline.js';

describe('sales pipeline', () => {
  it('cleans a deal', () => {
    const d: any = cleanDeal({ stage: 'nope', value: '-3', campaign: 'Bad Tag', data: { nextDate: '17/12' } });
    expect(d).toMatchObject({ stage: 'new', value: null, campaign: null, source: 'hand', title: 'New deal' });
    expect(d.data.nextDate).toBe('');
    expect(cleanDeal({ value: '1200.456', currency: 'aed' })).toMatchObject({ value: 1200.46, currency: 'AED' });
  });
  it('makes deals from what came in', () => {
    const e: any = fromEnquiry({ id: 'e1', kind: 'quote', name: 'Sam', company: 'Acme', service: 'Signage', message: 'Need 3 signs', campaign: 'spring' });
    expect(e).toMatchObject({ title: 'Signage · Acme', source: 'enquiry', source_id: 'e1', campaign: 'spring' });
    expect(e.data.notes).toBe('Need 3 signs');
    expect(fromEnquiry({ id: 'b', kind: 'brief', name: 'Lee' }).title).toBe('Project brief · Lee');
    expect(fromWishlist({ id: 'w', items: [{}, {}], name: 'Ali' }).title).toBe('Wish list (2 items) · Ali');
    expect(fromRfq({ id: 'r', no: 4, status: 'answered', data: { client: { name: 'Acme' } } })).toMatchObject({ title: 'Price request #4 · Acme', stage: 'priced' });
    expect(fromProposal({ id: 'p', slug: 'acme', status: 'live', data: { client: { name: { en: 'Acme' } } } })).toMatchObject({ title: 'Presentation · Acme', stage: 'quoted' });
  });
  it('lists what is not on the board yet', () => {
    const src = { enquiries: [{ id: 'e1', status: 'new', created_at: '2026-12-01' }, { id: 'e2', status: 'archived' }, { id: 'e3', status: 'read', created_at: '2026-12-05' }],
      wishlists: [{ id: 'w1', status: 'draft' }, { id: 'w2', status: 'new', sent_at: '2026-12-03', items: [] }], rfqs: [{ id: 'r1', status: 'draft' }], proposals: [{ id: 'p1', status: 'off' }, { id: 'p2', status: 'live', created_at: '2026-12-02' }] };
    const w = waiting([{ source: 'enquiry', source_id: 'e3' }], src);
    expect(w.map((x: any) => x.id)).toEqual(['w2', 'p2', 'e1']);
  });
  it('moves deals, stamps won and lost, keeps history', () => {
    const a: any = cleanDeal({ id: 'a' }), b: any = cleanDeal({ id: 'b', stage: 'won', pos: 4 });
    moveDeal(a, 'won', [a, b], '2026-12-17T10:00:00Z');
    expect(a).toMatchObject({ stage: 'won', closed_at: '2026-12-17T10:00:00Z', pos: 5 });
    expect(a.data.history).toEqual([{ from: 'new', to: 'won', at: '2026-12-17T10:00:00Z' }]);
    moveDeal(a, 'talking', [a, b]);
    expect(a.closed_at).toBeNull();
    expect(nextStage('new', -1)).toBeNull(); expect(nextStage('quoted', 1)).toBe('won');
  });
  it('builds columns, totals and due steps', () => {
    const deals = [cleanDeal({ id: '1', stage: 'quoted', value: 1000, currency: 'AED', data: { contact: { company: 'Acme' }, nextDate: '2026-12-10' } }),
      cleanDeal({ id: '2', stage: 'quoted', value: 500, currency: 'AED' }), cleanDeal({ id: '3', stage: 'won' }), cleanDeal({ id: '4', stage: 'lost' }), cleanDeal({ id: '5', stage: 'won', data: { nextDate: '2026-12-01' } })];
    const cols = boardColumns(deals, { q: 'acme' });
    expect(cols.quoted.map((d: any) => d.id)).toEqual(['1']);
    const t = pipelineTotals(deals);
    expect(t.open).toBe(2); expect(t.wonRate).toBe(67);
    expect(valueWords(t.by.quoted.values)).toBe('AED 1,500');
    expect(dueSteps(deals, '2026-12-17').map((d: any) => d.id)).toEqual(['1']);
  });
});
