import { describe, it, expect } from 'vitest';
// @ts-ignore
import { secs, size, dataBytes, addRecord, summary, doneLine } from '../src/studio/pubtime.js';
const rec = (totalMs: number, bytes = 300000): any => ({ at: 1, bytes, checkMs: 100, saveMs: 200, liveMs: totalMs - 300, totalMs });
describe('publish timing', () => {
  it('formats times and sizes', () => { expect(secs(850)).toBe('850 ms'); expect(secs(2400)).toBe('2.4 s'); expect(secs(65000)).toBe('1 min 5 s'); expect(size(430000)).toBe('420 KB'); expect(size(1.3 * 1048576)).toBe('1.3 MB'); });
  it('measures the data in UTF-8 bytes', () => { expect(dataBytes({ a: 'é' })).toBe(JSON.stringify({ a: 'é' }).length + 1); });
  it('keeps the newest ten', () => { let l: any[] = []; for (let i = 0; i < 14; i++) l = addRecord(l, rec(i * 10)); expect(l.length).toBe(10); expect(l[9].totalMs).toBe(130); });
  it('says splitting would not help when small and quick', () => { const s = summary([rec(2000)]); expect(s.advice).toMatch(/would not help/); expect(s.lines[0]).toMatch(/2 s to go live/); expect(doneLine(rec(2000))).toBe('Went live in 2 s.'); });
  it('advises splitting when the data is over 1.5 MB, and points at the connection when often slow', () => {
    expect(summary([rec(3000, 2 * 1048576)]).advice).toMatch(/Splitting/);
    expect(summary([rec(20000), rec(25000), rec(1000)]).advice).toMatch(/connection/);
    expect(summary([]).lines.length).toBe(0);
  });
});
