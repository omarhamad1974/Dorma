import { describe, it, expect } from 'vitest';
import { overridePlaces, OVERRIDE_KINDS } from '../src/studio/overrides.js';

const cfg: any = {
  pages: [
    { id: 'home', title: { en: 'Home' }, text: { custom: true, icon: '#ff0000' }, header: { custom: true }, sections: [
      { id: 's1', type: 'services', title: { en: 'What we do' }, itemIconColor: '#00ff00', groups: [{ items: [{ title: 'A', iconColor: '#123456' }] }] },
      { id: 's2', type: 'text', name: 'Intro', style: { custom: true }, bgfx: { type: 'grid' }, anim: { in: 'fade' }, imgfx: {} },
      { id: 'hc', type: 'heroCarousel', look: { custom: true }, slides: [{ look: { custom: true } }, { look: { custom: false } }] }
    ] },
    { id: 'print', title: { en: 'Printing' }, service: { on: true, icon: 'i-print', color: '#ffcb08' }, sections: [] }
  ],
  modals: [{ id: 'm1', name: 'Agency', look: { custom: true, icon: '#111111' }, anim: { open: 'fade' }, sections: [] }],
  flows: [{ id: 'f1', name: 'Home flow', custom: { colors: true, anim: false }, colors: { icon: '#222222' } }],
  media: [{ id: 'i1', name: 'pic', captionMode: 'hide' }, { id: 'i2', captionMode: 'default' }]
};

describe('overridePlaces', () => {
  it('lists every place with its own icon colour, with where to go', () => {
    const list = overridePlaces(cfg, 'iconColour');
    expect(list.map((x: any) => x.label)).toEqual([
      'Service · Printing', 'Home · What we do · item icon colour', 'Home · What we do · 1 item', 'Page · Home', 'Pop-up · Agency', 'Flow · Home flow']);
    expect(list[1]).toMatchObject({ panel: 'pages', sel: 'home', section: 's1' });
    expect(list[0].panel).toBe('categories');
  });
  it('finds own looks, effects, animation, carousels, modals, flows, captions and headers', () => {
    expect(overridePlaces(cfg, 'sectionLook').length).toBe(1);
    expect(overridePlaces(cfg, 'sectionFx').length).toBe(1);
    expect(overridePlaces(cfg, 'sectionAnim').length).toBe(1);
    expect(overridePlaces(cfg, 'imageFx').length).toBe(0);
    expect(overridePlaces(cfg, 'slides').length).toBe(2);
    expect(overridePlaces(cfg, 'modalLook').length).toBe(1);
    expect(overridePlaces(cfg, 'modalAnim').length).toBe(1);
    expect(overridePlaces(cfg, 'flowColours').length).toBe(1);
    expect(overridePlaces(cfg, 'flowAnim').length).toBe(0);
    expect(overridePlaces(cfg, 'captions').map((x: any) => x.sel)).toEqual(['i1']);
    expect(overridePlaces(cfg, 'headers').length).toBe(1);
    expect(overridePlaces(cfg, 'textLook').length).toBe(3);
  });
  it('is empty for an unknown kind or no settings', () => {
    expect(overridePlaces(cfg, 'nope')).toEqual([]);
    expect(overridePlaces(null, 'iconColour')).toEqual([]);
    expect(OVERRIDE_KINDS).toContain('iconColour');
  });
});
