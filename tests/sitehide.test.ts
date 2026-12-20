import { describe, it, expect } from 'vitest';
import { siteEyebrowsHidden, modalMoreHidden, hideEyebrows } from '../src/studio/eyebrows';

describe('site-wide hide switches', () => {
  it('are off unless set to "hide"', () => {
    expect(siteEyebrowsHidden(undefined)).toBe(false);
    expect(siteEyebrowsHidden({ motion: { deco: {} } })).toBe(false);
    expect(siteEyebrowsHidden({ motion: { deco: { eyebrowsOff: '' } } })).toBe(false);
    expect(modalMoreHidden({ motion: { deco: { modalMore: '' } } })).toBe(false);
  });
  it('turn on with "hide" and stay independent', () => {
    const cfg = { motion: { deco: { eyebrowsOff: 'hide' } } };
    expect(siteEyebrowsHidden(cfg)).toBe(true);
    expect(modalMoreHidden(cfg)).toBe(false);
    expect(modalMoreHidden({ motion: { deco: { modalMore: 'hide' } } })).toBe(true);
  });
  it('hiding empties eyebrows but the saved section is untouched', () => {
    const sec = { eyebrow: 'Hi', num: '01', slides: [{ eyebrow: 'a' }] };
    const out = hideEyebrows(sec);
    expect(out.eyebrow).toBe(''); expect(out.slides[0].eyebrow).toBe('');
    expect(sec.eyebrow).toBe('Hi'); expect(sec.slides[0].eyebrow).toBe('a');
  });
});

import { servicePopup } from '../src/studio/servicesfill';
describe('service pop-up button', () => {
  const cat = { id: 'print', label: 'Print', parent: '', page: 'p-print' };
  it('shows only when the linked page exists', () => {
    expect((servicePopup({ categories: [cat], pages: [{ id: 'p-print' }] } as any, cat as any) as any).more.label).toBeTruthy();
    expect((servicePopup({ categories: [cat], pages: [] } as any, cat as any) as any).more.label).toBeFalsy();
    expect((servicePopup({ categories: [cat], pages: [{ id: 'p-print' }] } as any, { ...cat, page: '' } as any) as any).more.label).toBeFalsy();
  });
});
