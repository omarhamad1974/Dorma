/* "Start a new video" in Video maker (makerpanel.js). The maker holds one video at a time: starting another empties it,
   and the one before is kept (maker.lastVideo) so it can be brought back. Pure: tests/newvideo.test.ts. */
import { VIDEO_DEFAULTS, normalizeVideo, LIMITS } from './maker';
import { serviceSlides } from './carouselstarts';
import { fillVoices, isFolder } from './servicesource';
import { inLang, stripMd } from './social';
import { OPEN } from './openstate';

const words = (v) => ({ en: stripMd(inLang(v, 'en')), ar: stripMd(inLang(v, 'ar')) });
const clone = (v) => JSON.parse(JSON.stringify(v));
const MOST = 20;

/** An empty video that keeps what belongs to the brand rather than to one video: language, size, logo, colours, music and
    how it is made; the closing message too, unless an ad template wrote it (its phone, WhatsApp and website always stay). */
export function emptyVideo(v) {
  const o = normalizeVideo(clone(v || {})), out = normalizeVideo(clone(VIDEO_DEFAULTS));
  ['size', 'lang', 'style', 'custom', 'logo', 'logoAnim', 'logoSpot', 'logoSize', 'edgeSpace', 'lowFree', 'overlays', 'music', 'volume', 'musicStart', 'fadeOut', 'record', 'subs', 'subsAt', 'subsSize', 'voice'].forEach((k) => { out[k] = o[k]; });
  out.voice = { ...o.voice, on: false };
  if (o.ad.template) out.outro.contact = o.outro.contact; else out.outro = { ...o.outro, vo: out.outro.vo };
  return out;
}
/** Puts another video in the maker and keeps the one that was open, when it had slides. The video object stays the same one. */
export function putVideo(maker, next) {
  const was = clone(maker.video), v = maker.video;
  OPEN.video = true; // put there on purpose: the maker opens straight on it
  Object.keys(v).forEach((k) => delete v[k]); Object.assign(v, normalizeVideo(clone(next)));
  if (was.slides && was.slides.length) maker.lastVideo = was;
  return v;
}
/** Brings back the video before; the one open now takes its place (or nothing, when it is empty). */
export function bringBack(maker) {
  if (!maker.lastVideo) return false; const last = maker.lastVideo; maker.lastVideo = null; putVideo(maker, last); return true;
}
/** What a video is called on the screen: its name, what it was made from, or its first title. */
export function videoLabel(v, lang = 'en') {
  const say = (t) => (t && (t[lang] || t.en || t.ar)) || '';
  return (v && (v.name || say(v.from && v.from.label) || (v.slides || []).map((s) => say(s.title)).find(Boolean))) || 'Video';
}

const slide = (s) => ({ key: '', title: { en: '', ar: '' }, text: { en: '', ar: '' }, showText: true, image: '', seconds: '', ...s });
/** Video slides about a service (how deep: servicesource.js) or a Library folder, with its own words, pictures and voices.
    A folder of 3D models gives none: a model can't go in a video. */
export function serviceVideo(cfg, { id = '', depth = '', n = 0 } = {}) {
  const c = (cfg.categories || []).find((x) => x && x.id === id); if (!c) return { slides: [], voices: false, name: '', from: null };
  const list = serviceSlides(cfg, {}, id, depth, n).slides.filter((s) => s.media || !isFolder(cfg, id)).slice(0, MOST);
  fillVoices(cfg, list);
  const voices = list.some((s) => s.vo && (s.vo.file.en || s.vo.file.ar)), label = words(c.label);
  return { slides: list.map((s) => slide({ title: words(s.title), text: words(s.lede), image: s.media || '', ...(voices ? { vo: s.vo } : {}) })), voices, name: label.en || label.ar, from: { key: 'svc:' + id, kind: 'service', label, text: 'lede', timing: false } };
}
/** One slide per picture or clip, with no words. */
export const pictureVideo = (ids) => [...new Set(ids || [])].filter(Boolean).slice(0, Math.floor(LIMITS.max / LIMITS.slideMin)).map((id) => slide({ image: id }));
