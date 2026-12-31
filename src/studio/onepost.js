/* ================= SOCIAL › MAKE A POST =================
   One screen for a post: pick something (or your own words), then its pictures for each network, its captions, a short
   video and the day. It replaces One click, Single post and Post pictures (27 Dec 2026).
   This file: what the post starts from, what it keeps, and what changed. No DOM code (tests/onepost.test.ts).
   The post in progress is kept in the social plan (Social.data.compose), never in the site. The first time, it takes the
   choices already made in One click (Social.data.quick) and Post pictures (maker.post); those two are left as they were.
   The post has the shape quickpost.js reads (pictures, video, colours), so quickPlan and quickVideo work on it as they are.
   The screen: postpanel.js. */
import { videoLook, wearVideoLook } from './videolooks';
import { PLATFORMS, FORMATS, socialSources, stripMd, inLang, buildCaption } from './social';
import { LIMITS, makerSources, normalizePost, applyTemplate, NETS } from './maker';
import { normalizeQuick, quickSources, quickWords, quickPlan, quickVideo } from './quickpost';
import { serviceChoices, coverOf } from './servicesfill';
import { folderChoices } from './servicesource';
import { occasionSources, isGreeting, normalizeGreeting, wearGreeting, dropGreeting, postDay, normalizeCount, countNeeds } from './occasions';
import { cleanLinks, isLinked, linkTo, unlink } from './planlink';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const tx = (v) => ({ en: isObj(v) ? String(v.en ?? '') : typeof v === 'string' ? v : '', ar: isObj(v) ? String(v.ar ?? '') : '' });
const plainTx = (v) => ({ en: stripMd(inLang(v, 'en')), ar: stripMd(inLang(v, 'ar')) });
const has = (t) => !!(t && (t.en || t.ar));
const copy = (v) => JSON.parse(JSON.stringify(v));
/** The key of a post that starts from the editor's own words. */
export const OWN = 'own';
const WORDS = ['eyebrow', 'title', 'text', 'cta'];

/* ---------- what a post can start from ---------- */
/** Each service on the tree, with its own words and picture. */
function serviceSources(cfg) {
  const by = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c])), home = (cfg.site && cfg.site.homePage) || '';
  return serviceChoices(cfg).filter((x) => !x.off && x.depth > 0).map(({ c }) => {
    const kids = (cfg.categories || []).filter((k) => k && k.parent === c.id && !k.off), title = plainTx(c.label), up = by.get(c.parent);
    const about = plainTx(c.desc), short = plainTx(c.text);
    return { key: 'svc:' + c.id, type: 'service', group: 'Services', topic: c.id, cats: [c.id, c.parent].filter(Boolean), label: title.en || title.ar, title,
      summary: { en: about.en || short.en, ar: about.ar || short.ar }, short, points: kids.map((k) => plainTx(k.label)).filter(has),
      slides: kids.map((k) => ({ title: plainTx(k.label), text: plainTx(k.text), image: coverOf(cfg, k) })).filter((s) => has(s.title)),
      image: coverOf(cfg, c), link: c.page && (cfg.pages || []).some((p) => p && p.id === c.page) ? c.page : home, page: up ? plainTx(up.label) : null, draft: false };
  }).filter((s) => has(s.title));
}
/** Library folders with words of their own (an event, the office): their texts and pictures. */
function folderSources(cfg) {
  return folderChoices(cfg).filter((f) => f.n).map((f) => {
    const c = (cfg.categories || []).find((x) => x && x.id === f.id), title = plainTx(c.label), about = plainTx(c.desc), short = plainTx(c.text);
    return { key: 'fld:' + c.id, type: 'service', group: 'Library folders', topic: c.id, cats: [c.id], label: title.en || title.ar, title, summary: { en: about.en || short.en, ar: about.ar || short.ar }, short, points: [], slides: [],
      image: coverOf(cfg, c), link: (cfg.site && cfg.site.homePage) || '', page: null, draft: false };
  }).filter((s) => has(s.title) && has(s.summary));
}

