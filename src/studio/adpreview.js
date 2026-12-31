/* ================= CAROUSELS › PREVIEW WHILE YOU BUILD =================
   The carousel playing beside its editor, as on the site or in an ad's shape (9:16, 4:5, 1:1, 16:9).
   Same frame as the floating Live preview (embed.js, ?dpreview=1): the draft goes in by postMessage and the frame
   shows #_ad/<id> (site.js). Every change in the editor reaches it within a second. Shapes: adcarousels.js AD_SHAPES. */
import { h } from './core';
import { Store } from './store';
import { AD_SHAPES, adShape, shapeFit } from './adcarousels';
import { lowShade, guideOn } from './videofxpanel';
import './adpreview.css';

/** The preview card's body for one carousel. onShape(key) saves the chosen shape. onAt(slide, step): what is on screen now
    (slide counts the shown ones). cfgOf(): the settings to show, when they are not simply the draft (a carousel not saved yet:
    a is then read again from it). shapeOf() and langOf(): the shape and language to show (a video
    being set up), then call box._push(). low(): shade the part of a tall video that stays free (videofxpanel.js lowGuide). bare: the carousel alone, without the site's header and phone menu, never pinned. box._go(slide, { stay, step }) jumps there; stay keeps it there after its time. */
export function adPreview(a, { onShape, onAt, cfgOf, note, shapes = true, shapeOf, langOf, bare = false, low = null } = {}) {
  const shapeNow = () => (shapeOf ? shapeOf() : adShape(a));
  let slide = 0, stay = false;
  const frame = h('iframe', { class: 'adp-frame', title: 'Preview of this carousel', tabindex: '-1' });
  const shade = low ? lowShade() : null, stage = h('div', { class: 'adp-stage' }, frame, shade);
  const chips = h('div', { class: 'adp-shapes', role: 'group', 'aria-label': 'Preview shape' });
  const drawChips = () => { chips.textContent = ''; const cur = adShape(a)[0];
    AD_SHAPES.forEach(([k, l]) => chips.append(h('button', { type: 'button', class: 'chip' + (k === cur ? ' on' : ''), 'aria-pressed': String(k === cur), text: l,
      onclick: () => { a.previewShape = k; if (onShape) onShape(k); drawChips(); fit(); push(true); } }))); };
  /* Keep in view: the card stays at the top while the editor below scrolls (remembered in this browser) */
  const PIN = 'dorma.adPreviewPin', pinned = () => { try { return localStorage.getItem(PIN) !== '0'; } catch { return false; } };
  const pin = h('button', { class: 'btn sm', type: 'button', onclick: () => { try { localStorage.setItem(PIN, pinned() ? '0' : '1'); } catch { /* storage blocked */ } setPin(); } });
  function setPin() { const on = !bare && pinned(), c = box.closest('.card-a'); if (c) c.classList.toggle('adp-pin', on);
    pin.textContent = on ? 'Make it bigger' : 'Keep in view'; pin.setAttribute('aria-pressed', String(on)); pin.title = on ? 'Bigger, and it scrolls away with the page' : 'Keep the preview at the top while you edit below'; fit(); }
  const replay = h('button', { class: 'btn sm', type: 'button', text: '▶ Play all', title: 'Every slide, from the first one', onclick: () => { slide = 0; stay = false; if (onAt) onAt(0, -1, true); push(true); } });
  if (!shapes) chips.hidden = true; if (bare) pin.hidden = true;
  const box = h('div', { class: 'adp' }, h('div', { class: 'adp-bar' }, chips, h('span', { class: 'adp-acts' }, pin, replay)), stage,
    h('p', { class: 'hint', style: 'margin:0', text: note || 'Plays as visitors see it, with every change you make below.' }));

  let ready = false, sent = '', timer = 0;
  const send = (msg) => { if (frame.contentWindow) frame.contentWindow.postMessage(msg, location.origin); };
  /* what this ad looks like: the ad itself and the Library items it may use */
  const sig = () => { const D = Store.draft; return JSON.stringify(cfgOf ? cfgOf().adCarousels : a) + JSON.stringify((D && D.flows) || []) + '|' + ((D && D.media) || []).length + '|' + JSON.stringify((D && D.motion) || {}); };
  function push(force) {
    if (!ready || !Store.draft) return;
    const s = sig(); if (!force && s === sent) return; sent = s;
    send({ type: 'dorma:preview', cfg: cfgOf ? cfgOf() : Store.draft, go: { page: '_ad/' + a.id, slide, stay, lang: langOf ? langOf() : '', bare } });
  }
  function fit() {
    const c = box.closest('.card-a'), w = stage.clientWidth || 600, maxH = c && c.classList.contains('adp-pin') ? (innerWidth < 900 ? 150 : Math.max(190, Math.min(300, innerHeight * 0.31))) : Math.max(260, Math.min(620, innerHeight * 0.7));
    const f = shapeFit(shapeNow(), w, maxH);
    Object.assign(frame.style, { width: f.width + 'px', height: f.height + 'px', transform: `scale(${f.scale})` });
    stage.style.height = f.outH + 'px'; frame.style.left = Math.max(0, Math.round((w - f.outW) / 2)) + 'px';
    if (shade) { Object.assign(shade.style, { left: frame.style.left, width: f.outW + 'px', right: 'auto' }); shade.hidden = !(guideOn() && low()); }
  }
  const onMsg = (e) => {
    if (!box.isConnected) { stop(); return; }
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === 'dorma:at') { if (onAt) onAt(e.data.slide, e.data.step); return; }
    if (e.data.type !== 'dorma:ready') return;
    ready = true; sent = ''; push(true);
  };
  function stop() { removeEventListener('message', onMsg); removeEventListener('dorma:lowguide', fit); clearInterval(timer); }
  addEventListener('message', onMsg); if (shade) addEventListener('dorma:lowguide', fit);
  timer = setInterval(() => { if (!box.isConnected) { stop(); return; } push(false); }, 700);
  new ResizeObserver(() => fit()).observe(stage);
  drawChips();
  frame.src = location.origin + location.pathname + '?dpreview=1#_ad/' + encodeURIComponent(a.id);
  requestAnimationFrame(() => setPin());
  box._go = (i, o = {}) => { slide = Math.max(0, i); stay = !!o.stay; if (ready) send({ type: 'dorma:preview', go: { slide, stay, step: o.step } }); };
  box._push = () => { fit(); push(true); };
  return box;
}
