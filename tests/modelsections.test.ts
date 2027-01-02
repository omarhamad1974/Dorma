import { describe, it, expect } from 'vitest';
import { MODEL_BLANK, MODEL_SECTIONS, MODEL_TYPES, angleFor, fillMenu, galleryModels, logoPlace, menuItems, modelForWords, modelOf, offsetOf, pointAt, serviceModel, settleModel, stageSettings, swayStep, tourPoints } from '../src/studio/modelsections';
import { SECTION_TYPES, mediaSlots, normalize } from '../src/studio/data';
import { READY_MODELS } from '../src/studio/readymodels';
import { modelPlan } from '../src/studio/turn3d';
import { TEMPLATES, blankSection } from '../src/studio/blocks';
import { applyServicesTree } from '../src/studio/servicesfill';

const BOOTH = '3d-models/modular-exhibition-booth.glb';
const cfg = (more: any = {}) => ({ site: {}, media: [], pages: [], modals: [], flows: [], categories: [{ id: 'pp', label: 'Print & Production', kind: 'service' }, { id: 'bo', label: { en: 'Exhibition booths', ar: 'أجنحة' }, parent: 'pp' }, { id: 'sg', label: 'Signage', parent: 'pp' }, { id: 'sg1', label: 'Neon', parent: 'sg' }, { id: 'web', label: 'Websites', parent: 'pp' }], ...more });