/**
 * Everything on the site a post can start from, one list: news and posts, services, your carousels, pages, sections and
 * products, then flows and the cards, slides and steps inside them. Same shape as social.js socialSources.
 */
export function postSources(cfg) {
  const out = [], seen = new Set();
  const put = (s) => { if (!seen.has(s.key) && has(s.title)) { seen.add(s.key); out.push(s); } };
  const main = quickSources(cfg), posts = main.filter((s) => s.type === 'post'), rest = main.filter((s) => s.type !== 'post');
  posts.forEach(put); serviceSources(cfg).forEach(put); folderSources(cfg).forEach(put); rest.forEach(put);
  socialSources(cfg).filter((s) => s.type === 'flow' && !s.placeholder).forEach(put);
  /* a card, slide or step on its own (a product is already there under its own name) */
  const shop = new Set((cfg.pages || []).flatMap((p) => (p.sections || []).filter((s) => s && s.type === 'catalog').map((s) => 'it:' + p.id + ':' + s.id)));
  makerSources(cfg).filter((s) => ['service', 'slide', 'step'].includes(s.type)).forEach((s) => {
    const k = s.key.split(':'); if (k[0] === 'it' && shop.has(k.slice(0, 3).join(':'))) return;
    const page = k[0] === 'it' ? (cfg.pages || []).find((p) => p && p.id === k[1]) : null;
    put({ key: s.key, type: s.type, group: s.type === 'service' ? 'Cards on a page' : s.type === 'step' ? 'Steps of a flow' : 'Slides', topic: 'service', cats: [], label: s.title.en || s.title.ar, title: { ...s.title }, summary: { ...s.text },
      points: [], slides: [], image: s.image || '', link: page ? page.id : (cfg.site && cfg.site.homePage) || '', page: page ? plainTx(page.title) : { en: s.group.split(' · ').slice(1).join(' · ').replace(/^Slide: /, ''), ar: '' }, draft: false });
  });
  occasionSources(cfg).forEach(put);
  /* the drop-down shows one heading per group, so a group stays together */
  const at = new Map(); out.forEach((s) => { if (!at.has(s.group)) at.set(s.group, at.size); });
  return out.map((s, i) => ({ s, i })).sort((a, b) => at.get(a.s.group) - at.get(b.s.group) || a.i - b.i).map((x) => x.s);
}

/* ---------- the post ---------- */
/** Fills the gaps of a saved post. from: { quick, post } = the older screens' choices, read when there is no post yet. */
export function normalizeCompose(p, from = {}) {
  const fresh = !isObj(p), old = isObj(from.post) ? normalizePost(from.post) : null;
  if (fresh) p = { ...(isObj(from.quick) ? copy(from.quick) : {}), ...(old && (has(old.title) || old.source) ? { source: old.source || OWN, words: { eyebrow: old.eyebrow, title: old.title, text: old.text, cta: old.cta }, image: old.image, name: old.name } : {}) };
  const q = normalizeQuick({ ...p, eyebrow: p.line, cta: p.button });
  if (fresh) { const was = normalizeQuick(from.quick); q.eyebrow = was.eyebrow; q.cta = was.cta; }
  const w = isObj(p.words) ? p.words : {}, caps = {};
  NETS.forEach((n) => { const c = isObj(p.captions) && isObj(p.captions[n]) ? p.captions[n] : null; if (c) { caps[n] = {}; ['en', 'ar'].forEach((l) => { if (typeof c[l] === 'string') caps[n][l] = c[l]; }); } });
  const str = (v) => (typeof v === 'string' ? v : '');
  return { source: str(p.source), name: str(p.name), words: { eyebrow: tx(w.eyebrow), title: tx(w.title), text: tx(w.text), cta: tx(w.cta) }, image: str(p.image),
    lang: p.lang === 'ar' ? 'ar' : p.lang === 'en' ? 'en' : '', template: str(p.template),
    style: q.style, custom: q.custom, logo: q.logo, logoSize: q.logoSize, edgeSpace: q.edgeSpace, overlays: q.overlays, pictures: q.pictures, video: q.video,
    line: q.eyebrow, textOn: q.textOn, button: q.cta, capWay: fresh ? q.captions : p.capWay === 'site' ? 'site' : 'ai', save: q.save, plan: q.plan,
    captions: caps, nets: isObj(p.nets) ? { ...p.nets } : {}, sets: Array.isArray(p.sets) ? p.sets.filter((x) => typeof x === 'string') : null,
    ...normalizeGreeting(p), ...cleanLinks(p), date: str(p.date), time: str(p.time), status: ['planned', 'drafted', 'scheduled', 'posted'].includes(p.status) ? p.status : 'drafted' };
}
/** The post, as the settings quickpost.js reads. */
export const asQuick = (P) => ({ ...P, eyebrow: P.line, cta: P.button, captions: P.capWay });

