/* ================= STUDIO › SOCIAL › MAKE A POST =================
   One screen: pick something on the site (or write your own words), then press Make everything. The pictures for each
   network, the captions, the video and the day are all here, and all stay open to change.
   What the post keeps and its rules: onepost.js. Drawing: makerart.js. Captions and calendar: wordsday.js.
   Nothing is posted from here. The files go to the Library and Social › Saved work. */
import { h, esc, plain, mediaItem, mediaUrl } from './core';
import { Store, Social, scheduleSocialSave } from './store';
import { Site } from './site';
import { IC, card, toast, openPanel, mediaPicker } from './admin';
import { oneRow, phone } from './shortphone';
import { saveNote, withSocial, copyText, LANG_NAME, PLAT_IC } from './socialpanel';
import { PLATFORMS, PLATFORM_NAME, FORMATS } from './social';
import { LAYOUTS, LOGO_SPOTS, STYLE_LIST, VIDEO_SIZES, VIDEO_LAYOUTS, SLIDE_ANIMS, LIMITS, POST_TEMPLATES, styleColors, normalizeVideo, videoTimeline, videoBitrate, pickVideoType, archiveItem, makerFileName, templateFrom } from './maker';
import { putVideo } from './newvideo';
import { lookSelect, lowField } from './videofxpanel';
import { drawableFor, focusOf, loadLogos, loadFontsFor, lookFrom, overlayOf, drawCard, recordVideo, loadAudio, canvasBlob } from './makerart';
import { addToLibrary, buildVideo, countFields, MK, modeOf, line, choice, chips, slider, colourRow, logoOptions, download, audioItems, trackOptions, pickTrack, fileBrand, fmtS } from './makerpanel';
import { EYEBROWS, CAPTION_WAYS, VIDEO_LANGS, videoLangs } from './quickpost';
import { OWN, postSources, normalizeCompose, startFrom, sourceNow, wordsOn, picturesOf, wearDesign, designOf, captionOf, videoOf, pictureSig, videoSig, fromEntries, dropSiteCaptions, fromSaved, keepPost, bringBackPost, emptyPost, postLabel } from './onepost';
import { entryGroup, isOut } from './planlink';
import { campaignSource, normalizeBrief } from './campaign';
import { ARTS, GROUP as OCCASION_GROUP, clientMessage } from './occasions';
import { isSocialFile, socialCats } from './socialfiles';
import { aiCaptionsReady, writeAiCaptions } from './socialaipanel';
import { wordsAndDay } from './wordsday';
import { carouselSources } from './carousel';
import { openCarousel } from './carouselpanel';
import { sourceSelect } from './sourcepick';
import { askConfirm } from './confirmdlg';
import './maker.css';
import './postpanel.css';

