import { describe, expect, it } from 'vitest';
import { watermarkSettings, logoBox, tilePoints, pickLogo, lightness, wmType, wmFileName, wmLabel, wmCanvasSize, canWatermark, WM_DEFAULTS } from '../src/studio/watermark';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe('watermark settings', () => {
  it('fills every setting for a site that has none', () => {
    const s = watermarkSettings({});
    expect(s.spot).toBe(WM_DEFAULTS.spot);
    expect(s.suffix.ar).toBe('مع الشعار');
  });
  it('keeps values in range and drops unknown choices', () => {
    const s = watermarkSettings({ watermark: { size: 500, opacity: 0, spot: 'nowhere', format: 'gif', logo: 'lv-1' } });
    expect(s.size).toBe(80); expect(s.opacity).toBe(0.1); expect(s.spot).toBe('br'); expect(s.format).toBe('same'); expect(s.logo).toBe('lv-1');
  });
});

describe('where the logo goes', () => {
  const s: Any = { ...watermarkSettings({}), size: 20, margin: 5 };
  it('sits in the bottom right corner with the gap', () => {
    const b = logoBox(1000, 800, 4, { ...s, spot: 'br' });
    expect(b.w).toBe(160); expect(b.h).toBe(40);
    expect(b.x).toBe(1000 - 40 - 160); expect(b.y).toBe(800 - 40 - 40);
  });
  it('mirrors left and right for Arabic', () => {
    const b = logoBox(1000, 800, 4, { ...s, spot: 'br' }, { rtl: true });
    expect(b.x).toBe(40);
  });
  it('centres for the middle and never gets wider than the picture', () => {
    const b = logoBox(200, 1000, 0.5, { ...s, spot: 'mc', size: 80 });
    expect(b.w).toBeLessThanOrEqual(200); expect(b.x).toBe(Math.round((200 - b.w) / 2));
  });
  it('covers the whole picture when repeated', () => {
    const pts = tilePoints(1000, 600, 100, 25, { ...s, gap: 2 });
    expect(pts.length).toBeGreaterThan(10);
    expect(pts.some((p: Any) => p.x < 100 && p.y < 100)).toBe(true);
    expect(pts.some((p: Any) => p.x > 900 && p.y > 500)).toBe(true);
  });
});

describe('which logo and file', () => {
  it('uses the colour logo on light pictures and white on dark', () => {
    expect(pickLogo('auto', 0.9)).toBe('colour');
    expect(pickLogo('auto', 0.2)).toBe('white');
    expect(pickLogo('white', 0.9)).toBe('white');
    expect(pickLogo('lv-1', 0.9)).toBe('lv-1');
  });
  it('reads lightness from pixels', () => {
    const white = new Uint8ClampedArray(64).fill(255), black = new Uint8ClampedArray(64); for (let i = 3; i < 64; i += 4) black[i] = 255;
    expect(lightness(white)).toBeCloseTo(1); expect(lightness(black)).toBe(0);
  });
  it('picks the file type and a readable name', () => {
    expect(wmType('image/png', { format: 'same' } as Any)).toBe('image/png');
    expect(wmType('image/gif', { format: 'same' } as Any)).toBe('image/jpeg');
    expect(wmType('image/png', { format: 'webp' } as Any)).toBe('image/webp');
    expect(wmFileName('Printing Press.JPG', 'image/webp')).toBe('printing-press-logo.webp');
    expect(wmLabel('Printing press', watermarkSettings({}))).toBe('Printing press · with logo');
    expect(wmLabel('مطبعة', watermarkSettings({}), 'ar')).toBe('مطبعة · مع الشعار');
  });
  it('caps huge pictures and only takes pictures and scenes', () => {
    expect(wmCanvasSize(8000, 4000)).toEqual({ w: 4000, h: 2000 });
    expect(wmCanvasSize(1200, 800)).toEqual({ w: 1200, h: 800 });
    expect(canWatermark({ kind: 'image' })).toBe(true);
    expect(canWatermark({ kind: 'scene' })).toBe(true);
    expect(canWatermark({ kind: 'video' })).toBe(false);
    expect(canWatermark({ kind: 'image', embed: { provider: 'youtube' } })).toBe(false);
  });
});
