/* Recording with the microphone, the plain rules (tests/recordmodel.test.ts). The browser part is recorder.js. */
import { tidyClip, wavFile } from './dishclip';

/** The kinds of recording a browser may make, best first. Whatever it is, the studio keeps a WAV, which plays everywhere. */
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
export const recordType = (can) => TYPES.find((t) => { try { return can(t); } catch { return false; } }) || '';

/** What stopped the microphone: 'blocked' (not allowed), 'none' (no microphone), 'busy' (another app has it) or 'failed'. */
export const micIssue = (e) => ({ NotAllowedError: 'blocked', SecurityError: 'blocked', NotFoundError: 'none', OverconstrainedError: 'none', NotReadableError: 'busy', AbortError: 'busy' })[e && e.name] || 'failed';

/** 75.4 → "1:15" */
export const clock = (s) => { const n = Math.max(0, Math.floor(+s || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
/** How full the level bar is (0 to 1) for one moment of sound. Speech is quiet as a number, so it is lifted. */
export const micLevel = (samples) => { let t = 0; for (const x of samples) t += x * x; return Math.min(1, Math.sqrt(t / (samples.length || 1)) * 5); };

export const VOICE_RATE = 32000, VOICE_SECS = 120;
/** A spoken sentence → a WAV file: the silence at both ends goes (the pauses are set in the studio) and the volume is evened
    out, gently enough to keep a soft last word. Null when nothing was heard. */
export function voiceWav(channels, rate) {
  const s = tidyClip(channels, rate, { quiet: .02, pad: .15 });
  return s ? { bytes: wavFile(s, rate), secs: s.length / rate } : null;
}
/** The name of a recording in the Library: its scene, its language and the start of its sentence. */
export function takeName(n, lang, sentence = '') {
  const s = sentence.trim(), short = s.length > 40 ? s.slice(0, 40).replace(/\s+\S*$/, '') + '…' : s;
  return 'Recording ' + String(n).padStart(2, '0') + ' ' + (lang === 'ar' ? 'AR' : 'EN') + (short ? ' · ' + short : '');
}
