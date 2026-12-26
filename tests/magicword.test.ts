import { describe, it, expect } from 'vitest';
// @ts-ignore
import { magicWords, magicCommand, partDesigns, applyPartLook, carouselIn, flowIn, pickOne, MAGIC_HELP, MAGIC_LEVELS } from '../src/studio/magicword.js';
// @ts-ignore
import { OPT } from '../src/studio/data.js';
// @ts-ignore
import { voiceSettings } from '../src/studio/voicemodel.js';

const lcg = (seed = 7) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };

describe('magic words', () => {
  it('defaults to Da Vinci and Bingo in English and Arabic, also for drafts saved with the old default', () => {
    expect(magicWords(undefined)).toEqual(expect.arrayContaining(['bingo', 'بينغو']));
    expect(magicWords('')).toContain('bingo');
    expect(magicWords({ magic: 'bingo, بينغو' })).toEqual(expect.arrayContaining(['da vinci', 'دافنشي', 'bingo']));
    expect(magicWords('bingo')).toEqual(['bingo']);
    expect(voiceSettings({ ai: {} }).magic).toMatch(/bingo/);
    expect(voiceSettings({ ai: {} }).magicListen).toBe(false);
  });
  it('takes the editor\'s own words, commas and case ignored', () => {
    expect(magicWords({ magic: 'Hoppa, Bingo!' })).toEqual(['hoppa', 'bingo']);
    expect(magicWords('abracadabra ، هوبا')).toEqual(['abracadabra', 'هوبا']);
  });
});

describe('magicCommand', () => {
  const W = magicWords('bingo, hoppa, بينغو');
  it('hears the word alone', () => {
    expect(magicCommand('Bingo!', W)).toMatchObject({ do: 'magic', level: '' });
    expect(magicCommand('hoppa', W)).toMatchObject({ level: '', word: 'hoppa' });
  });
  it('hears the level before or after the word', () => {
    expect(magicCommand('bingo page', W)!.level).toBe('page');
    expect(magicCommand('bingo the whole page', W)!.level).toBe('page');
    expect(magicCommand('title bingo', W)!.level).toBe('title');
    expect(magicCommand('bingo heading', W)!.level).toBe('title');
    expect(magicCommand('bingo flow', W)!.level).toBe('flow');
    expect(magicCommand('bingo pop-up', W)!.level).toBe('popup');
    expect(magicCommand('bingo popup', W)!.level).toBe('popup');
    expect(magicCommand('bingo carousel', W)!.level).toBe('carousel');
    expect(magicCommand('bingo cards', W)!.level).toBe('cards');
    expect(magicCommand('bingo buttons', W)!.level).toBe('buttons');
    expect(magicCommand('bingo block', W)!.level).toBe('block');
    expect(magicCommand('bingo section', W)!.level).toBe('section');
  });
  it('hears Arabic', () => {
    expect(magicCommand('بينغو', W)!.level).toBe('');
    expect(magicCommand('بينغو الصفحة', W)!.level).toBe('page');
    expect(magicCommand('بينغو العنوان', W)!.level).toBe('title');
  });
  it('hears Da Vinci however the browser writes it, long or short', () => {
    const D = magicWords('da vinci, دافنشي');
    ['Da Vinci', 'DaVinci!', 'davinciiiii', 'daaa vinciii', 'Da Vinchi', 'the Vinci', 'Leonardo da Vinci', 'دا فينشي', 'دافنتشي'].forEach((t) => expect(magicCommand(t, D), t).toMatchObject({ do: 'magic', level: '' }));
    ['da vinci page', 'Davinciii the whole page', 'page davinci', 'دافنشي الصفحة'].forEach((t) => expect(magicCommand(t, D)!.level, t).toBe('page'));
    expect(magicCommand('da vinci again', D)).toMatchObject({ again: true });
    ['vinci', 'da', 'invincible', 'david', 'open the page'].forEach((t) => expect(magicCommand(t, D), t).toBeNull());
  });
  it('hears "make a new one" and sends it to the Da Vinci maker', () => {
    const D = magicWords('da vinci, دافنشي');
    ['da vinci make a new one', 'da vinci new section', 'دافنشي قسم جديد'].forEach((t) => expect(magicCommand(t, D), t).toMatchObject({ level: 'new', kind: 'section' }));
    ['da vinci new page style', 'da vinci create a style', 'دافنشي صفحة جديدة'].forEach((t) => expect(magicCommand(t, D), t).toMatchObject({ level: 'new', kind: 'style' }));
    expect(magicCommand('da vinci page', D)!.level).toBe('page');
  });
  it('hears "again"', () => {
    expect(magicCommand('bingo again', W)).toMatchObject({ level: '', again: true });
  });
  it('ignores other words and long sentences that only mention it', () => {
    expect(magicCommand('undo', W)).toBeNull();
    expect(magicCommand('bingos', W)).toBeNull();
    expect(magicCommand('we played bingo last night with all of the team', W)).toBeNull();
  });
  it('every level has help', () => {
    expect(MAGIC_HELP.map((x: any) => x[0]).sort()).toEqual(MAGIC_LEVELS.map((x: any) => x[0]).sort());
  });
});

