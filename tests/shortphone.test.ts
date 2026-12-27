import src from '../src/studio/admin.js?raw';
import { describe, expect, it } from 'vitest';
import { foldKey, isFolded } from '../src/studio/comfort';
import { PHONE_FOLDS, startsFolded } from '../src/studio/phonefolds';

describe('groups that start folded on a phone', () => {
  it('names tabs that exist', () => {
    const keys = [...src.matchAll(/PANELS\s*=\s*(\[\[[\s\S]*?\]\]);/g)].flatMap((m) => [...m[1].matchAll(/\["([^"]+)","/g)].map((x) => x[1]));
    expect(keys.length).toBeGreaterThan(40);
    Object.keys(PHONE_FOLDS).forEach((k) => expect(keys, k).toContain(k));
  });
  it('folds the long groups and keeps the working ones open', () => {
    expect(startsFolded('categories', 'Your services tree at a glance')).toBe(true);
    expect(startsFolded('categories', 'Services')).toBe(false);
    expect(startsFolded('socialVideo', '1. Slides')).toBe(false);
    expect(startsFolded('socialVideo', '5. Closing message')).toBe(true);
    expect(startsFolded('socialVideo', '7. Make the video')).toBe(false);
  });
  it('folds every group but the named ones', () => {
    expect(startsFolded('health', 'Alt text · 39')).toBe(true);
    expect(startsFolded('health', 'Site connection and backups')).toBe(false);
    expect(startsFolded('missing', 'Page: Home · 2')).toBe(true);
  });
  it('leaves other tabs alone', () => {
    expect(startsFolded('buttons', 'Buttons')).toBe(false);
    expect(startsFolded('constructor', 'Buttons')).toBe(false);
  });
  it('does not fold anything new on a computer', () => { expect(isFolded({}, 'health', 'Alt text · 39')).toBe(false); });
  it('remembers a group although its count changes', () => {
    expect(foldKey('health', 'Alt text · 39')).toBe(foldKey('health', 'Alt text · 38'));
    expect(foldKey('shop', 'Products (4)')).toBe(foldKey('shop', 'Products'));
    expect(foldKey('langcheck', 'Page: Home · 1')).not.toBe(foldKey('langcheck', 'Page: About · 1'));
  });
});