const save = () => scheduleSocialSave();
const debounce = (fn, ms) => { let t = 0; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const siteLangs = () => { const l = Store.draft && Store.draft.site.languages; return l === 'ar' ? ['ar'] : l === 'both' ? ['en', 'ar'] : ['en']; };
/** The post in progress, kept in the social plan. */
const post = () => { const S = Social.data; if (!S.compose || !S.compose._ok) setPost(normalizeCompose(S.compose, { quick: S.quick, post: S.maker && S.maker.post })); return S.compose; };
const setPost = (p) => { Social.data.compose = p; Object.defineProperty(p, '_ok', { value: true, enumerable: false, configurable: true }); return p; };

/** While the studio is open: what is on screen and what was made for this post (the files themselves are in the Library). */
const PS = { q: '', want: null, pic: '', busy: false, signal: null, made: new Map(), videos: [], imgs: new Map() };
const forget = () => { PS.made.clear(); PS.videos.forEach((v) => v.url && URL.revokeObjectURL(v.url)); PS.videos = []; };

/** Opens Make a post on this source; date: the day it is for (from the calendar). */
export function openPost(key, { date = '' } = {}) { PS.want = { key, date }; openPanel('social'); }
/** What a post is about: a thing on the site, or the campaign it was made for. */
const aboutOf = (key) => { const D = Store.draft, id = String(key || '').startsWith('campaign:') ? key.slice(9) : '', c = id && (D.campaigns || []).find((x) => x.id === id);
  return c ? campaignSource(D, normalizeBrief(c.brief), c) : postSources(D).find((s) => s.key === key) || null; };
/** Keeps the post that is open, so it can be brought back, and says so. */
const keep = () => { const P = post(), kept = keepPost(Social.data, P, Store.draft, aboutOf(P.source)); if (kept) toast('“' + postLabel(P) + '” is kept: Bring back the post before.'); return kept; };
/** Opens a saved picture's post again (Social › Saved work). */
export function openSavedPost(settings) { keep(); forget(); setPost(fromSaved(post(), settings)); save(); openPanel('social'); }
/** Opens a calendar entry with its own words; planning it again changes that entry and the ones planned with it. */
export function openEntry(e) {
  const S = Social.data, D = Store.draft, P = post();
  if (Object.values(P.links).some((l) => l.id === e.id)) { openPanel('social'); return; } // this post is the one that is open: the words changed in the calendar come in there
  const archive = (S.maker && S.maker.archive) || [], list = entryGroup(S.posts, e), was = archive.find((a) => a && a.kind === 'image' && a.media && a.media === e.image && a.settings);
  const m = e.image ? mediaItem(D, e.image) : null; // a finished picture already has its words on it: the post starts from the source's own picture instead
  keep(); forget();
  setPost(fromEntries(P, D, aboutOf(e.source), list, { made: was ? was.settings : null, picture: m && !isSocialFile(m, socialCats(D)) ? e.image : '', nets: PLATFORMS.map((p) => p[0]) }));
  dropSiteCaptions(post(), D, S, aboutOf(post().source));
  if (isOut(e)) toast('This one went out already, so its entry stays as it is. Planning it makes a new one.');
  save(); openPanel('social');
}

export function panelPost(body) {
  withSocial(body, () => {
    const D = Store.draft, S = Social.data, langs = siteLangs(), sources = postSources(D), find = (k) => sources.find((s) => s.key === k) || null;
    let P = post(); if (!langs.includes(P.lang)) P.lang = langs[0];
    const begin = (src) => { keep(); forget(); startFrom(P, D, src); save(); };
    if (PS.want) { const w = PS.want, src = find(w.key); PS.want = null; if (src && (P.source !== src.key || w.date)) begin(src); if (w.date) { P.date = w.date; save(); } }
    if (!P.source || (P.source !== OWN && !find(P.source) && !aboutOf(P.source))) { if (P.source && P.words.title[langs[0]]) P.source = OWN; else if (sources[0]) begin(sources[0]); else P.source = OWN; }
    const src = () => (P.source === OWN ? null : find(P.source) || aboutOf(P.source)), now = () => sourceNow(P, D, src());

    body.append(h('p', { class: 'adm-intro', text: 'Pick something on the site, or write your own words, then press Make everything: a picture for each network, a caption for each network and a short video. Change any part below, then put it in the calendar. Nothing is posted for you.' }), saveNote());
    const top = h('div'), left = h('div', { class: 'mk-left' }), right = h('div', { class: 'mk-right' }), under = h('div', { class: 'op-under' });
    body.append(top, h('div', { class: 'mk-cols op-cols' }, left, right), under);

    /* ---------- drawing ---------- */
    const picture = (id) => { if (!id) return Promise.resolve(null); if (!PS.imgs.has(id)) PS.imgs.set(id, drawableFor(D, id, 2000, 2000)); return PS.imgs.get(id); };
    /** Draws one picture of the plan on a canvas; k = how much smaller than the real size. */
    async function paint(cv, pic, look = P, k = 1, words = wordsOn(P, pic.lang)) {
      const colors = styleColors(D, look.style, look.custom || P.custom); await loadFontsFor(colors);
      const logos = await loadLogos(D, look.logo || P.logo, { accent: colors.accent }), img = await picture(P.image), f = focusOf(D, P.image);
      const w = Math.round(pic.w * k), hh = Math.round(pic.h * k), g = cv.getContext('2d'); cv.width = w; cv.height = hh; g.scale(k, k);
      drawCard(g, pic.w, pic.h, { layout: pic.layout, img, fx: f.fx, fy: f.fy, overlay: overlayOf(D, P.image, look.overlays !== false && P.overlays), ...words, art: P.art, big: (P.big[pic.lang] || '').trim(), rtl: pic.lang === 'ar', logoSpot: pic.logoSpot }, lookFrom(colors, logos, look.logoSize || P.logoSize, look.edgeSpace || P.edgeSpace));
      return cv;
    }
    const plan = () => picturesOf(P, langs), shown = () => { const all = picturesOf(P, [P.lang]); return all.find((p) => p.pic === PS.pic) || all[0] || null; };
    let tok = 0;
    const refresh = debounce(() => { void drawPictures(); drawVideo(); drawMake(); }, 250);
    const refreshAll = debounce(() => { void drawPictures(); drawTiles(); drawCaptions(); drawClients(); drawVideo(); drawMake(); }, 350); // the words or the picture changed

    /* ---------- 1. what it is about, and the one button ---------- */
    const about = h('div'), make = h('div');
    const drawAbout = () => {
      about.textContent = ''; const s = src(), list = h('div', { class: 'soc-src-items' });
      const q = h('input', { type: 'search', placeholder: 'Search news, services, pages…', 'aria-label': 'Search the site', value: PS.q });
      const fill = () => { list.textContent = ''; const qq = PS.q.trim().toLowerCase();
        const got = sources.filter((x) => x.key === P.source || !qq || [x.label, x.title.ar, x.group, x.page && (x.page.en || x.page.ar)].filter(Boolean).join(' ').toLowerCase().includes(qq));
        const here = src(); if (here && !got.includes(here) && !got.some((x) => x.key === here.key)) got.unshift(here);
        list.append(sourceSelect([{ key: OWN, group: '', label: 'My own words' }, ...got.map((x) => ({ key: x.key, group: x.group, label: x.label + (x.page && plain(x.page.en || x.page.ar) ? ' (' + plain(x.page.en || x.page.ar) + ')' : ''), hint: [x.date ? String(x.date).slice(0, 10) : '', x.draft ? 'draft' : ''].filter(Boolean).join(' · ') }))],
          { value: P.source, label: 'What is the post about?', onPick: (k) => { if (PS.busy) { fill(); return; } begin(k === OWN ? null : find(k)); drawAll(); } })); };
      q.addEventListener('input', () => { PS.q = q.value; fill(); }); fill();
      const pickOne = (x) => { if (PS.busy) return; begin(x); drawAll(); }, greets = h('div', { class: 'chips', role: 'group', 'aria-label': 'Greetings for occasions' });
      sources.filter((x) => x.group === OCCASION_GROUP).forEach((x) => greets.append(h('button', { type: 'button', class: 'chip' + (P.source === x.key ? ' on' : ''), 'aria-pressed': String(P.source === x.key), text: x.label, title: x.day ? 'Suggested day: ' + x.day : 'Any day', onclick: () => pickOne(x) })));
      const startNew = h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Start a new post', title: 'Empties the words, the picture and the captions. Your design, sizes and video choices stay.', onclick: () => { if (PS.busy) return; keep(); forget(); emptyPost(P); save(); drawAll(); } });
      const last = S.lastPost, back = last ? h('button', { class: 'btn sm', type: 'button', text: 'Bring back the post before', title: postLabel(last, P.lang) + '. The post open now takes its place.', onclick: () => { if (PS.busy) return; const p = bringBackPost(S, P, D, src()); if (!p) return; forget(); setPost(p); save(); toast('Back to “' + postLabel(p, p.lang) + '”.'); openPanel('social'); } }) : null;
      about.append(h('div', { class: 'mk-row' }, startNew, back), h('p', { class: 'hint', style: 'margin:0', text: 'This is the last post you worked on. Picking something else below, or starting a new one, keeps it, so you can bring it back.' }));
      const warn = [];
      if (s && s.moon && P.greet) warn.push('The day under Captions and day is worked out. This occasion follows the moon, so check it before you post.');
      if (s && s.draft) warn.push('This post isn’t published yet, so its link won’t open for visitors until it is.');
      if (langs.includes('ar') && !P.words.title.ar.trim()) warn.push('It has no Arabic title yet, so the Arabic picture and caption are empty. Write it under Words below.');
      about.append(h('div', { class: 'soc-filters' }, q), list, h('div', { class: 'field wide' }, h('label', { text: 'Or a greeting for an occasion' }), greets), ...warn.map((w) => h('p', { class: 'q-warn', text: w })));
    };
    const vType = typeof MediaRecorder !== 'undefined' ? pickVideoType((t) => MediaRecorder.isTypeSupported(t)) : null;
    const wantVideos = () => (P.video.on && vType ? videoLangs(P, langs) : []);
    const videoNow = (lang) => normalizeVideo(videoOf(P, D, S, now(), lang));
    const goodVideo = (lang) => PS.videos.find((v) => v.lang === lang && v.sig === videoSig(videoNow(lang)));
    const steps = h('ol', { class: 'q-steps', role: 'status' }), prog = h('div', { class: 'mk-prog', hidden: true }, h('i'));
    const go = h('button', { class: 'btn primary', type: 'button', text: '● Make everything' }), stop = h('button', { class: 'btn sm', type: 'button', text: 'Stop', hidden: true, onclick: () => { if (PS.signal) PS.signal.aborted = true; } });
    const what = h('p', { class: 'q-what' }), see = h('div', { class: 'mk-row' });
    const drawMake = () => {
      const n = plan().length, plats = PLATFORMS.filter(([p]) => S.platforms[p].on).length, v = wantVideos();
      what.textContent = 'Makes ' + [n + (n === 1 ? ' picture' : ' pictures'), plats ? plats * langs.length + ' captions' + (P.greet ? ' from the greeting’s words' : P.capWay === 'ai' ? ' written with AI' : ' from the site’s words') : '',
        v.length ? v.length + (v.length === 1 ? ' video' : ' videos') + ' of about ' + fmtS(videoTimeline(videoNow(v[0])).total) : P.video.on ? 'no video (this browser can’t record: use Chrome, Edge or Safari on a computer)' : ''].filter(Boolean).join(', ')
        + (P.save ? ', saved to the Library and Saved work' : '') + (P.plan ? ', and put in the calendar' : '') + '.';
      go.disabled = PS.busy; stop.hidden = !PS.busy; const s = src();
      see.textContent = ''; see.append(go, stop, s && !P.greet ? h('button', { class: 'btn sm', type: 'button', html: IC.eye + 'See it on the site', onclick: () => { Site.preview = true; location.hash = s.link; } }) : '');
    };
    go.addEventListener('click', () => { void makeAll(); });
    top.append(card('1. What is the post about?', about, what, see, prog, steps));

    /* ---------- 2. the words and the picture ---------- */
    const wordsBox = h('div'), pic = { image: '' };
    const drawWords = () => {
      wordsBox.textContent = ''; const l = P.lang; pic.image = P.image; const W = P.words, o = { onChange: refreshAll, group: 'Post picture' };
      wordsBox.append(card('2. Words and picture', h('div', { class: 'fields' },
        langs.length > 1 ? h('div', { class: 'field wide' }, h('label', { text: 'Language' }), chips(P, 'lang', langs.map((x) => [x, LANG_NAME[x]]), () => { drawWords(); void drawPictures(); drawTiles(); })) : null,
        line(W, 'title', l, 'Title', o), line(W, 'text', l, 'Text', { ...o, area: true, rows: 3 }),
        line(W, 'eyebrow', l, 'Small line above the title', { ...o, ai: false, wide: false }), line(W, 'cta', l, 'Button on the picture', { ...o, wide: false, placeholder: l === 'ar' ? 'اطلب عرض سعر' : 'Request a quote' }),
        ...(P.greet || P.pictures.some((x) => x.layout === 'greeting') ? [choice(P, 'art', 'Decoration (Greeting template)', ARTS, { onChange: refreshAll }), line(P, 'big', l, 'Big number or word (empty: the decoration alone)', { ...o, ai: false, wide: false, placeholder: '2027' })] : []),
        h('div', { class: 'field wide' }, h('label', { text: P.greet ? 'Picture behind it (optional)' : 'Picture' }), mediaPicker(pic, 'image', { allowNone: true }, () => { P.image = pic.image; save(); drawWords(); refreshAll(); })))));
    };

    /* ---------- 3. ready designs ---------- */
    const designBox = h('div'), lookBox = h('div'); let tiles = [], ttok = 0;
    const drawDesigns = () => {
      designBox.textContent = ''; tiles = []; const M = MK(), grid = h('div', { class: 'mk-tpls op-tpls' });
      [...POST_TEMPLATES, ...M.templates].forEach((t) => {
        const cv = h('canvas', { class: 'mk-tpl-cv', 'aria-hidden': 'true' }), on = P.template === t.id;
        const w = h('div', { class: 'mk-tpl-w' }, h('button', { type: 'button', class: 'mk-tpl' + (on ? ' on' : ''), 'aria-pressed': String(on), title: t.hint || t.name, onclick: () => { wearDesign(P, t); save(); drawDesigns(); drawWords(); drawLook(); refresh(); } }, h('span', { class: 'mk-tpl-pv' }, cv), h('b', { text: t.name })));
        if (t.own) w.append(h('button', { class: 'x mk-tpl-x', type: 'button', title: 'Delete this design', 'aria-label': 'Delete the design ' + t.name, html: IC.x, onclick: () => askConfirm({ msg: 'Delete the design ' + t.name + '? Pictures made with it stay.', yes: () => { M.templates = M.templates.filter((x) => x !== t); if (P.template === t.id) P.template = ''; save(); drawDesigns(); } }) }));
        grid.append(w); tiles.push({ cv, t });
      });
      const keep = h('div', { class: 'mk-row' }), drawKeep = (open) => { keep.textContent = '';
        if (!open) { keep.append(h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Save this design', title: 'Keeps the colours, logo, templates and sizes, to use again with other words', onclick: () => drawKeep(true) })); return; }
        const name = h('input', { type: 'text', placeholder: 'Name, for example Monday service', 'aria-label': 'Name of the design' });
        const ok = () => { const t = templateFrom(designOf(P), name.value.trim() || 'My design'); M.templates.push(t); P.template = t.id; save(); toast('Saved the design ' + t.name + '.'); drawDesigns(); };
        name.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
        keep.append(name, h('button', { class: 'btn sm primary', type: 'button', text: 'Save', onclick: ok }), h('button', { class: 'btn sm', type: 'button', text: 'Cancel', onclick: () => drawKeep(false) })); name.focus(); };
      drawKeep(false);
      designBox.append(card('3. Design', h('p', { class: 'hint', style: 'margin:0', text: 'One press sets the colours, the templates and the logo of every picture. Your words and picture stay.' }), phone() ? oneRow(grid, 'post-designs') : grid, keep)); drawTiles();
    };
    async function drawTiles() {
      const my = ++ttok, l = P.lang, mine = shown(); if (!mine) return;
      for (const { cv, t } of tiles.slice()) {
        const per = t.per[mine.net], f = (FORMATS[mine.net] || []).find((x) => x[0] === per.format) || FORMATS[mine.net][0], w = wordsOn(P, l), [, , W, H] = f;
        await paint(cv, { ...mine, w: W, h: H, layout: per.layout, logoSpot: per.logoSpot }, t, Math.min(1, 300 / Math.max(W, H)), { ...w, eyebrow: w.eyebrow || (t.eyebrow && t.eyebrow[l]) || '', cta: w.cta || (t.cta && t.cta[l]) || '', title: w.title || (l === 'ar' ? 'العنوان هنا' : 'Your title here') });
        if (my !== ttok) return;
      }
    }
    const drawLook = () => {
      lookBox.textContent = ''; const pct = (x) => Math.round(x * 100) + '%', own = () => { P.template = ''; refresh(); };
      lookBox.append(card('Colours and logo', h('div', { class: 'fields' },
        choice(P, 'style', 'Colours', STYLE_LIST, { onChange: () => { P.template = ''; drawLook(); refresh(); }, hint: P.style === 'site' ? 'From Design › Colours.' : '' }),
        P.style === 'custom' ? h('div', { class: 'field wide' }, colourRow(P.custom, own)) : null,
        choice(P, 'logo', 'Logo', logoOptions(D), { onChange: own }),
        slider(P, 'edgeSpace', 'Space around the edges (logo and words)', { min: 0.5, max: 2, step: 0.1, fmt: pct, onChange: own }),
        slider(P, 'logoSize', 'Logo size', { min: 0.4, max: 2.5, step: 0.1, fmt: pct, onChange: own }),
        tick(P, 'overlays', 'Use the Library’s colour overlay', refresh))));
    };

    /* ---------- the pictures ---------- */
    const picBox = h('div'); right.append(picBox);
    async function drawPictures() {
      const my = ++tok, one = shown(); if (one) PS.pic = one.pic;
      const strip = h('div', { class: 'op-strip', role: 'group', 'aria-label': 'Pictures' }), big = h('canvas', { class: 'mk-post-cv op-big' }), all = picturesOf(P, [P.lang]);
      const minis = all.map((p) => { const cv = h('canvas', { 'aria-hidden': 'true' }); strip.append(h('button', { type: 'button', class: 'op-mini' + (p.pic === PS.pic ? ' on' : ''), 'aria-pressed': String(p.pic === PS.pic), onclick: () => { PS.pic = p.pic; void drawPictures(); drawTiles(); } }, cv, h('span', { html: PLAT_IC[p.net] + esc(p.formatName) }))); return [cv, p]; });
      const add = h('select', { 'aria-label': 'Add a size', class: 'op-add' }); add.append(h('option', { value: '', text: '＋ Add a size' }));
      PLATFORMS.forEach(([n, l]) => FORMATS[n].forEach(([k, fl]) => add.append(h('option', { value: n + ':' + k, text: l + ' · ' + fl }))));
      add.addEventListener('change', () => { const [n, k] = add.value.split(':'); if (!n) return; const like = P.pictures.find((x) => x.net === n) || { layout: 'full', logoSpot: 'tr' }, id = 'q-' + Date.now().toString(36);
        P.pictures.push({ id, on: true, net: n, format: k, layout: like.layout, logoSpot: k === 'story' ? 'tc' : like.logoSpot }); PS.pic = id; save(); void drawPictures(); drawMake(); });
      strip.append(add);
      if (!one) { picBox.replaceChildren(card('Pictures', strip, h('p', { class: 'hint', text: 'No picture is switched on. Add a size.' }))); return; }
      await paint(big, one); for (const [cv, p] of minis) await paint(cv, p, P, 150 / Math.max(p.w, p.h));
      if (my !== tok || !body.isConnected) return;
      const own = P.pictures.find((x) => x.id === one.pic), again = () => { P.template = ''; void drawPictures(); drawMake(); };
      const file = (ext) => makerFileName([fileBrand(), P.words.title.en || P.name || 'post', one.net, one.formatName, one.lang === 'ar' ? 'ar' : '']) + '.' + ext;
      const count = plan().length, saved = plan().filter((p) => (PS.made.get(p.id) || {}).sig === pictureSig(P, p)).length;
      const saveB = h('button', { class: 'btn sm', type: 'button', html: IC.up + (saved === count ? 'Saved ✓' : 'Save ' + (count === 1 ? 'it' : 'all ' + count) + ' to the Library'), disabled: saved === count, onclick: async () => { saveB.disabled = true; try { const n = await savePictures(); if (n) toast('Saved ' + n + (n === 1 ? ' picture' : ' pictures') + ' to the Library and Saved work.'); } catch (e) { toast('Couldn’t save: ' + ((e && e.message) || 'try again')); } void drawPictures(); } });
      picBox.replaceChildren(card(h('span', { class: 'grow' }, 'Pictures'), h('span', { class: 'mono', text: PLATFORM_NAME[one.net] + ' · ' + one.formatName + ' · ' + one.w + '×' + one.h }), strip, h('div', { class: 'mk-post-pv' }, big),
        h('div', { class: 'fields op-one' }, choice(own, 'layout', 'Template', LAYOUTS, { onChange: again }), choice(own, 'format', 'Size', FORMATS[own.net].map(([k, l, w, hh]) => [k, l + ' ' + w + '×' + hh]), { onChange: again }), choice(own, 'logoSpot', 'Logo spot', LOGO_SPOTS, { onChange: again })),
        h('div', { class: 'mk-row' }, saveB, h('button', { class: 'btn sm', type: 'button', html: IC.down + 'JPG', onclick: async () => download(await canvasBlob(big, 'image/jpeg', 0.92), file('jpg')) }), h('button', { class: 'btn sm', type: 'button', html: IC.down + 'PNG', title: 'Sharpest text, bigger file', onclick: async () => download(await canvasBlob(big, 'image/png'), file('png')) }),
          h('button', { class: 'btn sm', type: 'button', text: 'Remove this size', onclick: () => { P.pictures.splice(P.pictures.indexOf(own), 1); PS.pic = ''; save(); void drawPictures(); drawMake(); } }))));
    }
    /** Puts one picture in the Library and Saved work, once: the same picture is not saved twice. Gives its Library id, or ''. */
    async function savePicture(p) {
      const sig = pictureSig(P, p), was = PS.made.get(p.id); if (was && was.sig === sig) return was.media;
      const base = P.words.title.en || P.words.title.ar || P.name || 'Post', blob = await canvasBlob(await paint(document.createElement('canvas'), p), 'image/jpeg', 0.92);
      const m = await addToLibrary(new File([blob], makerFileName([fileBrand(), base, p.net, p.formatName, p.lang === 'ar' ? 'ar' : '', p.w + 'x' + p.h]) + '.jpg', { type: 'image/jpeg' }), { kind: 'image', label: base + ' · ' + PLATFORM_NAME[p.net] + ' ' + p.formatName.toLowerCase() + (p.lang === 'ar' ? ' · AR' : ''), category: MK().categories.image });
      if (!m) return ''; m.w = p.w; m.h = p.h; PS.made.set(p.id, { sig, media: m.id });
      const s = now(), cap = Object.fromEntries(langs.map((l) => [l, captionOf(P, D, S, s, p.net, l)]));
      MK().archive.unshift(archiveItem({ kind: 'image', name: base, media: m.id, net: p.net, format: p.format, w: p.w, h: p.h, lang: p.lang, settings: P, caption: cap, source: P.source })); save(); return m.id;
    }
    async function savePictures() { let n = 0; for (const p of plan()) { const had = PS.made.get(p.id), id = await savePicture(p); if (!id) return n; if (!had || had.media !== id) n++; } return n; }

    /* ---------- captions and day ---------- */
    const capBox = h('div'); let words = null;
    const drawCaptions = () => {
      words = wordsAndDay({ cfg: D, src: now(), state: P, langs, save, more: true, media: async (net) => {
        const p = plan().find((x) => x.net === net && x.lang === P.lang && x.format !== 'story') || plan().find((x) => x.net === net); if (!p) return { image: P.image };
        try { const id = await savePicture(p); return { image: id || P.image, format: p.format }; } catch (e) { toast('Couldn’t save the picture: ' + ((e && e.message) || 'try again')); return null; } } });
      const s = src(), swipe = s && carouselSources(D).some((x) => x.key === s.key);
      if (swipe) words.append(h('div', { class: 'mk-row' }, h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Make it a swipe post instead', title: 'A cover, one picture per step and an end picture, with a PDF for LinkedIn', onclick: () => openCarousel(s.key) })));
      capBox.replaceChildren(words);
    };

    /* ---------- the message to clients (a greeting) ---------- */
    const cliBox = h('div');
    const drawClients = () => {
      cliBox.textContent = ''; if (!P.greet) return; const G = P.greet;
      const one = (l) => { const t = h('textarea', { class: 'soc-text', rows: 6, 'aria-label': 'Message to clients ' + LANG_NAME[l] }); t.value = clientMessage(P, l); if (l === 'ar') { t.dir = 'rtl'; t.lang = 'ar'; }
        t.addEventListener('input', () => { G.msg[l] = t.value; save(); });
        return h('div', { class: 'soc-cap' }, h('div', { class: 'soc-cap-head' }, h('b', { text: LANG_NAME[l] }), h('span', { class: 'grow' }), h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Copy', onclick: () => copyText(t.value, 'Message copied') })), t); };
      cliBox.append(card('Message to your clients', h('p', { class: 'hint', style: 'margin:0', text: 'For WhatsApp or email, sent by you with the portrait picture or the video. No link and no hashtags.' }), h('div', { class: 'soc-caps' + (langs.length > 1 ? ' two' : '') }, ...langs.map(one)),
        h('div', { class: 'mk-row' }, h('button', { class: 'btn sm', type: 'button', text: 'Back to the greeting’s words', onclick: () => { G.msg = {}; save(); drawClients(); } }))));
    };

    /* ---------- the video ---------- */
    const vidBox = h('div'), vidOut = h('div', { class: 'vt-out' });
    const drawVideoCard = () => {
      const V = P.video, tracks = audioItems(D), re = () => { drawVideo(); drawMake(); };
      vidBox.replaceChildren(card('Video', tick(V, 'on', 'Make a short video too', () => { drawVideoCard(); re(); }),
        V.on ? h('div', { class: 'fields' }, choice(V, 'size', 'Size', VIDEO_SIZES.map(([k, l]) => [k, l]), { onChange: () => { drawVideoCard(); re(); } }), V.size === 'vertical' ? lowField(V, () => { save(); re(); }, { guide: false }) : null, lookSelect(D, { value: V.look, own: 'My own choices, in the post’s colours', hint: 'The same looks as in Video maker and Video templates.', onPick: (L) => { V.look = L ? L.id : ''; save(); drawVideoCard(); re(); } }), V.look ? null : choice(V, 'layout', 'Slide layout', VIDEO_LAYOUTS, { onChange: re }), V.look ? null : choice(V, 'anim', 'How slides arrive', SLIDE_ANIMS, { onChange: re }),
          slider(V, 'slides', 'Most slides', { min: 1, max: 10, step: 1, fmt: String, onChange: re, hint: 'The title first, then the headings or points of what you picked.' }), slider(V, 'perSlide', 'Seconds per slide', { min: LIMITS.slideMin, max: LIMITS.slideMax, step: 0.5, unit: ' s', onChange: re }),
          langs.length > 1 ? choice(V, 'langs', 'Language', VIDEO_LANGS, { onChange: re }) : null, choice(V, 'music', 'Music', trackOptions(D, () => drawVideoCard()), { onChange: () => { pickTrack(D, V); re(); }, hint: tracks.length ? 'Only music you uploaded to the Library.' : 'No music in the Library yet: add it in Video maker.' }),
          ...(!V.look && V.layout === 'greeting' ? countFields(P.count, langs, re) : []), tick(V, 'intro', 'Open with the logo', re), ...langs.map((l) => line(P.greet || V, P.greet ? 'close' : 'outro', l, 'Closing message' + (langs.length > 1 ? ' · ' + LANG_NAME[l] : ''), { onChange: () => { re(); drawClients(); }, ai: false, wide: false }))) : null,
        V.on ? h('div', { class: 'mk-row' }, h('button', { class: 'btn sm', type: 'button', text: 'Add a voice, or edit it slide by slide', onclick: () => { putVideo(MK(), videoNow(videoLangs(P, langs)[0] || langs[0])); save(); openPanel('socialVideo'); } }), h('span', { class: 'hint', text: 'Opens a copy in Video maker, with these words and this music: record or upload a voice, change every slide, then make it there.' })) : null, vidOut)); drawVideo();
    };
    const drawVideo = () => {
      vidOut.textContent = '';
      PS.videos.forEach((v) => { const old = !P.video.on || !goodVideo(v.lang) || goodVideo(v.lang) !== v; v.url = v.url || URL.createObjectURL(v.blob);
        vidOut.append(h('div', { class: 'vt-res' }, h('video', { src: v.url, controls: true, playsinline: true, class: 'mk-video' }), h('small', { class: 'mono', text: (langs.length > 1 ? LANG_NAME[v.lang] + ' · ' : '') + v.w + '×' + v.h + ' · ' + fmtS(v.seconds) + (v.media ? ' · saved' : '') }),
          old ? h('p', { class: 'q-warn', text: 'Something changed since this video. Press Make everything to make it again.' }) : null,
          v.ext === 'webm' ? h('p', { class: 'hint', text: 'A WebM file: Instagram doesn’t take it. Chrome 126 or later and Safari save MP4.' }) : null,
          h('div', { class: 'mk-row' }, h('button', { class: 'btn sm', type: 'button', html: IC.down + 'Download', onclick: () => download(v.blob, makerFileName([fileBrand(), P.words.title.en || 'post', 'video', v.lang === 'ar' ? 'ar' : '']) + '.' + v.ext) }), h('button', { class: 'btn sm', type: 'button', text: 'Change it in Video maker', onclick: () => { putVideo(MK(), v.settings); save(); openPanel('socialVideo'); } })))); });
    };
    async function saveVideo(v) {
      if (v.media) return true; const base = P.words.title.en || P.words.title.ar || 'Post';
      const m = await addToLibrary(new File([v.blob], makerFileName([fileBrand(), base, 'video', v.lang === 'ar' ? 'ar' : '', new Date().toISOString().slice(0, 10)]) + '.' + v.ext, { type: v.blob.type }), { kind: 'video', label: base + ' · video' + (v.lang === 'ar' ? ' · AR' : ''), category: MK().categories.video });
      if (!m) return false; v.media = m.id; const s = now(), cap = Object.fromEntries(langs.map((l) => [l, captionOf(P, D, S, s, 'instagram', l)]));
      MK().archive.unshift(archiveItem({ kind: 'video', name: base + ' · video', media: m.id, net: 'instagram', format: v.settings.size, w: v.w, h: v.h, seconds: v.seconds, lang: v.lang, settings: v.settings, caption: cap, source: P.source })); save(); return true;
    }

    /* ---------- what Make everything does ---------- */
    const setBox = h('div');
    const drawSettings = () => setBox.replaceChildren(card('What Make everything does', h('div', { class: 'fields' },
      choice(P, 'capWay', 'Captions', CAPTION_WAYS, { onChange: drawMake, hint: 'Each network’s tone, hashtags and link come from Social settings.' }), choice(P, 'line', 'Small line above the title', EYEBROWS, { hint: 'For the next thing you pick.' }),
      ...langs.map((l) => line(P, 'button', l, 'Button on the picture' + (langs.length > 1 ? ' · ' + LANG_NAME[l] : '') + ' (empty: none)', { ai: false, wide: false })),
      tick(P, 'textOn', 'Start with the first sentence on the picture'), tick(P, 'save', 'Save everything to the Library and Saved work', drawMake), tick(P, 'plan', 'Put it in the calendar on the day under Captions and day', drawMake))));

    async function makeAll() {
      if (PS.busy) return;
      if (!langs.some((l) => P.words.title[l].trim()) && !P.image) { toast('Write a title or pick a picture first.'); return; }
      PS.busy = true; PS.signal = { aborted: false }; drawMake(); steps.textContent = '';
      const sig = PS.signal, step = (t) => { const li = h('li', { class: 'busy', text: t }); steps.append(li); return (done, cls = 'ok') => { li.textContent = done; li.className = cls; }; };
      const P0 = P, same = () => P0 === post() && P0.source === from, from = P.source;
      try {
        /* captions: AI fills the ones nobody changed */
        const plats = PLATFORMS.map((p) => p[0]).filter((p) => S.platforms[p].on), open = plats.filter((p) => langs.some((l) => (P.captions[p] || {})[l] == null));
        if (P.capWay === 'ai' && open.length && !P.greet) {
          const done = step('Writing the captions with AI…'), why = await aiCaptionsReady().catch((e) => String((e && e.message) || 'AI didn’t answer'));
          if (why) done('Captions from the site’s words (' + why.replace(/\.$/, '') + ')', 'warn');
          else { const r = await writeAiCaptions(now(), { plats: open, langs, S, sets: P.sets });
            Object.entries(r.caps).forEach(([p, v]) => langs.forEach((l) => { const c = (P.captions[p] = P.captions[p] || {}); if (v[l] && c[l] == null) c[l] = v[l]; })); save();
            const n = Object.keys(r.caps).length, bad = Object.entries(r.errors).map(([p, m]) => PLATFORM_NAME[p] + ': ' + m);
            done(n ? 'Captions written with AI. Read them before you post.' + (bad.length ? ' ' + bad.join(' ') : '') : 'Captions from the site’s words (AI didn’t answer)', bad.length ? 'warn' : 'ok'); }
        } else step('')(P.greet ? 'Captions from the greeting’s words, with no link' : P.capWay === 'ai' ? 'Your captions are kept' : 'Captions from the site’s words');
        drawCaptions();
        /* pictures */
        const pics = plan().length, d1 = step('Drawing the pictures…'); await drawPictures();
        if (P.save && !sig.aborted) { const n = await savePictures(), all = plan().every((p) => PS.made.has(p.id)); d1(all ? pics + ' pictures, saved to the Library' : pics + ' pictures, not saved (sign in online to save to the Library)', all ? 'ok' : 'warn'); if (n) void drawPictures(); } else d1(pics + ' pictures');
        /* video */
        for (const lang of wantVideos()) {
          if (sig.aborted || goodVideo(lang)) continue;
          const v = videoNow(lang), d2 = step('Recording the video' + (langs.length > 1 ? ' (' + LANG_NAME[lang] + ')' : '') + '. Keep this tab in front…'), mu = v.music ? mediaItem(D, v.music) : null; let audio = null;
          if (mu && mu.kind === 'audio') { try { audio = await loadAudio(mediaUrl(mu)); } catch { toast('The music didn’t load, so the video is silent.'); } }
          const RV = await buildVideo(D, v, []); prog.hidden = false;
          const rec = await recordVideo(RV, { mode: modeOf({ record: '' }), onNote: (m) => toast(m), audio, volume: v.volume, musicStart: 0, fadeOut: true, type: vType, bitrate: videoBitrate(RV.tl.total, { audio: !!audio }), signal: sig, onProgress: (t) => { prog.firstChild.style.width = (t / RV.tl.total * 100).toFixed(1) + '%'; } });
          prog.hidden = true; if (!rec) { d2('Video stopped', 'warn'); break; }
          PS.videos = PS.videos.filter((x) => x.lang !== lang); const one = { ...rec, w: RV.w, h: RV.h, seconds: RV.tl.total, lang, settings: v, sig: videoSig(v), media: '' }; PS.videos.push(one);
          const kept = P.save ? await saveVideo(one) : false; d2('Video of ' + fmtS(RV.tl.total) + (kept ? ', saved to the Library' : ''));
        }
        if (P.plan && !sig.aborted && same() && words) { const n = await words.plan(); if (n) step('')(n + (n === 1 ? ' post' : ' posts') + ' in the calendar'); }
        if (sig.aborted) step('')('Stopped. What was made is kept.', 'warn');
      } catch (e) { step('')('Stopped: ' + ((e && e.message) || 'something went wrong. Try again.'), 'warn'); }
      finally { PS.busy = false; prog.hidden = true; drawMake(); drawVideo(); }
    }

    const drawAll = () => { steps.textContent = ''; drawAbout(); drawWords(); drawDesigns(); drawLook(); void drawPictures(); drawCaptions(); drawClients(); drawVideoCard(); drawSettings(); drawMake(); };
    left.append(wordsBox, designBox, lookBox); under.append(capBox, cliBox, vidBox, setBox);
    P = post(); drawAll();
  });
}

function tick(obj, key, label, onChange = () => {}) {
  return h('div', { class: 'field' }, h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked: !!obj[key], onchange: (e) => { obj[key] = e.target.checked; save(); onChange(); } }), label));
}
