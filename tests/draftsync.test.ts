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
