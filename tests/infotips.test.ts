import { describe, it, expect } from 'vitest';
import { shouldTuck, scopeFor, shortLead, splitLabel, LONG } from '../src/studio/infotips';

describe('info icons', () => {
  it('folds only long descriptions', () => {
    expect(shouldTuck('Seconds.')).toBe(false);
    expect(shouldTuck('x'.repeat(LONG))).toBe(true);
    expect(shouldTuck('  a   b  ')).toBe(false);
  });
  it('says what a change affects on each kind of tab', () => {
    expect(scopeFor('theme')).toMatch(/whole site/);
    expect(scopeFor('pages', 'section')).toBe('Only this section, on this page.');
    expect(scopeFor('pages')).toBe('Only this page.');
    expect(scopeFor('carousels', 'slide')).toBe('Only this slide.');
    expect(scopeFor('flows')).toMatch(/everywhere it is used/);
    expect(scopeFor('modals', 'section')).toMatch(/inside this pop-up/);
    expect(scopeFor('blockLib')).toMatch(/linked copy/);
    expect(scopeFor('unknown')).toBe('');
  });
  it('moves a long note in brackets out of a setting name', () => {
    expect(splitLabel("Hide the Dorma logo in this modal's header (Design → Logo → Modal header sets it for all)")).toEqual(["Hide the Dorma logo in this modal's header", 'Design → Logo → Modal header sets it for all.']);
    expect(splitLabel('Height in px (empty = same)')).toBe(null);
    expect(splitLabel('Title')).toBe(null);
    expect(splitLabel('Label (e.g. quote, services, contact)')).toBe(null);
  });
  it('keeps a short first sentence beside an "i" with no title', () => {
    expect(shortLead('Each page is a stack of sections. Pick a layout.')).toBe('Each page is a stack of sections.');
    expect(shortLead('A very long first sentence that keeps going and going well past the limit here.').endsWith('…')).toBe(true);
  });
});
