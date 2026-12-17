import { describe, expect, it } from 'vitest';
import { syncAction, isDraftChanged, whenText } from '../src/studio/draftsync';

describe('draft sync rules', () => {
  it('does nothing when the revision is the same', () => {
    expect(syncAction({ local: 4, server: 4, dirty: false })).toBe('same');
    expect(syncAction({ local: 4, server: 4, dirty: true })).toBe('same');
  });
  it('loads a newer draft quietly when nothing is unsaved here', () => {
    expect(syncAction({ local: 4, server: 6, dirty: false })).toBe('load');
  });
  it('asks when a newer draft exists and there are unsaved changes here', () => {
    expect(syncAction({ local: 4, server: 5, dirty: true })).toBe('conflict');
  });
  it('skips every check when the database has no revision column yet', () => {
    expect(syncAction({ local: null, server: 3, dirty: true })).toBe('skip');
    expect(syncAction({ local: 3, server: null, dirty: false })).toBe('skip');
  });
  it('recognises a refused save or publish', () => {
    expect(isDraftChanged({ message: 'draft_changed: the draft was changed from another device' })).toBe(true);
    expect(isDraftChanged({ code: 'P0409' })).toBe(true);
    expect(isDraftChanged({ code: 'DRAFT_CONFLICT' })).toBe(true);
    expect(isDraftChanged({ code: '42501', message: 'not allowed' })).toBe(false);
    expect(isDraftChanged(null)).toBe(false);
  });
  it('writes the time in plain words', () => {
    const now = new Date(2026, 11, 15, 15, 0);
    expect(whenText(new Date(2026, 11, 15, 14, 10).toISOString(), now)).toBe('14:10');
    expect(whenText(new Date(2026, 11, 14, 22, 5).toISOString(), now)).toBe('yesterday 22:05');
    expect(whenText('nonsense', now)).toBe('');
  });
});

import { deviceKind, makeStamp, whereText, fromText, publishPlan, studioOutdated, lagOf, freshUrl } from '../src/studio/draftsync';
describe('which device saved or published', () => {
  it('tells phones, tablets and computers apart', () => {
    expect(deviceKind('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148')).toBe('phone');
    expect(deviceKind('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari/537.36')).toBe('phone');
    expect(deviceKind('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe('tablet');
    expect(deviceKind('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120')).toBe('computer');
  });
  it('says where a change came from, seen from this window', () => {
    const me = makeStamp('computer', 'b1', 't1');
    expect(whereText(makeStamp('computer', 'b1', 't1'), me)).toBe('in this window');
    expect(whereText(makeStamp('computer', 'b1', 't2'), me)).toBe('in another window of this browser');
    expect(whereText(makeStamp('phone', 'b2', 'x'), me)).toBe('on your phone');
    expect(whereText('', me)).toBe('');
    const now = new Date(2026, 11, 17, 12, 0);
    expect(fromText(makeStamp('phone', 'b2', 'x'), me, new Date(2026, 11, 17, 8, 40).toISOString(), now)).toBe('on your phone at 08:40');
  });
  it('Publish: nothing new, ask first, or go', () => {
    const me = makeStamp('computer', 'b1', 't1'), phone = makeStamp('phone', 'b2', 'x');
    expect(publishPlan({ draftIsLive: true, draftStamp: phone, liveChangedElsewhere: true, tookOthers: true, mine: me })).toBe('nothing');
    expect(publishPlan({ draftIsLive: false, draftStamp: phone, liveChangedElsewhere: false, tookOthers: false, mine: me })).toBe('ask');
    expect(publishPlan({ draftIsLive: false, draftStamp: me, liveChangedElsewhere: true, tookOthers: false, mine: me })).toBe('ask');
    expect(publishPlan({ draftIsLive: false, draftStamp: me, liveChangedElsewhere: false, tookOthers: true, mine: me })).toBe('ask');
    expect(publishPlan({ draftIsLive: false, draftStamp: me, liveChangedElsewhere: false, tookOthers: false, mine: me })).toBe('go');
    expect(publishPlan({ draftIsLive: false, draftStamp: '', liveChangedElsewhere: false, tookOthers: false, mine: me })).toBe('ask');
  });
  it('a newer studio on the server', () => {
    expect(studioOutdated('abc', 'def')).toBe(true); expect(studioOutdated('abc', 'abc')).toBe(false);
    expect(studioOutdated('dev', 'def')).toBe(false); expect(studioOutdated('abc', null)).toBe(false);
  });
  it('fresh addresses and the site copy lag', () => {
    expect(freshUrl('https://x.io/Dorma/?site=a#admin', 5)).toBe('https://x.io/Dorma/?site=a&fresh=5#admin');
    const now = new Date(2026, 11, 17, 12, 0);
    expect(lagOf(new Date(2026, 11, 17, 8, 10).toISOString(), +new Date(2026, 11, 17, 8, 40), now)).toEqual({ copy: '08:10', live: '08:40' });
    expect(lagOf(new Date(2026, 11, 17, 8, 40).toISOString(), +new Date(2026, 11, 17, 8, 40), now)).toBeNull();
  });
});
