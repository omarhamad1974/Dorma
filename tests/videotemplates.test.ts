import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { VT_TEMPLATES, vtServices, generalDefault, scopeIds, buildSlides, normalizeProject, newProject, applyVtTemplate, fillSlides, setAllSeconds, setTransition, videoForSize, normalizeVt, projectName } from '../src/studio/videotemplates';
import { VIDEO_LAYOUTS, SLIDE_ANIMS, LOGO_ANIMS, PIC_MOTIONS, TEXT_ANIMS, STYLES, normalizeVideo, normalizeMaker, videoTimeline } from '../src/studio/maker';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const has = (list: Any[], k: string) => list.some((x: Any) => x[0] === k);

function site(): Any {
  const cfg: Any = normalize({});
  cfg.categories = [
    { id: 'agency', label: { en: 'Agency', ar: 'الوكالة' } },
    { id: 'brand', label: { en: 'Brand', ar: 'الهوية' }, parent: 'agency' },
    { id: 'events', label: { en: 'Events', ar: '' }, parent: 'agency' },
    { id: 'print', label: 'Print' },
    { id: 'backgrounds', label: 'Backgrounds', hidden: true },
    { id: 'news', label: 'News' },
    { id: 'empty', label: 'Empty' }
  ];
  const pic = (id: string, category: string, kind = 'image', added = '2026-01-0' + id.slice(-1)) => ({ id, kind, category, url: '/x/' + id + '.jpg', added });
  cfg.media = [pic('b1', 'brand'), pic('b2', 'brand'), pic('b3', 'brand'), pic('e1', 'events'), pic('e2', 'events', 'video'), pic('p1', 'print'), pic('p2', 'print'),
    pic('g1', 'backgrounds'), pic('n1', 'news'), { id: 'yt', kind: 'video', embed: 'youtube', category: 'print', url: 'https://youtu.be/x' }];
  cfg.posts = [{ id: 'po', title: { en: 'A', ar: '' }, category: 'news' }];
  return cfg;
}

