import { describe, it, expect } from 'vitest';
import { TILES, DEFAULT_TILES, MAX_TILES, tilesFor, toggleTile, moveTile, tileCount } from '../src/studio/quickmodel.js';

describe('Quick mode tiles', () => {
  it('shows the 8 default tiles, in order, when nothing is chosen', () => {
    expect(tilesFor(null).map(t => t.id)).toEqual(DEFAULT_TILES);
    expect(DEFAULT_TILES.length).toBe(MAX_TILES);
  });
  it('leaves out tiles the role cannot open and fills the screen from the rest', () => {
    const allowed = (p: string) => !['inbox', 'clients', 'proposals', 'rfq'].includes(p);
    const t = tilesFor(null, allowed);
    expect(t.length).toBe(MAX_TILES);
    expect(t.some(x => x.panel === 'inbox')).toBe(false);
    expect(t[0].id).toBe('editPage');
  });
  it('keeps a person\'s own choice exactly, without filling up', () => {
    expect(tilesFor(['logo', 'editPage', 'nope', 'logo']).map(t => t.id)).toEqual(['logo', 'editPage']);
  });
  it('adds, removes and moves tiles, never past the limit', () => {
    let l = toggleTile(null, 'logo');
    expect(l).toEqual(DEFAULT_TILES); // already full
    l = toggleTile(l, 'messages'); expect(l).not.toContain('messages');
    l = toggleTile(l, 'logo'); expect(l[l.length - 1]).toBe('logo');
    expect(moveTile(l, 'logo', -1).slice(-2)).toEqual(['logo', l[l.length - 2]]);
    expect(moveTile(l, 'editPage', -1)).toEqual(l);
  });
  it('reads the number on a tile from the badges', () => {
    const m = TILES.find(t => t.id === 'messages');
    expect(tileCount(m, { unread: 3 })).toBe(3);
    expect(tileCount(TILES[0], { unread: 3 })).toBe(0);
  });
});
