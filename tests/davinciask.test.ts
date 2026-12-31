import { describe, it, expect } from 'vitest';
import { askBody, takeDesigns } from '../src/studio/davinciask';
import { matter } from '../src/studio/davincigallery';
import { cleanDaVinci, daVinciSystem, daVinciBody, readDaVinci } from '../supabase/functions/ai-write/davinci';
import { STYLE_CHOICES } from '../src/studio/davincistyle';

const cfg: any = { theme: {}, site: {}, categories: [], media: [], pages: [], modals: [], blocks: [], icons: [] };
const M = matter(cfg, {}), S = { kind: 'section', job: 'open', idea: 'tall arches, lots of white', image: null };
const ask = (over = {}) => cleanDaVinci(askBody(cfg, { ...S, ...over }, M, { names: ['Old one'] } as any)) as any;
const reply = (designs: unknown) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ designs }) }] } }] });

describe('Da Vinci: asking the free AI', () => {
  it('the request passes the function’s own check, for sections and styles', () => {
    expect(ask()).toMatchObject({ kind: 'section', job: 'open', count: 3, avoid: ['Old one'] });
    expect(ask().choices.slot).toContain('title'); expect(ask().examples).toHaveLength(2);
    expect(ask({ kind: 'style' }).choices).toEqual(STYLE_CHOICES);
    expect(daVinciSystem(ask())).toContain('Never copy');
  });
  it('refuses an empty idea, a wrong picture and a picture too large', () => {
    expect(typeof cleanDaVinci(askBody(cfg, { ...S, idea: ' ' }, M))).toBe('string');
    expect(typeof cleanDaVinci(askBody(cfg, { ...S, idea: '', image: { mime: 'text/html', data: 'x' } }, M))).toBe('string');
    expect(cleanDaVinci(askBody(cfg, { ...S, image: { mime: 'image/png', data: 'x'.repeat(1_500_001) } }, M))).toMatch(/too large/);
  });
  it('sends the picture beside the words', () => {
    const r = ask({ image: { mime: 'image/png', data: 'AAAA' } }), b: any = daVinciBody(r, 'gemini-2.5-flash');
    expect(b.contents[0].parts[1]).toEqual({ inline_data: { mime_type: 'image/png', data: 'AAAA' } });
  });
  it('reads a design, drops what is not an id or a number, and never lets words through', () => {
    const out: any = readDaVinci(ask(), reply([{ name: 'Arch steps', say: 'Tall arches.', ground: 'paper', text: 'Buy now', boxes: [{ slot: 'title', c: 1, r: 2, w: 6, h: 3, size: 'xl', text: 'Buy now' }, { slot: 'pic', i: 0, c: 8, r: 1, w: 5, h: 10, frame: 'arch', color: '<b>' }] }]));
    expect(out.designs).toHaveLength(1); expect(JSON.stringify(out.designs[0].spec)).not.toMatch(/Buy now|<b>/);
    expect(out.designs[0].spec.boxes[0].d).toEqual([1, 2, 6, 3]);
  });
  it('says when the answer is blocked or empty', () => {
    expect(readDaVinci(ask(), { promptFeedback: { blockReason: 'SAFETY' } })).toEqual({ error: 'blocked' });
    expect(readDaVinci(ask(), { candidates: [{ content: { parts: [{ text: 'sorry' }] } }] })).toEqual({ error: 'empty' });
  });
  it('keeps the good designs and fills up to three with the studio’s rules', () => {
    const good = (readDaVinci(ask(), reply([{ name: 'Arch steps', say: 's', ground: 'paper', boxes: [{ slot: 'title', c: 1, r: 2, w: 6, h: 3, size: 'xl' }, { slot: 'text', c: 1, r: 6, w: 5, h: 2 }, { slot: 'pic', i: 0, c: 8, r: 1, w: 5, h: 10, frame: 'arch' }] }])) as any).designs;
    const got = takeDesigns(cfg, S, M, [...good, { name: 'Bad', spec: { boxes: 'no' } }]);
    expect(got.made).toBe(1); expect(got.list).toHaveLength(3); expect(got.list.map((d: any) => d.by)).toEqual(['ai', 'rules', 'rules']);
    expect(takeDesigns(cfg, { ...S, kind: 'style' }, M, null).list).toHaveLength(3);
  });
});
