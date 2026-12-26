/* ================= SITE: TWO SECTIONS THAT SHOW A VIDEO IN A NEW WAY =================
   stylePhoneVideo: the video plays inside a phone drawn in CSS that turns towards visitors (a wide video lays the phone on its side).
   styleDotsVideo:  moving dots form the logo or a word, then fly into place and become the video (the dots are motionsite.js runDots).
   The video is a YouTube link or a Library video (video.js videoOf). YouTube's player loads only when it plays, and our own buttons
   (pause, sound) stand outside the picture, never on top of YouTube's player. Fields: styletypes.js. */
import './stylebits.css';
import './motionsite.css';
import './videoshow.css';
import { h, ui, mediaUrl, mediaItem, plain, reduce } from './core';
import { videoCover } from './mediasections';
import { embedUrl, playerNews, videoOf } from './video';
import { dotColour } from './motionparts';
import { readImage, runDots, shell } from './motionsite';
import { P, buttons, cl, eyebrow, isFirst, lede, reveal, rtl, title } from './stylebits';

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>',
  on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4v5.2h3.6L12.6 19V5L7.6 9.4z"/><path d="M15.4 8.6a5 5 0 0 1 0 6.8M17.8 6.2a8.4 8.4 0 0 1 0 11.6" class="ln"/></svg>', off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4v5.2h3.6L12.6 19V5L7.6 9.4z"/><path d="m16 9.6 4.8 4.8M20.8 9.6 16 14.4" class="ln"/></svg>',
};

