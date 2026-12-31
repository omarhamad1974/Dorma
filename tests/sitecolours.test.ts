import { describe, it, expect } from 'vitest';
import { toSiteColours } from '../src/studio/sitecolours.js';
import { styleColours, ownStyleColours } from '../src/studio/stylekit.js';
import { objectSettings, onStage } from '../src/studio/carouselobject.js';
import { stageSettings, MODEL_BOX_FIELDS } from '../src/studio/modelsections.js';
import { turn3dSettings } from '../src/studio/turn3d.js';
import { newBox, placeFor } from '../src/studio/freelayout.js';
import { normalize, mediaUsage } from '../src/studio/data.js';

const cfg: any = { theme: {}, pages: [], modals: [] };
const section = (sec: any) => toSiteColours(cfg, { kind: 'section', sec } as any).n;

describe('use my site colours', () => {
  it('empties the colours of a section and keeps everything else', () => {
    const s: any = { id: 'a', type: 'cards', title: 'T', style: { kind: 'solid', custom: true, bg: '#123456', bgAlpha: 0.2, accent: '#ff0000', titleSize: '1.4', pad: 1.3 },
      bgfx: { type: 'grid', color: '#00ff00' }, shapeColor: '#111111', freshPaint: 'orange', fresh: 'solid', cardBg: { color: '#222222' }, anim: { in: 'rise' },
      items: [{ title: 'x', headIconColor: '#333333', cardBg: { color: '#444444', media: 'p1' }, imageOverlay: { mode: 'solid', c1: '#f0f' } }] };
    expect(section(s)).toBe(9);
    expect(s.style).toEqual({ kind: 'solid', custom: true, titleSize: '1.4', pad: 1.3 });
    expect(s.bgfx).toEqual({ type: 'grid', color: '' });
    expect(s).toMatchObject({ title: 'T', freshPaint: '', fresh: 'solid', anim: { in: 'rise' } });
    expect(s.cardBg).toBeUndefined();
    expect(s.items[0].cardBg).toEqual({ color: '', media: 'p1' });
    expect(s.items[0].imageOverlay).toEqual({ mode: 'default' });
    expect(section(s)).toBe(0);
  });
  it('a Da Vinci layout: shapes and words follow the site', () => {
    const s: any = { type: 'freeLayout', style: { custom: true, bg: '#0072bc', bgAlpha: 1, tone: 'auto' }, boxes: [{ kind: 'shape', color: '#abcdef', opacity: 0.4 }, { kind: 'text', text: 'Hi', color: '' }] };
    expect(section(s)).toBe(2); expect(s.boxes[0]).toEqual({ kind: 'shape', color: '', opacity: 0.4 }); expect(s.style.bg).toBeUndefined();
  });
  it('carousel slides with their own look', () => {
    const s: any = { type: 'heroCarousel', look: { custom: true, title: '#eeeeee', intensity: 0.4 }, slides: [{ title: 'a', look: { custom: true, accent: '#ff00ff' } }] };
    expect(section(s)).toBe(2); expect(s.look).toEqual({ custom: true, intensity: 0.4 }); expect(s.slides[0].look.accent).toBeUndefined();
  });
  it('a page: its header, its sections, linked saved sections left alone', () => {
    const page: any = { header: { custom: true, bg: '#000000' }, backdrop: { kind: 'dots', color: '#ff0000' }, sections: [{ type: 'about', style: { custom: true, title: '#123123' } }, { type: 'block', blockId: 'x' }] };
    expect(toSiteColours(cfg, { kind: 'page', page } as any)).toEqual({ n: 3, linked: 1 });
    expect(page.backdrop.kind).toBe('dots');
  });
  it('a site style can follow the site only', () => {
    const theme: any = { accent: '#ffcb08', ink: '#002a52', heading: '', light: { heading: '#0072bc' }, wall: { pop: '#ff0000' }, press: {} };
    expect(ownStyleColours(theme, 'wall')).toBe(true); expect(ownStyleColours(theme, 'press')).toBe(false);
    expect(styleColours(theme, 'wall')).toMatchObject({ pop: '#ff0000', extra: '#ed0677' });
    theme.wall.site = true; theme.screen = { site: true };
    expect(styleColours(theme, 'wall')).toMatchObject({ pop: '#ffcb08', extra: '#0072bc' });
    expect(styleColours(theme, 'screen').deep).toBe('#002a52'); expect(ownStyleColours(theme, 'wall')).toBe(false);
  });
});

describe('3D models: size on phones, a box in a Free layout', () => {
  it('empty follows the computer size', () => {
    expect(stageSettings({ size: 1.2 }).sizePhone).toBe(0); expect(stageSettings({ size: 1.2, sizePhone: 0.7 }).sizePhone).toBe(0.7);
    expect(turn3dSettings({ sizePhone: '' }).sizePhone).toBe(0); expect(turn3dSettings({ sizePhone: 0.6 }).sizePhone).toBe(0.6);
    expect(objectSettings({ object: 'one', objSizePhone: 0.8 })!.sizePhone).toBe(0.8);
    const pose = { x: 0.2, y: 0.05, k: 0.34, turn: 0, tilt: 0 }, v = { w: 4, h: 8 };
    expect(onStage(pose, v, { phone: true, grow: 0.5 }).k).toBeCloseTo(onStage(pose, v, { phone: true }).k / 2);
    expect(onStage(pose, v, { grow: 0.5 }).k).toBe(onStage(pose, v, {}).k);
  });
  it('a model box has room on phones and counts as used in the Library', () => {
    const b: any = newBox('model', [], (p: string) => p + '1'); expect(b.kind).toBe('model'); expect(b.model).toContain('.glb');
    expect(placeFor(b, 'phone', [b])).toMatchObject({ w: 4, h: 6 });
    expect(MODEL_BOX_FIELDS.map((f: any) => f[0])).toEqual(expect.arrayContaining(['model', 'skins', 'size', 'sizePhone', 'start']));
    const c: any = normalize({}); c.media.push({ id: 'mm', kind: 'model', path: 'x.glb' }); b.model = 'mm'; c.pages[0].sections.push({ id: 'fl', type: 'freeLayout', boxes: [b] });
    expect(mediaUsage(c).has('mm')).toBe(true);
  });
});
