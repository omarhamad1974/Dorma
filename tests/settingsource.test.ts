import { describe, it, expect } from 'vitest';
import { settingSources, useInherited, sourceCounts, groupRows, specialWords } from '../src/studio/settingsource.js';

const cfg = () => ({
  theme: { heading: '#ffffff', type: { textColor: '#cccccc' }, sections: { width: 'wide' } },
  motion: { deco: { cardLook: 'glass', headStyle: 'none' }, sectionFx: { in: 'rise' }, imageFx: { look: { tone: 'bw' } } },
});

describe('Where each setting comes from', () => {
  it('takes the section first, then the page, then the site style', () => {
    const c = cfg(), page: any = { id: 'p', deco: { cardLook: 'outline' } }, sec: any = { type: 'cards', cardRound: 'soft', style: { custom: true, title: '#ff0000' } };
    const rows = settingSources(c, { sec, host: { kind: 'page', obj: page } });
    const by = (id: string) => rows.find(r => r.id === id)!;
    expect(by('title').from).toBe('section');
    expect(by('title').value).toBe('#ff0000');
    expect(by('text').from).toBe('site');
    expect(by('cardLook').from).toBe('page');
    expect(by('cardLook').value).toBe('outline');
    expect(by('cardRound').from).toBe('section');
    expect(by('cardSpace').from).toBe('designed');
    expect(by('animIn').from).toBe('site');
    expect(by('photoLook').from).toBe('site');
    expect(by('width').value).toBe('wide');
  });
  it('ignores own colours while the section\'s Custom switch is off', () => {
    const sec: any = { type: 'cards', style: { custom: false, title: '#ff0000' } };
    const r = settingSources(cfg(), { sec, host: { kind: 'page', obj: {} } }).find(x => x.id === 'title')!;
    expect(r.from).toBe('site');
  });
  it('"Use the inherited value" clears the nearest own value only', () => {
    const c = cfg(), page: any = { id: 'p', deco: { cardLook: 'outline' } }, sec: any = { type: 'cards', cardLook: 'print' };
    const ctx = { sec, host: { kind: 'page' as const, obj: page } };
    expect(useInherited(c, ctx, 'cardLook')).toBe('section');
    expect(sec.cardLook).toBeUndefined();
    expect(settingSources(c, ctx).find(r => r.id === 'cardLook')!.from).toBe('page');
    expect(useInherited(c, ctx, 'cardLook')).toBe('page');
    expect(page.deco).toBeUndefined();
    expect(settingSources(c, ctx).find(r => r.id === 'cardLook')!.from).toBe('site');
    expect(useInherited(c, ctx, 'cardLook')).toBe('');
  });
  it('clears a page rhythm and a section photo look', () => {
    const page: any = { id: 'p', rhythm: 'calm' }, sec: any = { type: 'gallery', imgfx: { look: { tone: 'sepia' } } };
    const ctx = { sec, host: { kind: 'page' as const, obj: page } };
    const rows = settingSources(cfg(), ctx);
    expect(rows.find(r => r.id === 'rhythm')!.from).toBe('page');
    expect(specialWords(rows.find(r => r.id === 'rhythm')!, 'calm')).toBe('Calm');
    useInherited(cfg(), ctx, 'rhythm'); useInherited(cfg(), ctx, 'photoLook');
    expect(page.rhythm).toBeUndefined();
    expect(sec.imgfx.look).toBeUndefined();
  });
  it('works for a pop-up on its own, and counts and groups', () => {
    const modal: any = { id: 'm', look: { custom: true, heading: '#00ff00' } };
    const rows = settingSources(cfg(), { host: { kind: 'modal', obj: modal } });
    expect(rows.find(r => r.id === 'title')!.from).toBe('modal');
    expect(rows.some(r => r.id === 'cardRound')).toBe(false); // section only
    expect(sourceCounts(rows).modal).toBe(1);
    expect(groupRows(rows)[0][0]).toBe('Colours');
  });
});
