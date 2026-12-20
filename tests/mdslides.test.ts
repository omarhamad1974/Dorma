import { describe, expect, it } from 'vitest';
import template from '../public/templates/carousel-slides.md?raw';
import { applySlidesImport, parseFlowLine, parseSlidesMd, resolveImage } from '../src/studio/mdslides';
import { normalize, STARTER } from '../src/studio/data';


describe('carousel Markdown import', () => {
  it('reads the downloadable template', () => {
    const { slides, warnings } = parseSlidesMd(template);
    expect(warnings).toEqual([]);
    expect(slides.length).toBe(4);
    expect(slides[0]).toMatchObject({ eyebrow: 'Exhibitions', title: 'Put your brand where people experience it', seconds: '9' });
    expect(slides[0].flow.map((f: { label: unknown }) => f.label)).toEqual(['See our booths', 'Talk to us', 'Concept to build']);
    expect(slides[1].image).toBe('');
    slides.forEach((s: { warnings: string[] }) => expect(s.warnings).toEqual([]));
  });

  it('understands every flow item form', () => {
    expect(parseFlowLine('- [Open](modal:md-x)')).toMatchObject({ kind: 'button', action: { type: 'modal', target: 'md-x' } });
    expect(parseFlowLine('- [Go](page:agency)')).toMatchObject({ action: { type: 'page', target: 'agency' } });
    expect(parseFlowLine('- [Web](https://dorma.example)')).toMatchObject({ action: { type: 'url', target: 'https://dorma.example' } });
    expect(parseFlowLine('- [Two](slide:2)')).toMatchObject({ action: { type: 'slide', target: '2' } });
    expect(parseFlowLine('- Just text')).toMatchObject({ kind: 'text', label: 'Just text', action: { type: 'none' } });
    expect(parseFlowLine('- [Concepts | مفاهيم](modal:md-c)')).toMatchObject({ label: { en: 'Concepts', ar: 'مفاهيم' } });
  });

  it('keeps Arabic text and wrapped lines', () => {
    const { slides } = parseSlidesMd('notes\n---\nTitle: Hello\nTitle (Arabic): مرحبا\nSubtitle: first part\nsecond part\n');
    expect(slides[0]).toMatchObject({ title: 'Hello', title_ar: 'مرحبا', subtitle: 'first part second part' });
  });

  it('finds library images and falls back to the default image', () => {
    const cfg = normalize(STARTER);
    expect(resolveImage(cfg, 'm-city')).toMatchObject({ id: 'm-city' });
    expect(resolveImage(cfg, 'Placeholder · City')).toMatchObject({ id: 'm-city' });
    expect(resolveImage(cfg, '')).toEqual({});
    expect(resolveImage(cfg, 'no such thing')).toEqual({ missing: true });
    expect(resolveImage(cfg, 'work/a.jpg', { knownPaths: new Set(['work/b.jpg']) })).toEqual({ missing: true });
    expect(resolveImage(cfg, 'work/a.jpg')).toMatchObject({ add: { kind: 'image', path: 'work/a.jpg' } });
  });

  it('adds slides and their flows to a carousel', () => {
    const cfg = normalize(STARTER);
    const sec = { type: 'heroCarousel', slides: [{ title: 'Old' }] } as { type: string; slides: Record<string, unknown>[] };
    const flowsBefore = cfg.flows.length;
    const { slides } = parseSlidesMd(template);
    const r = applySlidesImport(cfg, sec, slides, { mode: 'append', knownPaths: new Set() });
    expect(r).toMatchObject({ slides: 4, flows: 4, missingImages: 2 });
    expect(sec.slides.length).toBe(5);
    expect(cfg.flows.length).toBe(flowsBefore + 4);
    const s1 = sec.slides[1] as { flowId: string; media: string; timing: { duration: number } };
    expect(cfg.flows.find((f: { id: string }) => f.id === s1.flowId)).toBeTruthy();
    expect(s1.media).toBe('');
    expect(s1.timing.duration).toBe(9);
    expect((sec.slides[3] as { media: string }).media).toBe('m-city');
    applySlidesImport(cfg, sec, slides, { mode: 'replace' });
    expect(sec.slides.length).toBe(4);
  });

  it('explains an empty or wrong file', () => {
    expect(parseSlidesMd('just text').warnings[0]).toMatch(/No slides/);
  });
});

describe('Image: category:…', () => {
  const mk = (): any => ({
    categories: [{ id: 'uv', label: { en: 'UV printing', ar: 'طباعة UV' }, parent: '' }, { id: 'uv-sub', label: 'Sub', parent: 'uv' }, { id: 'empty', label: 'Empty', parent: '' }],
    media: [
      { id: 'm1', kind: 'image', category: 'uv', added: '2026-01-01', label: 'one' },
      { id: 'm2', kind: 'image', category: 'uv-sub', added: '2026-01-02', label: 'two' },
      { id: 'm3', kind: 'image', category: 'uv', added: '2026-01-03', label: 'three', hidden: true }
    ], flows: []
  });
  it('picks the newest picture of the category, its sub-categories included, skipping hidden ones', () => {
    expect(resolveImage(mk(), 'category:uv')).toMatchObject({ id: 'm2' });
    expect(resolveImage(mk(), 'service:UV printing')).toMatchObject({ id: 'm2' });
    expect(resolveImage(mk(), 'category: طباعة UV')).toMatchObject({ id: 'm2' });
  });
  it('slides naming the same category take the next picture', () => {
    const cfg = mk(), sec: any = { slides: [] };
    const slide = (n: number) => ({ title: 'T' + n, image: 'category:uv', flow: [], warnings: [] } as any);
    applySlidesImport(cfg, sec, [slide(1), slide(2), slide(3)], { mode: 'replace' });
    expect(sec.slides.map((s: any) => s.media)).toEqual(['m2', 'm1', 'm2']);
  });
  it('unknown or empty category is reported as missing', () => {
    expect(resolveImage(mk(), 'category:nope')).toMatchObject({ missing: true, why: 'category' });
    expect(resolveImage(mk(), 'category:empty')).toMatchObject({ missing: true, why: 'empty' });
  });
  it('prefers pictures marked For the website when the site asks for it', () => {
    const cfg = mk(); cfg.motion = { deco: { picsMarked: 'only' } }; cfg.media[0].forSite = true;
    expect(resolveImage(cfg, 'category:uv')).toMatchObject({ id: 'm1' });
  });
});

describe('Phone image', () => {
  it('is read from the file and stored on the slide as mobileMedia', () => {
    const cfg: any = { categories: [], media: [{ id: 'm-tall', kind: 'image', path: 'hero/tall.jpg', label: 'tall' }, { id: 'm-wide', kind: 'image', path: 'hero/wide.jpg', label: 'wide' }], flows: [] };
    const parsed: any = parseSlidesMd('x\n---\nImage: hero/wide.jpg\nPhone image: hero/tall.jpg\nTitle: A\n');
    expect(parsed.slides[0].phone).toBe('hero/tall.jpg');
    const sec: any = { slides: [] };
    applySlidesImport(cfg, sec, parsed.slides, { mode: 'replace', knownPaths: new Set(['hero/wide.jpg', 'hero/tall.jpg']) });
    expect(sec.slides[0].media).toBe('m-wide'); expect(sec.slides[0].mobileMedia).toBe('m-tall');
  });
});
