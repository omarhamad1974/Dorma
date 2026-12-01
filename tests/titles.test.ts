import { describe, expect, it } from 'vitest';
import { captionShown, slideTitleLook, textVarsFor } from '../src/studio/textlook';
import { normalize } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe('captions', () => {
  const cfg = (captions: string) => ({ theme: { captions }, media: [{ id: 'a' }, { id: 'b', captionMode: 'hide' }, { id: 'c', captionMode: 'show' }] });
  it('follows the site default when the item has no choice', () => {
    expect(captionShown(cfg('show'), 'a')).toBe(true);
    expect(captionShown(cfg('hide'), 'a')).toBe(false);
    expect(captionShown({}, 'a')).toBe(true);
  });
  it('lets one picture or video hide or show its own caption', () => {
    expect(captionShown(cfg('show'), 'b')).toBe(false);
    expect(captionShown(cfg('hide'), 'c')).toBe(true);
  });
  it('treats a missing item like the site default', () => {
    expect(captionShown(cfg('hide'), 'zz')).toBe(false);
    expect(captionShown(cfg('show'), '')).toBe(true);
  });
});

describe('title look', () => {
  it('takes the slide first, then the carousel, and leaves empty to the global settings', () => {
    expect(slideTitleLook({ titleFont: 'Inter', titleSize: '' }, { titleSize: 1.2, titleWeight: 700 })).toEqual({ titleFont: 'Inter', titleSize: 1.2, titleWeight: 700 });
    expect(slideTitleLook(null, null)).toEqual({ titleFont: '', titleSize: null, titleWeight: null });
  });
  it('refuses odd fonts and clamps sizes', () => {
    expect(slideTitleLook({ titleFont: 'x";}body{', titleSize: 9 }, null)).toEqual({ titleFont: '', titleSize: 3, titleWeight: null });
  });
  it('a page heading font also sets the section title font', () => {
    expect(textVarsFor({ headingFont: 'Syne' })['--head-font']).toContain('"Syne"');
    expect(textVarsFor({})['--head-font']).toBeNull();
  });
  it('new title settings are in the defaults', () => {
    const c: Any = normalize({});
    expect(c.theme.type).toMatchObject({ titleFont: '', titleWeight: '', headingFont: '' });
    expect(c.theme.captions).toBe('show');
  });
});
