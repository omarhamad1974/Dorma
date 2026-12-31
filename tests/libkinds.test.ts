import { describe, it, expect } from 'vitest';
import { TYPE_GROUPS, typeGroup, inTypeGroup, typeCounts, typeChips, fmtDuration, badgeFor, needsDuration } from '../src/studio/libkinds.js';

const list = [{ kind: 'image' }, { kind: 'image' }, { kind: 'video', duration: 75 }, { kind: 'audio' }, { kind: 'pdf' }, { kind: 'article' }];

describe('library types', () => {
  it('has Images, Videos, Music, Animations and Documents chips', () => {
    expect(TYPE_GROUPS.map(g => g[1])).toEqual(['All', 'Images', 'Videos', 'Music', 'Animations', 'Documents', '3D models', 'Scenes']);
  });
  it('maps old filter values', () => {
    expect(typeGroup('pdf')).toBe('doc'); expect(typeGroup('article')).toBe('doc'); expect(typeGroup('nope')).toBe(''); expect(typeGroup('audio')).toBe('audio');
  });
  it('filters by group', () => {
    expect(list.filter(m => inTypeGroup(m, 'doc')).length).toBe(2);
    expect(list.filter(m => inTypeGroup(m, '')).length).toBe(6);
    expect(list.filter(m => inTypeGroup(m, 'audio')).length).toBe(1);
  });
  it('counts and hides empty chips but keeps the picked one', () => {
    expect(typeCounts(list)).toMatchObject({ '': 6, image: 2, video: 1, audio: 1, doc: 2, scene: 0 });
    expect(typeChips(list).map(c => c.v)).toEqual(['', 'image', 'video', 'audio', 'doc']);
    expect(typeChips(list, 'scene').find(c => c.v === 'scene')).toMatchObject({ n: 0, on: true });
  });
  it('formats lengths', () => {
    expect(fmtDuration(75)).toBe('1:15'); expect(fmtDuration(5)).toBe('0:05'); expect(fmtDuration(3725)).toBe('1:02:05'); expect(fmtDuration(0)).toBe(''); expect(fmtDuration(NaN)).toBe('');
  });
  it('badges say the type', () => {
    expect(badgeFor({ kind: 'video', duration: 75 })).toMatchObject({ icon: 'video', text: '1:15' });
    expect(badgeFor({ kind: 'video', embed: { provider: 'youtube' } })?.text).toBe('YouTube');
    expect(badgeFor({ kind: 'audio' })).toMatchObject({ icon: 'audio', text: '' });
    expect(badgeFor({ kind: 'pdf' })?.text).toBe('PDF');
  });
  it('knows which files need their length read', () => {
    expect(needsDuration({ kind: 'video' })).toBe(true); expect(needsDuration({ kind: 'video', duration: 4 })).toBe(false);
    expect(needsDuration({ kind: 'video', embed: {} })).toBe(false); expect(needsDuration({ kind: 'image' })).toBe(false);
  });
});
