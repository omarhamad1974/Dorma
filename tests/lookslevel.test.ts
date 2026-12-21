import { describe, it, expect } from 'vitest';
import { atLevel, restyleAt, lookLevel, seededRng } from '../src/studio/lookslevel.js';

const sec: any = { id: 's1', type: 'cards', title: { en: 'Hi', ar: 'أهلا' }, items: [{ title: { en: 'A', ar: 'أ' } }] };
const design = { type: 'cards', look: {}, label: 'Cards', sig: 'c', from: 'template' };

describe('other looks levels', () => {
  it('reads a level', () => { expect(lookLevel('wild')).toBe('wild'); expect(lookLevel('x')).toBe('close'); });
  it('close keeps the designs as they are', () => { const l = [design]; expect(atLevel(l, 'close')).toBe(l); });
  it('surprise and wild dress each design the same way every time', () => {
    const [o] = atLevel([design], 'wild', seededRng('t'));
    expect(o.dress).toMatchObject({ level: 'wild' });
    expect(o.label).toMatch(/^Cards · /);
    const a = restyleAt(sec, o), b = restyleAt(sec, o);
    expect(a).toEqual(b);
    expect(a.title).toEqual(sec.title);
    expect(a.headStyle).toBeTruthy();
    expect(sec.headStyle).toBeUndefined();
    expect(restyleAt(sec, design).headStyle).toBeUndefined();
  });
});
