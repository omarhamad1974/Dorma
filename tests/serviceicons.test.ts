import { describe, it, expect } from 'vitest';
import { applyServiceLooks, resolveLook, serviceIndex, serviceForAction, suggestServices, commonIcon, serviceUseCount, modalServicePage } from '../src/studio/servicelook.js';

const cfg = (): any => ({
  site: { serviceLook: { on: true, wins: 'service', items: true, flows: true, modals: true, pageTop: false } },
  pages: [
    { id: 'home', sections: [
      { type: 'division', items: [{ title: 'Design', headIcon: 'i-old', action: { type: 'page', target: 'design' } }, { title: 'Other', headIcon: 'i-x', action: { type: 'page', target: 'about' } }] },
      { type: 'services', groups: [{ title: 'Agency', items: [{ title: 'Design', icon: 'i-old', action: { type: 'modal', target: 'md-design' } }, { title: 'Print', icon: '', action: { type: 'page', target: 'print/top' } }] }] },
      { type: 'chapters', items: [{ title: 'Ch', more: { label: 'More', action: { type: 'page', target: 'design' } } }] }
    ] },
    { id: 'design', title: { en: 'Design', ar: 'تصميم' }, service: { on: true, icon: 'i-idea', color: '#ff0066' }, sections: [{ type: 'hero', title: 'Design' }] },
    { id: 'print', service: { on: true, icon: 'i-print', color: '' }, sections: [] },
    { id: 'about', sections: [] }
  ],
  modals: [{ id: 'md-design', title: 'Design' }, { id: 'md-other', title: 'X', servicePage: 'print' }],
  flows: [{ id: 'f', items: [{ kind: 'button', label: 'Design', action: { type: 'modal', target: 'md-design' } }, { kind: 'svg', svg: '<svg/>', action: { type: 'page', target: 'design' } }, { kind: 'button', icon: 'i-mine', ownIcon: true, action: { type: 'page', target: 'design' } }] }]
});

describe('service icons', () => {
  it('finds the service of a page, a label on a page and a pop-up', () => {
    const c = cfg(), idx = serviceIndex(c);
    expect(serviceForAction(idx, { type: 'page', target: 'design' })!.icon).toBe('i-idea');
    expect(serviceForAction(idx, { type: 'page', target: 'print/top' })!.icon).toBe('i-print');
    expect(serviceForAction(idx, { type: 'modal', target: 'md-design' })!.page).toBe('design');
    expect(serviceForAction(idx, { type: 'modal', target: 'md-other' })!.page).toBe('print');
    expect(serviceForAction(idx, { type: 'page', target: 'about' })).toBeNull();
    expect(modalServicePage(c, { id: 'md-nothing' })).toBe('');
  });

  it('resolves who wins', () => {
    const svc = { page: 'p', icon: 'i-s', color: '#111111' };
    expect(resolveLook({ icon: 'i-own', color: '' }, svc, 'service')).toEqual({ icon: 'i-s', color: '#111111' });
    expect(resolveLook({ icon: 'i-own', color: '' }, svc, 'own')).toEqual({ icon: 'i-own', color: '#111111' });
    expect(resolveLook({ icon: '', color: '' }, svc, 'own')).toEqual({ icon: 'i-s', color: '#111111' });
    expect(resolveLook({ icon: 'i-own', color: '#222222' }, { page: 'p', icon: 'i-s', color: '' }, 'service')).toEqual({ icon: 'i-s', color: '#222222' });
  });

  it('fills items, Services sections, flows and pop-ups without changing the settings passed in', () => {
    const c = cfg(), before = JSON.stringify(c), out = applyServiceLooks(c);
    expect(JSON.stringify(c)).toBe(before);
    const home = out.pages[0].sections;
    expect(home[0].items[0]).toMatchObject({ headIcon: 'i-idea', headIconColor: '#ff0066' });
    expect(home[0].items[1].headIcon).toBe('i-x');
    expect(home[0].items[1]).toBe(c.pages[0].sections[0].items[1]);
    expect(home[1].groups[0].items[0]).toMatchObject({ icon: 'i-idea', iconColor: '#ff0066' });
    expect(home[1].groups[0].items[1]).toMatchObject({ icon: 'i-print', iconColor: '' });
    expect(home[2].items[0].headIcon).toBe('i-idea');
    expect(out.flows[0].items[0]).toMatchObject({ icon: 'i-idea', iconColor: '#ff0066' });
    expect(out.flows[0].items[1].icon).toBeUndefined();
    expect(out.flows[0].items[2].icon).toBe('i-mine');
    expect(out.modals[0]).toMatchObject({ titleIcon: 'i-idea', titleIconColor: '#ff0066' });
    expect(out.modals[1].titleIcon).toBe('i-print');
    expect(out.pages[1].sections[0].headIcon).toBeUndefined();
    expect(out.pages[3]).toBe(c.pages[3]);
  });

  it('follows the place switches', () => {
    const c = cfg(); Object.assign(c.site.serviceLook, { items: false, flows: false, modals: false, pageTop: true });
    const out = applyServiceLooks(c);
    expect(out.pages[0].sections[0].items[0].headIcon).toBe('i-old');
    expect(out.flows[0].items[0].icon).toBeUndefined();
    expect(out.modals[0].titleIcon).toBeUndefined();
    expect(out.pages[1].sections[0]).toMatchObject({ headIcon: 'i-idea', headIconColor: '#ff0066' });
    c.site.serviceLook.on = false; expect(applyServiceLooks(c)).toBe(c);
  });

  it('keeps own icons when the editor chose so', () => {
    const c = cfg(); c.site.serviceLook.wins = 'own';
    const out = applyServiceLooks(c);
    expect(out.pages[0].sections[0].items[0]).toMatchObject({ headIcon: 'i-old', headIconColor: '#ff0066' });
    expect(out.pages[0].sections[1].groups[0].items[1].icon).toBe('i-print');
  });

  it('works on older saves with no settings and no services', () => {
    const c: any = { pages: [{ id: 'a', sections: [] }] };
    expect(applyServiceLooks(c)).toBe(c);
    expect(applyServiceLooks(null as any)).toBe(null);
  });

  it('studio helpers: suggestions, common icon, use count', () => {
    const c: any = cfg(); delete c.pages[1].service; c.pages.push({ id: 'pack', sections: [] }); c.modals.push({ id: 'md-pack' });
    expect(suggestServices(c).sort()).toEqual(['design', 'pack']);
    expect(commonIcon(c, 'design')).toBe('i-old');
    expect(serviceUseCount(cfg(), 'design')).toBe(5);
  });
});
