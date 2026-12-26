/* ================= LIBRARY → A 3D MODEL =================
   See the model turn, put your own pictures on its surfaces, choose how it stands, and make a copy with another client's
   artwork (the same file: nothing is stored twice). artworkRows() is also the "Artwork on the model" setting of the
   3D object section, where the pictures belong to that section only. Rules: turn3d.js modelParts, modelSkins. */
import './modelpanel.css';
import { h, mediaItem, mediaUrl, plain } from './core';
import { T3_FITS, T3_STANDS, modelParts } from './turn3d';
import { modelShot, modelView } from './modelview';

/** Reads the surfaces of a model that was uploaded before the studio kept them. */
export async function ensureParts(m) {
  if (Array.isArray(m.parts)) return m.parts;
  const r = await fetch(mediaUrl(m)); if (!r.ok) throw new Error(String(r.status));
  m.parts = modelParts(await r.arrayBuffer()); return m.parts;
}

/**
 * One row per surface: its picture, how it fits, the colour around it. Writes owner.skins.
 * @param {any} cfg @param {any} m the model @param {any} owner the model itself, or a section
 */
export function artworkRows(cfg, m, owner, { picker, colour, onChange, inherited = false }) {
  const box = h('div', { class: 'ma-rows' });
  const draw = () => {
    box.replaceChildren();
    if (!Array.isArray(m.parts)) { box.append(h('p', { class: 'hint', text: 'Reading the model…' })); ensureParts(m).then(draw).catch(() => box.replaceChildren(h('p', { class: 'hint', text: 'The model file could not be read.' }))); return; }
    if (!m.parts.length) { box.append(h('p', { class: 'hint', text: 'This model has no surface for a picture. In the 3D program, name a material ARTWORK_front (or any name after ARTWORK_) and export it again.' })); return; }
    m.parts.forEach((p) => {
      const now = (owner.skins && owner.skins[p.name]) || {}, slot = { media: now.media || '' }, from = inherited && !slot.media && m.skins && m.skins[p.name] && mediaItem(cfg, m.skins[p.name].media);
      const save = (k, v) => { const all = { ...(owner.skins || {}) }, one = { ...(all[p.name] || {}), [k]: v }; if (!one.media) delete all[p.name]; else all[p.name] = one; if (Object.keys(all).length) owner.skins = all; else delete owner.skins; onChange(); };
      const row = h('div', { class: 'ma-row' }, h('b', { text: p.label }), h('small', { class: 'hint', text: (p.ratio ? 'Shape: ' + shape(p.ratio) + '. ' : '') + (slot.media ? '' : from ? 'Now: ' + plain(from.label) + ' (set in the Library).' : 'Now: the picture that came with the model.') }),
        picker(slot, () => { save('media', slot.media); draw(); }));
      if (slot.media && p.ratio) {
        const fit = h('select', { 'aria-label': 'How the picture fits: ' + p.label }, T3_FITS.map(([v, l]) => h('option', { value: v, text: l, selected: (now.fit || 'cover') === v })));
        fit.addEventListener('change', () => { save('fit', fit.value); draw(); }); row.append(h('div', { class: 'ma-fit' }, fit));
        if (now.fit === 'contain') { const c = { color: now.color || '#ffffff' }; row.append(colour(c, () => save('color', c.color))); }
      }
      box.append(row);
    });
  };
  draw(); return box;
}
/** 0.425 → "1 wide × 2.4 high" */
const shape = (r) => (r >= 1 ? +r.toFixed(1) + ' wide × 1 high' : '1 wide × ' + +(1 / r).toFixed(1) + ' high');

/** @param {{ picker: any, colour: any, card: any, toast: (t: string) => void, upload: null | ((b: Blob, name: string) => Promise<{ id: string, url: string }>), drop: (id: string) => Promise<any>, onChange: () => void, onCopy: () => void }} o */
export function modelCard(cfg, m, o) {
  const view = modelView(cfg, m), changed = () => { o.onChange(); view.redraw(); };
  const stands = h('select', { 'aria-label': 'How the model stands' }, T3_STANDS.map(([v, l]) => h('option', { value: v, text: l, selected: (m.stands || '') === v })));
  stands.addEventListener('change', () => { if (stands.value) m.stands = stands.value; else delete m.stands; changed(); });
  const shot = o.upload && h('button', { class: 'btn sm', type: 'button', text: 'Use this view as its picture', title: 'The still picture on its Library tile, and for visitors whose phone or settings can’t show 3D', onclick: async () => {
    shot.disabled = true;
    try { const old = m.thumbId, r = await o.upload(await modelShot(cfg, m, { turn: view.angle() }), plain(m.label) + ' 3d'); m.thumb = r.url; m.thumbId = r.id; o.onChange(); o.toast('Picture saved.'); if (old) o.drop(old).catch(() => {}); }
    catch (e) { o.toast('The picture could not be saved: ' + ((e && e.message) || 'try again')); }
    shot.disabled = false; } });
  return o.card('The model', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Drag it to turn it. Put your own pictures on it below: they show wherever this model is used, unless a section has its own.' }), view.el,
    h('div', { class: 'ma-bar' }, shot, h('button', { class: 'btn sm', type: 'button', text: 'Make a copy for other artwork', title: 'A second Library item on the same file, so each can carry its own pictures', onclick: o.onCopy })),
    h('h3', { class: 'ma-h', text: 'Artwork on the model' }), artworkRows(cfg, m, m, { picker: o.picker, colour: o.colour, onChange: changed }),
    h('label', { class: 'ma-stand' }, h('span', { text: 'How it stands' }), stands));
}
