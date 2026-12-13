/* ================= SUBTITLES FROM SPEECH (pure) =================
   Written captions that follow what is said in a Library video (a voice-over, an interview…), in English and Arabic.
   They are made free in the studio's browser (transcribe.js: Whisper speech-to-text + a small translation model,
   nothing is sent to an AI service), edited line by line (subspanel.js), shown over the video on the site (subsite.js)
   and drawn into Social videos (makerart.js).
   Stored on the Library item: m.subs = { lang: spoken "en"|"ar", cues:[{ s, e, en, ar }], show, size, look, at, made }.
   No DOM here: tests/subtitles.test.ts. */

export const SUB_LANGS = [['ar', 'Arabic'], ['en', 'English'], ['auto', 'Let it guess']];
/** Speech models (free, downloaded once by the browser from Hugging Face, then kept in its cache). */
export const SUB_MODELS = {
  quick: { id: 'Xenova/whisper-base', mb: 80, label: 'Quick (good for clear English)' },
  better: { id: 'Xenova/whisper-small', mb: 250, label: 'Better, slower (best for Arabic)' },
};
/** Translation models for the other language (free, in the browser). */
export const TRANSLATE_MODELS = { 'en-ar': { id: 'Xenova/opus-mt-en-ar', mb: 75, prefix: '>>ara<< ' }, 'ar-en': { id: 'Xenova/opus-mt-ar-en', mb: 75, prefix: '' } };
export const SUB_SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']];
export const SUB_LOOKS = [['box', 'White words on a dark box'], ['shadow', 'White words with a shadow, no box'], ['accent', 'Dark words on the accent colour']];
export const SUB_PLACES = [['bottom', 'Bottom'], ['top', 'Top'], ['middle', 'Middle']];
/** Size of the words as a share of the video's height (site uses it with a minimum in pixels). */
export const SUB_SCALE = { s: 0.042, m: 0.052, l: 0.066 };

const oneOf = (v, list, d) => (list.some(x => x[0] === v) ? v : d);
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const round = t => Math.round(Math.max(0, t) * 100) / 100;

/** Removes the things Whisper writes for non-speech ([Music], (applause), ♪…) and tidies the spaces. */
export function cleanText(t) {
  return String(t ?? '')
    .replace(/\[[^\]]*\]|\([^)]*(music|applause|laughter|silence|موسيقى|تصفيق|ضحك)[^)]*\)|[♪♫]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A tidy copy of a cue list: numbers, order, no empty or broken lines. */
export function cleanCues(cues) {
  return (Array.isArray(cues) ? cues : [])
    .filter(c => c && typeof c === 'object')
    .map(c => {
      const s = round(num(c.s)), e = round(Math.max(num(c.e), s + 0.3));
      return { s, e, en: String(c.en ?? '').trim(), ar: String(c.ar ?? '').trim() };
    })
    .filter(c => c.en || c.ar)
    .sort((a, b) => a.s - b.s);
}

/** m.subs with every key filled (null when there is nothing to keep). */
export function normSubs(s) {
  if (!s || typeof s !== 'object') return null;
  const cues = cleanCues(s.cues);
  return {
    lang: s.lang === 'ar' ? 'ar' : 'en',
    cues,
    show: s.show !== false,
    size: oneOf(s.size, SUB_SIZES, 'm'),
    look: oneOf(s.look, SUB_LOOKS, 'box'),
    at: oneOf(s.at, SUB_PLACES, 'bottom'),
    made: typeof s.made === 'string' ? s.made : '',
  };
}

/** The video's subtitles when it has some lines (else null). */
export function subsOf(cfg, id) {
  const m = id && (cfg && Array.isArray(cfg.media) ? cfg.media : []).find(x => x && x.id === id);
  if (!m || m.kind !== 'video' || m.embed) return null;
  const s = normSubs(m.subs);
  return s && s.cues.length ? s : null;
}

/** The line on screen at time t (seconds into the clip), or null. */
export function cueAt(cues, t) {
  const list = Array.isArray(cues) ? cues : [];
  for (let i = 0; i < list.length; i++) { const c = list[i]; if (t >= c.s && t < c.e) return c; if (c.s > t) break; }
  return null;
}