/** Starts the post again from this source: its words, picture and captions. The look, the sizes and the video choices stay. */
export function startFrom(P, cfg, src) {
  if (P.greet && !isGreeting(src)) dropGreeting(P); if (isGreeting(src)) wearGreeting(P, src);
  const Q = asQuick(P); if (isLinked(P)) { P.status = 'drafted'; P.nets = {}; } unlink(P); // another post: the calendar entries of the one before stay as they are
  if (!src || src.key === OWN) { P.source = OWN; P.captions = {}; P.sets = null; return P; } // the words stay, to change
  const en = quickWords(cfg, Q, src, 'en'), ar = quickWords(cfg, Q, src, 'ar');
  P.source = src.key; P.name = src.title.en || src.title.ar || '';
  WORDS.forEach((k) => { P.words[k] = { en: en[k] || '', ar: ar[k] || '' }; });
  P.image = src.image || ''; P.captions = {}; P.sets = null; P.date = isGreeting(src) ? postDay(src.day) : ''; P.time = '';
  return P;
}

/* ---------- starting another post without losing this one ---------- */
/** True when somebody worked on this post: its words, picture or captions are not simply what its source gives. */
export function isEdited(P, cfg, src) {
  if (Object.values(P.captions || {}).some((c) => c && (c.en || c.ar))) return true;
  if (!src) return WORDS.some((k) => has(P.words[k])) || !!P.image;
  const Q = asQuick(P), was = { en: quickWords(cfg, Q, src, 'en'), ar: quickWords(cfg, Q, src, 'ar') };
  return (P.image || '') !== (src.image || '') || ['title', 'text'].some((k) => ['en', 'ar'].some((l) => (P.words[k][l] || '').trim() !== (was[l][k] || '').trim()));
}
/** What a post is called on the screen. */
export const postLabel = (P, lang = 'en') => (P && P.words && P.words.title && (P.words.title[lang] || P.words.title.en || P.words.title.ar)) || (P && P.name) || 'Post';
/** Keeps the post that is open before another takes its place (plan.lastPost). Untouched ones are not worth keeping. */
export function keepPost(plan, P, cfg, src) { if (!isEdited(P, cfg, src)) return false; plan.lastPost = copy(P); return true; }
/** An empty post: the look, the sizes and the video choices stay. */
export function emptyPost(P) {
  dropGreeting(P); unlink(P); P.source = OWN; P.name = ''; WORDS.forEach((k) => { P.words[k] = tx(); }); P.image = ''; P.captions = {}; P.sets = null; P.nets = {}; P.date = ''; P.time = ''; P.status = 'drafted';
  return P;
}
/** The post before, to open again; the one open now takes its place when it has something in it. Null when there is none. */
export function bringBackPost(plan, P, cfg, src) {
  if (!isObj(plan.lastPost)) return null; const back = normalizeCompose(copy(plan.lastPost)); plan.lastPost = null; keepPost(plan, P, cfg, src); return back;
}
/**
 * A calendar entry opened in Make a post, with the entry's own captions, day and status, tied to every entry of the same post.
 * made = the settings of the picture on it, when it was made here; src = what it is about, when that is still on the site.
 */
