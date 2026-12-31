/* ================= A CAROUSEL AS A VIDEO: ITS CHOICES =================
   What My carousels › Make a video remembers for each carousel, and what is worked out from it: shapes, languages, about
   how long one round takes. Filming: carouselfilm.js. Screen: carouselfilmpanel.js. Pure, no DOM. tests/carouselfilm.test.ts. */
import { VIDEO_SIZES } from './maker';
import { AD_SHAPES } from './adcarousels';
import { timeOf, carouselTimes, setStay, slideButtons } from './carouseltime';
import { normalizeVoice, voNeed, voOf, voScenes } from './voiceover';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** The longest video, in seconds: beyond this a file no longer fits the Library in good quality. */
export const FILM_MAX = 180;
/** What a video does with the carousel's flows: [key, name, what happens]. '' = as on the site. */
export const FILM_FLOWS = [['', 'As on the site', 'The buttons are shown the way the page shows them.'], ['steps', 'One by one', 'The video goes through every button of each slide: its picture and its line take their turn.'], ['off', 'Leave them out', 'Only the slides, without their buttons.']];
export const FILM_DEFAULTS = { shape: 'vertical', lang: 'en', logo: true, flows: '', lowFree: true, music: '', volume: 0.8, musicStart: 0, fadeOut: true };

/** The choices of one carousel, with every gap filled. like: the carousel's own preview shape; langs: the site's languages. */
export function normalizeFilm(f, { langs = ['en'], like = '' } = {}) {
  const o = isObj(f) ? f : {}, out = { ...FILM_DEFAULTS, ...o };
  if (!VIDEO_SIZES.some((s) => s[0] === o.shape)) out.shape = VIDEO_SIZES.some((s) => s[0] === like) ? like : FILM_DEFAULTS.shape;
  if (!(langs.includes(out.lang) || (out.lang === 'both' && langs.length > 1))) out.lang = langs[0];
  if (!FILM_FLOWS.some((x) => x[0] === out.flows)) out.flows = '';
  out.lowFree = out.lowFree !== false; out.logo = out.logo !== false; out.fadeOut = out.fadeOut !== false; out.music = typeof out.music === 'string' ? out.music : '';
  const v = +out.volume; out.volume = isFinite(v) ? Math.max(0, Math.min(1, v)) : FILM_DEFAULTS.volume; out.musicStart = Math.max(0, +out.musicStart || 0);
  out.post = isObj(o.post) ? o.post : {};
  /* the words are on the slide already, so the sentence is not shown twice unless asked for */
  out.voice = normalizeVoice({ caption: false, at: 'top', /* the slide's own words sit lower */ ...(isObj(o.voice) ? o.voice : {}) });
  return out;
}
/** The languages to make, one video each. */
export const filmLangs = (f, langs) => (f.lang === 'both' ? langs : [f.lang]);
/** A shape's video size and the size the carousel is shown at while it is filmed: { w, h, view: [key, label, width, height] }. */
export function filmSize(shape) {
  const s = VIDEO_SIZES.find((x) => x[0] === shape) || VIDEO_SIZES[0]; return { w: s[2], h: s[3], view: AD_SHAPES.find((x) => x[0] === s[0]) };
}
/** Two videos with the same signature show the same thing. */
export const filmSig = (a, f, lang) => { const { post: _post, lang: _lang, ...look } = f; return JSON.stringify([a, look, lang]); };

/** About how long one round takes. The first slide's time starts when its words are in; every change adds its own. rows: carouseltime.js carouselTimes. */
export function filmLength(rows, motion = {}, sec = {}) {
  let t = 0, first = true;
  (rows || []).filter((r) => !r.hidden).forEach((r) => {
    const change = Math.max(0.7, timeOf({ motion }, sec, r.slide, 'change').v || 0);
    if (first) t += 0.35 + 1.1 + Math.max(0, ...r.lines.filter((l) => l.key !== 'flow').map((l) => l.at)); else t += change;
    first = false; t += r.stay + r.steps * change;
  });
  return Math.round(t * 10) / 10;
}
/** The post format of a network that this shape fits best: the nearest in proportion. formats: social.js FORMATS[net]. */
export function formatFor(formats, shape) {
  const { w, h } = filmSize(shape), want = Math.log(w / h); let best = '', off = Infinity;
  (formats || []).forEach(([k, , fw, fh]) => { const d = Math.abs(Math.log(fw / fh) - want); if (d < off) { off = d; best = k; } }); return best;
}