describe('part looks', () => {
  it('gives three different title looks, none like now', () => {
    const sec = { id: 's', type: 'cards', headStyle: 'glow' };
    const three = partDesigns(sec, 'title', OPT, { rng: lcg(3) });
    expect(three.length).toBe(3);
    expect(new Set(three.map((x: any) => x.sig)).size).toBe(3);
    three.forEach((x: any) => { expect(x.set).toHaveProperty('headStyle'); expect(x.label).toBeTruthy(); });
  });
  it('prefers looks not used yet', () => {
    const sec = { id: 's', type: 'cards' };
    const a = partDesigns(sec, 'buttons', OPT);
    const seen = new Set(a.map((x: any) => x.sig));
    const b = partDesigns(sec, 'buttons', OPT, { seen });
    expect(b.filter((x: any) => !seen.has(x.sig)).length).toBe(3);
  });
  it('cards change surface, corners and hover; empty values clear the key', () => {
    const sec: any = { id: 's', type: 'cards', cardLook: 'glass' };
    const [o] = partDesigns(sec, 'cards', OPT, { n: 1 });
    expect(Object.keys(o.set).sort()).toEqual(['cardHover', 'cardLook', 'cardRound']);
    applyPartLook(sec, { cardLook: 'print', cardRound: '' });
    expect(sec.cardLook).toBe('print'); expect('cardRound' in sec).toBe(false);
  });
  it('an unknown part gives nothing', () => { expect(partDesigns({ type: 'cards' }, 'words', OPT)).toEqual([]); });
});

describe('finding the part', () => {
  const sections = [{ id: 'a', type: 'cards' }, { id: 'h', type: 'heroCarousel', slides: [{ flowId: 'f2' }] }, { id: 'x', type: 'hero', flowId: 'f1' }];
  const cfg = { flows: [{ id: 'f1' }, { id: 'f2' }] };
  it('carousel: the section itself, else the first one', () => {
    expect(carouselIn(sections, sections[1])!.id).toBe('h');
    expect(carouselIn(sections, sections[0])!.id).toBe('h');
    expect(carouselIn([{ id: 'a', type: 'cards' }], null)).toBeNull();
  });
  it('flow: the section\'s own, a slide\'s, else the first on the page', () => {
    expect(flowIn(cfg, sections, sections[2])!.id).toBe('f1');
    expect(flowIn(cfg, sections, sections[1])!.id).toBe('f2');
    expect(flowIn(cfg, sections, sections[0])!.id).toBe('f2');
    expect(flowIn(cfg, [], null)).toBeNull();
  });
  it('pickOne', () => { expect(pickOne([1, 2, 3], () => 0.99)).toBe(3); expect(pickOne([], () => 0)).toBeNull(); });
});