/** The words of a line in a language; a line not written in that language yet shows the spoken one. */
export function cueText(c, lang, spoken = 'en') {
  if (!c) return '';
  return (lang === 'ar' ? c.ar : c.en) || (spoken === 'ar' ? c.ar : c.en) || c.en || c.ar || '';
}

/** How many lines still miss a language. */
export function missingIn(cues, lang) { return (Array.isArray(cues) ? cues : []).filter(c => !String(c[lang] || '').trim()).length; }

/** Splits text into pieces of at most maxChars, at sentence ends first, then commas, then spaces. */
export function splitText(text, maxChars = 84) {
  const t = cleanText(text);
  if (!t) return [];
  if (t.length <= maxChars) return [t];
  const out = [];
  let rest = t;
  while (rest.length > maxChars) {
    const head = rest.slice(0, maxChars + 1);
    let cut = -1;
    for (const re of [/[.!?؟。]\s/g, /[,،;؛:]\s/g, /\s/g]) {
      let m, last = -1;
      re.lastIndex = 0;
      while ((m = re.exec(head))) if (m.index >= maxChars * 0.4) last = m.index + (m[0].length > 1 ? 1 : 0);
      if (last > 0) { cut = last; break; }
    }
    if (cut <= 0) cut = maxChars;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

/** Lines from Whisper's timed pieces ({ timestamp:[start,end], text }). offset: where this window starts in the video.
    Long pieces are cut into readable lines, sharing their time by length. */
export function cuesFromChunks(chunks, { lang = 'en', offset = 0, maxChars = 84, maxDur = 7, end = 0 } = {}) {
  const out = [];
  const list = Array.isArray(chunks) ? chunks : [];
  list.forEach((ch, i) => {
    if (!ch) return;
    const ts = Array.isArray(ch.timestamp) ? ch.timestamp : [0, null];
    const next = list[i + 1] && Array.isArray(list[i + 1].timestamp) ? list[i + 1].timestamp[0] : null;
    const s0 = num(ts[0]);
    let e0 = ts[1] == null ? (next != null ? num(next) : (end ? end - offset : s0 + 3)) : num(ts[1]);
    if (e0 <= s0) e0 = s0 + 1;
    const pieces = splitText(ch.text, maxChars);
    if (!pieces.length) return;
    const total = pieces.reduce((n, p) => n + p.length, 0) || 1;
    let at = s0;
    pieces.forEach(p => {
      const d = (e0 - s0) * (p.length / total);
      const s = round(offset + at), e = round(offset + Math.min(at + d, at + maxDur));
      out.push({ s, e: Math.max(e, s + 0.5), en: lang === 'ar' ? '' : p, ar: lang === 'ar' ? p : '' });
      at += d;
    });
  });
  // no overlaps: a line ends when the next one starts
  for (let i = 0; i < out.length - 1; i++) if (out[i].e > out[i + 1].s) out[i].e = Math.max(out[i].s + 0.2, out[i + 1].s);
  return out;
}

/** Where to cut long audio into pieces of at most `max` seconds for Whisper: at the quietest moment in the last
    `look` seconds of each piece, so words are not cut in half. Returns [[start, end]] in samples. */
export function splitWindows(samples, sr = 16000, { max = 30, look = 6, frame = 0.1 } = {}) {
  const n = samples ? samples.length : 0, maxN = Math.round(max * sr), out = [];
  if (!n) return out;
  let start = 0;
  while (n - start > maxN) {
    const fN = Math.max(1, Math.round(frame * sr)), from = start + Math.round((max - look) * sr), to = start + maxN - fN;
    let best = to, bestE = Infinity;
    for (let p = from; p <= to; p += fN) {
      let e = 0;
      for (let k = p; k < p + fN; k++) e += samples[k] * samples[k];
      if (e < bestE) { bestE = e; best = p + Math.floor(fN / 2); }
    }
    out.push([start, best]);
    start = best;
  }
  out.push([start, n]);
  return out;
}

/** Puts new lines from a later window after the ones already made (drops repeats Whisper makes at the joins). */
export function joinCues(a, b) {
  const out = [...a];
  b.forEach(c => {
    const last = out[out.length - 1];
    const same = last && (last.en || last.ar) === (c.en || c.ar) && c.s - last.e < 1.5;
    if (same) last.e = Math.max(last.e, c.e);
    else out.push(c);
  });
  return out;
}

/* ---------- times as people read them ---------- */
const pad = (n, w = 2) => String(n).padStart(w, '0');
/** 00:01:02,300 (SRT) or 00:01:02.300 (VTT). */
export function fmtStamp(t, sep = ',') {
  const ms = Math.round(Math.max(0, num(t)) * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return pad(h) + ':' + pad(m) + ':' + pad(s) + sep + pad(ms % 1000, 3);
}
/** 1:02.3 for the studio's time boxes. */
export function shortTime(t) {
  const d = Math.round(Math.max(0, num(t)) * 10) / 10, m = Math.floor(d / 60), s = d - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
/** Reads 1:02.3, 62.3, 00:01:02,300 or 01:02:03.4 back to seconds (NaN when it can't). */
export function readTime(v) {
  const t = String(v ?? '').trim().replace(',', '.');
  if (!t) return NaN;
  const parts = t.split(':').map(x => +x);
  if (parts.some(x => !Number.isFinite(x))) return NaN;
  return parts.reduce((acc, x) => acc * 60 + x, 0);
}

/** A subtitle file (.srt) in one language; lines without that language use the spoken one. */
export function toSrt(cues, lang, spoken = 'en') {
  return cleanCues(cues).map((c, i) => (i + 1) + '\n' + fmtStamp(c.s) + ' --> ' + fmtStamp(c.e) + '\n' + cueText(c, lang, spoken)).join('\n\n') + '\n';
}
/** A WebVTT file (.vtt) in one language. */
export function toVtt(cues, lang, spoken = 'en') {
  return 'WEBVTT\n\n' + cleanCues(cues).map(c => fmtStamp(c.s, '.') + ' --> ' + fmtStamp(c.e, '.') + '\n' + cueText(c, lang, spoken)).join('\n\n') + '\n';
}
/** Reads an .srt or .vtt file into [{ s, e, text }]. */
export function parseSubs(text) {
  const out = [];
  String(text ?? '').replace(/\r/g, '').replace(/^﻿/, '').split(/\n\s*\n/).forEach(block => {
    const lines = block.split('\n').map(x => x.trim()).filter(Boolean);
    const i = lines.findIndex(l => l.includes('-->'));
    if (i < 0) return;
    const [a, b] = lines[i].split('-->').map(x => x.trim().split(/\s+/)[0]);
    const s = readTime(a), e = readTime(b);
    const words = lines.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (Number.isFinite(s) && Number.isFinite(e) && words) out.push({ s: round(s), e: round(Math.max(e, s + 0.3)), text: words });
  });
  return out;
}
/** Puts the lines of a subtitle file into one language: a line that overlaps an existing one fills it, others are added. */
export function importInto(cues, parsed, lang) {
  const list = cleanCues(cues), key = lang === 'ar' ? 'ar' : 'en';
  (parsed || []).forEach(p => {
    const hit = list.find(c => Math.min(c.e, p.e) - Math.max(c.s, p.s) > 0.5 * Math.min(c.e - c.s, p.e - p.s));
    if (hit) hit[key] = p.text;
    else list.push({ s: p.s, e: p.e, en: key === 'en' ? p.text : '', ar: key === 'ar' ? p.text : '' });
  });
  return cleanCues(list);
}

/* ---------- Social video maker ---------- */
/** What a slide clip draws: its lines and look, when the video wants subtitles and the clip has some (else null). */
export function makerSubs(cfg, id, v) {
  if (!v || v.subs === 'off') return null;
  const s = subsOf(cfg, id);
  return s ? { cues: s.cues, spoken: s.lang, look: s.look, size: v.subsSize || s.size, at: v.subsAt || 'bottom' } : null;
}
