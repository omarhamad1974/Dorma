import { describe, it, expect } from 'vitest';
import { driftAt, fillObjects, moveAt, objectFor, objectSettings, onStage, poseFor } from '../src/studio/carouselobject';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const set = (o: Any = {}): Any => objectSettings({ object: 'one', ...o });
const cfg: Any = { media: [{ id: 'm1', kind: 'model', label: 'Mine' }, { id: 'pic', kind: 'image' }],
  categories: [{ id: 'co', kind: 'service', label: 'Dorma' }, { id: 'print', parent: 'co', label: 'Offset printing' }, { id: 'own', parent: 'co', label: 'Odd', model: 'm1' }] };

describe('The 3D object of a hero carousel (carouselobject.js)', () => {
  it('older carousels have none, and settings are cleaned', () => {
    expect(objectSettings({})).toBeNull(); expect(objectSettings({ object: 'nonsense' })).toBeNull();
    expect(set({ objSize: 9, objBg: 'red', objBehind: 'x' })).toMatchObject({ mode: 'one', size: 1.6, bg: '', behind: '', phones: true });
  });
  it('picks the object: the carousel, the slide, or the service of the step', () => {
    expect(objectFor(cfg, { object: 'one' }, {}).m.path).toContain('megaphone');
    expect(objectFor(cfg, { object: 'one', objModel: 'm1' }, { model: '' }).m.id).toBe('m1');
    expect(objectFor(cfg, { object: 'one', objModel: 'pic' }, {}).m.path).toContain('megaphone');
    const model = (sec: Any, scene: Any = null) => { const f = fillObjects(cfg, sec); return objectFor(cfg, f, f.slides[0], scene).m; };
    expect(model({ object: 'slide', slides: [{ _cat: 'own' }] }).id).toBe('m1');
    expect(model({ object: 'slide', slides: [{ title: { en: 'Social media', ar: 'السوشيال' } }] }).path).toContain('phone');
    expect(model({ object: 'step', slides: [{ _cat: 'print' }] }, { service: 'own' }).id).toBe('m1');
    expect(model({ object: 'slide', slides: [{ _cat: 'print' }] }, { service: 'own' }).path).toContain('paper-bag');
    expect(fillObjects(cfg, { object: 'one', slides: [] })._models).toBeUndefined();
  });
  it('stands opposite the words, and typed values win one by one', () => {
    expect(poseFor(set(), {}, -1, 0).x).toBeGreaterThan(0.2); expect(poseFor(set(), {}, -1, 0, 'end').x).toBeLessThan(-0.2); expect(poseFor(set(), {}, -1, 0, 'center').x).toBe(0);
    expect(poseFor(set(), {}, 0, 1)).not.toEqual(poseFor(set(), {}, -1, 0));
    const p = poseFor(set(), { poses: [{ turn: '' }, { turn: 90, x: 0 }] }, 0, 1); expect(p.turn).toBe(90); expect(p.x).toBe(0); expect(p.tilt).toBe(poseFor(set(), {}, 0, 1).tilt);
  });
  it('knows where it is at any moment of a change', () => {
    const a = poseFor(set(), {}, -1, 0), b = poseFor(set(), {}, 0, 1);
    expect(moveAt(a, b, 0).pose.turn).toBeCloseTo(a.turn); expect(moveAt(a, b, 1).pose).toEqual(b);
    expect(moveAt(a, b, 0.2, { swap: true }).old).toBe(true); expect(moveAt(a, b, 0.6, { swap: true }).old).toBe(false);
    expect(moveAt(null, b, 0).pose.x).toBeGreaterThan(0.8);
    expect(moveAt(a, b, 0.999, { slide: true }).pose.turn).toBeCloseTo(b.turn + 360, 0);
    expect(moveAt(a, b, 0.999, { slide: true, move: 'calm' }).pose.turn).toBeCloseTo(b.turn, 0);
  });
  it('is mirrored in Arabic and stands above the words on phones', () => {
    const p = poseFor(set(), {}, -1, 0), v = { w: 4, h: 2 };
    expect(onStage(p, v, { rtl: true }).x).toBeCloseTo(-onStage(p, v).x); expect(onStage(p, { w: 1, h: 2 }, { phone: true }).y).toBeGreaterThan(0.3);
    expect(driftAt(0).turn).toBe(0);
  });
});
