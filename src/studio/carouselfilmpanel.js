/* ================= MY CAROUSELS › MAKE A VIDEO =================
   A video of the carousel itself, as it plays on the site: pick the shape, the language and the music, watch it, make it,
   then save it to the Library and plan the day. The carousel is filmed frame by frame in a frame of its own
   (embed.js 'dorma:film' → carouselfilm.js) and written to a file by smoothvideo.js. Choices: carouselfilmplan.js,
   kept per carousel in the social plan (maker.films), so nothing here reaches visitors. */
import { h, plain, mediaItem, mediaUrl } from './core';
import { Store, Social, scheduleSocialSave } from './store';
import { IC, card, toast, touch, openPanel, Admin } from './admin';
import { withSocial, saveNote, LANG_NAME } from './socialpanel';
import { MK, chips, musicCard, musicBuffer, addToLibrary, download, fileBrand, fmtS, videoFrom } from './makerpanel';
import { VIDEO_SIZES, videoBitrate, archiveItem, makerFileName } from './maker';
import { smoothOk } from './makerart';
import { FORMATS } from './social';
import { captionSource } from './carousel';
import { wordsAndDay } from './wordsday';
import { adName, adById, shapeFit } from './adcarousels';
import { adPreview } from './adpreview';
import { lowField } from './videofxpanel';
import { FILM_MAX, normalizeFilm, filmLangs, filmSize, filmSig, formatFor, filmedCarousel, filmParts, filmedParts, FILM_FLOWS, hasFlows, voiceVideo, voiceCount } from './carouselfilmplan';
import { voiceCard } from './voicepanel';
import { videoSound } from './voicesound';
import { voOf } from './voiceover';
import { styleColors } from './maker';
import { lookFrom, loadFontsFor, drawVoiceLine } from './makerart';
import { fillVoices, voicesToKeep, keepVoices, slideWords } from './servicesource';
import { applySet, readSet, filmWith } from './carouselsets';
import { setsRow } from './carouselsetsui';
import './maker.css';
import './carouselfilm.css';

const save = () => scheduleSocialSave();
const siteLangs = () => { const l = Store.draft && Store.draft.site.languages; return l === 'ar' ? ['ar'] : l === 'both' ? ['en', 'ar'] : ['en']; };
/** While the studio is open: which carousel is being made into a video, and the videos made so far. */
const FS = { id: '', busy: false, lang: '', set: null, made: new Map() };
const madeOf = (id) => { if (!FS.made.has(id)) FS.made.set(id, []); return FS.made.get(id); };

/** Opens Make a video for a carousel of the list; settings: the choices of a saved video. Gives false when the carousel is gone. */
export function openFilm(id, settings = null) {
  if (!adById(Store.draft, id)) return false;
  FS.set = settings; FS.id = id; Admin.sel.carouselLib = id; openPanel('carouselLib'); return true;
}
/** The video choices kept for a carousel, or null (none yet, or the social plan isn't loaded). */
export const savedFilm = (id) => { const F = Social.data && Social.data.maker && Social.data.maker.films; return (F && F[id]) || null; };
/** Puts a saved setting's video choices on a carousel's video. */
export function setFilm(id, set) { const F = Social.data && Social.data.maker && Social.data.maker.films; if (!F || !set.film) return; F[id] = filmWith(F[id], set); save(); }
/** The carousel whose video is open, or null. */
export const filmOpen = () => (FS.id ? adById(Store.draft, FS.id) : null);
const close = () => { FS.id = ''; openPanel('carouselLib'); };
/** Leaves the video screen (the tab is opened for something else). */
export const closeFilm = () => { FS.id = ''; };

/** Can this browser paint and write the video? '' = yes, else why not. */
function cannot() {
  if (!smoothOk()) return 'This browser can’t make this video. Use Chrome or Edge on a computer, or a recent Chrome on Android.';
  return 'filter' in CanvasRenderingContext2D.prototype ? '' : 'Safari can’t draw a carousel into a video. Use Chrome or Edge on a computer, or a recent Chrome on Android.';
}

