import { describe, expect, it } from 'vitest';
import { copies, frameAt, glbIssue, hasObject, isModelName, poseAt, stillOf, stopBlank, turn3dBlank, turn3dOk, turn3dSettings, turnPlan } from '../src/studio/turn3d';
import { SECTION_BLANK, SECTION_TYPES } from '../src/studio/data';
import { inTypeGroup } from '../src/studio/libkinds';
import { uploadAccept, uploadKind } from '../src/studio/deviceupload';

const S = (o: any = {}) => turn3dSettings({ ...turn3dBlank(), ...o });
const stop = (o: any = {}) => ({ ...stopBlank(), ...o });
/** a .glb with this JSON inside */
const glb = (j: any) => { const t = new TextEncoder().encode(JSON.stringify(j)), b = new ArrayBuffer(20 + t.length), v = new DataView(b); v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, b.byteLength, true); v.setUint32(12, t.length, true); v.setUint32(16, 0x4e4f534a, true); new Uint8Array(b, 20).set(t); return b; };

describe('3D object on scroll', () => {
  it('is a section type whose blank is complete', () => {
    expect(SECTION_TYPES.turn3d.fields.length).toBeGreaterThan(10);
    expect(SECTION_BLANK.turn3d().stops).toHaveLength(3);
  });
  it('cleans settings and leaves hidden stops out', () => {
    const s = S({ kind: 'rocket', turns: 99, color: 'red', stops: [stop({ hidden: true }), stop({ side: 'up', zoom: 9 })] });
    expect(s).toMatchObject({ kind: 'box', turns: 5, color: '#f3f1ea' }); expect(s.stops).toHaveLength(1); expect(s.stops[0]).toMatchObject({ side: 'start', zoom: 1.8 });
    expect(turn3dSettings({}).stops).toHaveLength(1);
  });
  it('turns evenly, always forwards, and stops on the side asked for', () => {
    expect(turnPlan([stop(), stop(), stop()], { start: -20, turns: 1 })).toEqual([-20, 160, 340]);
    const p = turnPlan([stop({ face: 'front' }), stop({ face: 'back' }), stop({ face: 'front' }), stop({ face: 'side' })], { start: 0, turns: 1 });
    expect(p.map((a) => ((a % 360) + 360) % 360)).toEqual([0, 180, 0, 90]);
    p.forEach((a, i) => { if (i) expect(a).toBeGreaterThan(p[i - 1]); });
    const still = turnPlan([stop({ face: 'front' }), stop({ face: 'front' })], { turns: 0 }); expect(still[1]).toBe(360);
  });
  it('gives one stop a whole turn', () => {
    expect(turnPlan([stop()], { start: 10, turns: 1 })).toEqual([10, 370]);
    expect(poseAt(S({ stops: [stop()], start: 0 }), 0.5).turn).toBe(180);
  });
  it('stands opposite the words and is exactly in place at each stop', () => {
    const s = S({ start: 0, turns: 1, stops: [stop(), stop({ side: 'end', zoom: 1.5 }), stop({ side: 'center' })] });
    expect(poseAt(s, 0)).toMatchObject({ side: 1, zoom: 1, turn: 0, under: 0 });
    expect(poseAt(s, 0.5)).toMatchObject({ side: -1, zoom: 1.5, turn: 180 });
    expect(poseAt(s, 1)).toMatchObject({ side: 0, turn: 360, under: 1 });
    expect(poseAt(s, 0.25).under).toBe(0);
    let last = -1; for (let i = 0; i <= 50; i++) { const t = poseAt(s, i / 50).turn; expect(t).toBeGreaterThan(last); last = t; }
  });
  it('picks video frames for any angle', () => {
    expect([0, 90, 360, -90, 359.9].map((a) => frameAt(a, 48))).toEqual([0, 12, 0, 36, 0]);
  });
  it('repeats artwork round a can instead of stretching it', () => {
    expect(copies(2, 2)).toBe(1); expect(copies(0.7, 2)).toBe(3); expect(copies(9, 2)).toBe(1);
  });
  it('falls back to a still picture', () => {
    expect(turn3dOk({ webgl: true })).toBe(true);
    expect(turn3dOk({ webgl: false })).toBe(false); expect(turn3dOk({ webgl: false, kind: 'video' })).toBe(true);
    expect(turn3dOk({ webgl: true, reduce: true })).toBe(false); expect(turn3dOk({ webgl: true, phone: true, phones: false })).toBe(false);
    expect(stillOf({ kind: 'box', art: 'a' })).toBe('a'); expect(stillOf({ kind: 'model', art: 'a' })).toBe(''); expect(stillOf({ kind: 'model', still: 's' })).toBe('s');
    expect(hasObject({ kind: 'video' })).toBe(false); expect(hasObject({ kind: 'mug' })).toBe(true);
  });
  it('checks a .glb before it goes up', () => {
    expect(glbIssue(new ArrayBuffer(4))).toMatch(/not a .glb/);
    expect(glbIssue(glb({ meshes: [{}] }))).toBe('');
    expect(glbIssue(glb({ meshes: [] }))).toMatch(/no object/);
    expect(glbIssue(glb({ meshes: [{}], extensionsRequired: ['KHR_draco_mesh_compression'] }))).toMatch(/compress/);
    expect(glbIssue(glb({ meshes: [{}], images: [{ uri: 'a.png' }] }))).toMatch(/other files/);
    expect(isModelName('Bottle.GLB')).toBe(true);
    expect(uploadKind({ name: 'a.glb', type: '' }, ['model'])).toBe('model'); expect(uploadKind({ name: 'a.glb', type: '' }, ['image'])).toBe('');
    expect(uploadAccept(['model'])).toContain('.glb'); expect(inTypeGroup({ kind: 'model' }, 'model')).toBe(true);
  });
});

describe('how a model stands', () => {
  it('stands up only one that lies flat, unless told otherwise', async () => {
    const { standAngle } = await import('../src/studio/turn3d.js');
    expect(standAngle('', [342, 14, 210])).toBe(90);
    expect(standAngle('', [60, 200, 60])).toBe(0);
    expect(standAngle('', [300, 150, 200])).toBe(0);
    expect(standAngle('made', [342, 14, 210])).toBe(0);
    expect(standAngle('under', [60, 200, 60])).toBe(-90);
  });
});

describe('settings shown for each object', () => {
  it('asks only for what the object uses', async () => {
    const { T3_NEEDS } = await import('../src/studio/turn3d.js');
    const shown = (kind: string) => Object.entries(T3_NEEDS).filter(([, f]) => (f as (s: unknown) => boolean)({ kind })).map(([k]) => k);
    expect(shown('box')).toEqual(['art', 'back', 'shape']);
    expect(shown('mug')).toEqual(['art', 'shape']);
    expect(shown('video')).toEqual(['video']);
    expect(shown('model')).toEqual(['model', 'shape']);
  });
});
