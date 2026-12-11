import { describe, it, expect } from 'vitest';
import { smoothOptions, textInMode, shapesFor, screenSide, linePath, SHAPE_PATHS, sliderOptions, viewerFor, viewerItems, isLottieName, looksLottie, lottieSettings, hero3dSettings, hero3dOk, SHAPE_DEFAULTS } from '../src/studio/motionlibs';
import { normalize, SECTION_TYPES as ST0, SECTION_BLANK as SB0, OPT as OPT0 } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const SECTION_TYPES: Any = ST0, SECTION_BLANK: Any = SB0, OPT: Any = OPT0;

describe('smooth scrolling', () => {
  it('is off by default and for visitors who ask for less motion', () => {
    expect(smoothOptions(normalize(null))).toBeNull();
    expect(smoothOptions({ motion: { smooth: 'soft' } }, { reduce: true })).toBeNull();
  });
  it('glides longer when stronger, and stays off on phones unless asked', () => {
    const soft = smoothOptions({ motion: { smooth: 'soft' } }), strong = smoothOptions({ motion: { smooth: 'strong' } });
    expect(soft && strong && strong.lerp < soft.lerp).toBe(true);
    expect(smoothOptions({ motion: { smooth: 'medium' } }, { phone: true })).toBeNull();
    expect(smoothOptions({ motion: { smooth: 'medium', smoothPhones: true } }, { phone: true })?.syncTouch).toBe(true);
    expect(smoothOptions({ motion: { smooth: 'nonsense' } })).toBeNull();
  });
});

describe('paragraphs arriving', () => {
  it('falls back to all at once', () => {
    expect(textInMode({ motion: { textIn: 'lines' } })).toBe('lines');
    expect(textInMode({ motion: { textIn: 'chars' } })).toBe('none');
    expect(textInMode(normalize(null))).toBe('none');
  });
});

describe('moving shapes and lines', () => {
  it('follows the site default unless the section sets its own', () => {
    const cfg = { theme: { sections: { ...SHAPE_DEFAULTS, shape: 'blob', line: 'wave', shapeSize: 500 } } };
    expect(shapesFor(cfg, {})).toMatchObject({ shape: 'blob', line: 'wave', size: 500 });
    expect(shapesFor(cfg, { shape: 'none', shapeSize: '' })).toMatchObject({ shape: 'none', line: 'wave', size: 500 });
    expect(shapesFor(cfg, { shape: 'bogus' }).shape).toBe('none');
    expect(shapesFor(normalize(null), {})).toMatchObject({ shape: 'none', line: 'none' });
  });
  it('mirrors start and end on Arabic pages', () => {
    expect(screenSide('end', false)).toBe('right');
    expect(screenSide('end', true)).toBe('left');
    expect(screenSide('start', true)).toBe('right');
    expect(screenSide('center', true)).toBe('center');
  });
  it('draws a line for every kind and has at least two shapes to morph between', () => {
    ['wave', 'loop', 'zigzag'].forEach((k) => expect(linePath(k)).toMatch(/^M[\d.]+ 0/));
    Object.values(SHAPE_PATHS).forEach((list) => expect(list.length).toBeGreaterThan(1));
  });
});

describe('3D slider', () => {
  it('runs right to left in Arabic and loops only with enough slides', () => {
    expect(sliderOptions({ effect: 'cube', loop: true }, { rtl: true, count: 4 })).toMatchObject({ rtl: true, loop: true, slidesPerView: 1 });
    expect(sliderOptions({ effect: 'cube', loop: true }, { count: 1 }).loop).toBe(false);
    expect(sliderOptions({ effect: 'cards', loop: true }, { count: 9 }).loop).toBe(false); // the card stack can't loop
  });
  it('does not move by itself for visitors who ask for less motion', () => {
    expect(sliderOptions({ auto: 4 }).autoplay).toMatchObject({ delay: 4000 });
    expect(sliderOptions({ auto: 4 }, { reduce: true }).autoplay).toBe(false);
    expect(sliderOptions({ auto: 0 }).autoplay).toBe(false);
  });
  it('shows several pictures side by side only with the Slide effect', () => {
    const o: Any = sliderOptions({ effect: 'slide', perView: 4 });
    expect(o.breakpoints?.[1024].slidesPerView).toBe(4);
    expect(sliderOptions({ effect: 'unknown' }).effect).toBe('coverflow');
  });
});

describe('photo viewer', () => {
  it('defaults to the zoom viewer and keeps known sizes', () => {
    expect(viewerFor(normalize(null)).kind).toBe('zoom');
    expect(viewerFor({ motion: { viewer: 'simple' } }).kind).toBe('simple');
    const [a, b] = viewerItems([{ src: 'a.jpg', w: 800, h: 600 }, { src: 'b.jpg' }, { src: '' }]);
    expect(a).toMatchObject({ width: 800, height: 600, known: true });
    expect(b).toMatchObject({ known: false });
    expect(viewerItems([{ src: '' }])).toEqual([]);
  });
});

describe('Lottie', () => {
  it('recognises Lottie files', () => {
    expect(isLottieName('Hello.JSON')).toBe(true);
    expect(isLottieName('https://x.test/a.json?v=2')).toBe(true);
    expect(isLottieName('photo.jpg')).toBe(false);
    expect(looksLottie({ v: '5.7', fr: 30, w: 512, h: 512, layers: [] })).toBe(true);
    expect(looksLottie({ name: 'not an animation' })).toBe(false);
  });
  it('keeps settings in range', () => {
    expect(lottieSettings({ play: 'scroll', speed: 99, size: 5 })).toMatchObject({ play: 'scroll', speed: 4, size: 40 });
    expect(lottieSettings({ play: 'jump' }).play).toBe('loop');
  });
});

describe('3D hero', () => {
  it('falls back to the still picture when WebGL, motion or data is short', () => {
    expect(hero3dOk({ webgl: true })).toBe(true);
    expect(hero3dOk({ webgl: false })).toBe(false);
    expect(hero3dOk({ webgl: true, reduce: true })).toBe(false);
    expect(hero3dOk({ webgl: true, saveData: true })).toBe(false);
    expect(hero3dSettings({ effect: 'cmyk', strength: 9, height: 'huge' })).toMatchObject({ effect: 'cmyk', strength: 3, height: 'tall' });
  });
});

describe('studio settings', () => {
  it('has the new section types with blanks, and the new option lists', () => {
    ['slider3d', 'lottie', 'hero3d'].forEach((k) => { expect(SECTION_TYPES[k]).toBeTruthy(); expect(typeof SECTION_BLANK[k]).toBe('function'); });
    expect(SECTION_BLANK.slider3d()).not.toBe(SECTION_BLANK.slider3d()); // a fresh copy each time
    ['smoothFeels', 'textIn', 'shapeKinds', 'lineKinds', 'viewerKinds', 'slider3dEffects', 'lottiePlay', 'hero3dEffects'].forEach((k) => expect(Array.isArray(OPT[k])).toBe(true));
    expect(OPT.titleReveal.some((o: Any) => o[0] === 'lines')).toBe(true);
  });
  it('fills the new defaults into older saves', () => {
    const cfg = normalize({ motion: { speed: 1 }, theme: { sections: { pad: 1 } } });
    expect(cfg.motion).toMatchObject({ smooth: 'off', textIn: 'none', viewer: 'zoom' });
    expect(shapesFor(cfg, {})).toMatchObject({ shape: 'none', line: 'none' }); // the site reads them with defaults
  });
});
