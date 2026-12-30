import { describe, it, expect } from 'vitest';
import { SPEEDS, setSpeed, firstSentence, newProject, applyVtTemplate, VT_TEMPLATES } from '../src/studio/videotemplates.js';
import { applySavedVoices, servicesAt, depthOr } from '../src/studio/servicesource.js';
import { normalizeVideo, SLIDE_ANIMS, TEXT_ANIMS } from '../src/studio/maker.js';
import { normalizeCarousel } from '../src/studio/carousel.js';

type Any = any;
const cfg: Any = { site: {}, media: [], pages: [], posts: [], categories: [
  { id: 'm', label: { en: 'Main' } },
  { id: 'a', parent: 'm', label: { en: 'A' }, voice: { line: { en: 'Say this.', ar: '' }, file: { en: 'v.mp3', ar: '' }, secs: { en: 2, ar: 0 } } },
  { id: 'b', parent: 'm', label: { en: 'B' } },
] };
const ids = (depth: string) => servicesAt(cfg, 'm', depth).map((c: Any) => c.id);

describe('video and carousel update', () => {
  it('sets a ready speed and keeps it when the template changes', () => {
    const p: Any = newProject(cfg, {});
    setSpeed(p, 'fast'); applyVtTemplate(p, 'closeup');
    expect(p.video.perSlide).toBe((SPEEDS as Any)[0][2]);
  });
  it('keeps the first sentence only, in English and Arabic', () => {
    expect(firstSentence('We print books. And more.')).toBe('We print books.');
    expect(firstSentence('هل تطبع؟ نعم.')).toBe('هل تطبع؟');
  });
  it('can put the main service before its sub-services', () => {
    expect(ids('1')).toEqual(['a', 'b']);
    expect(ids('1+')).toEqual(['m', 'a', 'b']);
    expect(depthOr(cfg, 'm', '1+')).toBe('1+');
  });
  it('shows the saved sentence with its voice, once', () => {
    const slides: Any[] = [{ text: { en: 'Long text', ar: '' } }];
    expect(applySavedVoices(cfg, slides, () => 'a')).toBe(1);
    expect(slides[0].text.en).toBe('Say this.');
    expect(slides[0].vo.file.en).toBe('v.mp3');
    expect(applySavedVoices(cfg, slides, () => 'a')).toBe(0);
  });
  it('knows the new effects, and every template uses known ones', () => {
    const has = (list: Any, k: string) => list.some((x: Any) => x[0] === k);
    ['cube', 'flip', 'push', 'depth'].forEach((k) => expect(has(SLIDE_ANIMS, k)).toBe(true));
    ['none', 'flip3d', 'outline', 'depth'].forEach((k) => expect(has(TEXT_ANIMS, k)).toBe(true));
    VT_TEMPLATES.forEach((t: Any) => { expect(has(SLIDE_ANIMS, t.set.anim)).toBe(true); expect(has(TEXT_ANIMS, t.set.textAnim)).toBe(true); });
  });
  it('keeps the text position on videos and carousels', () => {
    expect(normalizeVideo({ textX: 'center', textY: 'middle' }).textY).toBe('middle');
    expect(normalizeVideo({ textY: 'nowhere' }).textY).toBe('auto');
    expect(normalizeCarousel({ textX: 'center' }).textX).toBe('center');
  });
});