describe('video templates', () => {
  it('has ready templates using choices the Video maker knows, with sample words in both languages and no numbers', () => {
    expect(VT_TEMPLATES.length).toBeGreaterThanOrEqual(6);
    VT_TEMPLATES.forEach((t: Any) => {
      expect(has(VIDEO_LAYOUTS, t.set.layout)).toBe(true);
      expect(has(SLIDE_ANIMS, t.set.anim) && has(LOGO_ANIMS, t.set.logoAnim) && has(PIC_MOTIONS, t.set.motion) && has(TEXT_ANIMS, t.set.textAnim)).toBe(true);
      expect((STYLES as Any)[t.set.style]).toBeTruthy();
      const words = [t.set.outro.title, t.set.outro.line, ...Object.values(t.ad)];
      words.forEach((w: Any) => { expect(w.en && w.ar).toBeTruthy(); expect(/\d/.test(w.en + w.ar)).toBe(false); });
    });
  });
  it('lists the services from the categories, with their pictures, and leaves out hidden ones', () => {
    const cfg = site(), svc = vtServices(cfg);
    expect(svc.map((s: Any) => s.id)).toEqual(['agency', 'brand', 'events', 'print', 'news', 'empty']);
    const ag = svc.find((s: Any) => s.id === 'agency');
    expect(ag.count).toBe(5); expect(ag.kids).toEqual(['brand', 'events']);
    expect(svc.find((s: Any) => s.id === 'print').count).toBe(2);       // the YouTube embed can't go in a video
    expect(svc.find((s: Any) => s.id === 'events').title).toEqual({ en: 'Events', ar: 'Events' });
  });
  it('General takes services with pictures, not main categories, blog categories or empty ones', () => {
    const cfg = site();
    expect(generalDefault(cfg)).toEqual(['brand', 'events', 'print']);
    cfg.categories.find((c: Any) => c.id === 'print').page = 'print-page';
    expect(generalDefault(cfg)).toEqual(['print']);                        // only the ones with a service page, when some have one
  });
  it('fills one slide per service with its own pictures and names', () => {
    const cfg = site(), p = newProject(cfg, { template: 'showcase' });
    expect(p.video.slides.map((s: Any) => s.title.en)).toEqual(['Brand', 'Events', 'Print']);
    expect(p.video.slides.map((s: Any) => s.image)).toEqual(['b3', 'e2', 'p2']);   // newest first
    expect(p.video.layout).toBe('full');
    p.perService = 2; fillSlides(cfg, p);
    expect(p.video.slides.length).toBe(6);
    expect(p.video.slides[0].image).not.toBe(p.video.slides[1].image);
  });
  it('one service with sub-categories gets a slide per sub-category; without, more pictures of it', () => {
    const cfg = site(), p = normalizeProject({ scope: 'one', one: 'agency', oneCount: 4 });
    const s = buildSlides(cfg, p);
    expect(s.map((x: Any) => x.title.en)).toEqual(['Brand', 'Events', 'Brand', 'Events']);
    const q = normalizeProject({ scope: 'one', one: 'brand', oneCount: 3 });
    const t = buildSlides(cfg, q);
    expect(t.every((x: Any) => x.title.en === 'Brand')).toBe(true);
    expect(new Set(t.map((x: Any) => x.image)).size).toBe(3);
  });
  it('a few services keep the ticked order; pictures only leaves the clips out', () => {
    const cfg = site(), p = normalizeProject({ scope: 'several', several: ['print', 'events'], kinds: 'image' });
    expect(scopeIds(cfg, p)).toEqual(['print', 'events']);
    expect(buildSlides(cfg, p).map((x: Any) => x.image)).toEqual(['p2', 'e1']);
  });
  it('before and after takes two pictures per slide', () => {
    const cfg = site(), p = newProject(cfg, { template: 'beforeafter' });
    expect(p.video.layout).toBe('reveal');
    const b = p.video.slides[0];
    expect(b.image && b.after && b.image !== b.after).toBeTruthy();
  });
  it('switching templates changes the look and swaps sample words, but keeps the editor\'s words and the slides', () => {
    const cfg = site(), p = newProject(cfg, { template: 'showcase' });
    const slides = JSON.stringify(p.video.slides);
    applyVtTemplate(p, 'offer');
    expect(p.video.layout).toBe('offer'); expect(p.video.ad.badge.en).toBe('Special offer'); expect(p.video.outro.title.en).toBe("Don't miss it");
    p.video.outro.title.en = 'My words';
    applyVtTemplate(p, 'clean');
    expect(p.video.outro.title.en).toBe('My words'); expect(p.video.ad.badge.en).toBe('');
    expect(JSON.stringify(p.video.slides)).toBe(slides);
  });
  it('one seconds for every slide, one scene change for all, and a start time for clips', () => {
    const cfg = site(), p = newProject(cfg);
    p.video.slides[0].seconds = 6; p.video.slides[1].anim = 'blur';
    setAllSeconds(p, 5); setTransition(p, 'wipe');
    expect(p.video.slides.every((s: Any) => s.seconds === '' && s.anim === '')).toBe(true);
    const v = normalizeVideo(p.video), tl = videoTimeline(v);
    expect(tl.parts.filter((x: Any) => x.type === 'slide').every((x: Any) => x.dur === 5)).toBe(true);
    expect(v.anim).toBe('wipe');
    p.video.slides[1].clipStart = 4.5;
    expect(normalizeVideo(p.video).slides[1].clipStart).toBe(4.5);
    expect(normalizeVideo({ slides: [{ key: 'a', clipStart: -3 }] }).slides[0].clipStart).toBe(0);
  });
  it('makes each size from the same video', () => {
    const cfg = site(), p = newProject(cfg);
    expect(p.sizes).toEqual(['landscape', 'vertical']);
    expect(videoForSize(p, 'landscape').size).toBe('landscape');
    expect(videoForSize(p, 'vertical').slides).toEqual(videoForSize(p, 'landscape').slides);
  });
  it('keeps the videos in the social plan and names them', () => {
    const cfg = site(), p = newProject(cfg);
    const S = normalizeVt({ projects: [JSON.parse(JSON.stringify(p)), 'junk'] });
    expect(S.projects.length).toBe(1); expect(S.cur).toBe(p.id);
    expect(projectName(cfg, p)).toBe('Services showcase · All services');
    expect(projectName(cfg, normalizeProject({ scope: 'several', several: ['print', 'brand'] }))).toBe('Services showcase · Print +1');
    expect(normalizeMaker({ vt: S }).vt).toBe(S);
  });
});
