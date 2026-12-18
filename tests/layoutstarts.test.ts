import { describe, it, expect } from 'vitest';
import { LAYOUT_DESIGNS, designBoxes, designSection } from '../src/studio/layoutstarts.js';
import { layoutFor, placeFor, offPhones, SHAPE_IDS, FRAME_IDS, CHIPS, clampPlace } from '../src/studio/freelayout.js';
import { TEMPLATES, sectionFromTemplate } from '../src/studio/blocks.js';

let n = 0; const uid = (p: string) => p + '-' + (++n);
const words = (v: any) => (v && typeof v === 'object' ? [v.en, v.ar] : []);

describe('ready Free layout designs', () => {
  it('every design has boxes, unique ids and places inside the grid', () => {
    LAYOUT_DESIGNS.forEach(([id]) => {
      const boxes: any[] = designBoxes(id, uid);
      expect(boxes.length).toBeGreaterThan(3);
      expect(new Set(boxes.map((b) => b.id)).size).toBe(boxes.length);
      boxes.forEach((b) => { expect(clampPlace(b.at.desk, 12)).toEqual(b.at.desk); if (b.at.phone) expect(clampPlace(b.at.phone, 4)).toEqual(b.at.phone); });
    });
  });
  it('words are in English and Arabic', () => {
    LAYOUT_DESIGNS.forEach(([id]) => designBoxes(id, uid).forEach((b: any) => {
      if (b.kind === 'text') words(b.text).forEach((w) => expect(String(w || '').trim()).not.toBe(''));
      if (b.kind === 'button') words(b.button.label).forEach((w) => expect(String(w || '').trim()).not.toBe(''));
    }));
  });
  it('uses known shapes, frames and chips only', () => {
    const chips = CHIPS.map((c) => c[0]);
    LAYOUT_DESIGNS.forEach(([id]) => designBoxes(id, uid).forEach((b: any) => {
      if (b.kind === 'shape') expect(SHAPE_IDS).toContain(b.shape);
      if (b.kind === 'picture' && b.frame) expect(FRAME_IDS).toContain(b.frame);
      if (b.chip) expect(chips).toContain(b.chip);
    }));
  });
  it('comes with its own phone version: every box shown on phones has a phone place', () => {
    LAYOUT_DESIGNS.forEach(([id]) => {
      const boxes: any[] = designBoxes(id, uid);
      boxes.forEach((b) => { if (!offPhones(b)) expect(b.at.phone, id + ' ' + b.kind).toBeTruthy(); });
      layoutFor(boxes, 'phone').forEach(({ p }: any) => expect(p.c + p.w - 1).toBeLessThanOrEqual(4));
    });
  });
  it('small decorative pictures stay off phones unless placed there', () => {
    const b: any = { kind: 'picture', decor: true, at: { desk: { c: 1, r: 1, w: 1, h: 1 } } };
    expect(offPhones(b)).toBe(true);
    expect(placeFor(b, 'phone', [b])).toBeNull();
    expect(offPhones({ ...b, phoneHide: false })).toBe(false);
  });
  it('a design section brings its own settings', () => {
    const s: any = designSection('cta-cutout', uid);
    expect(s.style.bg).toBe('#0072bc');
    expect(s.boxes.length).toBeGreaterThan(3);
    expect(designSection('nope', uid)).toBeNull();
    expect(designBoxes('nope', uid)).toEqual([]);
  });
  it('appears in the template gallery, with the dark hero carousel', () => {
    LAYOUT_DESIGNS.forEach(([id]) => {
      const sec: any = sectionFromTemplate('fl-' + id);
      expect(sec.type).toBe('freeLayout'); expect(sec.boxes.length).toBeGreaterThan(3);
    });
    const hc: any = sectionFromTemplate('hero-circle-dark');
    expect(hc.layout).toBe('side'); expect(hc.counter).toBe('bars'); expect(hc.slides.length).toBe(3);
    expect(TEMPLATES.filter((t: any) => t.id.startsWith('fl-')).length).toBe(LAYOUT_DESIGNS.length);
  });
});
