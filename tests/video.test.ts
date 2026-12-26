import { describe, expect, it } from 'vitest';
import { youtubeId, youtubeStart, embedUrl, thumbUrl, videoOf, playerNews, isShort, sizeKey } from '../src/studio/video';
import { TEMPLATES, DORMA_SERVICES } from '../src/studio/blocks';
import { SECTION_TYPES, SECTION_BLANK, OPT } from '../src/studio/data';

describe('YouTube links', () => {
  const ID = 'aqz-KE-bpKQ';
  it('finds the video id in every kind of link', () => {
    for (const u of [ID, `https://www.youtube.com/watch?v=${ID}`, `youtube.com/watch?feature=share&v=${ID}&t=30`, `https://youtu.be/${ID}?si=abc`, `https://m.youtube.com/watch?v=${ID}`,
      `https://www.youtube.com/shorts/${ID}`, `https://www.youtube.com/embed/${ID}?start=5`, `https://www.youtube-nocookie.com/embed/${ID}`, `https://www.youtube.com/live/${ID}`,
      `<iframe width="560" height="315" src="https://www.youtube.com/embed/${ID}?si=x" title="YouTube video player"></iframe>`]) expect(youtubeId(u), u).toBe(ID);
  });
  it('refuses links that are not YouTube videos', () => {
    for (const u of ['', 'hello', 'https://vimeo.com/12345678', `https://evil.com/watch?v=${ID}`, 'https://www.youtube.com/@dorma', 'https://www.youtube.com/watch?v=short']) expect(youtubeId(u), u).toBe('');
  });
  it('reads the start time', () => {
    expect(youtubeStart(`https://youtu.be/${ID}?t=90`)).toBe(90);
    expect(youtubeStart(`https://youtu.be/${ID}?t=1m30s`)).toBe(90);
    expect(youtubeStart(`https://www.youtube.com/watch?v=${ID}&t=1h2m3s`)).toBe(3723);
    expect(youtubeStart(`https://www.youtube.com/embed/${ID}?start=12`)).toBe(12);
    expect(youtubeStart(ID)).toBe(0);
  });
  it('plays from youtube-nocookie with the chosen options', () => {
    const u = new URL(embedUrl(ID, { autoplay: true, mute: true, loop: true, start: 42, lang: 'ar' }));
    expect(u.origin).toBe('https://www.youtube-nocookie.com'); expect(u.pathname).toBe('/embed/' + ID);
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ autoplay: '1', mute: '1', loop: '1', playlist: ID, start: '42', rel: '0', playsinline: '1', hl: 'ar' });
    expect(embedUrl('not an id')).toBe('');
    expect(thumbUrl(ID)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
    expect(isShort(`https://youtube.com/shorts/${ID}`)).toBe(true);
    expect(sizeKey('medium')).toBe('medium'); expect(sizeKey('huge')).toBe('page');
  });
});

describe('new sections and templates', () => {
  it('has settings, defaults and templates for video and services', () => {
    for (const t of ['video', 'services'] as const) { expect(SECTION_TYPES[t]).toBeTruthy(); expect(SECTION_BLANK[t]()).toBeTruthy(); expect(TEMPLATES.some((x) => x.type === t)).toBe(true); }
    expect(OPT.photoWidths.map((o) => o[0])).toEqual(['small', 'medium', 'narrow', 'page', 'full']);
    expect(OPT.splits.map((o) => o[0])).toEqual(['33', '40', '50', '60', '67']);
  });
  it('fills the services template with both groups, in English and Arabic, without the removed demo pages', () => {
    const g = DORMA_SERVICES();
    expect(g.map((x) => x.title.en)).toEqual(['Dorma Agency', 'Print & Production']);
    g.forEach((x) => x.items.forEach((it) => { expect(it.title.en && it.title.ar).toBeTruthy(); expect(it.action.type).toBe('page'); expect(it.action.target).not.toMatch(/demo/); }));
    expect(g[1].items.filter((it) => it.sub).length).toBe(3);
  });
});

describe('a section with a choice of video', () => {
  const cfg: any = { media: [{ id: 'v', kind: 'video', url: 'x.mp4' }, { id: 'y', kind: 'video', embed: { provider: 'youtube', id: 'dQw4w9WgXcQ' } }, { id: 'vi', kind: 'video', embed: { provider: 'vimeo', id: '1' } }, { id: 'p', kind: 'image' }] };
  it('takes the YouTube link, its start time, or a Library video', () => {
    expect(videoOf(cfg, { url: 'https://youtu.be/dQw4w9WgXcQ?t=12' })).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ', start: 12 });
    expect(videoOf(cfg, { url: 'https://youtu.be/dQw4w9WgXcQ?t=12', start: 3 })).toMatchObject({ start: 3 });
    expect(videoOf(cfg, { from: 'file', clip: 'v' })).toMatchObject({ kind: 'file', media: { id: 'v' } }); expect(videoOf(cfg, { from: 'file', clip: 'y' })).toMatchObject({ kind: 'youtube' });
    ['vi', 'p', 'gone', ''].forEach((clip) => expect(videoOf(cfg, { from: 'file', clip })).toBeNull()); expect(videoOf(cfg, { url: 'https://example.com' })).toBeNull();
  });
  it('reads what the player says and ignores everything else', () => {
    expect(playerNews('{"event":"infoDelivery","info":{"playerState":1,"muted":true}}')).toEqual({ state: 1, muted: true }); expect(playerNews({ event: 'onStateChange', info: 0 })).toEqual({ state: 0 });
    ['hello', '{"event":"infoDelivery","info":{"currentTime":3}}', '{"event":"other","info":1}', null, 5].forEach((x) => expect(playerNews(x as any)).toBeNull());
  });
  it('can be steered from the page only when asked', () => {
    expect(embedUrl('dQw4w9WgXcQ', { api: true, origin: 'https://a.test' })).toContain('enablejsapi=1&origin=https%3A%2F%2Fa.test'); expect(embedUrl('dQw4w9WgXcQ')).not.toContain('enablejsapi');
  });
});