describe('sections with 3D models', () => {
  it('are section types with a start of their own, and every setting has a place', () => {
    MODEL_SECTIONS.forEach((t) => { expect((SECTION_TYPES as any)[t].label).toBeTruthy(); const b: any = (blankSection as any)(t); expect(b).toMatchObject((MODEL_BLANK as any)[t]());
      const keys = new Set((MODEL_TYPES as any)[t].fields.map((f: any) => f[0])); Object.keys((MODEL_BLANK as any)[t]()).forEach((k) => expect(keys.has(k), t + '.' + k).toBe(true)); });
  });
  it('a ready design names a ready model; the Library copy wins and is made when the studio opens it', () => {
    const c: any = cfg(); expect(modelOf(c, BOOTH)!.path).toBe(BOOTH); expect(modelOf(c, 'nope')).toBeNull(); expect(c.media.length).toBe(0);
    const id = settleModel(c, BOOTH, () => 'm9'); expect(id).toBe('m9'); expect(settleModel(c, BOOTH, () => 'm10')).toBe('m9'); expect(c.media.length).toBe(1); expect(settleModel(c, 'mine', () => 'x')).toBe('mine');
    c.media[0].skins = { a: { media: 'z' } }; expect(modelOf(c, BOOTH)!.skins).toBeTruthy(); expect(modelOf(c, 'm9')!.id).toBe('m9');
  });
  it('every ready design points at models that exist and is not reported as a missing picture', () => {
    const paths = new Set(READY_MODELS.map((r) => r.path)), made = TEMPLATES.filter((t: any) => /^(model-|turn-models)/.test(t.id)); expect(made.length).toBe(12);
    const sections = made.map((t: any, i: number) => ({ id: 's' + i, ...(blankSection as any)(t.type), type: t.type, ...t.make() }));
    sections.forEach((s: any) => [s.model, ...[...(s.stops || []), ...(s.items || [])].map((x: any) => x.model)].filter(Boolean).forEach((m) => expect(paths.has(m), m).toBe(true)));
    const c: any = normalize({ pages: [{ id: 'home', title: 'Home', sections }], media: [] } as any); expect((mediaSlots as any)(c).filter((x: any) => x.key === 'model' && x.state === 'missing')).toEqual([]);
    const tour: any = sections.find((s: any) => s.type === 'modelTour'); expect(tour.points.every((p: any) => pointAt(p))).toBe(true);
  });
  it('a model that turns from side to side never shows its back', () => {
    let a = -28, lo = a, hi = a; for (let t = 0; t < 30; t += 0.05) { a += swayStep(t, t + 0.05); lo = Math.min(lo, a); hi = Math.max(hi, a); }
    expect(hi).toBeLessThan(7); expect(lo).toBeGreaterThan(-63); expect(stageSettings({}).sway).toBe(false); expect((MODEL_BLANK as any).modelMenu().sway).toBe(true);
  });
  it('picks a model for a service: its own, the one above it, or one its name suggests', () => {
    const c: any = cfg(); expect(serviceModel(c, 'bo')).toBe(BOOTH); expect(serviceModel(c, 'sg')).toMatch(/lightbox/); expect(serviceModel(c, 'web')).toBe('3d-models/agency-laptop.glb');
    c.categories[2].model = BOOTH; expect(serviceModel(c, 'sg1')).toBe(BOOTH); c.categories[3].model = '3d-models/branded-paper-bag.glb'; expect(serviceModel(c, 'sg1')).toMatch(/bag/);
    c.categories[2].model = 'deleted'; delete c.categories[3].model; expect(serviceModel(c, 'sg')).toMatch(/lightbox/);
    expect(modelForWords('Paper bags')).toMatch(/bag/); expect(modelForWords('Legal advice')).toBe('');
    /* the agency's own services, and print work whose names come close */
    const fits: any = { 'Creative & Design': 'pencil', 'Graphic Design & Identity': 'pencil', 'Copy & Script Writing': 'speech-bubble', 'Photography & Videography': 'camera', 'Digital Marketing': 'megaphone', 'Websites & Mobile Apps': 'laptop', 'Social Media Management': 'post-calendar', 'Video Editing & Motion Graphics': 'video-editor', SEO: 'magnifier' };
    Object.entries(fits).forEach(([w, m]) => expect(modelForWords(w), w).toBe(`3d-models/agency-${m}.glb`));
    Object.entries({ 'Content creation': 'ring-light', 'Content calendar': 'post-calendar', 'Podcasts': 'microphone', 'Marketing strategy': 'light-bulb', 'Social media ads': 'phone', 'Motion Graphics': 'clapperboard' }).forEach(([w, m]) => expect(modelForWords(w), w).toBe(`3d-models/agency-${m}.glb`));
    ['Digital Printing', 'Outdoor Signs', 'Exhibition Booths', 'Packaging', 'Promotional Giveaways'].forEach((w) => expect(modelForWords(w), w).not.toMatch(/agency/));
  });
  it('the service menu fills itself and its services open', () => {
    const c: any = cfg({ pages: [{ id: 'home', title: 'Home', sections: [{ id: 'a', ...MODEL_BLANK.modelMenu(), type: 'modelMenu' }] }] }); c.categories[1].text = 'Built for you'; const s = (applyServicesTree as any)(c).pages[0].sections[0];
    expect(menuItems(s).map((x: any) => x._cat)).toEqual(['bo', 'sg', 'web']); expect(menuItems(s)[0]).toMatchObject({ model: BOOTH, action: { type: 'modal' } });
    expect(menuItems({ source: 'pick', items: [{ title: 'A' }, { title: '', text: 'x' }, { title: 'B', hidden: true }] }).length).toBe(1);
    const H = { ownerCat: '', byId: () => null, companies: () => [], kids: () => [], item: (x: any) => x }; expect(fillMenu(c, { source: 'pick', items: [] }, H).menuCards).toBeUndefined();
  });
  it('the gallery shows the Library category, else the ready models, or the ones picked', () => {
    const c: any = cfg(); expect(galleryModels(c, { source: 'library', limit: 10 }).length).toBe(10); expect(galleryModels(c, { source: 'library', category: 'else' })).toEqual([]);
    c.media = [{ id: 'm1', kind: 'model', category: '3d-models', label: 'Mine' }, { id: 'm2', kind: 'model', category: '3d-models', hidden: true, label: 'No' }]; expect(galleryModels(c, {}).map((x: any) => x.title)).toEqual(['Mine']);
    expect(galleryModels(c, { source: 'pick', items: [{ model: 'm1', title: 'Other name' }, { model: 'gone' }, { model: 'm1', hidden: true }] }).map((x: any) => x.title)).toEqual(['Other name']);
  });
  it('a tour turns a point to the front by the short way', () => {
    expect(angleFor([0, 0, 1, 0, 0, 1], 0, 0) + 0).toBe(0); expect(angleFor([1, 0, 0, 1, 0, 0], 0, 0)).toBe(-90); expect(angleFor([0, 0, 1, 0, 0, 1], 700, 0)).toBe(720); expect(angleFor([0, 1, 0, 0, 1, 0], 33)).toBe(33);
    const [x] = offsetOf([1, 0, 0, 1, 0, 0], -90); expect(Math.abs(x)).toBeLessThan(1e-9); expect(offsetOf([0, 1, 0, 0, 1, 0], 50, 0)[1]).toBe(1);
    expect(pointAt({ at: [1, 2] })).toBeNull(); expect(tourPoints({ points: [{ title: 'A' }, { title: '' }, { title: 'B', hidden: true }] }).length).toBe(1);
  });
  it('a logo stays whole inside its surface, whatever the shapes', () => {
    [0.2, 0.5, 1, 3].forEach((r) => [0.3, 1, 5].forEach((l) => { const p = logoPlace(r, l); expect(p.x).toBeGreaterThan(0); expect(p.y).toBeGreaterThan(0); expect(p.x + p.lw).toBeLessThan(p.w); expect(p.y + p.lh).toBeLessThan(p.h); expect(p.lw / p.lh).toBeCloseTo(l, 5); }));
  });
  it('each stop keeps the model of the one before it', () => { expect(modelPlan([{}, { model: 'a' }, {}, { model: 'b' }] as any)).toEqual([-1, 1, 1, 3]); expect(stageSettings({}).spin).toBe(true); expect(stageSettings({ size: 9 }).size).toBe(1.6); });
});
