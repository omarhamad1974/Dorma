import { describe, expect, it } from 'vitest';
import { editSettings, blankEdit, editState, turnEdit, flipEdit, geometryChanged, adjustChanged, isChanged, turnedSize, ratioValue, fitCrop, moveBox, resizeBox,
  editedSize, workSize, applyAdjust, sharpen, autoEnhance, editType, editFileName, editLabel, canEditPicture, canReplacePicture, EDIT_DEFAULTS } from '../src/studio/pictureedit';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const px = (r: number, g: number, b: number, a = 255) => [r, g, b, a];
const near = (a: number, b: number, d = 0.002) => expect(Math.abs(a - b)).toBeLessThan(d);

describe('save settings', () => {
  it('fills every setting for a site that has none', () => {
    const s = editSettings({});
    expect(s.format).toBe(EDIT_DEFAULTS.format); expect(s.suffix.ar).toBe('معدّلة');
  });
  it('keeps values in range and drops unknown choices', () => {
    const s = editSettings({ pictureEdit: { format: 'gif', quality: 5 } });
    expect(s.format).toBe('same'); expect(s.quality).toBe(1);
  });
});

describe('the edit', () => {
  it('starts with nothing changed', () => {
    expect(isChanged(blankEdit())).toBe(false);
    expect(isChanged(undefined)).toBe(false);
  });
  it('keeps everything in range', () => {
    const s: Any = editState({ rot: 450, crop: { x: 0.9, y: 0.9, w: 5, h: 5 }, adj: { brightness: 900, sharpness: -4 }, ratio: 'nope' });
    expect(s.rot).toBe(90); expect(s.crop.x + s.crop.w).toBeLessThanOrEqual(1.0000001); expect(s.crop.y + s.crop.h).toBeLessThanOrEqual(1.0000001);
    expect(s.adj.brightness).toBe(100); expect(s.adj.sharpness).toBe(0); expect(s.ratio).toBe('free');
  });
  it('knows turning, flipping and cropping change the shape but enhancing does not', () => {
    expect(geometryChanged(turnEdit(blankEdit(), 1))).toBe(true);
    expect(geometryChanged(flipEdit(blankEdit(), 'h'))).toBe(true);
    expect(geometryChanged({ crop: { x: 0, y: 0, w: 0.5, h: 1 } })).toBe(true);
    const e = { adj: { brightness: 10 } };
    expect(geometryChanged(e)).toBe(false); expect(adjustChanged(e)).toBe(true); expect(isChanged(e)).toBe(true);
  });
  it('turns a quarter at a time and starts the crop again', () => {
    let s = editState({ crop: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, ratio: 'orig' });
    s = turnEdit(s, 1); expect(s.rot).toBe(90); expect(s.crop.w).toBe(1); expect(s.ratio).toBe('free');
    s = turnEdit(turnEdit(turnEdit(s, 1), 1), 1); expect(s.rot).toBe(0);
    expect(turnEdit(blankEdit(), -1).rot).toBe(270);
  });
  it('swaps width and height on a quarter turn', () => {
    expect(turnedSize(400, 300, 90)).toEqual({ w: 300, h: 400 });
    expect(turnedSize(400, 300, 180)).toEqual({ w: 400, h: 300 });
    expect(editedSize(400, 300, { rot: 90, crop: { x: 0, y: 0, w: 0.5, h: 1 } })).toEqual({ w: 150, h: 400 });
  });
});

