import { describe, it, expect } from 'vitest';
import { briefServices, questionsFor, generalQuestions, missingOn, briefPayload, plannerServices, briefTarget } from '../src/studio/brief.js';

const cfg: any = {
  categories: [
    { id: 'co', label: 'Dorma', kind: 'service' },
    { id: 'print', label: 'Printing', parent: 'co', icon: 'd-print', page: 'printing' },
    { id: 'signs', label: 'Signage', parent: 'co', text: 'Indoor and outdoor' },
    { id: 'shop', label: 'Shop signs', parent: 'signs' },
    { id: 'old', label: 'Old', parent: 'co', off: true },
    { id: 'pics', label: 'Pictures' },
  ],
  pages: [{ id: 'home', sections: [] }, { id: 'printing', sections: [] }, { id: 'start', sections: [{ type: 'brief' }] }],
};

describe('project brief', () => {
  it('lists service groups by default, or the chosen services, never hidden ones', () => {
    expect(briefServices(cfg, []).map((s: any) => s.id)).toEqual(['print', 'signs']);
    expect(briefServices(cfg, ['shop', 'old', 'pics']).map((s: any) => s.id)).toEqual(['shop']);
    expect(briefServices(cfg, [])[0]).toMatchObject({ label: 'Printing', icon: 'd-print', page: 'printing' });
  });
  it('asks the questions for every brief and for the picked services (and their parents)', () => {
    const sec = { questions: [{ q: 'Size?', for: 'signs' }, { q: 'Where?', for: '' }, { q: 'Paper?', for: 'print', kind: 'choice', options: ['Matte', 'Gloss'] }, { q: '', for: '' }, { q: 'Hidden', hidden: true }] };
    expect(questionsFor(cfg, sec, ['shop']).map((q: any) => q.q)).toEqual(['Size?', 'Where?']);
    expect(questionsFor(cfg, sec, ['print'])[1]).toMatchObject({ q: 'Paper?', kind: 'choice', options: ['Matte', 'Gloss'] });
    expect(generalQuestions({ askQty: true, askBudget: true, budgets: [] }).map((q: any) => q.id)).toEqual(['_qty']);
    expect(generalQuestions({ askBudget: true, budgets: ['Under 5,000'] })[0]).toMatchObject({ kind: 'choice', options: ['Under 5,000'] });
  });
  it('checks each step', () => {
    expect(missingOn('services', { services: [] })).toEqual(['services']);
    expect(missingOn('questions', { answers: { a: '' , b: ['x'] } }, [{ id: 'a', required: true }, { id: 'b', required: true }] as any)).toEqual(['a']);
    expect(missingOn('contact', { contact: { name: 'Sam' } })).toEqual(['reach']);
    expect(missingOn('contact', { contact: { name: 'Sam', email: 'nope' } })).toEqual(['email']);
    expect(missingOn('contact', { contact: { name: 'Sam', phone: '050' } })).toEqual([]);
  });
  it('makes the Inbox message and the brief JSON', () => {
    const services = briefServices(cfg, []);
    const qs = [{ id: 'q1', q: 'Size?' }, { id: '_qty', q: 'Quantity' }, { id: '_deadline', q: 'When?' }, { id: 'q2', q: 'Colours?' }];
    const p: any = briefPayload({ services: ['signs'], answers: { q1: '2 x 1 m', _qty: '3', _deadline: '2027-01-10', q2: ['Blue', 'Yellow'] }, contact: { name: 'Sam', email: 'sam@x.co' }, notes: 'Thanks' }, services, qs as any, { occasion: 'A new shop' });
    expect(p).toMatchObject({ kind: 'brief', name: 'Sam', service: 'Signage', quantity: '3', deadline: '2027-01-10' });
    expect(p.message.split('\n')).toEqual(['Planning: A new shop', 'Services: Signage', 'Size?: 2 x 1 m', 'Quantity: 3', 'When?: 2027-01-10', 'Colours?: Blue, Yellow', '', 'Thanks']);
    expect(p.brief.services).toEqual([{ id: 'signs', name: 'Signage' }]);
    expect(p.brief.answers).toHaveLength(4);
  });
  it('planner: services of an occasion and where the brief is', () => {
    expect(plannerServices(cfg, { services: ['signs', 'old', 'print'] }).map((s: any) => s.id)).toEqual(['signs', 'print']);
    expect(briefTarget(cfg, cfg.pages[0], {})).toEqual({ here: false, page: 'start' });
    expect(briefTarget(cfg, cfg.pages[2], {})).toEqual({ here: true, page: 'start' });
    expect(briefTarget(cfg, cfg.pages[0], { briefPage: 'printing' })).toEqual({ here: false, page: 'printing' });
    expect(briefTarget({ pages: [] }, null, {})).toBeNull();
  });
});
