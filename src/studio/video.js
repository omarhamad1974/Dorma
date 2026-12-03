/* ================= YOUTUBE VIDEO · MODEL =================
   Pure helpers for the Video section (no DOM; tested in tests/video.test.ts).
   The site shows a still picture with a play button first. Only when the visitor presses play does the page load
   YouTube's player, from youtube-nocookie.com (YouTube's privacy-enhanced mode: no tracking cookies until playing).
   Nothing to pay for and no API key. */

const ID = /^[\w-]{11}$/;

/** The 11-character video id from anything Omar may paste: a watch link, youtu.be, Shorts, embed, live, or the bare id. "" if none. */
export function youtubeId(input) {
  const s = String(input ?? '').trim();
  if (!s) return '';
  if (ID.test(s)) return s;
  // An <iframe …> pasted from YouTube's Share → Embed: take its src.
  const src = /src=["']([^"']+)["']/i.exec(s); if (src) return youtubeId(src[1]);
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(s) ? s : 'https://' + s); } catch { return ''; }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '');
  if (host === 'youtu.be') { const id = u.pathname.split('/')[1] || ''; return ID.test(id) ? id : ''; }
  if (!/(^|\.)youtube(-nocookie)?\.com$/.test(host)) return '';
  const v = u.searchParams.get('v'); if (v && ID.test(v)) return v;
  const m = /^\/(?:embed|shorts|live|v|e)\/([\w-]{11})/.exec(u.pathname); return m ? m[1] : '';
}

/** Start time in seconds from a link's t= or start= (90, 90s, 1m30s, 1h2m3s). 0 if none. */
export function youtubeStart(input) {
  let u; const s = String(input ?? '').trim();
  try { u = new URL(/^[a-z]+:\/\//i.test(s) ? s : 'https://' + s); } catch { return 0; }
  const t = u.searchParams.get('t') || u.searchParams.get('start') || ''; if (!t) return 0;
  if (/^\d+$/.test(t)) return +t;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t); if (!m || !m[0]) return 0;
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
}

/** True for a link YouTube can play as a Short (portrait). Used to suggest the tall shape. */
export const isShort = (input) => /youtube\.com\/shorts\//i.test(String(input ?? ''));

/** The player address on youtube-nocookie.com. opts: start (s), autoplay, mute, loop, controls (default on), lang. */
export function embedUrl(id, opts = {}) {
  if (!ID.test(String(id || ''))) return '';
  const q = new URLSearchParams();
  if (opts.autoplay) q.set('autoplay', '1');
  if (opts.mute) q.set('mute', '1');
  if (opts.loop) { q.set('loop', '1'); q.set('playlist', id); }
  if (opts.controls === false) q.set('controls', '0');
  const st = Math.max(0, Math.floor(+opts.start || 0)); if (st) q.set('start', String(st));
  q.set('rel', '0'); q.set('playsinline', '1'); q.set('modestbranding', '1');
  if (opts.lang) { q.set('hl', opts.lang); q.set('cc_lang_pref', opts.lang); }
  return 'https://www.youtube-nocookie.com/embed/' + id + '?' + q.toString();
}

/** YouTube's own still picture for the video (always there: hqdefault; the sharper maxres one is not made for every video). */
export const thumbUrl = (id, size = 'hq') => (ID.test(String(id || '')) ? 'https://i.ytimg.com/vi/' + id + '/' + (size === 'max' ? 'maxresdefault' : 'hqdefault') + '.jpg' : '');

/** Width choices shared by the Image (Photo only) and Video sections. Keys kept from earlier saves (narrow = large). */
export const SIZE_KEYS = ['small', 'medium', 'narrow', 'page', 'full'];
export const sizeKey = (v, d = 'page') => (SIZE_KEYS.includes(v) ? v : d);
