/* ================= CUT OUT THE SUBJECT (free, in this browser) =================
   Library → a picture → Photo look → Cut out the subject. Transformers.js (the same free library the subtitles use,
   from jsDelivr) runs a background-removal model on this computer: MODNet for people (Apache-2.0) or BiRefNet lite
   for any subject (MIT). No key, no paid service, the photo is not sent anywhere. The result is a transparent picture
   the same shape as the photo, uploaded next to it once (m.cutout); the site lays it over a new backdrop (photolooksite.js). */
import { lib } from './transcribe';

export const CUTOUT_MODELS = [
  { id: 'people', model: 'Xenova/modnet', dtype: 'q8', label: 'People and portraits (quicker, small download)' },
  { id: 'any', model: 'onnx-community/BiRefNet_lite-ONNX', dtype: 'fp16', label: 'Any subject: products, objects, people (slower, bigger download)' },
];
const MAX_SIDE = 2000;
const PIPES = new Map();

async function pipe(M, onLoad) {
  if (PIPES.has(M.id)) return PIPES.get(M.id);
  const T = await lib();
  const files = new Map();
  const progress_callback = (p) => {
    if (!p || !p.file) return;
    if (p.status === 'progress' && p.total) files.set(p.file, [p.loaded || 0, p.total]);
    let a = 0, b = 0; files.forEach(([l, t]) => { a += l; b += t; });
    if (b) onLoad(a / b);
  };
  let p;
  try { p = await T.pipeline('background-removal', M.model, { device: 'wasm', dtype: M.dtype, progress_callback }); }
  catch { p = await T.pipeline('background-removal', M.model, { device: 'wasm', progress_callback }); } // the model has no file of that size: take its default
  PIPES.set(M.id, p);
  return p;
}

function loadImage(url) {
  return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('The picture did not load.')); i.src = url; });
}
const toBlob = (c, type, q) => (c.convertToBlob ? c.convertToBlob({ type, quality: q }) : new Promise((ok) => c.toBlob(ok, type, q)));

/** The model's answer as a canvas with see-through background (it gives either the cut-out or a grey mask). */
function resultCanvas(out, photo) {
  const r = Array.isArray(out) ? out[0] : out;
  const img = r && r.mask ? r.mask : r;
  if (!img || !img.toCanvas) throw new Error('The cut-out did not work on this picture.');
  const src = img.toCanvas();
  if (img.channels === 4 && !(r && r.mask)) return src;
  // a mask: keep the photo where the mask is light
  const w = img.width, hh = img.height, c = document.createElement('canvas'); c.width = w; c.height = hh;
  const x = c.getContext('2d'); x.drawImage(photo, 0, 0, w, hh);
  const px = x.getImageData(0, 0, w, hh), d = img.data, ch = img.channels || 1;
  for (let i = 0; i < w * hh; i++) px.data[i * 4 + 3] = d[i * ch];
  x.putImageData(px, 0, 0); return c;
}

/** Cuts the subject out of the photo at url. onStep({stage:'load'|'cut', share}). Returns {blob, w, h}. */
export async function cutOut(url, { model = 'people', onStep = () => {} } = {}) {
  const M = CUTOUT_MODELS.find((x) => x.id === model) || CUTOUT_MODELS[0];
  onStep({ stage: 'load', share: 0 });
  const [p, photo] = await Promise.all([pipe(M, (s) => onStep({ stage: 'load', share: s })), loadImage(url)]);
  onStep({ stage: 'cut', share: 0 });
  const out = await p(url);
  const src = resultCanvas(out, photo);
  const k = Math.min(1, MAX_SIDE / Math.max(photo.naturalWidth, photo.naturalHeight));
  const w = Math.round(photo.naturalWidth * k), hh = Math.round(photo.naturalHeight * k);
  const c = document.createElement('canvas'); c.width = w; c.height = hh;
  c.getContext('2d').drawImage(src, 0, 0, w, hh); // same shape as the photo, so it sits exactly over it
  let blob = await toBlob(c, 'image/webp', 0.9);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(c, 'image/png');
  return { blob, w, h: hh };
}