export function fromEntries(P, cfg, src, entries, { made = null, picture = '', nets = [] } = {}) {
  const out = made ? fromSaved(P, made) : startFrom(normalizeCompose(copy(P)), cfg, src);
  if (!made) { if (!src) { emptyPost(out); out.words.title = { en: entries[0].label || '', ar: '' }; out.name = entries[0].label || ''; } if (picture) out.image = picture; }
  return linkTo(out, entries, nets);
}
/** Captions that are simply the site's words are not the editor's: they keep following the words, and AI may still write them. */
export function dropSiteCaptions(P, cfg, S, src) {
  const now = sourceNow(P, cfg, src), bare = { ...P, captions: {} };
  Object.entries(P.captions).forEach(([n, c]) => ['en', 'ar'].forEach((l) => { if (c[l] != null && c[l] === captionOf(bare, cfg, S, now, n, l)) delete c[l]; }));
  return P;
}

/**
 * What the post is about now: the source with the words and picture as the editor left them. The longer text of the
 * source stays for the captions until the text itself is changed.
 */
export function sourceNow(P, cfg, src) {
  const own = { key: OWN, type: 'section', group: 'Your own words', topic: 'service', cats: [], points: [], slides: [], link: (cfg.site && cfg.site.homePage) || '', page: null, draft: false, title: tx(), summary: tx(), image: '' };
  const s = src || own, Q = asQuick(P), out = { ...s, title: {}, summary: {}, image: P.image };
  ['en', 'ar'].forEach((l) => {
    out.title[l] = (P.words.title[l] || '').trim();
    const t = (P.words.text[l] || '').trim(), first = src ? quickWords(cfg, Q, src, l).text : '';
    out.summary[l] = src && (t === first || !t) ? s.summary[l] || '' : t;
  });
  out.label = src ? src.label : out.title.en || out.title.ar || 'Post';
  return out;
}

/** The words on the picture in one language. */
export function wordsOn(P, lang) {
  const w = {}; WORDS.forEach((k) => { w[k] = (P.words[k][lang] || '').trim(); }); return w;
}
/** The pictures to make: quickpost.js quickPlan, one per picture and language. */
export const picturesOf = (P, langs) => quickPlan(P, langs);

/** Puts a ready design on every picture: its colours, and for each network its template and logo spot. A story stays a story. */
export function wearDesign(P, t) {
  const per = {}; NETS.forEach((n) => { const p = P.pictures.find((x) => x.net === n) || { layout: 'full', format: FORMATS[n][0][0], logoSpot: 'tr' }; per[n] = { layout: p.layout, format: p.format, logoSpot: p.logoSpot }; });
  const like = { style: P.style, custom: P.custom, logo: P.logo, logoSize: P.logoSize, edgeSpace: P.edgeSpace, overlays: P.overlays, per, eyebrow: P.words.eyebrow, cta: P.words.cta, template: '' };
  applyTemplate(like, t);
  ['style', 'custom', 'logo', 'logoSize', 'edgeSpace', 'overlays', 'template'].forEach((k) => { P[k] = like[k]; });
  P.words.eyebrow = like.eyebrow; P.words.cta = like.cta;
  const done = new Set();
  P.pictures.forEach((p) => { const x = like.per[p.net]; if (!x) return; p.layout = x.layout;
    if (p.format === 'story') { p.logoSpot = x.format === 'story' ? x.logoSpot : 'tc'; return; }
    p.logoSpot = x.logoSpot; if (!done.has(p.net) && x.format !== 'story') p.format = x.format; done.add(p.net); });
  return P;
}
/** The look of this post as a maker.js template (Save this design). */
export function designOf(P) {
  const per = {}; NETS.forEach((n) => { const p = P.pictures.find((x) => x.net === n && x.format !== 'story') || P.pictures.find((x) => x.net === n) || { layout: 'full', format: FORMATS[n][0][0], logoSpot: 'tr' }; per[n] = { layout: p.layout, format: p.format, logoSpot: p.logoSpot }; });
  return { style: P.style, custom: P.custom, logo: P.logo, logoSize: P.logoSize, edgeSpace: P.edgeSpace, overlays: P.overlays, per };
}

