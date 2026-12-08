/* ================= SOCIAL › ADS ONLY CAROUSELS › PREVIEW WHILE YOU BUILD =================
   The ad carousel playing beside its editor, as on the site or in an ad's shape (9:16, 4:5, 1:1, 16:9).
   Same frame as the floating Live preview (embed.js, ?dpreview=1): the draft goes in by postMessage and the frame
   shows #_ad/<id> (site.js). Every change in the editor reaches it within a second. Shapes: adcarousels.js AD_SHAPES. */
import { h } from './core';
import { Store } from './store';
import { AD_SHAPES, adShape, shapeFit } from './adcarousels';
import './adpreview.css';

/** The preview card's body for one ads only carousel. onShape(key) saves the chosen shape. */
export function adPreview(a, { onShape } = {}) {
  const frame = h('iframe', { class: 'adp-frame', title: 'Preview of this ads only carousel', tabindex: '-1' });
  const stage = h('div', { class: 'adp-stage' }, frame);
  const chips = h('div', { class: 'adp-shapes', role: 'group', 'aria-label': 'Preview shape' });
  const drawChips = () => { chips.textContent = ''; const cur = adShape(a)[0];
    AD_SHAPES.forEach(([k, l]) => chips.append(h('button', { type: 'button', class: 'chip' + (k === cur ? ' on' : ''), 'aria-pressed': String(k === cur), text: l,
      onclick: () => { a.previewShape = k; if (onShape) onShape(k); drawChips(); fit(); push(true); } }))); };
  /* Keep in view: the card stays at the top while the editor below scrolls (remembered in this browser) */
  const PIN = 'dorma.adPreviewPin', pinned = () => { try { return localStorage.getItem(PIN) === '1'; } catch { return false; } };
  const pin = h('button', { class: 'btn sm', type: 'button', onclick: () => { try { localStorage.setItem(PIN, pinned() ? '0' : '1'); } catch { /* storage blocked */ } setPin(); } });
  function setPin() { const on = pinned(), c = box.closest('.card-a'); if (c) c.classList.toggle('adp-pin', on);
    pin.textContent = on ? 'Let it scroll' : 'Keep in view'; pin.setAttribute('aria-pressed', String(on)); pin.title = on ? 'Let the preview scroll away with the page' : 'Keep the preview at the top while you edit below'; fit(); }
  const replay = h('button', { class: 'btn sm', type: 'button', text: 'Play again', title: 'Start the carousel again from the first slide', onclick: () => push(true) });
  const box = h('div', { class: 'adp' }, h('div', { class: 'adp-bar' }, chips, h('span', { class: 'adp-acts' }, pin, replay)), stage,
    h('p', { class: 'hint', style: 'margin:0', text: 'Plays as visitors would see it, with every change you make below. Only you see it. Video maker and Carousel posts make the actual files.' }));

  let ready = false, sent = '', timer = 0;
  const send = (msg) => { if (frame.contentWindow) frame.contentWindow.postMessage(msg, location.origin); };
  /* what this ad looks like: the ad itself and the Library items it may use */
  const sig = () => { const D = Store.draft; return JSON.stringify(a) + '|' + ((D && D.media) || []).length + '|' + JSON.stringify((D && D.motion) || {}); };
  function push(force) {
    if (!ready || !Store.draft) return;
    const s = sig(); if (!force && s === sent) return; sent = s;
    send({ type: 'dorma:preview', cfg: Store.draft, go: { page: '_ad/' + a.id } });
  }
  function fit() {
    const c = box.closest('.card-a'), w = stage.clientWidth || 600, maxH = c && c.classList.contains('adp-pin') ? Math.max(200, innerHeight * 0.38) : Math.max(260, Math.min(620, innerHeight * 0.7));
    const f = shapeFit(adShape(a), w, maxH);
    Object.assign(frame.style, { width: f.width + 'px', height: f.height + 'px', transform: `scale(${f.scale})` });
    stage.style.height = f.outH + 'px'; frame.style.left = Math.max(0, Math.round((w - f.outW) / 2)) + 'px';
  }
  const onMsg = (e) => {
    if (!box.isConnected) { stop(); return; }
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.type !== 'dorma:ready') return;
    ready = true; sent = ''; push(true);
  };
  function stop() { removeEventListener('message', onMsg); clearInterval(timer); }
  addEventListener('message', onMsg);
  timer = setInterval(() => { if (!box.isConnected) { stop(); return; } push(false); }, 700);
  new ResizeObserver(() => fit()).observe(stage);
  drawChips();
  frame.src = location.origin + location.pathname + '?dpreview=1#_ad/' + encodeURIComponent(a.id);
  requestAnimationFrame(() => setPin());
  return box;
}
