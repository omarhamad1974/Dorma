import { describe, it, expect } from 'vitest';
import { levelFor, levelFrom, applyLevel, maxWait, staticNow } from '../src/studio/motionlevel.js';

const cfg = (level = '') => ({ motion: { level, sectionFx: { in: 'tilt', out: 'fade', duration: 1 }, imageFx: { reveal: 'tiles', duration: 1 }, deco: { headIn: 'rise' }, textIn: 'lines' } });

describe('Motion levels', () => {
  it('takes the page level first, then the site, else standard', () => {
    expect(levelFor(cfg(), {})).toBe('standard');
    expect(levelFor(cfg('subtle'), {})).toBe('subtle');
    expect(levelFor(cfg('subtle'), { motionLevel: 'static' })).toBe('static');
    expect(levelFor(cfg('subtle'), { motionLevel: 'bogus' })).toBe('subtle');
    expect(levelFrom(cfg('subtle'), { motionLevel: 'static' })).toBe('page');
    expect(levelFrom(cfg(''), {})).toBe('');
  });
  it('leaves standard alone', () => {
    const c = cfg(), p = { sections: [] };
    const r: any = applyLevel(c, p);
    expect(r.cfg).toBe(c); expect(r.page).toBe(p);
  });
  it('static switches every entrance off, also a section\'s own, without changing the saved settings', () => {
    const c = cfg('static'), sec = { id: 's', anim: { in: 'zoom' }, imgfx: { reveal: 'iris' } }, p = { sections: [sec] };
    const r: any = applyLevel(c, p);
    expect(r.cfg.motion.sectionFx.in).toBe('none');
    expect(r.cfg.motion.imageFx.reveal).toBe('none');
    expect(r.cfg.motion.textIn).toBe('none');
    expect(r.page.sections[0].anim.in).toBe('none');
    expect(r.page.sections[0].imgfx.reveal).toBe('none');
    expect(sec.anim.in).toBe('zoom');
    expect(c.motion.sectionFx.in).toBe('tilt');
  });
  it('subtle fades and shortens; cinematic slows and adds entrances', () => {
    const s: any = applyLevel(cfg('subtle'), { sections: [{ anim: { in: 'curtain', out: 'fold', duration: 2 } }] });
    expect(s.cfg.motion.sectionFx.in).toBe('fade');
    expect(s.cfg.motion.sectionFx.out).toBe('none');
    expect(s.cfg.motion.sectionFx.duration).toBe(0.6);
    expect(s.page.sections[0].anim).toEqual({ in: 'fade', out: 'none', duration: 1.2 });
    const c: any = applyLevel({ motion: { level: 'cinematic', sectionFx: { in: 'none' }, imageFx: {} } }, { sections: [] });
    expect(c.cfg.motion.sectionFx.in).toBe('rise');
    expect(c.cfg.motion.imageFx.reveal).toBe('wipe');
    expect(c.cfg.motion.sectionFx.duration).toBe(1.35);
  });
  it('keeps the longest wait in range and treats device reduced motion as static', () => {
    expect(maxWait({})).toBe(1.5);
    expect(maxWait({ motion: { maxWait: 20 } })).toBe(6);
    expect(maxWait({ motion: { maxWait: 0.1 } })).toBe(0.5);
    expect(staticNow('standard', true)).toBe(true);
    expect(staticNow('subtle', false)).toBe(false);
  });
});