/* ---------- the voiceover ---------- */
const shownSlides = (sec) => ((sec && sec.slides) || []).filter((s) => isObj(s) && !s.hidden);
/** The carousel in the shape the voiceover rules read (voiceover.js): its shown slides are the scenes; no opening, no closing. */
export const voiceVideo = (sec, f, lang) => ({ lang: lang === 'ar' ? 'ar' : 'en', voice: f.voice, slides: shownSlides(sec), intro: null, outro: null, volume: f.volume, musicStart: f.musicStart, fadeOut: f.fadeOut });
/** Scenes with a recording in this language, and scenes with a sentence and no recording. */
export function voiceCount(sec, f, lang) {
  const v = voiceVideo(sec, f, lang), L = voScenes(v).map((s) => voOf(v, s.obj)).filter(Boolean); return { files: L.filter((x) => x.file).length, lines: L.filter((x) => !x.file).length };
}
/** Has this carousel flows of its own to show or leave out? One filled from the services always has its buttons. */
export const hasFlows = (cfg, sec) => !!sec && (sec.source === 'tree' ? !sec.hideButtons : shownSlides(sec).some((s) => slideButtons(cfg, sec, s).length > 0));
/** The carousel as it is filmed: its flows as chosen, the bottom kept free or not (_low, read by site.js), and every slide at least as long as its voice. The carousel itself is not changed. */
export function filmedCarousel(cfg, sec, f, lang) {
  const out = { ...sec };
  if (f.flows === 'off') out.hideButtons = true;
  else if (f.flows === 'steps' && sec.source !== 'tree') out.steps = 'stay';
  if (!f.lowFree) out._low = false;
  return withVoices(cfg, out, f, lang);
}
/** Every slide stays at least as long as its voice. */
export function withVoices(cfg, sec, f, lang) {
  if (!f.voice.on || !shownSlides(sec).length) return sec;
  const out = JSON.parse(JSON.stringify(sec)), v = voiceVideo(out, f, lang);
  carouselTimes(cfg, out).rows.forEach((r) => { if (r.hidden) return; const need = voNeed(v, r.slide); if (need > r.stay) setStay(cfg, out, r.slide, Math.ceil(need * 10) / 10); });
  return out;
}
const changeOf = (cfg, sec, slide) => Math.max(0.7, timeOf(cfg, sec, slide, 'change').v || 0);
/** Where each slide starts, before filming: { parts:[{ type, index, start, dur }], total }. index counts the shown slides. */
export function filmParts(cfg, sec) {
  const rows = carouselTimes(cfg, sec).rows.filter((r) => !r.hidden), parts = [];
  rows.forEach((r, i) => { const start = filmLength(rows.slice(0, i), cfg.motion, sec) + (i ? changeOf(cfg, sec, r.slide) : 0), end = filmLength(rows.slice(0, i + 1), cfg.motion, sec); parts.push({ type: 'slide', index: i, start: Math.round(start * 10) / 10, dur: Math.round((end - start) * 10) / 10 }); });
  return { parts, total: filmLength(rows, cfg.motion, sec) };
}
/** The same after filming, from when each slide really came on: starts = [{ slide, at }]. A voice waits until its slide is in. */
export function filmedParts(cfg, sec, starts, total) {
  const S = shownSlides(sec), at = starts.map((x) => ({ index: x.slide, start: Math.min(total, x.at + (x.at > 0 && S[x.slide] ? changeOf(cfg, sec, S[x.slide]) : 0)) }));
  return { parts: at.map((p, i) => ({ type: 'slide', ...p, dur: Math.max(0, (at[i + 1] ? at[i + 1].start : total) - p.start) })), total };
}