/** The video with its cover, and its own buttons. { el, bar, play({ muted }), auto(section) }; `v` = null shows a note (the studio's preview). */
function player(cfg, sec, v) {
  const wide = sec.shape === 'wide', el = h('div', { class: 'vs-pl' + (wide ? ' vs-wide' : '') }), bar = h('div', { class: 'vs-bar' });
  if (!v) { el.append(h('p', { class: 'vs-note', text: ui(sec.from === 'file' ? 'Choose a video from the Library in the studio.' : 'Paste a YouTube link in the studio.') })); return { el, bar, play() {}, auto() {} }; }
  const name = P(sec.title) || P(sec.playLabel), file = v.kind === 'file', own = sec.cover && mediaItem(cfg, sec.cover);
  const first = () => (file && !own ? h('video', { class: 'vid-cover', src: mediaUrl(v.media) + '#t=' + (v.start || .1), muted: true, playsinline: true, preload: 'metadata', tabindex: '-1', 'aria-hidden': 'true' }) : videoCover(cfg, sec, v.id || '', wide ? 16 / 9 : 9 / 16));
  let node = null, on = false, muted = false, byUs = false, left = false, stopNews = null;
  const cover = first(), big = h('button', { type: 'button', class: 'vs-play', 'aria-label': ui('Play video') + (name ? ': ' + plain(name).replace(/\*/g, '') : ''), onclick: () => play({ muted: false }) }, h('span', { class: 'vs-ic', html: ICON.play }), P(sec.playLabel) ? h('span', { class: 'vs-lbl', text: P(sec.playLabel) }) : null);
  const pp = h('button', { type: 'button', class: 'vs-b', onclick: () => { if (!node) play({ muted: false }); else { byUs = false; left = on; if (on) pause(); else resume(); } } }), snd = h('button', { type: 'button', class: 'vs-b vs-snd', onclick: () => sound(muted) });
  const draw = () => {
    pp.innerHTML = on ? ICON.pause : ICON.play; pp.setAttribute('aria-label', ui(on ? 'Pause video' : 'Play video'));
    snd.innerHTML = muted ? ICON.off : ICON.on; snd.append(h('span', { text: ui(muted ? 'Sound on' : 'Sound off') })); snd.classList.toggle('call', muted && on);
    bar.classList.toggle('live', !!node); el.classList.toggle('on', on);
  };
  const say = (func) => { try { node.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*'); } catch { /* the player is gone */ } };
  const pause = () => { if (file) node.pause(); else say('pauseVideo'); on = false; draw(); };
  const resume = () => { if (file) void node.play().catch(() => {}); else say('playVideo'); on = true; draw(); };
  const sound = (yes) => { muted = !yes; if (file) node.muted = muted; else { say(yes ? 'unMute' : 'mute'); } if (yes && !on) resume(); draw(); };
  const ready = () => el.classList.add('ready'); // the cover leaves once the video moves, so visitors never see a black box
  const end = () => { if (sec.loop) return; if (stopNews) stopNews(); node.remove(); node = null; on = false; left = true; el.classList.remove('ready'); el.append(big); draw(); };
  function play({ muted: quiet }) {
    if (node) return; muted = quiet; on = true; const focus = !quiet; big.remove();
    if (file) {
      node = h('video', { class: 'vs-v', src: mediaUrl(v.media), playsinline: true, preload: 'auto', loop: !!sec.loop, controls: !!sec.controls, 'aria-label': plain(name) || ui('Play video') }); node.muted = quiet; if (v.start) node.currentTime = v.start;
      node.addEventListener('playing', ready); node.addEventListener('ended', end); node.addEventListener('play', () => { on = true; draw(); }); node.addEventListener('pause', () => { on = false; draw(); }); node.addEventListener('volumechange', () => { muted = node.muted; draw(); });
      if (!sec.controls) node.addEventListener('click', () => (on ? pause() : resume()));
      el.prepend(node); void node.play().catch(() => { ready(); on = false; draw(); });
    } else {
      node = h('iframe', { class: 'vs-v', title: plain(name) || ui('Play video'), src: embedUrl(v.id, { autoplay: true, mute: quiet, loop: !!sec.loop, controls: !!sec.controls, start: v.start, lang: cfg.__lang || '', api: true, origin: location.origin }), allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin' });
      const f = node, news = (e) => { if (!f.isConnected) { stopNews && stopNews(); return; } if (e.source !== f.contentWindow) return; const n = playerNews(e.data); if (!n) return;
        if (n.state === 1) { on = true; ready(); } if (n.state === 2) on = false; if ('muted' in n) muted = n.muted; if (n.state === 0) { end(); if (!sec.loop) return; } draw(); };
      addEventListener('message', news); stopNews = () => { removeEventListener('message', news); stopNews = null; };
      f.addEventListener('load', () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch { /* no player */ } setTimeout(ready, 2500); }); el.prepend(f);
    }
    draw(); if (focus) pp.focus({ preventScroll: true });
  }
  /* by itself: starts silent in view, rests out of view, and stays stopped once a visitor stopped it or it ended */
  const auto = (s) => {
    if (sec.plays !== 'view' || reduce || window['__DORMA_PRERENDER__'] || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver((es) => { if (!s.isConnected) { io.disconnect(); return; } const seen = es[es.length - 1].isIntersecting; if (seen) { if (!node && !left) play({ muted: true }); else if (node && byUs) { byUs = false; resume(); } } else if (node && on && muted) { byUs = true; pause(); } }, { threshold: .55 }); io.observe(el);
  };
  el.append(cover, big); bar.append(pp, snd); draw();
  return { el, bar, play, auto };
}
const wordsOf = (cfg, sec, page) => [eyebrow(sec), title(sec, page), lede(sec), buttons(cfg, sec)].filter(Boolean);
/* nothing to play yet: visitors see nothing, the studio's preview shows where the video goes */
const empty = (s) => { s.hidden = true; return s; };

/* ---------- the video in a phone ---------- */
export function stylePhoneVideo(cfg, sec, page, { preview = false } = {}) {
  const v = videoOf(cfg, sec); if (!v && !preview) return empty(h('section', { class: 'sec' }));
  const wide = sec.shape === 'wide', p = player(cfg, sec, v), words = wordsOf(cfg, sec, page), side = sec.layout === 'side' && words.length;
  const clock = h('span', { text: '9:41' }), phone = h('div', { class: 'vp vp-' + (['silver', 'pop'].includes(sec.phoneColor) ? sec.phoneColor : 'black') + (wide ? ' vp-lie' : '') }, h('i', { class: 'vp-k', 'aria-hidden': 'true' }), h('div', { class: 'vp-in' }, h('div', { class: 'vp-top', 'aria-hidden': 'true' }, wide ? null : clock, h('b'), wide ? null : h('em')), p.el, h('div', { class: 'vp-low' }, p.bar, h('i', { 'aria-hidden': 'true' }))));
  const light = sec.glow === false || !v ? null : h('div', { class: 'vp-glow', 'aria-hidden': 'true' }); if (light) { const own = sec.cover && mediaItem(cfg, sec.cover); if (own || v.kind === 'youtube') { const c = videoCover(cfg, sec, v.id || '', wide ? 16 / 9 : 9 / 16); c.setAttribute('alt', ''); light.append(c); } else light.classList.add('plain'); }
  const stage = h('div', { class: 'vp-stage' }, light, h('div', { class: 'vp-come' }, phone));
  const s = shell(cfg, sec, page, 'vp-sec' + (side ? ' vp-side' : '') + (sec.flip ? ' vp-flip' : '') + (wide ? ' vp-wide' : '') + (isFirst(sec, page) ? ' vp-first' : ''), h('div', { class: 'wrap' }, words.length ? h('div', { class: 'vp-words' }, words) : null, stage));
  s._after = () => {
    reveal(s, [stage]); p.auto(s); const now = new Date(); clock.textContent = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
    if (sec.turn === false || reduce) return;
    let raf = 0, lean = { x: 0, y: 0 }; const dir = (rtl() ? -1 : 1) * (sec.flip ? -1 : 1);
    const pose = () => { raf = 0; const r = stage.getBoundingClientRect(), k = 1 - cl((innerHeight - r.top) / (innerHeight * .5 + r.height * .55)), out = cl((r.height * .35 - r.bottom + innerHeight * .1) / r.height), a = p.el.classList.contains('on') ? .35 : 1;
      phone.style.transform = `perspective(1300px) rotateY(${((-26 * k + 14 * out - 5) * dir * a + lean.x * a).toFixed(2)}deg) rotateX(${((16 * k - 8 * out) * a + lean.y * a).toFixed(2)}deg) rotateZ(${(2.5 * k * dir).toFixed(2)}deg)`; };
    const ask = () => { if (!s.isConnected) { removeEventListener('scroll', ask); removeEventListener('resize', ask); return; } if (!raf) raf = requestAnimationFrame(pose); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); pose();
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) { s.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); lean = { x: Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width)) * 9, y: -Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / r.height)) * 6 }; ask(); }); s.addEventListener('pointerleave', () => { lean = { x: 0, y: 0 }; ask(); }); }
  };
  return s;
}

