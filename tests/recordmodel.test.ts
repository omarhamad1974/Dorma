import { describe, expect, it } from 'vitest';
import { recordType, micIssue, clock, micLevel, voiceWav, takeName } from '../src/studio/recordmodel';

describe('recording', () => {
  it('takes the best kind the browser makes, or leaves the choice to it', () => {
    expect(recordType((t: string) => t.startsWith('audio/webm'))).toBe('audio/webm;codecs=opus');
    expect(recordType((t: string) => t === 'audio/mp4')).toBe('audio/mp4');
    expect(recordType(() => false)).toBe(''); expect(recordType(() => { throw new Error('x'); })).toBe('');
  });
  it('says why the microphone did not open', () => {
    expect(micIssue({ name: 'NotAllowedError' })).toBe('blocked'); expect(micIssue({ name: 'NotFoundError' })).toBe('none');
    expect(micIssue({ name: 'NotReadableError' })).toBe('busy'); expect(micIssue(null)).toBe('failed');
  });
  it('shows time and level', () => {
    expect(clock(75.4)).toBe('1:15'); expect(clock(-1)).toBe('0:00');
    expect(micLevel(new Float32Array(8))).toBe(0); expect(micLevel(new Float32Array(8).fill(.9))).toBe(1);
  });
  it('cuts the silence at both ends and keeps a soft last word', () => {
    const rate = 1000, c = new Float32Array(5000);
    for (let i = 1000; i < 3000; i++) c[i] = i % 2 ? .3 : -.3;
    for (let i = 3000; i < 3500; i++) c[i] = i % 2 ? .01 : -.01;
    const w = voiceWav([c], rate)!;
    expect(w.secs).toBeCloseTo(2.8, 1); expect(w.bytes.length).toBe(44 + Math.round(w.secs * rate) * 2);
    expect(voiceWav([new Float32Array(5000)], rate)).toBeNull();
  });
  it('names a recording after its scene and sentence', () => {
    expect(takeName(2, 'en', 'We print it.')).toBe('Recording 02 EN · We print it.');
    expect(takeName(0, 'ar', '')).toBe('Recording 00 AR');
    expect(takeName(1, 'en', 'word '.repeat(20)).length).toBeLessThan(62);
  });
});