/** The caption of one network: the editor's or the AI's words, else the site's. */
export function captionOf(P, cfg, S, src, net, lang) {
  const v = (P.captions[net] || {})[lang];
  return v == null ? buildCaption(cfg, S, { ...src, draft: false }, net, lang, P.sets ? { sets: P.sets } : {}).text : v;
}

/** The video of this post in one language (maker.js settings), with the words and picture as they are now. */
export function videoOf(P, cfg, S, src, lang) {
  const v = quickVideo(cfg, S, asQuick(P), src, lang);
  if (v.slides[0]) { v.slides[0].title = { ...src.title }; if ((P.words.text[lang] || '').trim()) v.slides[0].text = { ...P.words.text }; }
  if (v.layout === 'greeting') { v.slides.forEach((s) => { s.art = P.art; s.big = { ...P.big }; s.count = normalizeCount(P.count); });
    const need = Math.max(countNeeds(P.count, P.big.en), countNeeds(P.count, P.big.ar)); if (need) v.slides.forEach((s) => { s.seconds = Math.min(LIMITS.slideMax, Math.max(v.perSlide, need)); });
    v.textAnim = 'mask'; v.logoSpot = 'bc'; }
  if (P.greet) v.outro = { ...v.outro, title: { ...P.greet.close }, line: tx() }; // no website line
  /* a video look chosen for this post (videolooks.js): its layout, changes, movement and colours; the size, times and closing words stay the post's */
  const L = P.video.look && videoLook(cfg, P.video.look);
  if (L) { const { perSlide, outro, intro } = v; wearVideoLook(v, { ...L, ad: {}, set: { ...L.set, perSlide, intro, outro } }, { pics: [...new Set(v.slides.map((s) => s.image))].filter(Boolean) }); }
  return v;
}
/** What a made file depends on, as one text: when it differs from now, the file is out of date. */
export const pictureSig = (P, pic) => JSON.stringify([pic.net, pic.format, pic.layout, pic.logoSpot, pic.lang, wordsOn(P, pic.lang), P.image, ...(pic.layout === 'greeting' ? [P.art, P.big[pic.lang]] : []), P.style, P.style === 'custom' ? P.custom : 0, P.logo, P.logoSize, P.edgeSpace, P.overlays]);
export const videoSig = (v) => JSON.stringify(v);

/** A picture saved from Post pictures or from this screen, opened again. */
export function fromSaved(P, s) {
  if (isObj(s) && isObj(s.words)) return normalizeCompose({ ...copy(s), date: '', time: '', links: {}, linked: null });
  const o = normalizePost(s), out = normalizeCompose({ ...copy(P), source: o.source || OWN, name: o.name, words: { eyebrow: o.eyebrow, title: o.title, text: o.text, cta: o.cta }, image: o.image, lang: o.lang, template: o.template,
    style: o.style, custom: o.custom, logo: o.logo, logoSize: o.logoSize, edgeSpace: o.edgeSpace, overlays: o.overlays, sets: null, date: '', time: '', links: {}, linked: null,
    captions: Object.fromEntries(Object.entries(o.captions).map(([n, c]) => [n, Object.fromEntries(Object.entries(c).filter(([, v]) => v))])),
    pictures: o.nets.map((n) => ({ id: 'q-' + n, on: true, net: n, ...o.per[n] })) });
  return out;
}
export const NET_KEYS = PLATFORMS.map((p) => p[0]);
