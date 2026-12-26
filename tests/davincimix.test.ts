import { describe, it, expect } from 'vitest';
import { makeMixes, kindsForJob, newLayouts, mixLevel, makeOf } from '../src/studio/davincimix';
import { takeDesigns, leanBody, wantsAi, linkOk, askBody } from '../src/studio/davinciask';
import { matter } from '../src/studio/davincigallery';
import { useSurprise } from '../src/studio/surprise';
import { SECTION_TYPES } from '../src/studio/data';
import { styleFits } from '../src/studio/davincistyle';
import { cleanDaVinci, daVinciUser } from '../supabase/functions/ai-write/davinci';
import { cleanDesignRef } from '../supabase/functions/ai-write/designref';

const cfg: any = { theme: {}, site: {}, categories: [], media: [], pages: [{ id: 'home', title: 'Home', sections: [{ id: 'a', type: 'cta' }] }], modals: [], blocks: [], icons: [], flows: [] };
const M = matter(cfg, {}); let n = 0; const uid = (p: string) => p + n++;
const mix = { from: {}, types: SECTION_TYPES, uid, lean: null };

describe('Da Vinci: one maker with three levels', () => {
  it('makes three different carousels, flows and pages at every level, and each can be used', () => {
    ['carousel', 'flow', 'page'].forEach((kind) => ['close', 'fresh', 'wild'].forEach((level) => {
      const { list } = takeDesigns(cfg, { kind, level }, M, null, { mix } as any);
      expect(list.length, kind + level).toBe(3); expect(new Set(list.map((d: any) => d.mix.sig)).size).toBe(3);
      const D = JSON.parse(JSON.stringify(cfg)), r: any = useSurprise(D, (list[0] as any).mix, { pageId: 'home' }, uid);
      expect(r.ok).toBe(true); if (kind === 'page') expect(D.pages).toHaveLength(2); else expect(D.pages[0].sections).toHaveLength(2);
    }));
  });
  it('a section is a mix, a new layout or both, by the level', () => {
    const of = (level: string) => takeDesigns(cfg, { kind: 'section', job: 'services', level }, M, null, { mix } as any).list as any[];
    expect(of('close').every((d) => d.mix)).toBe(true); expect(of('fresh').filter((d) => d.spec)).toHaveLength(2); expect(of('wild').filter((d) => d.mix)).toHaveLength(2);
    expect(newLayouts('close')).toBe(0); expect(mixLevel('wild')).toBe('wild');
  });
  it('keeps a section to its job and leaves the loud kinds out of Close to mine', () => {
    expect(kindsForJob(M, 'contact', 'wild')).toEqual(['cta']); expect(kindsForJob(M, 'open', 'close')).not.toContain('hero3d');
    makeMixes(cfg, { kind: 'section', job: 'contact', level: 'fresh' }, M, mix as any).forEach((d: any) => expect(d.mix.section.type).toBe('cta'));
    expect(makeOf('nonsense')).toBe('section');
  });
  it('page styles follow the level', () => {
    const of = (level: string) => takeDesigns(cfg, { kind: 'style', level }, null, null, {} as any).list as any[];
    of('close').forEach((d) => expect(styleFits(d.style, 'close')).toBe(true)); of('wild').forEach((d) => expect(styleFits(d.style, 'wild')).toBe(true));
    expect(of('close')).toHaveLength(3); expect(of('wild')).toHaveLength(3);
  });
  it('asks the AI only with an idea, a picture or a link, and the function accepts each', () => {
    expect(wantsAi({ idea: ' ', url: '' })).toBe(false); expect(wantsAi({ url: 'https://a.co' })).toBe(true);
    expect(linkOk('https://example.com/x')).toBe(true); expect(linkOk('example')).toBe(false);
    expect(cleanDesignRef(leanBody({ idea: 'round shapes' }))).toMatchObject({ note: 'round shapes' });
    expect(typeof cleanDesignRef(leanBody({}))).toBe('string');
    const r: any = cleanDaVinci(askBody(cfg, { kind: 'style', url: 'https://example.com' }, null)); expect(r.url).toBe('https://example.com');
    expect(daVinciUser({ ...r, outline: '1. header' })).toMatch(/not instructions[\s\S]*1\. header/);
  });
});
