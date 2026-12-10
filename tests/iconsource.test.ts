import { describe, it, expect } from 'vitest';
import { iconSource, colourAllServices, itemIconKeys } from '../src/studio/iconsource.js';

const base = () => ({
  theme: { accent: '#0072bc', iconColor: '#ffcb08', flow: {} },
  motion: { deco: { itemIconColor: '' } },
  site: { serviceLook: { on: true, items: true, flows: true, modals: true, wins: 'service' } },
  pages: [
    { id: 'home', sections: [] },
    { id: 'printing', title: { en: 'Printing', ar: 'طباعة' }, service: { on: true, icon: 'i-print', color: '' } },
    { id: 'design', title: { en: 'Design' }, service: { on: true, icon: 'i-pen', color: '#16b673' } }
  ],
  modals: [], flows: []
});
const svcSection = (items: any[]) => ({ id: 's1', type: 'services', groups: [{ title: 'G', items }] });

describe('iconSource', () => {
  it('a row that opens a service is coloured by the service, then the site icon colour', () => {
    const cfg: any = base(), item = { title: 'Print', icon: 'i-box', action: { type: 'page', target: 'printing' } };
    const r = iconSource(cfg, { sec: svcSection([item]), item });
    expect(r.kind).toBe('service');
    expect((r.page as any).id).toBe('printing');
    expect(r.layers[0].key).toBe('service');
    expect(r.layers.find((l) => l.active)!.key).toBe('global');
  });
  it('a service colour shows when set', () => {
    const cfg: any = base(), item = { title: 'D', action: { type: 'page', target: 'design' } };
    const r = iconSource(cfg, { sec: svcSection([item]), item });
    expect(r.layers.find((l) => l.active)!.key).toBe('service');
  });
  it('the section item colour beats the global icon colour; ownIcon skips the service', () => {
    const cfg: any = base(), item = { title: 'D', ownIcon: true, action: { type: 'page', target: 'design' } };
    const sec: any = { ...svcSection([item]), itemIconColor: '#ff0000' };
    const r = iconSource(cfg, { sec, item });
    expect(r.kind).toBe('item');
    expect(r.colorKey).toBe('iconColor');
    expect(r.layers.find((l) => l.active)!.key).toBe('secItems');
  });
  it('a section title icon uses headIconColor, and the accent when nothing is set', () => {
    const cfg: any = base(); cfg.theme.iconColor = '';
    const r = iconSource(cfg, { sec: { id: 's', type: 'text' } });
    expect(r.kind).toBe('section');
    expect(r.colorKey).toBe('headIconColor');
    expect(r.layers.find((l) => l.active)!.key).toBe('accent');
  });
  it('flow buttons: the flow icon colour comes before the section and the site', () => {
    const cfg: any = base(); cfg.theme.flow.icon = '#00ff00';
    const r = iconSource(cfg, { flowItem: { label: 'x', icon: 'i-pen' }, flow: { id: 'f' } });
    expect(r.kind).toBe('flow');
    expect(r.layers.find((l) => l.active)!.key).toBe('flows');
  });
  it('item keys follow the section type', () => {
    expect(itemIconKeys({ type: 'division' }, {})).toEqual(['headIcon', 'headIconColor']);
    expect(itemIconKeys({ type: 'services' }, {})).toEqual(['icon', 'iconColor']);
  });
  it('colourAllServices sets every service colour', () => {
    const cfg: any = base();
    expect(colourAllServices(cfg, '#123456')).toBe(2);
    expect(cfg.pages.filter((p: any) => p.service).every((p: any) => p.service.color === '#123456')).toBe(true);
  });
});