/** The settings with this carousel in place of the saved one (its slides wait for their voices). */
const withCarousel = (D, a) => ({ ...D, adCarousels: (D.adCarousels || []).map((x) => (x && x.id === a.id ? a : x)) });
/** Films the carousel once. on(seconds, about) tells how far it is. Gives the video, or null when stopped. */
async function film(a0, f, lang, { signal, on, note }) {
  const D = Store.draft, a = filmedCarousel(D, a0, f, lang), { w, h: hh, view } = filmSize(f.shape), src = location.origin + location.pathname + '?dpreview=1#_ad/' + encodeURIComponent(a.id);
  /* The carousel being filmed has to be on screen: a 3D object rests when nobody can see it. */
  const frame = h('iframe', { title: 'The carousel being filmed', tabindex: '-1' }), stage = h('div', { class: 'flm-stage' }, frame), say = h('p', { role: 'status', text: 'Getting the pictures and fonts ready…' }), bar = h('div', { class: 'mk-prog' }, h('i'));
  const over = h('div', { class: 'flm-over', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Making the video' }, h('div', { class: 'flm-box' }, h('b', { text: 'Making the video' + (siteLangs().length > 1 ? ' · ' + LANG_NAME[lang] : '') }), stage, bar, say,
    h('p', { class: 'flm-hint', text: 'Every frame is drawn one by one, so it takes longer than the video. Keep this tab in front.' }), h('button', { class: 'btn', type: 'button', text: 'Stop', onclick: () => { signal.aborted = true; say.textContent = 'Stopping…'; } })));
  const fit = () => { const k = shapeFit(view, Math.min(760, innerWidth - 56), Math.max(180, innerHeight - 270)); Object.assign(frame.style, { width: k.width + 'px', height: k.height + 'px', transform: `scale(${k.scale})` }); Object.assign(stage.style, { width: k.outW + 'px', height: k.outH + 'px' }); };
  let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch { /* the screen may sleep: not every browser has this */ }
  let onMsg = null;
  try {
    const F = await new Promise((ok, no) => {
      const send = (m) => frame.contentWindow && frame.contentWindow.postMessage(m, location.origin), late = setTimeout(() => no(new Error('the carousel took too long to open')), 90000), stopped = setInterval(() => { if (signal.aborted) { clearTimeout(late); clearInterval(stopped); ok(null); } }, 200);
      const end = (fn, v) => { clearTimeout(late); clearInterval(stopped); fn(v); }; let sent = false;
      onMsg = (e) => { if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
        if (e.data.type === 'dorma:ready' && !sent) { sent = true; send({ type: 'dorma:preview', cfg: withCarousel(D, a), go: { page: '_ad/' + a.id, slide: 0, lang, bare: true } }); send({ type: 'dorma:film', film: { width: w, logo: f.logo, lang } }); }
        if (e.data.type === 'dorma:film-ready') end(ok, /** @type {any} */ (frame.contentWindow).dormaFilm);
        if (e.data.type === 'dorma:film-error') end(no, new Error(e.data.why)); };
      addEventListener('message', onMsg); frame.src = src; document.body.append(over); fit(); over.querySelector('button').focus();
    });
    if (!F || signal.aborted) return null;
    let audio = null; if (f.music) { try { audio = await musicBuffer(D, f.music); } catch { /* told below */ } if (!audio) note('The music didn’t load, so the video is silent.'); }
    /* the voices start where their slides turn out to be, so the sound is mixed when every frame is drawn */
    const V = voiceVideo(a, f, lang), talk = f.voice.on && voiceCount(a, f, lang).files > 0, music = audio, S = V.slides;
    if (talk) audio = async (secs) => { const s = await videoSound(D, V, filmedParts(D, a, F.starts, secs), music, { onMissing: (n) => note(n + (n === 1 ? ' voice file' : ' voice files') + ' didn’t load, so ' + (n === 1 ? 'that slide is' : 'those slides are') + ' silent.') });
      return s.audio ? s : { ...s, audio: new AudioBuffer({ numberOfChannels: 2, length: Math.max(1, Math.ceil(secs * 48000)), sampleRate: 48000 }), mixed: true }; };
    /* the sentence on screen, when it is asked for */
    let drawAt = F.drawAt;
    if (f.voice.on && f.voice.caption) { const colors = styleColors(D, 'site'); await loadFontsFor(colors); const R = { voice: f.voice, look: lookFrom(colors, {}, 1, 1, f.shape === 'vertical' && f.lowFree) };
      drawAt = async (g, t) => { await F.drawAt(g, t); if (!g) return; const p = filmedParts(D, a, F.starts, longest).parts.pop(), x = p && voOf(V, S[p.index]); if (x) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); drawVoiceLine(g, w, hh, R, x, t - p.start); g.restore(); } }; }
    const about = Math.min(FILM_MAX, F.length), longest = Math.min(FILM_MAX, F.length * 1.6 + 10), { renderSmooth } = await import('./smoothvideo');
    const r = await renderSmooth({ w, h: hh, tl: { total: longest } }, { drawAt, until: F.over, audio, volume: f.volume, musicStart: f.musicStart, fadeOut: f.fadeOut, bitrate: videoBitrate(about * 1.1, { audio: !!audio }), signal,
      onProgress: (t) => { bar.firstChild.style.width = Math.min(100, t / about * 100).toFixed(1) + '%'; if (!signal.aborted) say.textContent = fmtS(t) + ' of about ' + fmtS(about); on(t, about); } });
    return r ? { ...r, w, h: hh, lang, shape: f.shape, cut: r.seconds >= FILM_MAX - 0.1 } : null;
  } finally { if (onMsg) removeEventListener('message', onMsg); over.remove(); if (lock) lock.release().catch(() => {}); }
}

