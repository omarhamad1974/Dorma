import { describe, expect, it } from 'vitest';
// @ts-ignore no Node types in this project
import { existsSync, readFileSync, statSync } from 'node:fs';
import { artArea, glbIssue, modelParts, modelSkins, standAngle, stillOf } from '../src/studio/turn3d';
import { CURVED, MODELS_CATEGORY, READY_MODELS, addReadyModels, missingReady, readyModel } from '../src/studio/readymodels';
import { SECTION_TYPES, mediaUsage, normalize } from '../src/studio/data';

const file = (p: string) => { const b = readFileSync('public/library/' + p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const glb = (j: any) => { const t = new TextEncoder().encode(JSON.stringify(j)), b = new ArrayBuffer(20 + t.length), v = new DataView(b); v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(12, t.length, true); new Uint8Array(b, 20).set(t); return b; };

describe('ready 3D models', () => {
  it('has 29 products (two of them plain), eight agency objects, six shapes and four machines, each a file the site can open, with its picture and the surfaces we say it has', () => {
    expect(READY_MODELS).toHaveLength(47);
    READY_MODELS.forEach((r) => {
      const buf = file(r.path); expect(glbIssue(buf)).toBe(''); expect(r.bytes).toBeLessThan(3e6); expect(statSync('public/library/' + r.path).size).toBe(r.bytes);
      expect(existsSync('public/library/' + r.path.replace('.glb', '.webp'))).toBe(true); expect(r.title.ar && r.caption.ar).toBeTruthy();
      const parts: any[] = modelParts(buf); expect(parts.map((p: any) => p.name).sort()).toEqual(r.parts.map((p: any) => p.name).sort());
      r.parts.filter((p: any) => !CURVED.includes(p.name)).forEach((p: any) => expect(Math.abs(parts.find((x) => x.name === p.name)!.ratio - p.ratio)).toBeLessThan(0.02));
    });
  });
  it('adds them once, in their own category', () => {
    let n = 0; const cfg: any = { categories: [], media: [], libIgnore: [READY_MODELS[0].path, 'print/a.jpg'] };
    expect(addReadyModels(cfg, () => 'm' + n++)).toHaveLength(47); expect(cfg.categories).toEqual([{ id: MODELS_CATEGORY, label: '3D models' }]);
    expect(cfg.libIgnore).toEqual(['print/a.jpg']); expect(missingReady(cfg)).toHaveLength(0); expect(addReadyModels(cfg, () => 'x')).toHaveLength(0);
    cfg.media.pop(); expect(addReadyModels(cfg, () => 'y')).toHaveLength(1); expect(readyModel('print/a.glb')).toBe(null);
    const kept = normalize(cfg).media.find((m: any) => m.path === READY_MODELS[3].path); expect(kept.parts).toHaveLength(3); expect(kept.category).toBe(MODELS_CATEGORY);
  });
});
describe('artwork on a model', () => {
  it('finds surfaces: the ones named for artwork, else those with a picture', () => {
    const j = { materials: [{ name: 'Metal' }, { name: 'Label', pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }], meshes: [{}] };
    expect(modelParts(glb(j))).toEqual([{ name: 'Label', label: 'Label', ratio: 0 }]);
    const a = { materials: [...j.materials, { name: 'ARTWORK_Side_panel' }], accessors: [{ min: [0, 0, 0], max: [0, 2, 1] }], meshes: [{ primitives: [{ material: 2, attributes: { POSITION: 0 } }] }] };
    expect(modelParts(glb(a))).toEqual([{ name: 'ARTWORK_Side_panel', label: 'Side panel', ratio: 0.5 }]);
    expect(modelParts(new ArrayBuffer(3))).toEqual([]);
  });
  it('fills a surface or shows the whole picture, never stretched', () => {
    /* which part of the picture sits on the surface's start and end corners (0 to 1; outside that is the colour around it) */
    const ends = (a: number[]) => [0, 1].map((u) => [(u - a[0]) * a[2], (u - a[1]) * a[3]].map((x) => x + 0));
    expect(ends(artArea(2, 1))).toEqual([[0.25, 0], [0.75, 1]]);
    expect(ends(artArea(2, 1, 'contain'))).toEqual([[0, -0.5], [1, 1.5]]);
    expect(ends(artArea(0.5, 1))).toEqual([[0, 0.25], [1, 0.75]]);
    expect(artArea(1.5, 0)).toEqual([0, 0, 1, 1]);
  });
  it("uses the section's picture before the model's own", () => {
    const m = { skins: { A: { media: 'm1' }, B: { media: 'm2', fit: 'contain', color: '#ff0000' }, C: {} } };
    expect(modelSkins(m, { skins: { A: { media: 's1', fit: 'odd' } } })).toEqual({ A: { media: 's1', fit: 'cover', color: '' }, B: { media: 'm2', fit: 'contain', color: '#ff0000' } });
    expect(modelSkins(null, null)).toEqual({});
  });
  it('counts pictures on models as used', () => {
    const u = mediaUsage({ pages: [{ id: 'p', title: 'P', sections: [{ id: 's', type: 'turn3d', kind: 'model', model: 'g', skins: { A: { media: 'b' } } }] }], modals: [], flows: [], posts: [], media: [{ id: 'a', kind: 'image' }, { id: 'b', kind: 'image' }, { id: 'g', kind: 'model', label: 'Bag', skins: { A: { media: 'a' } } }] } as any);
    expect(u.get('a')).toEqual(['On the 3D model: Bag']); expect(u.has('b')).toBe(true); expect(u.has('g')).toBe(true);
    expect(SECTION_TYPES.turn3d.fields.some((f: any) => f[1] === 'modelArt')).toBe(true);
  });
  it('can lie on a table instead of being stood up', () => { expect(standAngle('table', [3, 0.2, 2])).toBe(0); expect(standAngle('', [3, 0.2, 2])).toBe(90); expect(stillOf({ kind: 'model' })).toBe(''); });
});