describe('the crop box', () => {
  it('reads shapes', () => {
    near(ratioValue('16:9', 100, 100) as number, 16 / 9); near(ratioValue('orig', 400, 200) as number, 2);
    expect(ratioValue('free', 100, 100)).toBe(null);
  });
  it('fits a shape inside the box around its centre', () => {
    const b = fitCrop({ x: 0, y: 0, w: 1, h: 1 }, '1:1', 1000, 500);
    near(b.w * 1000, 500, 0.01); near(b.h * 500, 500, 0.01); near(b.x, 0.25);
    const free = fitCrop({ x: 0.1, y: 0.2, w: 0.5, h: 0.4 }, 'free', 1000, 500);
    expect(free).toEqual({ x: 0.1, y: 0.2, w: 0.5, h: 0.4 });
  });
  it('moves but never leaves the picture', () => {
    const b = moveBox({ x: 0.5, y: 0.5, w: 0.4, h: 0.4 }, 0.5, -0.9);
    near(b.x, 0.6); near(b.y, 0); near(b.w, 0.4);
  });
  it('resizes freely from a corner and stays inside', () => {
    const b = resizeBox({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'se', 0.5, 0.5, 'free', 1000, 1000);
    near(b.x, 0.2); near(b.y, 0.2); near(b.x + b.w, 1); near(b.y + b.h, 1);
  });
  it('never makes the box smaller than a few pixels', () => {
    const b = resizeBox({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'se', -0.9, -0.9, 'free', 1000, 1000);
    expect(b.w * 1000).toBeGreaterThanOrEqual(23.9); expect(b.h * 1000).toBeGreaterThanOrEqual(23.9);
  });
  it('keeps the shape while dragging a corner, with the opposite corner fixed', () => {
    const start = { x: 0.1, y: 0.1, w: 0.4, h: 0.4 };                       // square on a square picture
    const b = resizeBox(start, 'se', 0.2, 0.05, '1:1', 1000, 1000);
    near(b.x, 0.1); near(b.y, 0.1); near((b.w * 1000) / (b.h * 1000), 1, 0.001); expect(b.w).toBeGreaterThan(0.4);
    const nw = resizeBox(start, 'nw', -0.05, -0.05, '1:1', 1000, 1000);
    near(nw.x + nw.w, 0.5); near(nw.y + nw.h, 0.5); near(nw.w, nw.h);
  });
  it('keeps the shape on a wide picture and in bounds', () => {
    const b = resizeBox({ x: 0.3, y: 0.3, w: 0.3, h: 0.4 }, 'se', 0.9, 0.9, '16:9', 1600, 900);
    near((b.w * 1600) / (b.h * 900), 16 / 9, 0.01); expect(b.x + b.w).toBeLessThanOrEqual(1.0001); expect(b.y + b.h).toBeLessThanOrEqual(1.0001);
  });
  it('keeps the shape from a side handle, around the centre', () => {
    const start = { x: 0.3, y: 0.3, w: 0.4, h: 0.4 };
    const b = resizeBox(start, 'e', 0.1, 0, '1:1', 1000, 1000);
    near(b.w, 0.5); near(b.h, 0.5); near(b.y, 0.25);
    const t = resizeBox(start, 's', 0, 0.1, '1:1', 1000, 1000);
    near(t.h, 0.5); near(t.w, 0.5); near(t.x, 0.25);
  });
});

describe('working size', () => {
  it('shrinks big photos and never enlarges small ones', () => {
    expect(workSize(8000, 6000)).toEqual({ w: 4000, h: 3000 });
    expect(workSize(300, 200)).toEqual({ w: 300, h: 200 });
    const w = workSize(4000, 4000); expect(w.w * w.h).toBeLessThanOrEqual(12e6 + 8000);
  });
});

describe('enhance', () => {
  it('does nothing at zero', () => {
    const d = [...px(10, 120, 250)]; applyAdjust(d, {}); expect(d).toEqual(px(10, 120, 250));
  });
  it('brightens and darkens, staying in 0–255', () => {
    const up = [...px(100, 100, 100), ...px(250, 250, 250)]; applyAdjust(up, { brightness: 50 });
    expect(up[0]).toBeGreaterThan(100); expect(up[4]).toBe(255);
    const dn = [...px(100, 100, 100), ...px(5, 5, 5)]; applyAdjust(dn, { brightness: -50 });
    expect(dn[0]).toBeLessThan(100); expect(dn[4]).toBe(0);
  });
  it('contrast pushes darks darker and lights lighter', () => {
    const d = [...px(60, 60, 60), ...px(200, 200, 200)]; applyAdjust(d, { contrast: 50 });
    expect(d[0]).toBeLessThan(60); expect(d[4]).toBeGreaterThan(200);
  });
  it('colour strength: -100 is grey, + makes colours stronger', () => {
    const g = [...px(200, 50, 50)]; applyAdjust(g, { saturation: -100 });
    expect(Math.abs(g[0] - g[1])).toBeLessThanOrEqual(1); expect(Math.abs(g[1] - g[2])).toBeLessThanOrEqual(1);
    const s = [...px(200, 100, 100)]; applyAdjust(s, { saturation: 50 }); expect(s[0] - s[1]).toBeGreaterThan(100);
  });
  it('warmth moves red up and blue down, and cooler does the reverse', () => {
    const w = [...px(100, 100, 100)]; applyAdjust(w, { warmth: 50 }); expect(w[0]).toBeGreaterThan(100); expect(w[2]).toBeLessThan(100);
    const c = [...px(100, 100, 100)]; applyAdjust(c, { warmth: -50 }); expect(c[0]).toBeLessThan(100); expect(c[2]).toBeGreaterThan(100);
  });
  it('never touches see-through', () => {
    const d = [...px(100, 100, 100, 77)]; applyAdjust(d, { brightness: 80, contrast: 40 }); expect(d[3]).toBe(77);
  });
  it('sharpening raises an edge and leaves a flat area alone', () => {
    const W = 5, H = 5, flat: number[] = []; for (let i = 0; i < W * H; i++) flat.push(...px(100, 100, 100));
    const f = flat.slice(); sharpen(f, W, H, 80); expect(f).toEqual(flat);
    const e = flat.slice(); for (let y = 0; y < H; y++) for (let x = 3; x < W; x++) { const i = (y * W + x) * 4; e[i] = e[i + 1] = e[i + 2] = 200; }
    const before = e.slice(); sharpen(e, W, H, 100);
    const lightSide = (2 * W + 3) * 4, darkSide = (2 * W + 2) * 4;
    expect(e[lightSide]).toBeGreaterThan(before[lightSide]); expect(e[darkSide]).toBeLessThan(before[darkSide]);
  });
  it('auto enhance adds contrast to a flat picture and lightens a dark one', () => {
    const flat: number[] = []; for (let i = 0; i < 400; i++) { const v = 100 + (i % 10); flat.push(...px(v, v, v)); }
    const a: any = autoEnhance(flat); expect(a.contrast).toBeGreaterThan(20);
    const dark: number[] = []; for (let i = 0; i < 400; i++) { const v = (i % 100) * 0.6; dark.push(...px(v, v, v)); }
    expect((autoEnhance(dark) as any).brightness).toBeGreaterThan(10);
    const bright: number[] = []; for (let i = 0; i < 400; i++) { const v = 150 + (i % 100) * 1; bright.push(...px(v, v, v)); }
    expect((autoEnhance(bright) as any).brightness).toBeLessThan(0);
  });
  it('auto enhance on an empty picture is a gentle default', () => {
    const a: any = autoEnhance([]); expect(a.contrast).toBe(0); expect(a.sharpness).toBe(25);
  });
});

describe('the copy', () => {
  it('picks the type', () => {
    const s = editSettings({});
    expect(editType('image/png', s)).toBe('image/png'); expect(editType('image/gif', s)).toBe('image/jpeg');
    expect(editType('image/png', { ...s, format: 'webp' })).toBe('image/webp');
  });
  it('names the file and the Library item', () => {
    expect(editFileName('Printing Press.JPG', 'image/webp')).toBe('printing-press-edit.webp');
    expect(editFileName('', 'image/png')).toBe('picture-edit.png');
    const s = editSettings({});
    expect(editLabel('Printing press', s)).toBe('Printing press · edited');
    expect(editLabel('مطبعة', s, 'ar')).toBe('مطبعة · معدّلة');
    expect(editLabel('X', { ...s, suffix: { en: '', ar: '' } })).toBe('X');
  });
  it('edits pictures and scenes, replaces only what this Library stores itself', () => {
    expect(canEditPicture({ kind: 'image' })).toBe(true); expect(canEditPicture({ kind: 'scene' })).toBe(true);
    expect(canEditPicture({ kind: 'video' })).toBe(false); expect(canEditPicture({ kind: 'image', embed: true })).toBe(false);
    expect(canReplacePicture({ kind: 'image', assetId: 'a/b.jpg' })).toBe(true);
    expect(canReplacePicture({ kind: 'image', path: 'x.jpg' })).toBe(false);
    expect(canReplacePicture({ kind: 'image', assetId: 'a', ext: 'https://x' })).toBe(false);
    expect(canReplacePicture({ kind: 'scene' })).toBe(false);
  });
});