export function panelFilm(body, a) {
  withSocial(body, () => {
    const D = Store.draft, langs = siteLangs(), M = MK();
    if (FS.set) { const { film: _film, ...x } = FS.set; FS.set = null; M.films[a.id] = { ...x, post: (M.films[a.id] || {}).post || {} }; save(); } // here, once the social plan is loaded
    const f = (M.films[a.id] = normalizeFilm(M.films[a.id], { langs, like: a.previewShape })), name = adName(a), made = madeOf(a.id);
    body.append(h('div', { class: 'cln-row field' }, h('button', { class: 'btn sm', type: 'button', text: '← Back to ' + name, onclick: close })),
      h('p', { class: 'adm-intro', text: 'A video of this carousel as it plays on the site, once through: its pictures, movement, 3D, words and timing, with a voiceover and music if you like. To change what it shows, go back to its timeline.' }), saveNote());
    const left = h('div', { class: 'mk-left' }), right = h('div', { class: 'mk-right' }), under = h('div', { class: 'flm-under' }); body.append(h('div', { class: 'mk-cols flm-cols' }, left, right), under);

    const shown = () => (f.lang === 'both' && langs.includes(FS.lang) ? FS.lang : filmLangs(f, langs)[0]);
    /* the voices, heard with the preview: a voice starts when its slide comes on */
    let heard = null, wait = 0, all = false, last = -1; const hush = () => { clearTimeout(wait); if (heard) heard.pause(); heard = null; };
    const say = (s) => { hush(); const lang = shown(), x = voOf(voiceVideo(a, f, lang), s), m = x && x.file && mediaItem(D, x.file); if (!m) return; wait = setTimeout(() => { if (!pv.isConnected) return; heard = new Audio(mediaUrl(m)); heard.volume = Math.min(1, f.voice.volume); heard.playbackRate = x.rate; heard.play().catch(() => {}); }, (0.7 + x.delay) * 1000); };
    const slidesOf = () => voiceVideo(a, f, shown()).slides;
    const onAt = (i, step, again) => { if (again) { all = true; last = -1; } if (!all || i === last) return; if (i < last) { all = false; return; } last = i; say(slidesOf()[i]); };
    const pv = adPreview(a, { onAt, cfgOf: () => withCarousel(D, filmedCarousel(D, a, f, shown())), shapes: false, bare: true, low: () => f.shape === 'vertical' && f.lowFree, shapeOf: () => filmSize(f.shape).view, langOf: shown, note: 'Plays as the video will. Press Play all to hear the voices too. The logo and the music are added when it is made.' });
    right.append(card('Preview', pv));

    const setBox = h('div'), makeBox = h('div'), outBox = h('div');
    const changed = () => { pv._push(); drawOut(); drawMake(); };
    const drawVoice = () => {
      if (a.source === 'tree') return card('Voiceover', h('p', { class: 'hint', style: 'margin:0', text: 'This carousel fills itself from your services, so its slides can’t hold a voice. For a video with a voice, go back to My carousels and press Video from a service.' }));
      const v = voiceVideo(a, f, shown()); if (f.voice.on && fillVoices(D, a.slides)) touch();
      const again = () => { touch(); drawSet(); changed(); }, more = h('div', { class: 'mk-row' });
      const drawMore = () => { const n = voicesToKeep(D, a.slides).length; more.replaceChildren(...[
        f.lang === 'both' ? h('span', { class: 'chips', role: 'group', 'aria-label': 'Language of the voices below' }, ...langs.map((l) => h('button', { type: 'button', class: 'chip' + (l === shown() ? ' on' : ''), 'aria-pressed': String(l === shown()), text: LANG_NAME[l], onclick: () => { FS.lang = l; hush(); drawSet(); changed(); } }))) : null,
        n ? h('button', { class: 'btn sm', type: 'button', text: n === 1 ? 'Keep this voice with its service' : 'Keep these ' + n + ' voices with their services', title: 'The next video about them then has these recordings', onclick: () => { const k = keepVoices(D, a.slides); touch(); drawMore(); toast(k === 1 ? 'Kept. The next video about that service has it.' : 'Kept with ' + k + ' services. The next video about them has these voices.'); } }) : null].filter(Boolean)); };
      drawMore();
      return voiceCard(v, { refresh: () => { drawOut(); drawMake(); }, redraw: again, more, onSave: () => { touch(); save(); drawMore(); }, timeline: () => filmParts(D, filmedCarousel(D, a, f, shown())), wordsOf: (s) => slideWords(s, shown()), pause: () => { hush(); all = false; },
        playScene: (_s, _e, s) => { all = false; const i = v.slides.indexOf(s); if (i >= 0) { pv._go(i, { stay: true }); say(s); } } });
    };
    const drawSet = () => setBox.replaceChildren(
      card('Saved settings', setsRow({ read: () => readSet(D, a, { film: f }), use: (s) => { if (!s) return; applySet(D, a, s); M.films[a.id] = filmWith(f, s); save(); touch(); openPanel('carouselLib'); toast('“' + s.name + '” is on this video.'); } })),
      card('Shape and language', h('div', { class: 'fields' },
        h('div', { class: 'field wide' }, h('label', { text: 'Shape' }), chips(f, 'shape', VIDEO_SIZES.map(([k, l, w, hh]) => [k, l.split(' · ')[0], l + ' · ' + w + '×' + hh]), () => { drawSet(); changed(); }), h('span', { class: 'hint', text: '9:16 for Reels and Stories, 4:5 for the feed, 16:9 for LinkedIn and YouTube.' })),
        langs.length > 1 ? h('div', { class: 'field wide' }, h('label', { text: 'Language' }), chips(f, 'lang', [...langs.map((l) => [l, LANG_NAME[l]]), ['both', 'Both, one video each']], () => { hush(); drawSet(); changed(); })) : null,
        hasFlows(D, a) ? h('div', { class: 'field wide' }, h('label', { text: 'The flows of this carousel' }), chips(f, 'flows', FILM_FLOWS.filter((x) => x[0] !== 'steps' || (a.source !== 'tree' && a.steps !== 'stay')).map(([k, l, t]) => [k, l, t]), () => { hush(); drawSet(); changed(); }), h('span', { class: 'hint', text: (FILM_FLOWS.find((x) => x[0] === f.flows) || FILM_FLOWS[0])[2] })) : null,
        f.shape === 'vertical' ? lowField(f, () => { save(); changed(); }) : null,
        h('div', { class: 'field' }, h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked: f.logo, onchange: (e) => { f.logo = e.target.checked; save(); changed(); } }), 'Show the logo in the corner')))),
      drawVoice(), musicCard(f, { refresh: () => { drawOut(); }, redraw: () => { drawSet(); drawOut(); } }));

    const why = cannot(), msg = h('p', { class: 'flm-msg', role: 'status' }), go = h('button', { class: 'btn primary', type: 'button', disabled: !!why });
    const drawMake = () => { go.textContent = f.lang === 'both' ? '● Make both videos' : '● Make the video'; if (FS.busy) return;
      const quiet = f.voice.on && a.source !== 'tree' ? filmLangs(f, langs).map((l) => [l, voiceCount(a, f, l).lines]).filter((x) => x[1]) : [];
      msg.textContent = why || (quiet.length ? quiet.map(([l, n]) => n + (n === 1 ? ' slide has' : ' slides have') + ' no ' + LANG_NAME[l] + ' recording yet').join(', ') + ': silent there. ' : '') + 'It is made in this browser, then you watch it before saving.'; };
    makeBox.append(card('Make it', h('div', { class: 'cln-row field' }, go), msg, h('p', { class: 'hint', style: 'margin:0' }, 'For a different style, with your slides redrawn as an ad: ', h('button', { class: 'btn sm', type: 'button', text: 'Open in Video maker', onclick: () => videoFrom('ad:' + a.id) })), outBox));
    go.addEventListener('click', async () => {
      if (FS.busy) return; hush(); all = false; FS.busy = true; go.disabled = true; const signal = { aborted: false }, now = JSON.parse(JSON.stringify(f)), sigOf = JSON.parse(JSON.stringify(a)); let n = 0;
      try {
        for (const lang of filmLangs(now, langs)) {
          const r = await film(a, now, lang, { signal, on: () => {}, note: toast }); if (!r) break;
          const i = made.findIndex((v) => v.lang === lang && v.shape === r.shape && !v.media); if (i >= 0) URL.revokeObjectURL(made.splice(i, 1)[0].url);
          made.unshift({ ...r, url: URL.createObjectURL(r.blob), sig: filmSig(sigOf, now, lang), settings: now, media: '' }); n++; drawOut();
        }
        msg.textContent = signal.aborted ? 'Stopped.' + (n ? ' What was made is kept.' : '') : 'Done. Watch it, then save it.';
      } catch (e) { console.error(e); msg.textContent = 'Couldn’t make the video: ' + ((e && e.message) || 'try again') + '.'; }
      finally { FS.busy = false; go.disabled = !!why; }
    });

    const words = (v) => v.w + '×' + v.h + ' · ' + fmtS(v.seconds) + ' · ' + (v.blob.size / 1048576).toFixed(1) + ' MB';
    const fileOf = (v) => makerFileName([fileBrand(), name, v.shape, v.lang === 'ar' ? 'ar' : '', new Date().toISOString().slice(0, 10)]) + '.' + v.ext;
    /** Puts one video in the Library and in Saved work, once. Gives its Library id, or ''. */
    async function keep(v) {
      if (v.media && mediaItem(D, v.media)) return v.media;
      const m = await addToLibrary(new File([v.blob], fileOf(v), { type: v.blob.type }), { kind: 'video', label: name + ' · video' + (v.lang === 'ar' ? ' · AR' : ''), category: M.categories.video }); if (!m) return '';
      m.w = v.w; m.h = v.h; v.media = m.id; const { post: _post, ...look } = v.settings;
      M.archive.unshift(archiveItem({ kind: 'video', name: name + ' · video', media: m.id, net: 'instagram', format: formatFor(FORMATS.instagram, v.shape), w: v.w, h: v.h, seconds: v.seconds, lang: v.lang, settings: { ...look, lang: v.lang, film: a.id }, source: 'ad:' + a.id })); save(); return m.id;
    }
    const drawOut = () => {
      outBox.replaceChildren(...made.map((v) => { const old = v.sig !== filmSig(a, normalizeFilm({ ...f, shape: v.shape }, { langs }), v.lang), kept = !!v.media;
        const saveB = h('button', { class: 'btn sm primary', type: 'button', html: IC.up + (kept ? 'Saved ✓' : 'Save to the Library'), disabled: kept, onclick: async () => { saveB.disabled = true; try { if (await keep(v)) toast('Saved to the Library and to Social › Saved work.'); } catch (e) { toast('Couldn’t save: ' + ((e && e.message) || 'try again')); } drawOut(); } });
        return h('div', { class: 'flm-res' }, h('video', { src: v.url, controls: true, playsinline: true, class: 'mk-video' }), h('small', { class: 'mono', text: (langs.length > 1 ? LANG_NAME[v.lang] + ' · ' : '') + words(v) }),
          old ? h('p', { class: 'q-warn', text: 'The carousel or your choices changed since this video. Make it again to see them.' }) : null,
          v.cut ? h('p', { class: 'q-warn', text: 'It stops at ' + FILM_MAX / 60 + ' minutes, the longest a video can be. Use fewer slides or shorter times.' }) : null,
          v.ext === 'webm' ? h('p', { class: 'hint', text: 'A WebM file: Instagram doesn’t take it. Chrome and Edge on a computer save MP4.' }) : null,
          h('div', { class: 'cln-row' }, saveB, h('button', { class: 'btn sm', type: 'button', html: IC.down + 'Download', onclick: () => download(v.blob, fileOf(v)) }))); }));
      drawDay();
    };
    /* the caption and the day, once there is a video to post */
    let day = null;
    const drawDay = () => {
      if (!made.length) { under.textContent = ''; day = null; return; } if (day) return;
      const src = captionSource(D, { source: 'ad:' + a.id, name, slides: [] });
      day = wordsAndDay({ cfg: D, src, state: f.post, langs, save, more: true, media: async (net) => {
        const v = made[0]; let id = ''; try { id = v ? await keep(v) : ''; } catch (e) { toast('Couldn’t save the video: ' + ((e && e.message) || 'try again')); } drawOut(); return id ? { image: id, format: formatFor(FORMATS[net], v.shape) } : null; } });
      under.replaceChildren(day);
    };
    left.append(setBox, makeBox); drawSet(); drawMake(); drawOut();
    if (!Social.data) toast('Sign in online to keep these choices.');
  });
}