/* ---------- the dots that become the video ---------- */
export function styleDotsVideo(cfg, sec, page, { preview = false } = {}) {
  const v = videoOf(cfg, sec); if (!v && !preview) return empty(h('section', { class: 'sec' }));
  const wide = sec.shape === 'wide', kind = sec.draw === 'word' ? 'word' : 'logo', brand = (kind === 'word' && P(sec.word)) || P((cfg.site || {}).brand) || ui('Watch the video'), p = player(cfg, sec, v), press = sec.opens === 'press';
  const cv = h('canvas', { class: 'dt-cv', role: 'img', 'aria-label': brand }), frame = h('div', { class: 'vd-frame' + (wide ? ' vd-wide' : '') }, p.el, p.bar), stage = h('div', { class: 'vd-stage' }, cv, frame);
  const go = h('button', { type: 'button', class: 'vd-go' }, h('span', { class: 'vs-ic', html: ICON.play }), h('span', { text: P(sec.playLabel) || ui('Watch the video') })), words = wordsOf(cfg, sec, page);
  if (press) stage.append(go);
  const s = shell(cfg, sec, page, 'vd' + (isFirst(sec, page) ? ' vd-first' : ''), stage, words.length ? h('div', { class: 'wrap vd-words' }, words) : null);
  s._after = () => {
    let open = false, asked = false;
    const show = () => { if (open) return; open = true; stage.classList.add('open'); cv.setAttribute('aria-hidden', 'true'); if (asked) p.play({ muted: false }); else p.auto(s); };
    if (reduce) { go.remove(); show(); return; }
    const css = getComputedStyle(s), dark = (() => { const m = /(\d+)[^\d]+(\d+)[^\d]+(\d+)/.exec(css.color); return !m || (+m[1] + +m[2] + +m[3]) / 3 > 128; })();
    /* with a cover of your own the dots take its colours; YouTube does not let a page read its pictures, so they keep the logo's */
    let look = null; const m = sec.cover && mediaItem(cfg, sec.cover);
    if (m && m.kind === 'image' && mediaUrl(m)) void readImage(mediaUrl(m)).then((im) => { if (!im || !im.naturalWidth) return; const w = wide ? 96 : 54, hh = wide ? 54 : 96, c = document.createElement('canvas'), x = c.getContext('2d'), k = Math.max(w / im.naturalWidth, hh / im.naturalHeight); c.width = w; c.height = hh; if (!x) return;
      x.drawImage(im, (w - im.naturalWidth * k) / 2, (hh - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); try { const px = x.getImageData(0, 0, w, hh).data; look = (u, t) => { const i = (Math.min(hh - 1, Math.floor(t * hh)) * w + Math.min(w - 1, Math.floor(u * w))) * 4; return dotColour([px[i], px[i + 1], px[i + 2]], dark); }; } catch { /* a picture that may not be read */ } });
    let run = null; const turn = () => { if (stage.classList.contains('go')) return; stage.classList.add('go'); const a = cv.getBoundingClientRect(), b = p.el.getBoundingClientRect(); if (run) run.become({ x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }, look, show); else show(); };
    run = runDots(cfg, sec, s, stage, cv, kind, brand, { fail: show, formed: () => { if (!press && run) run.after(Math.max(.3, Math.min(6, +sec.wait || 1.2)), turn); } });
    go.addEventListener('click', () => { asked = true; turn(); });
  };
  return s;
}
export const VIDEO_SHOW = { stylePhoneVideo, styleDotsVideo };
